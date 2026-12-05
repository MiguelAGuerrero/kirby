/**
 * Eat as you go (SPEC §5.19). The week's groceries become a pantry at Done shopping; the person logs what they eat by
 * food and amount; after each log one check asks whether what's left can still meet the targets for the rest of the
 * week. Three outcomes: trust the process (it can), round out today (today is short, the week is fine), or recalculate
 * (it can't: new daily amounts, and the smallest top-up shop when the pantry alone can't do it).
 *
 * Build a meal: from one food and an amount, Kirby completes a meal sized to what's left of today, split over the
 * meals left today. Dishes that use the food come first; otherwise a pairing by food group, partners chosen by how
 * often they share a dish with it. Each food is held to its fair share (at most 1.5 days' worth of what's left), so
 * one meal never uses up what the rest of the week needs.
 *
 * Pure apart from the solver; small LPs and MIPs, milliseconds each. Kept in src/app (not src/engine) so it stays out
 * of the matrix build's inputs.
 */
import type { Dish, Food, NutrientId, PantryItem } from "../data/schema";
import { dishDisplayName, eligibleDishes } from "../engine/dishes";
import { loadHighs } from "../engine/highs";
import { LpBuilder } from "../engine/lp";
import { priceTable } from "../engine/optimize";
import type { MealStyle, Pairings } from "./pairings";
import type { Profile, Targets, UserPriceSource } from "../engine/types";

// ------------------------------------------------------------------ state

/** A food from outside the list, entered in full from its label (per serving). It counts once it's in the pantry. */
export interface CustomFood {
  id: string;
  name: string;
  servingG: number;
  perServing: { kcal: number; proteinG: number; carbG: number; fatG: number; fiberG: number; sodiumMg: number };
}

export interface LogEntry {
  id: string;
  /** Local day, YYYY-MM-DD. */
  day: string;
  /** Meal number that day, or null for a whole-day log. */
  meal: number | null;
  foodId: string;
  /** Edible grams. */
  grams: number;
}

export interface PantryState {
  /** Local day of Done shopping: day 1. */
  startedAt: string;
  /** Days the groceries are for (7 × weeks). */
  days: number;
  /** Edible grams bought, by food (the list's amounts unless changed). */
  stock: Record<string, number>;
  custom: CustomFood[];
  logs: LogEntry[];
  /** Food eaten that isn't in the pantry: named, never counted (SPEC §5.19). */
  offList: Array<{ id: string; day: string; name: string }>;
  mealsPerDay: number;
}

export const DEFAULT_MEALS_PER_DAY = 3;
/** A meal may use this many days' worth of what's left of a food (its even share per day, times this). */
export const FAIR_SHARE = 1.5;
/** Today is short when calories are more than this far below the target (protein: any shortfall beyond rounding). */
export const TODAY_KCAL_SHORT = 0.1;
/** The week holds when every counted average stays within these shares of its target. */
const WEEK_OK = { protein: 0.97, kcal: 0.9, micros: 0.9 } as const;

export function newPantry(items: ReadonlyArray<{ foodId: string; gramsPerDay: number }>, weeks: number, startedAt: string, mealsPerDay = DEFAULT_MEALS_PER_DAY): PantryState {
  const days = 7 * weeks;
  return { startedAt, days, stock: Object.fromEntries(items.filter((i) => i.gramsPerDay > 0).map((i) => [i.foodId, Math.round(i.gramsPerDay * days)])), custom: [], logs: [], offList: [], mealsPerDay };
}

/** A label entry as a food the planner's maths can use: label values per 100 g, everything else unknown (0). */
export function customToFood(c: CustomFood, template: Food): Food {
  const k = 100 / c.servingG;
  const per100g = Object.fromEntries(Object.keys(template.per100g).map((n) => [n, 0])) as Food["per100g"];
  Object.assign(per100g, { energy_kcal: c.perServing.kcal * k, protein_g: c.perServing.proteinG * k, carb_g: c.perServing.carbG * k, fat_g: c.perServing.fatG * k, fiber_g: c.perServing.fiberG * k, sodium_mg: c.perServing.sodiumMg * k });
  return {
    ...template, id: c.id, name: c.name, group: "other", fdcId: 0, per100g, bands: undefined, equiv: {}, refusePct: 0, absorb: undefined,
    purchaseUnits: [{ label: "serving", grams: c.servingG, kind: "package" }],
    caps: { minServingG: c.servingG, maxGPerDay: c.servingG * 6 },
  } as Food;
}

/** Day n of the pantry (day 1 = shopping day) and the days left including today, at least 1. */
export function pantryDay(p: PantryState, today: string): { day: number; daysLeft: number } {
  const ms = new Date(`${today}T00:00:00`).getTime() - new Date(`${p.startedAt}T00:00:00`).getTime();
  const day = Math.max(1, Math.round(ms / 86400e3) + 1);
  return { day, daysLeft: Math.max(1, p.days - day + 1) };
}

