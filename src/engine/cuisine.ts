/**
 * Cuisines in the optimizer (SPEC §5.14; docs/research/cuisine-preferences.md §5.3). Decides, before a solve, what the
 * dish layer adds to the model: which foods count as familiar, and how much sodium the pantry kit reserves. Everything here is empty for "Anything" (`cuisines: []`), so those
 * profiles get exactly the model they had before the dish layer.
 */
import type { DishesFile, Food, NutrientId } from "../data/schema";
import { cuisineStaples, eligibleDishes, pantrySodiumReserve, type PantryReserve } from "./dishes";
import type { Profile, Targets } from "./types";

/** The dish data a solve needs: dishes and pantry items, and the portion references when the data has them (AppData.dishes fits). */
export type PlanDishes = Pick<DishesFile, "dishes" | "pantry"> & Partial<Pick<DishesFile, "portions">>;

/**
 * The bonus, in dollars a week, per food that the picked cuisines' everyday dishes use (the form-preference scale,
 * SPEC §5.12). A tiebreak toward familiar foods inside the cost band. Kirby builds a grocery list, not a menu: it never
 * counts, completes or rewards dishes, and there is no strength setting (`Profile.cuisineLean` is kept for old saves
 * and ignored).
 */
export const FAMILIAR_FOOD_WEIGHT = 0.25;

/**
 * A cuisine's signature foods weigh more (SPEC §5.14): the bonus is FAMILIAR_FOOD_WEIGHT per everyday dish that uses
 * the food, up to this many dishes. Tomatoes and olive oil, used across Italian cooking, pull harder than a food one
 * dish uses, so an Italian week has the foods that make it Italian when they cost little more.
 */
export const SIGNATURE_DISHES_MAX = 4;

/** Staples of the selected cuisines added to the matrix's adapted set, per cuisine (SPEC §5.8 step 1), and in all. */
export const STAPLES_PER_CUISINE = 10;
export const MAX_STAPLES = 24;

export interface CuisineModel {
  /** Foods in any role (required or optional) of the picked cuisines' eligible dishes. */
  familiarFoods: Set<string>;
  /** The familiar-food bonus per food, dollars a week: FAMILIAR_FOOD_WEIGHT × dishes using it, up to SIGNATURE_DISHES_MAX. */
  familiarWeight: Map<string, number>;
  /** Pantry sodium reserved inside the sodium limit, when the picked cuisines' dishes use salty seasonings. */
  reserve: PantryReserve | null;
}

/**
 * The cuisine part of the model, or null for "Anything" or without dish data. The reserve is estimated from the
 * eligible dishes (the saltiest six, `pantrySodiumReserve`), not from the plan's matched dishes, so it is known before
 * the solve and the same for the quick result and the refined one.
 */
export function cuisineModel(profile: Profile, foods: Food[], t: Targets, data: PlanDishes | undefined): CuisineModel | null {
  const cuisines = profile.cuisines ?? [];
  if (!cuisines.length || !data) return null;
  const eligible = selectedDishes(profile, foods, data);
  const familiarFoods = foodsIn(eligible);
  const familiarWeight = new Map<string, number>();
  for (const e of eligible) for (const id of foodsIn([e])) familiarWeight.set(id, Math.min(SIGNATURE_DISHES_MAX * FAMILIAR_FOOD_WEIGHT, (familiarWeight.get(id) ?? 0) + FAMILIAR_FOOD_WEIGHT));
  const sodium = t.nutrients.find((n) => n.nutrient === ("sodium_mg" satisfies NutrientId));
  let reserve: PantryReserve | null = null;
  if (sodium?.max !== undefined && !sodium.supplementOverUl && eligible.length) {
    // Exactly the UI's inputs (`pantryReserveFor` in src/app/dishes.ts): every eligible dish of the picked cuisines,
    // default servings, the target's sodium max, so the reserved and displayed figures agree.
    const r = pantrySodiumReserve(eligible, data.pantry, profile, { sodiumMaxMgPerDay: sodium.max });
    if (r.sodiumMgPerWeek > 0) reserve = r;
  }
  return { familiarFoods, familiarWeight, reserve };
}

const selectedDishes = (profile: Profile, foods: Food[], data: PlanDishes) =>
  eligibleDishes(data.dishes, profile, foods, { pantry: data.pantry }).filter((e) => e.selected && e.dish.kind === "dish");
const foodsIn = (eligible: ReturnType<typeof selectedDishes>) => {
  const out = new Set<string>();
  for (const e of eligible) for (const r of e.roles) for (const s of r.slots) for (const id of s) out.add(id);
  return out;
};

/**
 * Foods the picked cuisines' everyday dishes use (the familiar-food set of `cuisineModel`), with how many of those
 * dishes use each; empty for "Anything".
 */
export function familiarFoodCounts(profile: Profile, foods: Food[], data: PlanDishes | undefined): Map<string, number> {
  const out = new Map<string, number>();
  if (!(profile.cuisines ?? []).length || !data) return out;
  for (const e of selectedDishes(profile, foods, data)) for (const id of foodsIn([e])) out.set(id, (out.get(id) ?? 0) + 1);
  return out;
}

/** Matrix step 1 (SPEC §5.8): staples of the selected cuisines (hidden dishes left out); the caller filters by allowed foods. */
export function stapleIds(profile: Profile, data: PlanDishes | undefined): string[] {
  const cuisines = profile.cuisines ?? [];
  if (!cuisines.length || !data) return [];
  const hidden = new Set(profile.hiddenDishIds ?? []);
  return cuisineStaples(cuisines, data.dishes.filter((d) => !hidden.has(d.id)), Math.min(MAX_STAPLES, STAPLES_PER_CUISINE * cuisines.length));
}
