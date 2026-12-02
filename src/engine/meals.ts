/**
 * Meal coverage: a basket you can cook from. The person says which meals the basket covers (breakfast, brunch,
 * lunch, dinner, snacks). Each meal needs its building blocks most days of the week: a breakfast base (oats,
 * cereal, bread or yogurt), and for lunch and dinner a starch, a protein and a vegetable. Not a meal plan: Kirby
 * still never says what to cook when, it only makes sure the list holds what those meals are made of.
 *
 * Roles and portions come from data/food-kitchen.yaml (Food.kitchen). Foods without kitchen data (test fixtures)
 * have no roles, so no meal rows are built for them.
 */
import type { Food, MealRole } from "../data/schema";
import type { MealSlot, Profile } from "./types";

export const MEAL_SLOTS: MealSlot[] = ["breakfast", "brunch", "lunch", "dinner", "snacks"];
export const MEAL_LABEL: Record<MealSlot, string> = { breakfast: "Breakfast", brunch: "Brunch", lunch: "Lunch", dinner: "Dinner", snacks: "Snacks" };
/** Most people: three meals and a snack. */
export const DEFAULT_MEALS: MealSlot[] = ["breakfast", "lunch", "dinner", "snacks"];
/** Meals covered on this many days a week; the rest are eaten out, skipped or made from leftovers. */
export const MEAL_DAYS_PER_WEEK = 5;
/** Shortfall weight per missing portion a day, in the feasibility stage (energy is 100 per basket-day of kcal). */
export const MEAL_WEIGHT = 10;

export const mealsOf = (p: Profile): MealSlot[] => p.meals ?? DEFAULT_MEALS;

export interface MealNeed {
  /** Row name and the reason shown when it can't be met. */
  id: "breakfast" | "starch" | "main" | "veg" | "snack";
  role: MealRole;
  /** Portions a week the basket should hold. */
  perWeek: number;
  /** Different foods it should come from, so the week isn't one starch or one protein. */
  minFoods: number;
  label: string;
}

/** Lunch and dinner each count as a main meal; brunch stands in for breakfast. */
export function mainMealsOf(meals: MealSlot[]): number {
  return (meals.includes("lunch") ? 1 : 0) + (meals.includes("dinner") ? 1 : 0);
}

export function mealNeeds(p: Profile): MealNeed[] {
  const meals = mealsOf(p);
  const d = MEAL_DAYS_PER_WEEK;
  const main = mainMealsOf(meals);
  const out: MealNeed[] = [];
  if (meals.includes("breakfast") || meals.includes("brunch")) out.push({ id: "breakfast", role: "breakfast", perWeek: d, minFoods: 1, label: "a breakfast base (oats, cereal, bread or yogurt)" });
  if (main > 0) {
    out.push({ id: "starch", role: "starch", perWeek: d * main, minFoods: main, label: "a starch for lunch and dinner (rice, pasta, potatoes, bread)" });
    out.push({ id: "main", role: "main", perWeek: d * main, minFoods: 2, label: "a protein for lunch and dinner" });
    out.push({ id: "veg", role: "veg", perWeek: d * main, minFoods: 2, label: "a vegetable for lunch and dinner" });
  }
  if (meals.includes("snacks")) out.push({ id: "snack", role: "snack", perWeek: d, minFoods: 1, label: "snacks (fruit, nuts, yogurt)" });
  return out;
}

export const hasRole = (f: Food, r: MealRole) => f.kitchen?.roles.includes(r) ?? false;
export const portionOf = (f: Food) => f.kitchen?.portionG ?? f.caps.minServingG;

/**
 * Rows for the optimizer, on grams/day: Σ x_f / portion_f ≥ portions per day, and (integer solves) at least
 * minFoods different foods. Pairs of needs that share
 * foods (bread is breakfast and a starch; potatoes are a starch and a vegetable) also get a combined row, so one
 * loaf doesn't count twice. Needs no allowed food can meet are left out.
 */
export interface MealRow {
  name: string;
  foods: Array<{ food: Food; perPortion: number }>;
  perDay: number;
  /** Distinct foods (integer solves only); 0 for combined rows. */
  minFoods: number;
}

export function mealRows(p: Profile, foods: Food[], scale = 1): MealRow[] {
  const needs = mealNeeds(p).map((n) => ({ n, fs: foods.filter((f) => hasRole(f, n.role)) })).filter((x) => x.fs.length);
  const rows: MealRow[] = needs.map(({ n, fs }) => ({ name: `meal_${n.id}`, foods: fs.map((f) => ({ food: f, perPortion: 1 / portionOf(f) })), perDay: (n.perWeek * scale) / 7, minFoods: Math.min(n.minFoods, fs.length) }));
  for (let i = 0; i < needs.length; i++)
    for (let j = i + 1; j < needs.length; j++) {
      const a = needs[i]!, b = needs[j]!;
      if (!a.fs.some((f) => b.fs.includes(f))) continue;
      const union = [...new Set([...a.fs, ...b.fs])];
      rows.push({ name: `meal_${a.n.id}_${b.n.id}`, foods: union.map((f) => ({ food: f, perPortion: 1 / portionOf(f) })), perDay: ((a.n.perWeek + b.n.perWeek) * scale) / 7, minFoods: 0 });
    }
  return rows;
}

/** Portions a week of each need that a basket holds (grams/day by food id), for the report. */
export function mealCoverage(p: Profile, foods: Map<string, Food>, gramsPerDay: Map<string, number>): Array<MealNeed & { portions: number }> {
  return mealNeeds(p).map((n) => {
    let portions = 0;
    for (const [id, g] of gramsPerDay) {
      const f = foods.get(id);
      if (f && hasRole(f, n.role)) portions += (g * 7) / portionOf(f);
    }
    return { ...n, portions };
  });
}

/** "By meal" view sections, in list order. */
export type MealSection = "breakfast" | "meals" | "snacks" | "pantry";
export const SECTION_LABEL: Record<MealSection, string> = { breakfast: "Breakfast", meals: "Lunch & dinner", snacks: "Snacks", pantry: "Pantry & cooking" };
export const SECTION_ORDER: MealSection[] = ["breakfast", "meals", "snacks", "pantry"];

/** The section a food is listed under: its first role that fits a meal the person eats; pantry otherwise. */
export function sectionOf(f: Food, meals: MealSlot[]): MealSection {
  const breakfast = meals.includes("breakfast") || meals.includes("brunch");
  const main = mainMealsOf(meals) > 0;
  const snacks = meals.includes("snacks");
  for (const r of f.kitchen?.roles ?? []) {
    if ((r === "breakfast" || r === "breakfast-add") && breakfast) return "breakfast";
    if ((r === "starch" || r === "main" || r === "veg") && main) return "meals";
    if (r === "snack" && snacks) return "snacks";
    if (r === "pantry") return "pantry";
  }
  // No matching meal: main-meal foods still read best under "Lunch & dinner" (e.g. only breakfast and snacks chosen).
  return f.kitchen?.roles.some((r) => r === "starch" || r === "main" || r === "veg") ? "meals" : f.kitchen?.roles.includes("snack") ? "snacks" : "pantry";
}
