/**
 * Storage, shopping trips and spoilage rules (SPEC §5.9). Pure functions shared by the optimizer and the report.
 */
import type { Food } from "../data/schema";
import type { Profile, Shopping } from "./types";

export const DEFAULT_SHOPPING: Shopping = { tripsPerWeek: 1, freezer: true };
export const shoppingOf = (p: Profile): Shopping => p.shopping ?? DEFAULT_SHOPPING;

/** Days covered by one trip. */
export const tripWindow = (s: Shopping) => 7 / s.tripsPerWeek;

export function storageOf(f: Food): "pantry" | "fridge" | "freezer" {
  return f.perishability.storage ?? (f.perishability.shelfDays < 30 ? "fridge" : "pantry");
}

/** Whether a portion can be frozen at home so it keeps through the trip window. */
const freezesAtHome = (f: Food, s: Shopping) => s.freezer && f.perishability.freezable === true;

/** Days of each trip window on which the food is still good to eat. */
export function usableDays(f: Food, s: Shopping): number {
  const w = tripWindow(s);
  if (storageOf(f) === "freezer" || freezesAtHome(f, s)) return w;
  return Math.min(w, f.perishability.shelfDays);
}

/** Days a package keeps after purchase, freezing at home when that works: how long leftovers last (SPEC §5.15). */
export function keepDays(f: Food, s: Shopping): number {
  if (storageOf(f) === "freezer") return f.perishability.shelfDays;
  if (freezesAtHome(f, s)) return Math.max(f.perishability.shelfDays, f.perishability.freezerDays ?? 30);
  return f.perishability.shelfDays;
}

/** A trip-bound food can't carry a leftover into the next trip's window, so unused package grams spoil. */
export function isTripBound(f: Food, s: Shopping): boolean {
  if (storageOf(f) === "freezer" || freezesAtHome(f, s)) return false;
  return f.perishability.shelfDays < 2 * tripWindow(s);
}

/** Report hints for short-lived foods (< 7 days after purchase). */
export function eatFirst(f: Food, s: Shopping): { useWithinDays?: number; freezeTip?: boolean } {
  const d = f.perishability.shelfDays;
  if (storageOf(f) === "freezer" || d >= 7) return {};
  return { useWithinDays: d, freezeTip: freezesAtHome(f, s) && d < tripWindow(s) };
}
