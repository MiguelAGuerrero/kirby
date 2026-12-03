/**
 * Food know-how (SPEC §5.14): rules Kirby applies while building the list so the user doesn't need to know them.
 * Evidence, grades and measured costs: reports/Conventional food wisdom catalogue.md.
 * Kind 1 (target correctness) and kind 2 (risk limits) apply in both budget modes and are silent by default.
 */
import type { Food, NutrientId } from "../data/schema";
import type { Profile } from "./types";

/** Iron (kind 1): the minimum ramps from 1.8× the RDA with no meat, fish or poultry down to 1× at this many cooked
 *  grams a day. 1.8× is NASEM's vegetarian factor (mixed-diet 18% vs vegetarian 10% absorption); the 50 g point is a
 *  Kirby choice, since no source sets one (catalogue, "Decisions"). Fish counts; eggs and whey don't. */
export const IRON_RAMP = { maxFactor: 1.8, fullCreditCookedGPerDay: 50 } as const;

/** Zinc (kind 1): NASEM says vegetarians may need up to 50% more zinc (phytate); EFSA 2014 scales it by phytate. */
export const ZINC_PLANT_FACTOR = 1.5;

/** B12 at 51+ (kind 1): NASEM advises meeting the RDA "mainly" with fortified foods or supplements, because food-bound
 *  B12 absorption falls with age. Kirby reads "mainly" as at least half. */
export const B12_FORTIFIED_SHARE_51 = 0.5;

/** Folic acid (kind 1): CDC advises 400 µg a day of folic acid for anyone who could become pregnant. */
export const FOLIC_ACID_UG = 400;

/** Rice arsenic (kind 2): weekly inorganic-arsenic budget from rice, µg per person. 14 µg ≈ 135 g dry white rice
 *  (FDA mean 0.102 µg/g) or 90 g brown (0.156 µg/g), about Consumer Reports' 3 servings a week. EFSA 2024 puts a
 *  70 kg adult's reference point at ~29 µg/week from all foods. */
export const RICE_IAS_UG_PER_WEEK = 14;

/** Cooked meat, poultry and fish grams per gram as bought (1 oz-eq = 1 oz cooked, DGA), from the template equivalents. */
export function cookedMfpPerGram(f: Food): number {
  return (((f.equiv.meat_poultry ?? 0) + (f.equiv.seafood ?? 0)) * 28.35) / 100;
}

/** Share of a nutrient that counts toward a minimum (absorption relative to the reference food). */
export const absorbFactor = (f: Food, n: NutrientId): number => f.absorb?.[n] ?? 1;

/** Deli and other processed meats are left out unless the user likes or locks one (kind 2; IARC group 1). */
export function processedMeatAllowed(p: Profile, f: Food): boolean {
  return !f.tags.processedMeat || p.likedFoods.some((l) => l.foodId === f.id);
}
