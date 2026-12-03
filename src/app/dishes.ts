/**
 * View helpers for the dish screens (SPEC §2.4, §5.14): what the Week card, the dishes sheet, Food detail, Kitchen and
 * the List's pantry kit show. Pure functions over `src/engine/dishes.ts`; no React, no store. Every helper returns
 * nothing when the dish data failed to load (`AppData.dishes = null`), so the features simply don't appear.
 */
import type { DishesFile, Food } from "../data/schema";
import { eligibleDishes, foodToDishes, matchDishes, MAX_DISHES_SHOWN, pantryKit, pantrySodiumReserve, type DishMatches, type MatchedDish, type NearMiss, type PantryKit, type PantryReserve } from "../engine/dishes";
import type { Profile } from "../engine/types";
import { money, shortName } from "./format";

/** How many "one food away" groups the dishes sheet lists. */
export const MAX_NEAR_MISS_GROUPS = 3;

export interface DishInputs {
  dishes: DishesFile | null;
  foods: Food[];
  profile: Profile;
  /** Plan items: food id and edible grams per day. */
  items: ReadonlyArray<{ foodId: string; gramsPerDay: number }>;
  prices?: ReadonlyMap<string, { perGram: number }>;
}

/** The week's dish matches, or null without dish data. */
export function weekDishes({ dishes, foods, profile, items, prices }: DishInputs): DishMatches | null {
  if (!dishes || !dishes.dishes.length) return null;
  return matchDishes(items, dishes.dishes, { profile, foods, pantry: dishes.pantry, ...(prices ? { prices } : {}) });
}

/** "Chili, dal and 3 more" style summary for the Week card (first `n` names). */
export function dishNamesSummary(names: readonly string[], n = 3): string {
  if (!names.length) return "";
  const head = names.slice(0, n);
  const rest = names.length - head.length;
  if (rest > 0) return `${head.join(", ")} and ${rest} more`;
  if (head.length === 1) return head[0]!;
  return `${head.slice(0, -1).join(", ")} and ${head[head.length - 1]}`;
}

export interface NearMissGroup {
  foodId: string;
  /** Dollars per week for the role minimum (top-up only when the food is already in the basket below it). */
  costPerWeek: number;
  /** Display names of the dishes this one food would complete. */
  dishes: string[];
  dishIds: string[];
}

/**
 * Near misses grouped by the cheapest food that completes them: "Add onions (~$0.40) to also make: chili, dal".
 * Groups that unlock more dishes come first, then the cheaper ones. Foods the user banned never appear (they aren't
 * allowed foods, so `matchDishes` never offers them).
 */
export function nearMissGroups(nearMisses: readonly NearMiss[], max = MAX_NEAR_MISS_GROUPS): NearMissGroup[] {
  const byFood = new Map<string, NearMissGroup>();
  for (const m of nearMisses) {
    const g = byFood.get(m.fillWith.foodId) ?? { foodId: m.fillWith.foodId, costPerWeek: m.fillWith.costPerWeek, dishes: [], dishIds: [] };
    if (!g.dishIds.includes(m.id)) {
      g.dishIds.push(m.id);
      g.dishes.push(m.displayName);
    }
    byFood.set(m.fillWith.foodId, g);
  }
  return [...byFood.values()].sort((a, b) => b.dishes.length - a.dishes.length || a.costPerWeek - b.costPerWeek || a.foodId.localeCompare(b.foodId)).slice(0, max);
}

/** "~$0.40/week", or "no extra cost" when the food is already bought in a big enough package. */
export function addCostLabel(costPerWeek: number): string {
  return costPerWeek < 0.005 ? "no extra cost" : `~${money(costPerWeek)}/week`;
}