/** Grams left of each food after the logs (never below 0). */
export function stockLeft(p: PantryState): Map<string, number> {
  const left = new Map(Object.entries(p.stock));
  for (const l of p.logs) if (left.has(l.foodId)) left.set(l.foodId, Math.max(0, left.get(l.foodId)! - l.grams));
  return left;
}

// ------------------------------------------------------------------ macros

export interface Macros { proteinG: number; kcal: number; carbG: number; fatG: number }
const ZERO: Macros = { proteinG: 0, kcal: 0, carbG: 0, fatG: 0 };
export function macrosOf(f: Food, g: number): Macros {
  return { proteinG: (f.per100g.protein_g * g) / 100, kcal: (f.per100g.energy_kcal * g) / 100, carbG: (f.per100g.carb_g * g) / 100, fatG: (f.per100g.fat_g * g) / 100 };
}
const add = (a: Macros, b: Macros): Macros => ({ proteinG: a.proteinG + b.proteinG, kcal: a.kcal + b.kcal, carbG: a.carbG + b.carbG, fatG: a.fatG + b.fatG });
export function totalOf(entries: ReadonlyArray<{ foodId: string; grams: number }>, foods: ReadonlyMap<string, Food>): Macros {
  return entries.reduce((s, e) => { const f = foods.get(e.foodId); return f ? add(s, macrosOf(f, e.grams)) : s; }, ZERO);
}

/** Daily macro targets: protein minimum, energy, and the carb and fat ranges (±5 points, as on the Each day sheet). */
export function dayTargets(t: Targets): { proteinG: number; kcal: number; carbG: [number, number]; fatG: [number, number] } {
  const E = t.kcalBasket;
  return { proteinG: t.proteinG, kcal: E, carbG: [((t.carbPct - 0.05) * E) / 4, ((t.carbPct + 0.05) * E) / 4], fatG: [((t.fatPct - 0.05) * E) / 9, ((t.fatPct + 0.05) * E) / 9] };
}

export interface Today {
  eaten: Macros;
  /** What's left of today's targets (never below 0; carbs and fat to the middle of their range). */
  left: Macros;
  mealsLogged: number;
  mealsLeft: number;
  /** Protein below its target, or calories more than TODAY_KCAL_SHORT below. */
  short: boolean;
}

export function today(p: PantryState, day: string, foods: ReadonlyMap<string, Food>, t: Targets): Today {
  const logs = p.logs.filter((l) => l.day === day);
  const eaten = totalOf(logs, foods);
  const d = dayTargets(t);
  const mid = (r: [number, number]) => (r[0] + r[1]) / 2;
  const left = { proteinG: Math.max(0, d.proteinG - eaten.proteinG), kcal: Math.max(0, d.kcal - eaten.kcal), carbG: Math.max(0, mid(d.carbG) - eaten.carbG), fatG: Math.max(0, mid(d.fatG) - eaten.fatG) };
  const mealsLogged = new Set(logs.flatMap((l) => (l.meal === null ? [] : [l.meal]))).size;
  const wholeDay = logs.some((l) => l.meal === null);
  return {
    eaten, left, mealsLogged,
    mealsLeft: Math.max(1, p.mealsPerDay - (wholeDay ? p.mealsPerDay : mealsLogged)),
    short: eaten.proteinG < 0.97 * d.proteinG || eaten.kcal < (1 - TODAY_KCAL_SHORT) * d.kcal,
  };
}

// ------------------------------------------------------------------ solver

async function solve(lp: LpBuilder, objective: Array<[number, number]>, timeSec = 2): Promise<Float64Array | null> {
  const highs = await loadHighs();
  const cost = new Float64Array(lp.cols.length);
  for (const [c, w] of objective) cost[c] = (cost[c] ?? 0) + w;
  const model = lp.toModel(highs, cost);
  try {
    model.options.set({ output_flag: false, time_limit: timeSec, mip_rel_gap: 0.01, presolve: "on" });
    model.run();
    return model.info.get("primal_solution_status") === 2 ? model.getSolution().colValue : null;
  } finally {
    model.dispose();
  }
}

/** Nutrient minimums the week check holds: protein, energy and the counted micronutrients, net of supplements. */
function weekRows(t: Targets): Array<{ id: NutrientId | "energy"; min: number; ok: number }> {
  const rows: Array<{ id: NutrientId | "energy"; min: number; ok: number }> = [
    { id: "protein_g", min: t.proteinG, ok: WEEK_OK.protein },
    { id: "energy", min: t.kcalBasket, ok: WEEK_OK.kcal },
  ];
  for (const n of t.nutrients) {
    if (!n.counted || n.min === undefined || n.nutrient === "protein_g" || n.coveredBySupplement) continue;
    const min = n.min - (n.supplementDose ?? 0);
    if (min > 0) rows.push({ id: n.nutrient, min, ok: WEEK_OK.micros });
  }
  return rows;
}
const perGram = (f: Food, id: NutrientId | "energy") => (id === "energy" ? f.per100g.energy_kcal : f.per100g[id] * (f.absorb?.[id] ?? 1)) / 100;

