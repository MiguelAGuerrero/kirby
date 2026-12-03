/**
 * The shopping trip and what was scanned: device-only state that follows the week from the list to the kitchen.
 * Not part of the plan's inputs and not in backups.
 */
import { z } from "zod";
import type { UserPriceSource } from "../engine/types";

/** One package the person scanned (or typed in): kept for reference whether or not it matched a Kirby food. */
export interface ScanRecord {
  id: string;
  /** Barcode digits; absent when the item was entered without one. */
  code?: string;
  /** The Kirby food it counts as; null for a new item Kirby can't plan with yet. */
  foodId: string | null;
  name: string;
  brand?: string;
  /** The real package size as printed, e.g. "28 oz". */
  sizeLabel: string;
  /** Purchased weight in grams, when the size converts to one. */
  grams?: number;
  count: number;
  /** Price for one package, when the person typed it. */
  price?: number;
  store: string;
  date: string;
  /** True when this scan added the food (from its label), so undoing the scan removes the food too. */
  newFood?: boolean;
}

export interface BoughtItem {
  foodId: string;
  useWithinDays?: number;
  freezeTip?: boolean;
}

export interface Trip {
  /** Foods checked off in the cart. */
  checked: string[];
  /** True from "Done shopping" until a new list is started. */
  done: boolean;
  /** Local day (YYYY-MM-DD) of the last "Done shopping"; the kitchen counts freshness from it. */
  shoppedAt?: string;
  /** What that trip brought home. */
  bought: BoughtItem[];
  /** Food → local day its package was opened. */
  opened: Record<string, string>;
  /** Prices typed while shopping; they join "my prices" (and the week re-solves once) at "Done shopping". */
  pendingPrices: UserPriceSource[];
  scans: ScanRecord[];
  /** Barcode → what the person said it is, so the next scan doesn't ask. */
  barcodes: Record<string, { foodId: string | null; name: string }>;
  lastStore: string;
}

export const EMPTY_TRIP: Trip = { checked: [], done: false, bought: [], opened: {}, pendingPrices: [], scans: [], barcodes: {}, lastStore: "" };

const id = z.string().max(200);
const day = z.string().max(40);
const PriceZ = z.object({ id, foodId: id, storeLabel: z.string().max(200), amount: z.number().finite().min(0.01).max(100_000), unitLabel: z.string().max(200), source: z.string().max(200), observedDate: day, available: z.boolean(), grams: z.number().finite().positive().max(100_000).optional() });
const ScanZ = z.object({ id, code: z.string().max(20).optional(), foodId: id.nullable(), name: z.string().max(200), brand: z.string().max(200).optional(), sizeLabel: z.string().max(40), grams: z.number().finite().positive().max(100_000).optional(), count: z.number().int().min(1).max(99), price: z.number().finite().min(0.01).max(100_000).optional(), store: z.string().max(200), date: day, newFood: z.boolean().optional() });
const TripZ = z.object({
  checked: z.array(id).max(500),
  done: z.boolean(),
  shoppedAt: day.optional(),
  bought: z.array(z.object({ foodId: id, useWithinDays: z.number().finite().positive().optional(), freezeTip: z.boolean().optional() })).max(500),
  opened: z.record(id, day),
  pendingPrices: z.array(PriceZ).max(500),
  scans: z.array(ScanZ).max(2000),
  barcodes: z.record(z.string().max(20), z.object({ foodId: id.nullable(), name: z.string().max(200) })),
  lastStore: z.string().max(200),
});

/** Whatever was saved on this device, or an empty trip when it doesn't validate. */
export function reviveTrip(raw: unknown): Trip {
  const p = TripZ.safeParse(raw);
  return p.success ? p.data : EMPTY_TRIP;
}

/** A trip is under way once something is in the cart and the list isn't finished. */
export const tripActive = (t: Trip) => !t.done && t.checked.length > 0;

/** Whole days since the trip; day 1 is the shopping day. */
export function kitchenDay(shoppedAt: string, today: string): number {
  const ms = new Date(`${today}T00:00:00`).getTime() - new Date(`${shoppedAt}T00:00:00`).getTime();
  return Number.isFinite(ms) ? Math.max(1, Math.round(ms / 86400e3) + 1) : 1;
}
