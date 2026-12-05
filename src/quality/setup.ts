/**
 * Shared setup for the food-quality suite (src/quality/*.test.ts): the shipped data files, the reference profiles
 * (the six of SPEC §5.17's table), and a solve that works the way the existing real-data tests do (template, targets,
 * dishes, reproducible work limit). Each test file solves only the weeks it needs, in beforeAll, and reuses them.
 *
 * The suite asserts what a reasonable cook or dietitian would expect of Kirby's baskets and suggestions, with ranges
 * grounded in common serving sizes, not snapshots. Rules that the current build fails are recorded in
 * docs/research/quality-findings.md instead of being tuned until they pass.
 */
import { readFileSync } from "node:fs";
import { DishesFileZ, FoodsFileZ, ReferenceFileZ, type Food } from "../data/schema";
import { plan } from "../engine/optimize";
import { computeTargets, defaultProfile } from "../engine/targets";
import { templateFor } from "../engine/templates";
import type { Blueprint, Profile, Targets } from "../engine/types";
import { compilePairings, PairingsFileZ } from "../app/pairings";

export const foodList = FoodsFileZ.parse(JSON.parse(readFileSync("public/data/foods.v1.json", "utf8"))).foods;
export const foods: ReadonlyMap<string, Food> = new Map(foodList.map((f) => [f.id, f]));
export const food = (id: string): Food => {
  const f = foods.get(id);
  if (!f) throw new Error(`unknown food ${id}`);
  return f;
};
export const ref = ReferenceFileZ.parse(JSON.parse(readFileSync("public/data/reference.v1.json", "utf8")));
export const dishes = DishesFileZ.parse(JSON.parse(readFileSync("public/data/dishes.v1.json", "utf8")));
export const pairingsFile = PairingsFileZ.parse(JSON.parse(readFileSync("public/data/pairings.v1.json", "utf8")));
export const pairings = compilePairings(pairingsFile);

/** The reference profiles of SPEC §5.17 ("Measured"), at the default $60 weekly budget. */
export const PROFILES = {
  "man 30": defaultProfile({ ageYears: 30, sex: "male", weightKg: 80, heightCm: 178, activity: "moderate" }),
  "woman 30": defaultProfile({ ageYears: 30 }),
  "woman 68": defaultProfile({ ageYears: 68, weightKg: 65, heightCm: 160 }),
  "vegetarian man 40": defaultProfile({ ageYears: 40, sex: "male", weightKg: 75, heightCm: 178, activity: "moderate", eatingPattern: "vegetarian" }),
  "vegan woman 26": defaultProfile({ ageYears: 26, weightKg: 60, heightCm: 163, eatingPattern: "vegan" }),
  "man 30, Italian": defaultProfile({ ageYears: 30, sex: "male", weightKg: 80, heightCm: 178, activity: "moderate", cuisines: ["italian"] }),
} satisfies Record<string, Profile>;
export type ProfileName = keyof typeof PROFILES;

export interface Week {
  name: ProfileName;
  profile: Profile;
  targets: Targets;
  bp: Blueprint;
}

/** Solve a week as the existing real-data tests do: reproducible (node-capped), with the template and dish data. */
export async function solveWeek(name: ProfileName): Promise<Week> {
  const profile = PROFILES[name];
  const targets = computeTargets(profile, ref.dri);
  const template = templateFor(ref.patterns, { eatingPattern: profile.eatingPattern, kcal: targets.kcalBasket, carbShare: profile.macro.carbShareOfRemainder });
  const bp = await plan({ profile, foods: foodList, dri: ref.dri, template, targets, dishes, workLimit: { nodes: 2, backstopSec: 60 } });
  return { name, profile, targets, bp };
}

/** A plan solve takes 30–45 s; two per file stay well inside this. */
export const SOLVE_TIMEOUT = 300_000;

// ------------------------------------------------------------------ food facts

/** USDA food-pattern equivalents in `grams` of a food (cup-eq, oz-eq or g, as the food's `equiv` is per 100 g). */
export function equivOf(f: Food, grams: number, groups: readonly string[]): number {
  return groups.reduce((s, g) => s + ((f.equiv as Record<string, number | undefined>)[g] ?? 0), 0) * grams / 100;
}

/** A food that carries real protein (the same cut Build a meal uses for its protein role, ≥ 10 g per 100 g). */
export const proteinRich = (f: Food) => f.per100g.protein_g >= 10;

/** Animal foods, for the vegan and vegetarian checks: by allergen and by eating-pattern tag. */
export const isMeatOrFish = (f: Food) => !f.tags.patternOk.includes("vegetarian");
export const isAnimal = (f: Food) => !f.tags.patternOk.includes("vegan");

/**
 * What 90% of US adults who eat a food eat of it in a whole day (NHANES 2017–2018 `usual.g90`, per 2,000 kcal), scaled
 * to the person's energy: SPEC §5.17's "usual high".
 */
export const usualDailyHigh = (f: Food, kcal: number) => (f.usual?.g90 ?? Infinity) * kcal / 2000;

/** One tablespoon of oil or butter, in grams (USDA: olive oil 13.5 g, butter 14.2 g). */
export const TBSP_FAT_G = 13.5;

export const DAY = "2026-12-01";