// ------------------------------------------------------------------ the week check

export interface Shortfall {
  nutrient: NutrientId | "energy";
  /** Daily average reachable / needed. */
  have: number;
  need: number;
}

export interface WeekCheck {
  /** "trust": the pantry covers the rest of the week. "recalculate": it doesn't. */
  verdict: "trust" | "recalculate";
  daysLeft: number;
  /** Targets the pantry can't reach on average over the days left, worst first. */
  short: Shortfall[];
  /** The best spread of what's left: grams a day for each remaining day after today. */
  perDay: Map<string, number>;
}

/**
 * Can the food left meet the targets for the rest of the week? An LP over what's left (each food at most its stock and
 * its daily cap × days), counting today's logs, minimizing the normalized shortfall per target (SPEC §5.19).
 */
export async function weekCheck(p: PantryState, day: string, foods: ReadonlyMap<string, Food>, t: Targets): Promise<WeekCheck> {
  const { daysLeft: D } = pantryDay(p, day);
  const left = stockLeft(p);
  const eatenToday = p.logs.filter((l) => l.day === day);
  const lp = new LpBuilder();
  const x = new Map<string, number>();
  for (const [id, g] of left) {
    const f = foods.get(id);
    if (!f || g <= 0) continue;
    x.set(id, lp.addCol(`x_${id}`, 0, Math.min(g, f.caps.maxGPerDay * D)));
  }
  const obj: Array<[number, number]> = [];
  const rows = weekRows(t);
  const slack = rows.map((r) => {
    const s = lp.addCol(`s_${r.id}`, 0, Infinity);
    const already = eatenToday.reduce((a, l) => { const f = foods.get(l.foodId); return f ? a + l.grams * perGram(f, r.id) : a; }, 0);
    const entries: Array<[number, number]> = [...x].map(([id, c]) => [c, perGram(foods.get(id)!, r.id)]);
    lp.addRow(`r_${r.id}`, [...entries, [s, 1]], r.min * D - already, Infinity);
    obj.push([s, (r.id === "protein_g" ? 10 : r.id === "energy" ? 5 : 1) / r.min]);
    return s;
  });
  // A whisker of cost per gram keeps the spread from using more than it needs.
  for (const c of x.values()) obj.push([c, 1e-7]);
  const sol = await solve(lp, obj);
  const short: Shortfall[] = [];
  const perDay = new Map<string, number>();
  if (sol) {
    rows.forEach((r, i) => {
      const missing = sol[slack[i]!]!;
      const need = r.min;
      const have = need - missing / D;
      if (have < r.ok * need) short.push({ nutrient: r.id, have, need });
    });
    // What's left of today is part of D; the guide shows the days after today.
    for (const [id, c] of x) if (sol[c]! > 0.5) perDay.set(id, sol[c]! / D);
  }
  short.sort((a, b) => a.have / a.need - b.have / b.need);
  return { verdict: sol && !short.length ? "trust" : "recalculate", daysLeft: D, short, perDay };
}

// ------------------------------------------------------------------ build a meal

export interface MealOption {
  /** Dish name, or null for a pairing by food group. */
  dish: string | null;
  items: Array<{ foodId: string; grams: number }>;
  macros: Macros;
  /** How far the option is from the meal's share (lower is better). */
  miss: number;
}

export interface MealSize { proteinG: number; kcal: number; carbG: number; fatG: number }

/** What a meal should bring: what's left of today split across the meals left today. */
export function mealSize(td: Today): MealSize {
  const n = td.mealsLeft;
  return { proteinG: td.left.proteinG / n, kcal: td.left.kcal / n, carbG: td.left.carbG / n, fatG: td.left.fatG / n };
}

/**
 * A food's fair share for one meal: FAIR_SHARE days' worth of what's left (what's left over the days left), and at
 * least one serving while that much is left. Per day, not per meal: a meal uses a few of the week's foods, not a
 * slice of every one; half a can of tomatoes goes into one dinner, not 26 g into each.
 */
export function fairShare(leftG: number, daysLeft: number, f: Food): number {
  return Math.min(leftG, Math.max(f.caps.minServingG, (FAIR_SHARE * leftG) / Math.max(1, daysLeft)), f.caps.maxGPerServing ?? f.caps.maxGPerDay);
}

/**
 * Amounts for a set of foods that best reach a meal's size: protein first, then calories, then the carb and fat
 * ranges (±25% around the meal's share). `fixed` foods keep their grams. With `maxFoods`, at most that many foods
 * (fixed ones included), each at least half a serving.
 */
