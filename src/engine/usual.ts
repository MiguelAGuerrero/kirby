/**
 * Usual foods and amounts (SPEC §5.17). Kirby answers "can I meet my targets on my budget?" with a grocery list; this
 * keeps that list close to what people actually buy and eat, so the person tweaks a few items instead of replacing
 * unfamiliar ones. Soft throughout: nothing here can cost a nutrient target, and it only trades inside the cost band.
 *
 *  - Which foods: a charge, in dollars a week, for each food few US adults eat (NHANES 2017-2018, `Food.usual.reach`).
 *    For foods the survey barely sees, traditional dishes decide: used by a few everyday dishes (tempeh, quinoa,
 *    collards) is uncommon rather than rare. Foods the picked cuisines use are free and earn the familiar-food bonus
 *    (SPEC §5.14).
 *  - How much: a charge for each food's amount above what people usually eat (the survey's 90th percentile per
 *    2,000 kcal, scaled to the basket's energy), so targets are met by more familiar foods in ordinary amounts rather than
 *    a lot of one.
 */
import type { DishesFile, Food } from "../data/schema";
import type { Targets } from "./types";

/** Reach (share of adults eating a food on one of two days) at or above which a food is everyday: no charge. */
export const EVERYDAY_REACH = 0.1;
/** Reach at or above which a food is common. */
export const COMMON_REACH = 0.03;
/** Below this reach the survey barely sees a food (tempeh, chia, bulgur): traditional dishes decide instead. */
export const RARE_REACH = 0.005;
/**
 * Dollars a week per food, by tier: spend up to this much of the cost band to use a more familiar food instead.
 * Soft: a food that saves more than its charge, or that a nutrient target needs, still goes in.
 */
export const USUAL_CHARGE = { everyday: 0, common: 0.5, uncommon: 1.5, rare: 3 } as const;
/** Traditional dishes (any cuisine) that must use a food the survey barely sees for it to count as uncommon, not rare. */
export const DISH_VOUCH = 2;
/** Dollars a week for an amount one full "usual high" (g90) above the usual high. */
export const OVER_USUAL_PER_G90 = 4;

export type UsualTier = keyof typeof USUAL_CHARGE;

/** How many everyday dishes (not sides or snacks) use each food, across every cuisine. */
export function dishUseCounts(dishes: Pick<DishesFile, "dishes"> | undefined): Map<string, number> {
  const n = new Map<string, number>();
  for (const d of dishes?.dishes ?? []) {
    if (d.kind !== "dish") continue;
    const ids = new Set(d.roles.flatMap((r) => r.slots.flat()));
    for (const id of ids) n.set(id, (n.get(id) ?? 0) + 1);
  }
  return n;
}

/** Everyday, common, uncommon or rare (SPEC §5.17). Without survey data a food counts as common. */
export function usualTier(f: Food, dishUses: ReadonlyMap<string, number>): UsualTier {
  const reach = f.usual?.reach;
  if (reach === undefined) return "common";
  if (reach >= EVERYDAY_REACH) return "everyday";
  if (reach >= COMMON_REACH) return "common";
  if (reach >= RARE_REACH || (dishUses.get(f.id) ?? 0) >= DISH_VOUCH) return "uncommon";
  return "rare";
}

/** The usual high amount, edible grams a day, for a basket supplying `kcal` a day. */
export function usualHighG(f: Food, kcal: number): number | null {
  return f.usual ? (f.usual.g90 * kcal) / 2000 : null;
}

export interface UsualModel {
  /** Dollars a week charged when a food is used (0 for everyday foods and for foods the picked cuisines use). */
  charge: Map<string, number>;
  /** Usual high, edible grams a day, per food. */
  highG: Map<string, number>;
}

export function usualModel(foods: Food[], t: Pick<Targets, "kcalBasket">, dishes: Pick<DishesFile, "dishes"> | undefined, familiar?: ReadonlySet<string>): UsualModel {
  const uses = dishUseCounts(dishes);
  const charge = new Map<string, number>();
  const highG = new Map<string, number>();
  for (const f of foods) {
    // No survey data (test fixtures, a food added before the survey script is re-run): nothing to go on, no charge.
    const c = familiar?.has(f.id) || !f.usual ? 0 : USUAL_CHARGE[usualTier(f, uses)];
    if (c > 0) charge.set(f.id, c);
    const h = usualHighG(f, t.kcalBasket);
    if (h !== null) highG.set(f.id, h);
  }
  return { charge, highG };
}

/**
 * The candidate pools a solve tries in turn (SPEC §5.17): the curated set first (everyday and common foods, foods the
 * picked cuisines use, and `keep`: liked foods and the quick result's foods), then uncommon foods added, then every
 * allowed food. The solve widens only when a pool can't meet every target within the budget. Pools that add nothing
 * are skipped; the last entry is always null (no restriction).
 */
export function curatedPools(allowed: Food[], dishes: Pick<DishesFile, "dishes"> | undefined, familiar: ReadonlySet<string> = new Set(), keep: Iterable<string> = []): Array<Set<string> | null> {
  const uses = dishUseCounts(dishes);
  const base = new Set(keep);
  for (const id of familiar) base.add(id);
  const a = new Set(base), b = new Set(base);
  for (const f of allowed) {
    const tier = usualTier(f, uses);
    if (tier === "everyday" || tier === "common") a.add(f.id);
    if (tier !== "rare") b.add(f.id);
  }
  const ids = allowed.map((f) => f.id);
  const size = (s: Set<string>) => ids.filter((id) => s.has(id)).length;
  const out: Array<Set<string> | null> = [];
  if (size(a) < ids.length) out.push(a);
  if (size(b) < ids.length && size(b) > size(a)) out.push(b);
  out.push(null);
  return out;
}

export type MealSlot = "breakfast" | "meals" | "snacks";

/**
 * What the list will start from (SPEC §5.17): the person's allowed foods that the picked cuisines use (those used by
 * the most of their dishes first), then everyday foods, most eaten first, grouped by where people eat them. A preview
 * of the pool, not the plan: the solve picks amounts, and price and nutrition decide what makes it in.
 * `familiar`: food id → number of the picked cuisines' dishes using it (`familiarFoodCounts`).
 */
export function usualPreview(allowed: Food[], dishes: Pick<DishesFile, "dishes"> | undefined, familiar: ReadonlyMap<string, number> = new Map(), perSlot = 6): Record<MealSlot, Food[]> {
  const uses = dishUseCounts(dishes);
  const rank = (f: Food) => (familiar.has(f.id) ? 1000 * familiar.get(f.id)! : 0) + (f.usual?.reach ?? 0);
  // Seasoning-like foods (salt, oil, butter, garlic) are on nearly every list and say little about it.
  const pool = allowed
    .filter((f) => f.group !== "fat-oil" && f.group !== "other" && f.id !== "garlic")
    .filter((f) => familiar.has(f.id) || ["everyday", "common"].includes(usualTier(f, uses)))
    .sort((a, b) => rank(b) - rank(a) || a.id.localeCompare(b.id));
  const out: Record<MealSlot, Food[]> = { breakfast: [], meals: [], snacks: [] };
  for (const f of pool) {
    const m = f.usual?.meals;
    const slot: MealSlot = !m ? "meals" : m.breakfast >= Math.max(m.lunch + m.dinner, m.snack) ? "breakfast" : m.snack > m.lunch + m.dinner ? "snacks" : "meals";
    if (out[slot].length < perSlot) out[slot].push(f);
  }
  return out;
}
