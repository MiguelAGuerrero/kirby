/**
 * Suggestions for a week (SPEC §5.16): what to swap or add, never applied on their own. Four kinds, in this order:
 *   cheaper  — a food in the same group and kitchen role with the same main nutrient for less a week
 *   gap      — the cheapest food not yet in the week that closes a short target or an uncovered meal
 *   variety  — a cheap plant the week doesn't have yet
 *   pairing  — evidence-graded pairings from data/food-pairings.json (first version: vitamin C with plant iron)
 * Prices are per gram as eaten (priceTable); package size and checkout are worked out when a suggestion is applied.
 */
import type { Food, NutrientId } from "../data/schema";
import { NUTRIENT_LABEL } from "./labels";
import { hasRole, mealCoverage, portionOf } from "./meals";
import { allowedFoods, packOptions, priceTable } from "./optimize";
import type { Blueprint, Profile, UserPriceSource } from "./types";

export type SuggestionKind = "cheaper" | "gap" | "variety" | "pairing";

export interface Suggestion {
  kind: SuggestionKind;
  /** The food suggested. */
  foodId: string;
  /** The food in the week it relates to (shown behind that row's ⓘ); absent for whole-week suggestions. */
  forFoodId?: string;
  /** Short line: "Lentils instead", "Add oats". */
  title: string;
  /** Why, with the numbers. */
  detail: string;
  /** Change in the week's food cost, $ (negative saves). */
  weekDelta?: number;
  /** What adding it costs at the register: the smallest package, when it's sold by the package (SPEC §5.15). */
  checkout?: { label: string; price: number };
  /** Source tip in data/food-pairings.json, with its evidence grade. */
  tip?: { id: string; grade: string };
}

const name = (f: Food) => f.kitchen?.label ?? f.name.split(",")[0]!;
const money = (v: number) => `$${(Math.round(v * 100) / 100).toFixed(2)}`;
/** Below this a saving or a cost isn't worth a suggestion. */
const MIN_SAVING = 0.3;

/**
 * What a swap must match: calcium for dairy, protein for meat, fish, eggs, beans and nuts, energy for starches and
 * breakfast bases. Vegetables, fruit and the rest have no single nutrient that stands for them, so no swap
 * (first version).
 */
function basisOf(f: Food): NutrientId | null {
  if (f.group === "dairy") return "calcium_mg";
  if (f.group === "protein" || f.group === "legume" || f.group === "nut-seed") return "protein_g";
  if (f.group === "grain" || hasRole(f, "starch") && f.kitchen?.roles[0] === "starch") return "energy_kcal";
  return null;
}