/** How well two foods go together, for choosing foods inside the MIP: a score, and whether they can't both be chosen (a clash, or one role twice). */
interface PairScore { score: (a: string, b: string) => number; clash: (a: string, b: string) => boolean }

/** Each unit of pair score is worth this much of the meal's miss: a perfect pair (1.0) ≈ 3% of the protein target. */
export const PAIR_REWARD = 0.3;

/** The smallest amount Kirby suggests of a food in a meal: one serving (2 oz of canned fish, an egg, ½ cup of carrots). */
export const minPortion = (f: Food) => f.caps.minServingG;

async function fit(ids: readonly string[], size: MealSize, caps: ReadonlyMap<string, number>, foods: ReadonlyMap<string, Food>, fixed: ReadonlyMap<string, number>, maxFoods?: number, pairs?: PairScore, required: ReadonlySet<string> = new Set()): Promise<{ items: Array<{ foodId: string; grams: number }>; miss: number } | null> {
  const lp = new LpBuilder();
  const x = new Map<string, number>();
  const ys: number[] = [];
  const yOf = new Map<string, number>();
  for (const id of ids) {
    const f = foods.get(id)!;
    const g = fixed.get(id);
    if (g !== undefined) { x.set(id, lp.addCol(`x_${id}`, g, g)); continue; }
    // A suggested food is a real portion or nothing (SPEC §5.19): at least one serving, within its fair share. A food
    // whose fair share is under a serving isn't suggested at all.
    const cap = caps.get(id) ?? 0;
    const lo = minPortion(f);
    if (cap < lo) continue;
    const c = lp.addCol(`x_${id}`, 0, cap);
    x.set(id, c);
    // A dish's required foods are in it (no "scrambled eggs and toast" without eggs).
    const y = lp.addCol(`y_${id}`, required.has(id) ? 1 : 0, 1, true);
    ys.push(y);
    yOf.set(id, y);
    lp.addRow(`lo_${id}`, [[c, 1], [y, -lo]], 0, Infinity);
    lp.addRow(`hi_${id}`, [[c, 1], [y, -cap]], -Infinity, 0);
  }
  if (maxFoods !== undefined && ys.length) lp.addRow("count", ys.map((y) => [y, 1] as [number, number]), -Infinity, Math.max(0, maxFoods - fixed.size));
  const m = (k: keyof Macros) => [...x].map(([id, c]) => [c, macrosOf(foods.get(id)!, 1)[k]] as [number, number]);
  const obj: Array<[number, number]> = [];
  const band = (name: keyof Macros, target: number, lo: number, hi: number, under: number, over: number) => {
    if (target <= 0) return;
    const su = lp.addCol(`u_${name}`, 0, Infinity), so = lp.addCol(`o_${name}`, 0, Infinity);
    lp.addRow(`lo_${name}`, [...m(name), [su, 1]], lo, Infinity);
    lp.addRow(`hi_${name}`, [...m(name), [so, -1]], -Infinity, hi);
    obj.push([su, under / target], [so, over / target]);
  };
  // Pairing (SPEC §5.19): z_ab = 1 when both foods are chosen. A clash can't be chosen together; otherwise the pair's
  // score is a small reward (or charge) on z_ab, so taste breaks ties without costing the targets.
  const pairTerms: Array<[number, number]> = [];
  if (pairs && maxFoods !== undefined) {
    const chosen = [...yOf.keys()];
    for (let i = 0; i < chosen.length; i++) for (let j = i + 1; j < chosen.length; j++) {
      const a = chosen[i]!, b = chosen[j]!, ya = yOf.get(a)!, yb = yOf.get(b)!;
      if (pairs.clash(a, b)) { lp.addRow(`clash_${a}_${b}`, [[ya, 1], [yb, 1]], -Infinity, 1); continue; }
      const w = pairs.score(a, b);
      if (Math.abs(w) < 0.05) continue;
      const z = lp.addCol(`z_${a}_${b}`, 0, 1);
      if (w > 0) { lp.addRow(`za_${a}_${b}`, [[z, 1], [ya, -1]], -Infinity, 0); lp.addRow(`zb_${a}_${b}`, [[z, 1], [yb, -1]], -Infinity, 0); }
      else lp.addRow(`zab_${a}_${b}`, [[z, 1], [ya, -1], [yb, -1]], -1, Infinity);
      pairTerms.push([z, -PAIR_REWARD * w]);
    }
  }
  band("proteinG", size.proteinG, size.proteinG, size.proteinG * 1.5, 10, 1);
  band("kcal", size.kcal, size.kcal * 0.95, size.kcal * 1.05, 4, 4);
  band("carbG", size.carbG, size.carbG * 0.75, size.carbG * 1.25, 1, 1);
  band("fatG", size.fatG, size.fatG * 0.75, size.fatG * 1.25, 1, 1);
  const sol = await solve(lp, [...obj, ...pairTerms], 1.5);
  if (!sol) return null;
  const items = [...x].flatMap(([id, c]) => (sol[c]! >= 1 ? [{ foodId: id, grams: Math.round(sol[c]!) }] : []));
  // Taste chooses the foods; the amounts are then solved again for exactly those foods, so a time-limited search
  // never leaves a chosen food short (measured: 135 g of chicken where the same three foods allowed 182 g).
  if (pairs || maxFoods !== undefined) {
    const chosen = items.map((i) => i.foodId);
    const again = await fit(chosen, size, caps, foods, fixed, undefined, undefined, new Set(chosen.filter((id) => !fixed.has(id))));
    if (again) return again;
  }
  // The miss is the nutritional fit only, so options compare on targets whatever their pairing.
  const miss = obj.reduce((s, [c, w]) => s + w * sol[c]!, 0);
  return { items, miss };
}