/** A role name for display: "aromatics" → "Aromatics", "main-veg" → "Main veg". */
export function roleLabel(role: string): string {
  const s = role.replace(/[-_]/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Each role of a matched dish with the basket foods filling it (short names), required roles first. */
export function dishRoleLines(m: MatchedDish, foodName: (id: string) => string): Array<{ role: string; foods: string[]; optional: boolean }> {
  return m.roles
    .filter((r) => r.filled || r.filledBy.length > 0)
    .map((r) => ({ role: roleLabel(r.role), foods: [...new Set(r.filledBy.map(foodName))], optional: r.optional }))
    .sort((a, b) => Number(a.optional) - Number(b.optional));
}

/** Pantry items a dish uses, by display name, with owned ones flagged. Optional items are left out. */
export function dishPantryLines(m: MatchedDish, pantryName: (id: string) => string): Array<{ id: string; name: string; owned: boolean }> {
  return m.pantry.filter((p) => !p.optional).map((p) => ({ id: p.id, name: pantryName(p.id), owned: p.owned }));
}

/** Display name of a pantry item for this profile (vegetable bouillon for vegetarians). */
export function pantryNameFor(dishes: DishesFile | null, profile: Pick<Profile, "eatingPattern">): (id: string) => string {
  const byId = new Map((dishes?.pantry ?? []).map((p) => [p.id, p]));
  return (id) => {
    const p = byId.get(id);
    if (!p) return id.replace(/-/g, " ");
    // "Rice vinegar, unseasoned" → "Rice vinegar"; "Soy sauce (reduced-sodium preferred)" → "Soy sauce".
    return (p.nameByPattern?.[profile.eatingPattern] ?? p.name).replace(/\s*\(.*\)\s*$/, "").split(",")[0]!.trim();
  };
}

/**
 * Dishes a food goes into, for Food detail ("Goes into") and Kitchen ("use in"). Dishes the week can already make come
 * first, then other dishes where the food is in a required role; optional-only uses and sides last. At most `max`.
 */
export function dishesForFood(foodId: string, inputs: Pick<DishInputs, "dishes" | "foods" | "profile">, matches: DishMatches | null, max = 4): string[] {
  const { dishes, foods, profile } = inputs;
  if (!dishes || !dishes.dishes.length) return [];
  const list = foodToDishes(foodId, dishes.dishes, { profile, foods, pantry: dishes.pantry });
  const complete = new Map((matches ? [...matches.complete, ...matches.sides] : []).map((m) => [m.id, m.displayName]));
  const ranked = list
    .map((x, i) => ({ id: x.dish.dish.id, name: complete.get(x.dish.dish.id) ?? x.displayName, inWeek: complete.has(x.dish.dish.id), weak: x.optionalOnly || x.dish.dish.kind !== "dish", i }))
    .sort((a, b) => Number(b.inWeek) - Number(a.inWeek) || Number(a.weak) - Number(b.weak) || a.i - b.i);
  const out: string[] = [];
  for (const r of ranked) if (!out.includes(r.name) && out.length < max) out.push(r.name);
  return out;
}

/** The pantry kit for this profile, or null without dish data. */
export function kitFor(dishes: DishesFile | null, profile: Profile): PantryKit | null {
  if (!dishes || !dishes.pantry.length) return null;
  return pantryKit(profile, dishes);
}

/** "$12–$25" for a price range (a single amount when lo = hi). */
export function priceRange(r: { lo: number; hi: number }): string {
  const fmt = (v: number) => (Math.abs(v - Math.round(v)) < 0.005 ? `$${Math.round(v)}` : money(v));
  return Math.abs(r.hi - r.lo) < 0.005 ? fmt(r.lo) : `${fmt(r.lo)}–${fmt(r.hi)}`;
}

/** Plain-text block for the share/export of the shopping list: the kit's items not owned, under their own heading. */
export function kitShareText(kit: PantryKit | null): string {
  if (!kit) return "";
  const toBuy = kit.items.filter((i) => !i.owned);
  if (!toBuy.length) return "";
  return `PANTRY KIT (ONE-TIME, NOT IN THE WEEKLY TOTAL)\n${toBuy.map((i) => `- ${i.name} (${i.packageLabel})${i.optional ? " — optional" : ""}`).join("\n")}\nEstimated ${priceRange(kit.cost)} for the required items.`;
}

/**
 * The pantry sodium the plan reserves inside the sodium limit, for the Nutrients sheet. Mirrors the optimizer's rule:
 * only when cuisines are picked (`profile.cuisines` non-empty), over the picked cuisines' eligible dishes (sides and
 * snacks excluded), capped at half the limit. Null when nothing applies.
 */
export function pantryReserveFor(dishes: DishesFile | null, profile: Profile, foods: Food[], sodiumMaxMgPerDay?: number): PantryReserve | null {
  if (!dishes || !profile.cuisines?.length) return null;
  const eligible = eligibleDishes(dishes.dishes, profile, foods, { pantry: dishes.pantry }).filter((e) => e.dish.kind === "dish");
  if (!eligible.length) return null;
  const r = pantrySodiumReserve(eligible.map((e) => ({ id: e.dish.id, pantry: e.pantry })), dishes.pantry, profile, sodiumMaxMgPerDay ? { sodiumMaxMgPerDay } : {});
  return r.sodiumMgPerDay > 0 ? r : null;
}

/** Short food name for dish lines ("Onions", "Black beans"). */
export const foodShortName = (foods: ReadonlyMap<string, Food>) => (id: string) => {
  const f = foods.get(id);
  return f ? shortName(f.name) : id.replace(/-/g, " ");
};

export { MAX_DISHES_SHOWN };
