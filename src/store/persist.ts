/**
 * On-device persistence (SPEC §1.3): IndexedDB via Dexie, with an in-memory fallback
 * when IndexedDB is unavailable (private windows, tests). Export/import is versioned JSON.
 */
import Dexie, { type Table } from "dexie";
import { z } from "zod";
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
  const d = getDb();
  try {
    if (d) await d.kv.put({ key, value });
    else memory.set(key, value);
  } catch {
    memory.set(key, value);
  }
}

export async function loadKey<T>(key: string): Promise<T | undefined> {
  const d = getDb();
  try {
    if (d) return ((await d.kv.get(key))?.value as T | undefined) ?? (memory.get(key) as T | undefined);
  } catch {
    /* fall through */
  }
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

const ExportZ = z.object({
  app: z.literal("kirby"),
  version: z.union([z.literal(1), z.literal(2)]),
  exportedAt: z.string(),
  profile: z.any().nullable(),
  userPrices: z.array(z.object({ id: z.string(), foodId: z.string(), storeLabel: z.string(), amount: z.number().positive(), unitLabel: z.string(), source: z.string(), observedDate: z.string(), available: z.boolean(), temporary: z.boolean().optional() })),
  onboarded: z.boolean(),
});

export function exportState(s: SavedState): string {
  return JSON.stringify({ app: "kirby", version: STATE_VERSION, exportedAt: new Date().toISOString(), ...s }, null, 2);
}

/** A real backup is a few KB; the cap keeps a hostile file away from the validator (zod advisory GHSA-mrhx-c7xc-m3w5). */
export const MAX_IMPORT_BYTES = 1_000_000;
export const MAX_IMPORT_PRICES = 2_000;

export function importState(text: string): SavedState {
  if (text.length > MAX_IMPORT_BYTES) throw new Error("This file is too large to be a Kirby backup.");
  const raw = JSON.parse(text) as { userPrices?: unknown };
  if (Array.isArray(raw?.userPrices) && raw.userPrices.length > MAX_IMPORT_PRICES) throw new Error("This backup has too many prices.");
  const parsed = ExportZ.parse(raw);
  const profile = sanitizeProfile(parsed.profile);
  return { profile, userPrices: parsed.userPrices, onboarded: parsed.onboarded && profile !== null };
}

/** Validates/migrates whatever was saved on this device (unversioned saves are treated as v1). */
export function reviveSaved(raw: unknown): SavedState | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const prices = z.array(ExportZ.shape.userPrices.element).safeParse(r.userPrices);
  const profile = sanitizeProfile(r.profile);
  const variation = VariationZ.safeParse(r.variation);
  return { profile, userPrices: prices.success ? prices.data : [], onboarded: r.onboarded === true && profile !== null, variation: variation.success ? variation.data : null };
}
