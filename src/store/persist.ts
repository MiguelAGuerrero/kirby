/**
 * On-device persistence (SPEC §1.3): IndexedDB via Dexie, with an in-memory fallback
 * when IndexedDB is unavailable (private windows, tests). Export/import is versioned JSON.
 */
import Dexie, { type Table } from "dexie";
import { z } from "zod";
import { FoodZ, type Food } from "../data/schema";
import type { Profile, UserPriceSource } from "../engine/types";
import { sanitizeProfile, STATE_VERSION } from "./profile";

export interface Variation {
  avoid: Array<{ foodId: string; weight: number }>;
  /** Foods of the plan this variation moved away from; the next press avoids only this and the current plan. */
  basis?: string[];
}

export interface SavedState {
  profile: Profile | null;
  userPrices: UserPriceSource[];
  onboarded: boolean;
  /** The current "Change it up" variation, if any (SPEC §5.11). Device-only; not exported. */
  variation?: Variation | null;
  /** Foods the person added from scanned nutrition labels. */
  customFoods?: Food[];
}

export const MAX_CUSTOM_FOODS = 300;
/** Keeps the scanned-label foods that validate (they must carry `custom` and a "my-" id, so none can replace a bundled food). */
export function cleanFoods(raw: unknown): Food[] {
  if (!Array.isArray(raw)) return [];
  const out = new Map<string, Food>();
  for (const r of raw.slice(0, MAX_CUSTOM_FOODS)) {
    const p = FoodZ.safeParse(r);
    if (p.success && p.data.custom && p.data.id.startsWith("my-") && p.data.purchaseUnits.some((u) => u.label === p.data.defaultPrice.unitLabel)) out.set(p.data.id, p.data);
  }
  return [...out.values()];
}

const VariationZ = z.object({ avoid: z.array(z.object({ foodId: z.string().max(80), weight: z.number().finite().min(0).max(10) })).max(200), basis: z.array(z.string().max(80)).max(200).optional() });

interface Row {
  key: string;
  value: unknown;
}

class KirbyDb extends Dexie {
  kv!: Table<Row, string>;
  constructor() {
    super("kirby");
    this.version(1).stores({ kv: "key" });
  }
}

let db: KirbyDb | null = null;
const memory = new Map<string, unknown>();