type Kind = "protein" | "starch" | "produce" | "fat" | "milk";
function kindsOf(f: Food): Kind[] {
  const out: Kind[] = [];
  // Milk and soy milk: no role of their own in a pairing, except with what they classically go with (cereal, oats).
  if ((f.group === "dairy" || f.group === "legume") && /milk/.test(f.id)) return ["milk"];
  if (f.per100g.protein_g >= 10 && ["protein", "legume", "dairy", "nut-seed", "other"].includes(f.group)) out.push("protein");
  if (f.group === "grain" || (f.equiv.veg_starchy ?? 0) > 0 || (f.group === "legume" && f.per100g.carb_g >= 15)) out.push("starch");
  if (f.group === "vegetable" || f.group === "fruit") out.push("produce");
  if (f.group === "fat-oil" || f.group === "nut-seed") out.push("fat");
  return out;
}

export interface MealContext {
  pantry: PantryState;
  day: string;
  foods: ReadonlyMap<string, Food>;
  targets: Targets;
  profile: Profile;
  dishes?: { dishes: readonly Dish[]; pantry?: readonly PantryItem[] } | null;
  /** Pairing weights (./pairings.ts); without them, partners come from the dish library alone. */
  pairings?: Pairings | null;
  /** Breakfast or a main meal; when absent, from the starting food (breakfast when most of its meals are). */
  style?: MealStyle;
}

/**
 * A pairing weight at or below this against any food already chosen rules a partner out: any pair people measurably
 * eat together less than chance (the data omits |weight| < 0.15 as neutral), so a meal never gets tuna with peanut
 * butter or pasta with peanuts just to fill calories. A pair a library dish uses together is exempt. So is ruled out
 * a second food for the same role (same category, or alternatives).
 */
export const PAIR_VETO = -0.15;

/** Each pantry food's fair share for one meal (SPEC §5.19). */
/**
 * The most of a food Kirby suggests in one meal (SPEC §5.19): what 90% of US adults who eat it eat in a day
 * (`usual.g90`, NHANES, scaled to the person's energy, ×0.75–1.5), never less than a serving; oil and butter at most
 * 2 tbsp and nut butters 2 tbsp (FDA reference amounts: 1 tbsp oil, 2 tbsp nut butter).
 */
export function mealCap(f: Food, kcal: number): number {
  const scale = Math.min(1.5, Math.max(0.75, kcal / 2000));
  let cap = (f.usual?.g90 ?? f.caps.maxGPerDay / 2) * scale;
  if (f.group === "fat-oil") cap = Math.min(cap, 27);
  if (/butter|tahini/.test(f.id) && f.group === "nut-seed") cap = Math.min(cap, 32);
  return Math.max(f.caps.minServingG, cap);
}

function shares(ctx: MealContext): { left: Map<string, number>; caps: Map<string, number> } {
  const left = stockLeft(ctx.pantry);
  const D = pantryDay(ctx.pantry, ctx.day).daysLeft;
  // A partner's amount: its fair share of what's left, and no more than a big meal's portion of it.
  const caps = new Map([...left].flatMap(([id, g]) => { const f = ctx.foods.get(id); return f && g > 0 ? [[id, Math.min(fairShare(g, D, f), mealCap(f, ctx.targets.kcalBasket))] as [string, number]] : []; }));
  return { left, caps };
}

/** How many dishes in the library use both foods, in any role: Kirby's sense of what goes together. */
function affinity(dishes: readonly Dish[] | undefined): (a: string, b: string) => number {
  const by = new Map<string, Set<string>>();
  for (const d of dishes ?? []) for (const r of d.roles) for (const slot of r.slots) for (const id of slot) {
    if (!by.has(id)) by.set(id, new Set());
    by.get(id)!.add(d.id);
  }
  return (a, b) => { const A = by.get(a), B = by.get(b); if (!A || !B) return 0; let n = 0; for (const x of A) if (B.has(x)) n++; return n; };
}

