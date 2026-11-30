/**
 * Store sheet logic (SPEC §2.3 "My prices"): the user names a store once and types its prices down one list.
 * Pure functions, so the screen (StoreSheet.tsx) only renders and collects text.
 */
import type { Food } from "../data/schema";
import type { UserPriceSource } from "../engine/types";
import { parsePrice } from "./format";

export const MAX_PRICE = 1000;
export const sameStore = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** What the user typed for one food: the price text ("" = no price here) and the purchase unit it is for. */
export interface SheetEntry {
  text: string;
  unitLabel: string;
}

export interface SheetGroups {
  /** Foods in the current week: pricing these changes the plan's cost most. */
  plan: Food[];
  /** Allowed foods outside the week whose default is a Kirby estimate, not a published price. */
  estimated: Food[];
  /** Every other allowed food. */
  rest: Food[];
}

/** Plan foods in plan order (largest cost first), then estimate-only foods, then the rest, each by name. */
export function groupFoods(allowed: Food[], planFoodIds: string[]): SheetGroups {
  const byId = new Map(allowed.map((f) => [f.id, f]));
  const plan = [...new Set(planFoodIds)].flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
  const inPlan = new Set(plan.map((f) => f.id));
  const others = allowed.filter((f) => !inPlan.has(f.id)).sort((a, b) => a.name.localeCompare(b.name));
  return { plan, estimated: others.filter((f) => f.defaultPrice.source === "estimate"), rest: others.filter((f) => f.defaultPrice.source !== "estimate") };
}

/** The saved regular (non-sale) price for a food at a store, if any; the newest when there are several. */
export function priceAtStore(prices: UserPriceSource[], foodId: string, store: string): UserPriceSource | undefined {
  return prices.filter((u) => u.foodId === foodId && !u.temporary && sameStore(u.storeLabel, store)).sort((a, b) => b.observedDate.localeCompare(a.observedDate))[0];
}

/** The sheet's starting text for a store: what is already saved there. */
export function entriesFor(foods: Food[], prices: UserPriceSource[], store: string): Record<string, SheetEntry> {
  return Object.fromEntries(
    foods.map((f) => {
      const saved = store.trim() ? priceAtStore(prices, f.id, store) : undefined;
      const unit = f.purchaseUnits.find((u) => u.label === saved?.unitLabel) ?? f.purchaseUnits.find((u) => u.label === f.defaultPrice.unitLabel) ?? f.purchaseUnits[0]!;
      return [f.id, { text: saved ? saved.amount.toFixed(2) : "", unitLabel: unit.label }];
    }),
  );
}

export interface SheetResult {
  prices: UserPriceSource[];
  added: number;
  updated: number;
  removed: number;
  /** foodId → message, for entries that are not a price. When any exist, `prices` is the input unchanged. */
  errors: Record<string, string>;
}

/**
 * Applies a filled sheet to the saved prices. For each food: text → that store's regular price (added, or updated in
 * place and re-dated only when the amount or unit changed); empty text → that store's regular price is removed.
 * Sale prices and other stores' prices are never touched.
 */
export function applySheet(prices: UserPriceSource[], store: string, entries: Record<string, SheetEntry>, today: string, newId: (foodId: string) => string = (id) => `u${Date.now()}-${id}`): SheetResult {
  const label = store.trim().slice(0, 40);
  const errors: Record<string, string> = {};
  const parsed = new Map<string, { amount: number; unitLabel: string } | null>();
  for (const [foodId, e] of Object.entries(entries)) {
    if (!e.text.trim()) {
      parsed.set(foodId, null);
      continue;
    }
    const v = parsePrice(e.text);
    if (v === null) errors[foodId] = "Enter dollars and cents, like 3.49.";
    else if (v < 0.01 || v > MAX_PRICE) errors[foodId] = "Enter a price between $0.01 and $1,000.";
    else parsed.set(foodId, { amount: Math.round(v * 100) / 100, unitLabel: e.unitLabel });
  }
  if (Object.keys(errors).length) return { prices, added: 0, updated: 0, removed: 0, errors };

  let next = [...prices];
  let added = 0;
  let updated = 0;
  let removed = 0;
  for (const [foodId, p] of parsed) {
    const saved = priceAtStore(next, foodId, label);
    if (!p) {
      if (saved) {
        next = next.filter((u) => u.id !== saved.id);
        removed++;
      }
    } else if (!saved) {
      next.push({ id: newId(foodId), foodId, storeLabel: label, amount: p.amount, unitLabel: p.unitLabel, source: "user", observedDate: today, available: true });
      added++;
    } else if (saved.amount !== p.amount || saved.unitLabel !== p.unitLabel) {
      next = next.map((u) => (u.id === saved.id ? { ...u, amount: p.amount, unitLabel: p.unitLabel, observedDate: today, available: true } : u));
      updated++;
    }
  }
  return { prices: next, added, updated, removed, errors };
}

/** Store names already used, most recently priced first. */
export function knownStores(prices: UserPriceSource[]): string[] {
  const seen = new Map<string, string>();
  for (const u of [...prices].sort((a, b) => b.observedDate.localeCompare(a.observedDate))) {
    const key = u.storeLabel.trim().toLowerCase();
    if (key && !seen.has(key)) seen.set(key, u.storeLabel.trim());
  }
  return [...seen.values()];
}