export function suggest(p: Profile, foods: Food[], bp: Blueprint, userPrices: UserPriceSource[] = []): Suggestion[] {
  if (!bp.items.length) return [];
  const allowed = allowedFoods(p, foods);
  const prices = priceTable(allowed, userPrices);
  const byId = new Map(foods.map((f) => [f.id, f]));
  const inWeek = new Set(bp.items.map((i) => i.foodId));
  const candidates = allowed.filter((f) => !inWeek.has(f.id));
  const perGram = (f: Food) => prices.get(f.id)?.perGram ?? Infinity;
  const out: Suggestion[] = [];
  // Every suggestion says what it costs at checkout too: a food can be cheap a week and still cost a whole package.
  const pkg = (g: Food) => {
    const o = packOptions(g, userPrices)[0];
    return o ? { checkout: { label: o.label, price: o.packagePrice } } : {};
  };

  // cheaper: same group and first kitchen role, same amount of the main nutrient, for less
  for (const i of bp.items) {
    const f = byId.get(i.foodId);
    if (!f) continue;
    const n = basisOf(f);
    if (!n) continue;
    const a = f.per100g[n] / 100;
    if (!(a > 0)) continue;
    const amount = i.gramsPerDay * 7 * a;
    let best: { g: Food; delta: number } | null = null;
    for (const g of candidates) {
      if (g.group !== f.group || (f.kitchen && g.kitchen?.roles[0] !== f.kitchen.roles[0])) continue;
      // Starches only swap within the same plant (whole-wheat pasta → pasta, never → rice): calories alone don't
      // make two starches interchangeable on a plate.
      if (n === "energy_kcal" && (!f.tags.plantKey || g.tags.plantKey !== f.tags.plantKey)) continue;
      // Fish only swaps for fish: protein alone would trade away its omega-3 (sardines → chicken).
      if (f.tags.allergens.includes("fish") !== g.tags.allergens.includes("fish")) continue;
      const b = g.per100g[n] / 100;
      // Within the food's own limits, and never organ meat as a stand-in (vitamin A, SPEC §6).
      if (!(b > 0) || g.tags.liver || amount / b > Math.min(g.caps.maxGPerDay * 7, g.caps.maxGPerWeek ?? Infinity)) continue;
      const delta = amount * (perGram(g) / b - perGram(f) / a);
      if (delta <= -MIN_SAVING && (!best || delta < best.delta)) best = { g, delta };
    }
    if (best) out.push({ kind: "cheaper", foodId: best.g.id, forFoodId: f.id, title: `${name(best.g)} instead`, detail: `Same ${NUTRIENT_LABEL[n].toLowerCase()} as your ${name(f).toLowerCase()} for about ${money(-best.delta)} less a week.`, weekDelta: best.delta, ...pkg(best.g) });
  }

  // gap: short targets, cheapest food that closes each (up to 3, the furthest behind first)
  const short = bp.coverage.filter((c) => c.target.counted && (c.status === "short" || c.status === "below_ai") && c.target.min).sort((x, y) => x.pct - y.pct).slice(0, 3);
  for (const c of short) {
    const need = c.target.min! - c.amount;
    let best: { g: Food; cost: number; grams: number } | null = null;
    for (const g of candidates) {
      const per = g.per100g[c.nutrient] / 100;
      if (!(per > 0)) continue;
      const grams = Math.min(need / per, g.caps.maxGPerDay);
      if (grams < g.caps.minServingG / 7) continue;
      const cost = (grams * perGram(g) * 7) / Math.min(1, (grams * per) / need); // $ a week per full gap closed
      if (!best || cost < best.cost) best = { g, cost, grams };
    }
    if (!best) continue;
    const covers = Math.min(1, (best.grams * best.g.per100g[c.nutrient]) / 100 / need);
    out.push({ kind: "gap", foodId: best.g.id, title: `Add ${name(best.g).toLowerCase()}`, detail: `${NUTRIENT_LABEL[c.nutrient]} is at ${Math.round(c.pct * 100)}%. About ${Math.round(best.grams * 7)} g a week of ${name(best.g).toLowerCase()} ${covers >= 0.99 ? "closes the gap" : `closes ${Math.round(covers * 100)}% of it`} for about ${money(best.grams * perGram(best.g) * 7)} a week.`, weekDelta: best.grams * perGram(best.g) * 7, ...pkg(best.g) });
  }

  // gap: meals the week can't make most days — the cheapest food per portion for that role (bulk staples win here)
  const cov = mealCoverage(p, byId, new Map(bp.items.map((i) => [i.foodId, i.gramsPerDay])));
  for (const m of cov.filter((x) => x.portions < 0.95 * x.perWeek)) {
    const pool = candidates.filter((g) => hasRole(g, m.role)).map((g) => ({ g, perPortion: perGram(g) * portionOf(g) })).sort((x, y) => x.perPortion - y.perPortion);
    const best = pool[0];
    if (!best) continue;
    const missing = m.perWeek - m.portions;
    out.push({ kind: "gap", foodId: best.g.id, title: `Add ${name(best.g).toLowerCase()}`, detail: `Your picks make ${Math.round(m.portions)} of ${m.perWeek} portions of ${m.label} a week. ${name(best.g)} is about ${money(best.perPortion)} a portion: ${money(best.perPortion * missing)} a week for the rest.`, weekDelta: best.perPortion * missing, ...pkg(best.g) });
  }

  // variety: one cheap plant with a new plant key, when the week has few
  if (bp.plantsCount < 15) {
    const have = new Set(bp.plants);
    const best = candidates.filter((g) => g.tags.plantKey && !have.has(g.tags.plantKey)).map((g) => ({ g, cost: perGram(g) * g.caps.minServingG * 2 })).sort((x, y) => x.cost - y.cost)[0];
    if (best) out.push({ kind: "variety", foodId: best.g.id, title: `Add ${name(best.g).toLowerCase()}`, detail: `A plant your week doesn't have yet (${bp.plantsCount} so far), from about ${money(best.cost)} a week for two servings.`, weekDelta: best.cost, ...pkg(best.g) });
  }

  // pairing (data/food-pairings.json boost-01, grade B): vitamin C with plant (non-heme) iron
  const plantIron = bp.items
    .map((i) => ({ i, f: byId.get(i.foodId)! }))
    .filter(({ f }) => f && (f.group === "legume" || f.group === "vegetable" || f.group === "grain") && f.per100g.iron_mg >= 2)
    .map(({ i, f }) => ({ f, ironDay: (i.gramsPerDay * f.per100g.iron_mg) / 100 }))
    .sort((x, y) => y.ironDay - x.ironDay)[0];
  const vitCInWeek = bp.items.some((i) => ((byId.get(i.foodId)?.per100g.vit_c_mg ?? 0) * i.gramsPerDay) / 100 >= 25);
  if (plantIron && plantIron.ironDay >= 2 && !vitCInWeek) {
    const best = candidates.filter((g) => g.per100g.vit_c_mg >= 25).map((g) => ({ g, cost: ((25 / (g.per100g.vit_c_mg / 100)) * perGram(g) * 7) })).sort((x, y) => x.cost - y.cost)[0];
    if (best) out.push({ kind: "pairing", foodId: best.g.id, forFoodId: plantIron.f.id, title: `Pair with ${name(best.g).toLowerCase()}`, detail: `25–50 mg of vitamin C in the same meal raises how much iron you absorb from ${name(plantIron.f).toLowerCase()} (large in single meals, smaller over a whole diet). ${name(best.g)} gives 25 mg for about ${money(best.cost)} a week.`, weekDelta: best.cost, tip: { id: "boost-01", grade: "B" }, ...pkg(best.g) });
  }
  return out;
}

/** Suggestions behind a week row's ⓘ, and the whole-week ones ("Round it out"). */
export function splitSuggestions(s: Suggestion[]): { byFood: Map<string, Suggestion[]>; week: Suggestion[] } {
  const byFood = new Map<string, Suggestion[]>();
  for (const x of s) if (x.forFoodId) byFood.set(x.forFoodId, [...(byFood.get(x.forFoodId) ?? []), x]);
  return { byFood, week: s.filter((x) => !x.forFoodId) };
}