/**
 * Build a meal from one food (SPEC §5.19). Up to 3 options, best fit first: dishes that use the food and can be made
 * from what's left, then (when no dish fits) one pairing by food group. Never a food the pantry doesn't hold.
 */
export async function buildMeal(start: { foodId: string; grams: number }, ctx: MealContext): Promise<MealOption[]> {
  const td = today(ctx.pantry, ctx.day, ctx.foods, ctx.targets);
  const size = mealSize(td);
  const { left, caps } = shares(ctx);
  // A partner needs at least a serving within its fair share; less would be a token amount.
  const has = (id: string) => { const f = ctx.foods.get(id); return f !== undefined && (caps.get(id) ?? 0) >= minPortion(f); };
  const fixed = new Map([[start.foodId, start.grams]]);
  const out: MealOption[] = [];
  const seen = new Set<string>();
  const add = async (dish: string | null, ids: string[], required: ReadonlySet<string>, name?: (items: ReadonlyArray<{ foodId: string }>) => string) => {
    const key = [...ids].sort().join("|");
    if (seen.has(key)) return; // offered already; a dish turned down as too small can still come back as a pairing
    const r = await fit(ids, size, caps, ctx.foods, fixed, undefined, undefined, required);
    if (!r) return;
    const macros = totalOf(r.items, ctx.foods);
    // A dish is offered as a meal only when it is one: two foods or more, a protein-rich food, and at least half the
    // meal's calories (not "egg drop soup" as one egg, or cabbage fried in oil).
    if (dish !== null && (r.items.length < 2 || !r.items.some((i) => ctx.foods.get(i.foodId)!.per100g.protein_g >= 10) || macros.kcal < 0.5 * size.kcal)) return;
    seen.add(key);
    out.push({ dish: name ? name(r.items) : dish, items: r.items, macros, miss: r.miss });
  };

  if (ctx.dishes) {
    const all = [...ctx.foods.values()];
    for (const e of eligibleDishes(ctx.dishes.dishes, ctx.profile, all, { ...(ctx.dishes.pantry ? { pantry: ctx.dishes.pantry } : {}), allCuisines: true })) {
      if (e.dish.kind !== "dish" || !e.roles.some((r) => r.slots.some((s) => s.includes(start.foodId)))) continue;
      const ids = new Set([start.foodId]);
      const required = new Set<string>();
      let ok = true;
      for (const r of e.roles) {
        // A role named in the dish's name is required here even when optional in the library: no "cabbage and peas
        // sabzi" without peas.
        const named = new RegExp(`\\b${r.role.replace(/s$/, "")}s?\\b`, "i").test(e.dish.name);
        const need = !r.optional || named;
        // A role's slots are an AND of ORs (§5.14): every slot needs a food, the starting food or one left in the pantry.
        const picks: string[] = [];
        let filled = true;
        for (const slot of r.slots) {
          if (slot.includes(start.foodId)) continue;
          const cand = slot.filter(has).sort((a, b) => (left.get(b) ?? 0) - (left.get(a) ?? 0));
          if (!cand.length) { filled = false; break; }
          picks.push(cand[0]!);
        }
        if (!filled) { if (need) { ok = false; break; } continue; }
        for (const p of picks) { ids.add(p); if (need) required.add(p); }
      }
      if (!ok) continue;
      // The name follows the foods: "Sheet-pan chickpeas and vegetables" when chickpeas stand in for the chicken.
      const name = (items: ReadonlyArray<{ foodId: string }>) => {
        const inIt = new Set(items.map((i) => i.foodId));
        return dishDisplayName(e, new Map(e.roles.map((r) => [r.role, r.slots.flat().filter((id) => inIt.has(id))]))).name;
      };
      await add(e.dish.name, [...ids], required, name);
    }
  }

  if (!out.length) {
    // Partners by how well they go with what's already chosen: the pairing weight (what people eat together in one
    // meal) plus a bonus of up to +1 for sharing dishes in the library; a strong clash rules a food out. Then
    // vegetables before fruit, then the most food left.
    const aff = affinity(ctx.dishes?.dishes);
    const P = ctx.pairings ?? null;
    const style: MealStyle | undefined = ctx.style ?? (P ? ((P.breakfastShare(start.foodId) ?? 0) >= 0.6 ? "breakfast" : "main") : undefined);
    const covered = new Set(kindsOf(ctx.foods.get(start.foodId)!));
    const ids = [start.foodId];
    const score = (id: string) => ids.reduce((s, c) => s + (P ? P.weight(c, id, style) + 0.25 * Math.min(aff(c, id), 4) : aff(c, id)), 0);
    // Ruled out: a strong clash with a food already chosen, or a second food for the same role (two kinds of beans).
    // A pair a library dish uses together is a tradition, not a clash, whatever the survey says (pasta with beans: pasta e fagioli).
    const clashes = (id: string) => P !== null && ids.some((c) => P.oneOf(c, id) || (P.weight(c, id, style) <= PAIR_VETO && aff(c, id) === 0));
    // The meal's style rules partners in or out (SPEC §5.19): at breakfast, foods people eat at breakfast (at least 15%
    // of their meals are breakfasts: eggs, dairy, fruit, bread, nut butter; not chicken, beans or carrots) and no
    // cooking oil; at a main meal, nothing that is almost only a breakfast food (oats, cereal: 80% or more).
    const bfShare = (id: string) => P?.breakfastShare(id) ?? null;
    const fitsStyle = (id: string) => {
      const b = bfShare(id);
      if (style === "breakfast") return (b === null || b >= 0.15) && !(ctx.foods.get(id)!.group === "fat-oil" && id !== "butter");
      if (style === "main") return b === null || b < 0.8;
      return true;
    };
    const candidates = (k: Kind) => [...caps.keys()].filter((id) => !ids.includes(id) && has(id) && kindsOf(ctx.foods.get(id)!).includes(k) && !clashes(id) && fitsStyle(id) && ctx.foods.get(id)!.per100g.energy_kcal >= 5); // not salt or seasonings
    const veg = (id: string) => (ctx.foods.get(id)!.group === "vegetable" ? 1 : 0);
    const stock = (id: string) => (left.get(id) ?? 0) * macrosOf(ctx.foods.get(id)!, 1).kcal;
    // A classic companion first: milk with cereal or oats (a pairing weight of 0.5 or more with the starting food).
    const companion = candidates("milk").filter((id) => P !== null && P.weight(start.foodId, id, style) >= 0.5).sort((a, b) => score(b) - score(a))[0];
    if (companion) ids.push(companion);
    for (const k of ["protein", "starch", "produce", "fat"] as Kind[]) {
      if (covered.has(k)) continue;
      if (k === "fat" && size.fatG <= 0) continue;
      const best = candidates(k).sort((a, b) => score(b) - score(a) || veg(b) - veg(a) || stock(b) - stock(a))[0];
      if (best) { ids.push(best); for (const kk of kindsOf(ctx.foods.get(best)!)) covered.add(kk); }
    }
    // Fair-share caps can leave one food per role short of the meal's size: add the next partner for whatever is
    // furthest behind (protein first, then energy), up to 6 foods, by the same score and veto, if it goes with the meal.
    for (let round = 0; ids.length < 6 && round < 3; round++) {
      const r = await fit(ids, size, caps, ctx.foods, fixed);
      if (!r) break;
      const m = totalOf(r.items, ctx.foods);
      // What's furthest behind, then the next best kind when the pantry has none of that one left (no more fat once
      // the oil is at its 2 tbsp: a starch, or more protein).
      const order: Kind[] | null = m.proteinG < 0.85 * size.proteinG ? ["protein", "starch", "fat"]
        : m.kcal < 0.85 * size.kcal ? (size.carbG > size.fatG * 2 ? ["starch", "fat", "protein", "produce"] : ["fat", "starch", "protein", "produce"]) : null;
      if (!order) break;
      // Only a partner that goes with the meal so far (a positive pairing score): a lighter meal beats a grab-bag.
      const next = order.map((k) => candidates(k).filter((id) => score(id) > 0).sort((a, b) => score(b) - score(a) || (left.get(b) ?? 0) - (left.get(a) ?? 0))[0]).find((id) => id !== undefined);
      if (!next) break;
      ids.push(next);
    }
    await add(null, ids, new Set());
  }

  return out.sort((a, b) => a.miss - b.miss).slice(0, 3);
}

