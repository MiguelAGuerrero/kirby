/**
 * Cuisine lean for the optimizer (SPEC §5.14; docs/research/cuisine-preferences.md §5.3, §8.2). Decides, before a
 * solve, what the dish layer adds to the model: which dishes may be completed, which foods get the food-level lean,
 * and how much sodium the pantry kit reserves. Everything here is empty for "Anything" (`cuisines: []`), so those
 * profiles get exactly the model they had before the dish layer.
 */
import type { DishesFile, Food, NutrientId } from "../data/schema";
import { cuisineStaples, eligibleDishes, pantrySodiumReserve, type CuisineLean, type EligibleDish, type PantryReserve } from "./dishes";
import type { Profile, Targets } from "./types";

/** The dish data a solve needs: dishes and pantry items, and the portion references when the data has them (AppData.dishes fits). */
export type PlanDishes = Pick<DishesFile, "dishes" | "pantry"> & Partial<Pick<DishesFile, "portions">>;

/**
 * Rewards in the "dishes" stage, light < moderate < strong, in dollars a week: the stage minimizes the week's cost minus
 * these rewards, inside the cost band the earlier stages locked, so each stop says how much of that band a dish may use.
 * - food: every stop, per food used in a selected cuisine's dishes, at the form-preference scale (SPEC §5.12: 0.25).
 * - dish: per complete dish, Moderately and Strongly.
 * - Strongly also wants at least `minDishes` complete dishes (elastic), worth a further `minWeight` each.
 * Only the rewards are locked after the stage, so later stages (template, preferences) keep the band's money to use.
 */
export const LEAN_WEIGHTS: Record<CuisineLean, { food: number; dish: number; minDishes: number; minWeight: number }> = {
  light: { food: 0.25, dish: 0, minDishes: 0, minWeight: 0 },
  moderate: { food: 0.25, dish: 3, minDishes: 0, minWeight: 0 },
  strong: { food: 0.25, dish: 6, minDishes: 2, minWeight: 6 },
};

/** Dishes given a completion binary, at most (fewest required ingredients first): keeps the MIP small whatever the data grows to. */
export const MAX_DISH_BINARIES = 40;
/** Staples of the selected cuisines added to the matrix's adapted set, per cuisine (SPEC §5.8 step 1), and in all. */
export const STAPLES_PER_CUISINE = 10;
export const MAX_STAPLES = 24;

export interface CuisineModel {
  lean: CuisineLean;
  weights: (typeof LEAN_WEIGHTS)[CuisineLean];
  /** Eligible complete-able dishes of the selected cuisines (kind "dish", not hidden, pattern and allergens fit). */
  dishes: EligibleDish[];
  /** Foods in any role (required or optional) of those dishes: the food-level lean. */
  leanFoods: Set<string>;
  /** Pantry sodium reserved inside the sodium limit, when the selected cuisines' dishes use salty seasonings. */
  reserve: PantryReserve | null;
}

/**
 * The light completion term measured for "Anything" (SPEC §5.14 "Portions", scripts/portion-eval.ts): a small reward
 * per complete dish over every cuisine, no food lean and no sodium reserve. Off by default: it kept every target with a
 * median cost change of +$0.20 a week, but added 0.5–1.3 s to interactive solves (7.0 s for an allergy-heavy profile,
 * over the ~6 s limit) and moved one profile by +$1.92. Kept behind `PlanRequest.anythingCompletion` for the measurement.
 */
export const ANYTHING_COMPLETION = { food: 0, dish: 0.5, minDishes: 0, minWeight: 0 } as const;

/**
 * The cuisine part of the model, or null for "Anything" or without dish data. The reserve is estimated from the
 * eligible dishes (the saltiest six, `pantrySodiumReserve`), not from the plan's matched dishes, so it is known before
 * the solve and the same for the quick result and the refined one.
 */
export function cuisineModel(profile: Profile, foods: Food[], t: Targets, data: PlanDishes | undefined, opts: { anythingCompletion?: boolean } = {}): CuisineModel | null {
  const cuisines = profile.cuisines ?? [];
  if (!data) return null;
  if (!cuisines.length) {
    if (!opts.anythingCompletion) return null;
    const all = eligibleDishes(data.dishes, profile, foods, { pantry: data.pantry, allCuisines: true }).filter((e) => e.dish.kind === "dish");
    const required = (e: EligibleDish) => e.roles.filter((r) => !r.optional).reduce((a, r) => a + r.slots.length, 0);
    const dishes = [...all].sort((a, b) => required(a) - required(b) || a.index - b.index).slice(0, MAX_DISH_BINARIES).sort((a, b) => a.index - b.index);
    return { lean: "light", weights: { ...ANYTHING_COMPLETION }, dishes, leanFoods: new Set(), reserve: null };
  }
  const lean = profile.cuisineLean ?? "moderate";
  const required = (e: EligibleDish) => e.roles.filter((r) => !r.optional).reduce((a, r) => a + r.slots.length, 0);
  const eligible = eligibleDishes(data.dishes, profile, foods, { pantry: data.pantry }).filter((e) => e.selected && e.dish.kind === "dish");
  const dishes = [...eligible]
    .sort((a, b) => required(a) - required(b) || a.index - b.index)
    .slice(0, MAX_DISH_BINARIES)
    .sort((a, b) => a.index - b.index);
  const leanFoods = new Set<string>();
  for (const e of dishes) for (const r of e.roles) for (const s of r.slots) for (const id of s) leanFoods.add(id);
  const sodium = t.nutrients.find((n) => n.nutrient === ("sodium_mg" satisfies NutrientId));
  let reserve: PantryReserve | null = null;
  if (sodium?.max !== undefined && !sodium.supplementOverUl && eligible.length) {
    // Exactly the UI's inputs (`pantryReserveFor` in src/app/dishes.ts): every eligible dish of the picked cuisines,
    // default servings, the target's sodium max, so the reserved and displayed figures agree.
    const r = pantrySodiumReserve(eligible, data.pantry, profile, { sodiumMaxMgPerDay: sodium.max });
    if (r.sodiumMgPerWeek > 0) reserve = r;
  }
  return { lean, weights: LEAN_WEIGHTS[lean], dishes, leanFoods, reserve };
}

/** Matrix step 1 (SPEC §5.8): staples of the selected cuisines (hidden dishes left out); the caller filters by allowed foods. */
export function stapleIds(profile: Profile, data: PlanDishes | undefined): string[] {
  const cuisines = profile.cuisines ?? [];
  if (!cuisines.length || !data) return [];
  const hidden = new Set(profile.hiddenDishIds ?? []);
  return cuisineStaples(cuisines, data.dishes.filter((d) => !hidden.has(d.id)), Math.min(MAX_STAPLES, STAPLES_PER_CUISINE * cuisines.length));
}
