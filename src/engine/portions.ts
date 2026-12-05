/**
 * Real-world portions (SPEC §5.14 "Portions"; data/portions.yaml). Pure functions, no solver.
 *
 * A food's real-world portion is how much of it one serving of an everyday dish uses, as purchased on the food's own
 * basis (raw, dry, drained): the median of the role figures of the dishes it goes into (the picked cuisines' eligible
 * dishes first; every cuisine for Anything), else its own reference serving (RACC or estimate), else `minServingG`.
 *
 * Boundary (SPEC §1.2): the portion describes the FOOD ("a serving is about 70 g, as used in stir-fries and saag").
 * Kirby never splits a food between dishes, never counts servings per dish and never assigns days or meals.
 */
import type { Dish, DishesFile, Food, PortionSource } from "../data/schema";
import { dishDisplayName, eligibleDishes } from "./dishes";
import type { Profile } from "./types";

/** A role is filled by a food at this many servings a week (SPEC §5.3: one dish shown = 2 servings). */
export const ROLE_SERVINGS_PER_WEEK = 2;
/** Example dishes named for a portion, at most. */
export const MAX_PORTION_EXAMPLES = 3;

export interface FoodPortion {
  /** Grams per serving as purchased on the food's basis (unrounded median). */
  g: number;
  source: PortionSource;
  /** Up to 3 eligible dish names the figure was derived from (closest to the median, picked cuisines first). */
  from: string[];
  /** The reference behind the median figure (`DishesFile.portions.refs` id), when there is one. */
  ref?: string;
  /** Human label of that reference ("USDA FNDDS 2021–2023 recipe: …"). */
  refLabel?: string;
}

/** The dish data portions need: dishes (with role portions), pantry for eligibility, and the portion references. */
export type PortionData = Pick<DishesFile, "dishes"> & Partial<Pick<DishesFile, "pantry" | "portions">>;

/** Grams per serving of `foodId` in a role: the role's figure, else the food's `minServingG` (data without portions). */
export function rolePortionG(role: { portionG?: Record<string, number> | undefined }, foodId: string, food: Pick<Food, "caps"> | undefined): number {
  return role.portionG?.[foodId] ?? food?.caps.minServingG ?? 0;
}

/** Weekly grams at which a food fills a role: the role's `minGPerWeek`, else 2 servings of the role's portion. */
export function roleMinGPerWeek(role: { portionG?: Record<string, number> | undefined; minGPerWeek?: number | undefined }, foodId: string, food: Pick<Food, "caps"> | undefined, servings = ROLE_SERVINGS_PER_WEEK): number {
  return role.minGPerWeek ?? servings * rolePortionG(role, foodId, food);
}

/** Display rounding for a portion: whole grams under 20 g, 5 g steps under 200 g, 10 g above. */
export function roundPortionG(g: number): number {
  if (g < 20) return Math.max(1, Math.round(g));
  if (g < 200) return Math.round(g / 5) * 5;
  return Math.round(g / 10) * 10;
}

/** Portions in a weekly amount, to the nearest half (never below ½ for a food that's in the basket). */
export function portionsPerWeek(weeklyG: number, portionG: number): number {
  if (!(portionG > 0) || !(weeklyG > 0)) return 0;
  return Math.max(0.5, Math.round((weeklyG / portionG) * 2) / 2);
}

interface Entry { g: number; ref?: string; name: string; selected: boolean }

/**
 * Real-world portion of every food the profile allows (and every food a dish names), in one pass over the eligible
 * dishes. With cuisines picked, a food used by a picked cuisine's dish takes its figures from those dishes only.
 */
export function portionTable(profile: Profile, foods: Food[], data: PortionData | null | undefined): Map<string, FoodPortion> {
  const out = new Map<string, FoodPortion>();
  const refs = data?.portions?.refs ?? {};
  const entries = new Map<string, Entry[]>();
  if (data) {
    const eligible = eligibleDishes(data.dishes as Dish[], profile, foods, { ...(data.pantry ? { pantry: data.pantry } : {}), allCuisines: true });
    for (const e of eligible) {
      const name = dishDisplayName(e).name;
      for (const r of e.roles)
        for (const id of new Set(r.slots.flat())) {
          const g = r.portionG?.[id];
          if (!(g !== undefined && g > 0)) continue;
          entries.set(id, [...(entries.get(id) ?? []), { g, ...(r.portionRef?.[id] ? { ref: r.portionRef[id] } : {}), name, selected: e.selected }]);
        }
    }
  }
  const picked = (profile.cuisines ?? []).length > 0;
  for (const f of foods) {
    const all = entries.get(f.id) ?? [];
    const use = picked && all.some((e) => e.selected) ? all.filter((e) => e.selected) : all;
    if (use.length) {
      const sorted = [...use].sort((a, b) => a.g - b.g || a.name.localeCompare(b.name));
      // Upper median: with an even count, the larger middle figure (milk: a cup on its own beats ⅓ cup in a sauce).
      const med = sorted[Math.floor(sorted.length / 2)]!;
      const from: string[] = [];
      for (const e of [...use].sort((a, b) => Math.abs(a.g - med.g) - Math.abs(b.g - med.g) || Number(b.selected) - Number(a.selected) || a.name.localeCompare(b.name))) {
        if (!from.includes(e.name)) from.push(e.name);
        if (from.length >= MAX_PORTION_EXAMPLES) break;
      }
      const ref = med.ref ? refs[med.ref] : undefined;
      out.set(f.id, { g: med.g, source: ref?.source ?? "estimate", from, ...(med.ref ? { ref: med.ref } : {}), ...(ref ? { refLabel: ref.label } : {}) });
      continue;
    }
    const own = data?.portions?.foods[f.id];
    if (own) {
      const ref = refs[own.ref];
      out.set(f.id, { g: own.g, source: ref?.source ?? "estimate", from: [], ref: own.ref, ...(ref ? { refLabel: ref.label } : {}) });
    } else out.set(f.id, { g: f.caps.minServingG, source: "estimate", from: [], refLabel: "Kirby's minimum useful serving for this food" });
  }
  return out;
}

/** One food's real-world portion (see `portionTable`; build the table once when you need several). */
export function portionFor(foodId: string, ctx: { profile: Profile; foods: Food[]; data: PortionData | null | undefined }): FoodPortion | null {
  return portionTable(ctx.profile, ctx.foods, ctx.data).get(foodId) ?? null;
}