/**
 * Round out today (SPEC §5.19, tier 2): up to 3 pantry foods for what's left of today, each within its fair share,
 * chosen to go together (pairing weights, no clashes).
 */
export async function roundOutToday(ctx: MealContext): Promise<MealOption | null> {
  const td = today(ctx.pantry, ctx.day, ctx.foods, ctx.targets);
  if (!td.short) return null;
  const { caps } = shares(ctx);
  // Today's whole gap: a top-up is the rest of the day, not one meal.
  const size: MealSize = { ...td.left };
  // The rest of the day is a main meal unless the person says otherwise (it's offered at the day's last meal).
  const P = ctx.pairings ?? null;
  const style: MealStyle = ctx.style ?? "main";
  const aff = affinity(ctx.dishes?.dishes);
  const pairs: PairScore | undefined = P ? {
    score: (a, b) => P.weight(a, b, style) + 0.25 * Math.min(aff(a, b), 4),
    clash: (a, b) => P.oneOf(a, b) || (P.weight(a, b, style) <= PAIR_VETO && aff(a, b) === 0),
  } : undefined;
  // Not salt or seasonings; and at a main meal nothing that is almost only eaten at breakfast (oats, cereal).
  const styleOk = (id: string) => { const b = P?.breakfastShare(id) ?? null; return b === null || (style === "main" ? b < 0.8 : true); };
  const ids = [...caps.keys()].filter((id) => ctx.foods.get(id)!.per100g.energy_kcal >= 5 && styleOk(id));
  const r = await fit(ids, size, caps, ctx.foods, new Map(), 3, pairs);
  if (!r || !r.items.length) return null;
  return { dish: null, items: r.items, macros: totalOf(r.items, ctx.foods), miss: r.miss };
}