/** True once a read or write had to fall back to memory: nothing will survive a reload (audit P1). */
let memoryOnly = false;
const listeners = new Set<() => void>();
function fellBack() {
  if (memoryOnly) return;
  memoryOnly = true;
  for (const l of listeners) l();
}
/** Whether this browser is refusing IndexedDB, so data lives only in memory until the tab closes. */
export const isMemoryOnly = () => memoryOnly;
export function subscribeStorage(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

let askedPersist = false;
/** Best effort: ask the browser not to evict Kirby's data, once, after onboarding. */
function requestPersistence() {
  if (askedPersist) return;
  askedPersist = true;
  try {
    void (globalThis.navigator as Navigator | undefined)?.storage?.persist?.()?.catch?.(() => undefined);
  } catch {
    /* ignore */
  }
}

function getDb(): KirbyDb | null {
  if (db) return db;
  try {
    if (typeof indexedDB === "undefined") return null;
    db = new KirbyDb();
    return db;
  } catch {
    return null;
  }
}

export async function saveKey(key: string, value: unknown): Promise<void> {
  if (key === "state" && (value as { onboarded?: unknown } | null)?.onboarded === true) requestPersistence();
  const d = getDb();
  try {
    if (d) await d.kv.put({ key, value });
    else {
      memory.set(key, value);
      fellBack();
    }
  } catch {
    memory.set(key, value);
    fellBack();
  }
}

export async function loadKey<T>(key: string): Promise<T | undefined> {
  const d = getDb();
  try {
    if (d) return ((await d.kv.get(key))?.value as T | undefined) ?? (memory.get(key) as T | undefined);
  } catch {
    /* fall through */
  }
  fellBack();
  return memory.get(key) as T | undefined;
}

export async function clearAll(): Promise<void> {
  memory.clear();
  const d = getDb();
  try {
    if (d) await d.kv.clear();
  } catch {
    /* ignore */
  }
}

/** One saved price. Amounts are whole cents of at least $0.01 (the import used to fail on a $0.00 row it exported). */
const PriceRowZ = z.object({
  id: z.string().max(200),
  foodId: z.string().max(200),
  storeLabel: z.string().max(200),
  amount: z.number().finite().max(100_000).transform((v) => Math.round(v * 100) / 100).pipe(z.number().min(0.01)),
  unitLabel: z.string().max(200),
  source: z.string().max(200),
  observedDate: z.string().max(40),
  available: z.boolean(),
  temporary: z.boolean().optional(),
  validUntil: z.string().max(40).optional(),
  grams: z.number().finite().positive().max(100_000).optional(),
});

/** Keeps the rows that validate (repairing amounts to cents) and counts the rest. */
function cleanPrices(raw: unknown): { prices: UserPriceSource[]; skipped: number } {
  if (!Array.isArray(raw)) return { prices: [], skipped: 0 };
  const prices: UserPriceSource[] = [];
  for (const r of raw) {
    const p = PriceRowZ.safeParse(r);
    if (p.success) prices.push(p.data);
  }
  return { prices, skipped: raw.length - prices.length };
}

const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** A sale price counts through its valid-until day, then stops (SPEC §5.11 prices). */
export function isPriceActive(u: { validUntil?: string; observedDate?: string }, today: Date = new Date()): boolean {
  return !u.validUntil || u.validUntil >= localDay(today);
}
export const activePrices = (list: UserPriceSource[], today: Date = new Date()) => list.filter((u) => isPriceActive(u, today));

const ExportZ = z.object({
  app: z.literal("kirby"),
  version: z.union([z.literal(1), z.literal(2)]),
  exportedAt: z.string(),
  profile: z.unknown().optional(),
  userPrices: z.array(z.unknown()),
  onboarded: z.boolean(),
  customFoods: z.array(z.unknown()).optional(),
});

export function exportState(s: SavedState): string {
  return JSON.stringify({ app: "kirby", version: STATE_VERSION, exportedAt: new Date().toISOString(), ...s }, null, 2);
}

/** A real backup is a few KB; the cap keeps a hostile file away from the validator (zod advisory GHSA-mrhx-c7xc-m3w5). */
export const MAX_IMPORT_BYTES = 1_000_000;
export const MAX_IMPORT_PRICES = 2_000;

export interface ImportResult {
  state: SavedState;
  /** Price rows that were invalid (e.g. $0.00) and left out. */
  skippedPrices: number;
}

/** Validates a backup file. Throws an Error whose message can be shown to the user as is. */
export function parseImport(text: string): ImportResult {
  if (text.length > MAX_IMPORT_BYTES) throw new Error("This file is too large to be a Kirby backup.");
  let raw: { userPrices?: unknown; version?: unknown; app?: unknown };
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("This file isn't a Kirby backup (it isn't valid JSON).");
  }
  if (Array.isArray(raw?.userPrices) && raw.userPrices.length > MAX_IMPORT_PRICES) throw new Error("This backup has too many prices.");
  if (raw?.app === "kirby" && typeof raw.version === "number" && raw.version > STATE_VERSION) throw new Error("This backup is from a newer version of Kirby.");
  const parsed = ExportZ.safeParse(raw);
  if (!parsed.success) throw new Error("This file isn't a Kirby backup.");
  const profile = sanitizeProfile(parsed.data.profile);
  // A profile that is present but doesn't validate would silently send the user back to Welcome (audit P0).
  if (parsed.data.profile != null && profile === null) throw new Error("The profile in this backup isn't valid, so nothing was imported.");
  const { prices, skipped } = cleanPrices(parsed.data.userPrices);
  const foods = cleanFoods(parsed.data.customFoods);
  return { state: { profile, userPrices: prices, onboarded: parsed.data.onboarded && profile !== null, ...(foods.length ? { customFoods: foods } : {}) }, skippedPrices: skipped };
}

export function importState(text: string): SavedState {
  return parseImport(text).state;
}

/** Validates/migrates whatever was saved on this device (unversioned saves are treated as v1). */
export function reviveSaved(raw: unknown): SavedState | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const { prices } = cleanPrices(r.userPrices);
  const profile = sanitizeProfile(r.profile);
  const variation = VariationZ.safeParse(r.variation);
  return { profile, userPrices: prices, onboarded: r.onboarded === true && profile !== null, variation: variation.success ? variation.data : null, ...(cleanFoods(r.customFoods).length ? { customFoods: cleanFoods(r.customFoods) } : {}) };
}