// ------------------------------------------------------------------ top-up shop

export interface TopUp {
  items: Array<{ foodId: string; grams: number; packages: number; label: string; cost: number }>;
  cost: number;
  /** Targets still short even with the top-up (only when no amount of the week's foods can reach them). */
  stillShort: Shortfall[];
}

/**
 * The smallest top-up shop (SPEC §5.19, tier 3): more of this week's foods (already familiar, and together they met
 * every target), so the pantry plus the purchase reaches the targets for the days left at the least cost. Whole
 * packages, at the person's prices.
 */
export async function topUp(p: PantryState, day: string, foods: ReadonlyMap<string, Food>, t: Targets, weekFoodIds: readonly string[], userPrices: UserPriceSource[] = []): Promise<TopUp> {
  const { daysLeft: D } = pantryDay(p, day);
  const left = stockLeft(p);
  const candidates = [...new Set([...weekFoodIds, ...left.keys()])].filter((id) => foods.has(id) && !id.startsWith("custom-"));
  const prices = priceTable(candidates.map((id) => foods.get(id)!), userPrices);
  const lp = new LpBuilder();
  const have = new Map<string, number>(), buy = new Map<string, number>(), packs = new Map<string, number>();
  for (const [id, g] of left) {
    const f = foods.get(id);
    if (f && g > 0) have.set(id, lp.addCol(`h_${id}`, 0, Math.min(g, f.caps.maxGPerDay * D)));
  }
  for (const id of weekFoodIds) {
    const f = foods.get(id), pr = prices.get(id);
    if (!f || !pr) continue;
    const edible = 1 - f.refusePct / 100;
    const b = lp.addCol(`b_${id}`, 0, f.caps.maxGPerDay * D);
    const n = lp.addCol(`n_${id}`, 0, 50, true);
    buy.set(id, b); packs.set(id, n);
    lp.addRow(`pk_${id}`, [[b, 1], [n, -pr.packageGrams * edible]], -Infinity, 0);
    // Pantry plus purchase stays within the daily cap.
    const h = have.get(id);
    if (h !== undefined) lp.addRow(`cap_${id}`, [[h, 1], [b, 1]], -Infinity, f.caps.maxGPerDay * D);
  }
  const eatenToday = p.logs.filter((l) => l.day === day);
  const rows = weekRows(t);
  const obj: Array<[number, number]> = [];
  const slack = rows.map((r) => {
    const s = lp.addCol(`s_${r.id}`, 0, Infinity);
    const already = eatenToday.reduce((a, l) => { const f = foods.get(l.foodId); return f ? a + l.grams * perGram(f, r.id) : a; }, 0);
    const entries: Array<[number, number]> = [...[...have].map(([id, c]) => [c, perGram(foods.get(id)!, r.id)] as [number, number]), ...[...buy].map(([id, c]) => [c, perGram(foods.get(id)!, r.id)] as [number, number])];
    // Only what's needed to clear the week check's bar (WEEK_OK) is bought, with 1% to spare so the check passes
    // once it's in the pantry (exactly at the bar, rounding can leave it a hair short).
    lp.addRow(`r_${r.id}`, [...entries, [s, 1]], Math.min(1, r.ok + 0.01) * r.min * D - already, Infinity);
    obj.push([s, 1000 / r.min]);
    return s;
  });
  for (const [id, n] of packs) obj.push([n, prices.get(id)!.packagePrice]);
  const sol = await solve(lp, obj, 3);
  if (!sol) return { items: [], cost: 0, stillShort: [] };
  const items = [...packs].flatMap(([id, n]) => {
    const k = Math.round(sol[n]!);
    if (k <= 0) return [];
    const pr = prices.get(id)!;
    return [{ foodId: id, grams: Math.round(sol[buy.get(id)!]!), packages: k, label: pr.label, cost: k * pr.packagePrice }];
  });
  const stillShort = rows.flatMap((r, i) => { const missing = sol[slack[i]!]!; return missing / D > 0.005 * r.min ? [{ nutrient: r.id, have: Math.min(1, r.ok + 0.01) * r.min - missing / D, need: r.min }] : []; });
  return { items: items.sort((a, b) => b.cost - a.cost), cost: items.reduce((s, i) => s + i.cost, 0), stillShort };
}
