/**
 * The Kirby optimizer (SPEC §5.2): a lexicographic mixed-integer program over generic foods.
 * Decision variables are grams per day. Period amounts are derived at the end.
 */
import type { DriRow, Food, FoodGroup, NutrientId, TemplateGroupId } from "../data/schema";
import { loadHighs } from "./highs";
import { LpBuilder } from "./lp";
import { computeTargets } from "./targets";
import { absorbFactor, cookedMfpPerGram, processedMeatAllowed, RICE_IAS_UG_PER_WEEK, ROUND_OUTS, roundOutCoef, roundOutGaps, roundOutGoals, type RoundOutId } from "./knowhow";
import { displayQuantity, checkoutCost, purchaseQuantity } from "./rounding";
import { formPrefFor, formWeight, formOf, SAME_FOOD } from "./forms";
import { eatFirst, isTripBound, shoppingOf, storageOf, tripWindow, usableDays } from "./storage";
import { cuisineModel, FAMILIAR_FOOD_WEIGHT, type CuisineModel, type PlanDishes } from "./cuisine";
import { curatedPools, OVER_USUAL_PER_G90, usualModel } from "./usual";
import { portionTable, portionsPerWeek, roundPortionG, type FoodPortion } from "./portions";
import type { Blueprint, BlueprintItem, CoverageRow, NutrientTarget, Priority, Profile, Targets, TemplateTargets, UserPriceSource } from "./types";

export type PlanMode = "default" | "balanced" | "stretch";

export interface PlanRequest {
  profile: Profile;
  foods: Food[];
  dri: DriRow[];
  userPrices?: UserPriceSource[];
  template?: TemplateTargets;
  mode?: PlanMode;
  /** Fixed-set LP: only these foods, continuous amounts, no integer structure (SPEC §5.8 step 2). */
  fixedSet?: string[];
  /** Neighbourhood MIP: restrict candidate foods to this set (SPEC §5.8 step 3). */
  neighbourhood?: string[];
  /** Warm start: grams/day by food id (e.g. from the fixed-set LP). */
  warmStart?: Map<string, number>;
  minDistinct?: number;
  timeLimitSec?: number;
  /**
   * Solve in this candidate pool only (SPEC §5.17), without probing or widening: the trade-off options use the pool
   * the current plan settled on, so they compare like with like and cost one solve each.
   */
  pool?: Blueprint["pool"];
  /**
   * Solve the LP relaxation (every integer column continuous). The pool probes use it (SPEC §5.17): it is solved to
   * optimality, so a pool's minimum never depends on search luck and a wider pool is never dearer than one inside it.
   */
  relax?: boolean;
  /** Stop after this stage (the familiar-pool cost probe, SPEC §5.17, stops after "cost"). */
  stopAfterStage?: string;
  /** Cost tolerance for the template stage (τ). */
  templateTolerance?: number;
  /** Cost tolerance for stages ranked below "budget". */
  budgetTolerance?: number;
  /** Stretch mode: total shortfall (sum of fractions) allowed above the best achievable, so cost can fall. */
  stretchSlack?: number;
  /** Precomputed targets (avoids recomputation in the matrix builder). */
  targets?: Targets;
  /** Reproducible solves: cap MIP nodes per stage instead of relying on time limits (SPEC §5.2 implementation notes). */
  workLimit?: { nodes: number; backstopSec?: number };
  /** "Change it up" (SPEC §5.11): foods to avoid, with weights. Locked foods are never avoided. */
  vary?: { avoid: Array<{ foodId: string; weight: number }> };
  /**
   * Seeded variety: after nutrition, diversity and cost/trip are settled, a "shuffle" stage uses weights drawn from
   * this seed to choose among baskets that are equally good, so a fresh plan isn't always the same one. The same
   * seed and inputs give the same plan. Absent means no shuffle (matrix builds and tests stay exact).
   */
  seed?: number;
  /**
   * Dish data (SPEC §5.14). Used only when the profile picks cuisines: the "dishes" stage leans the basket toward
   * complete dishes of those cuisines, and the pantry kit's sodium is reserved inside the sodium limit.
   */
  dishes?: PlanDishes;
  /**
   * Whole-portion shaping (SPEC §5.14 "Portions"): a last stage that moves each chosen food's weekly amount toward a
   * whole number of its real-world portions, with the basket's foods fixed and every earlier stage locked. Default:
   * `shapingApplies(profile)` (see PORTION_SHAPING), and only in the default mode of a full or neighbourhood solve.
   */
  portionShaping?: boolean;
}

/**
 * Who gets whole-portion shaping (SPEC §5.14 "Portions"): "all" or "cuisines" (only profiles that pick cuisines). Needs
 * dish data with portions (`PlanRequest.dishes`). "all", by measurement (scripts/portion-eval.ts, 8 profiles, 6 of them
 * Anything): no profile lost a target, the median weekly cost changed by +$0.05 (max +$0.52, eaten share; spend is
 * capped at +SHAPING_COST_SLACK), and the stage takes 0.3–0.7 s inside the interactive time limit.
 */
export const PORTION_SHAPING: "all" | "cuisines" = "all";
export function shapingApplies(p: Profile): boolean {
  return PORTION_SHAPING === "all" || (p.cuisines ?? []).length > 0;
}

/** mulberry32-style hash of (seed, id) → [0, 1). Per-food, so the draw doesn't depend on candidate order. */
export function seededUnit(seed: number, id: string): number {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193) >>> 0;
  h = (h + 0x6d2b79f5) >>> 0;
  let t = Math.imul(h ^ (h >>> 15), h | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export interface PriceInfo {
  perGram: number;
  source: "user" | "default";
  sourceId?: string;
  packageGrams: number;
  packagePrice: number;
  kind: Food["purchaseUnits"][number]["kind"];
  /** The package's name: a preset purchase unit's label, or a scanned package's own size ("28 oz"). */
  label: string;
}

/** The unit a quote is for: the scanned package's own size when it has one, else the food's preset unit with that label. */
export function unitFor(f: Food, unitLabel: string, grams?: number): Food["purchaseUnits"][number] {
  if (grams && grams > 0) return { label: unitLabel, grams, kind: "package" };
  return f.purchaseUnits.find((u) => u.label === unitLabel) ?? f.purchaseUnits[0]!;
}

const PLANT_BASED: Profile["eatingPattern"][] = ["vegetarian", "vegan"];
export const MIN_SERVINGS_PER_WEEK = 2;

export function allowedFoods(p: Profile, foods: Food[]): Food[] {
  // Household-wide exclusions (SPEC §5.10): one basket, so the strictest person's rules apply to everyone.
  const adults = [p, ...(p.members ?? []).filter((m) => m.ageYears >= 18)];
  const pregnantLike = adults.some((a) => a.lifeStage !== "none" || a.couldBecomePregnant === true);
  const pregnant = adults.some((a) => a.lifeStage === "pregnant");
  const hasChild = (p.members ?? []).some((m) => m.ageYears < 18);
  // No retinol UL is tracked for children, so liver stays out while a child under 14 shares the basket (audit P0).
  const youngChild = (p.members ?? []).some((m) => m.ageYears < 14);
  return foods.filter((f) => {
    if (!f.tags.patternOk.includes(p.eatingPattern)) return false;
    // No freezer: foods sold frozen can't be stored (persona audit P1).
    if (p.shopping?.freezer === false && storageOf(f) === "freezer") return false;
    if (f.tags.allergens.some((a) => p.allergens.includes(a))) return false;
    if (p.excludeFoodIds.includes(f.id) || p.bannedFoodIds.includes(f.id)) return false;
    if (p.excludeGroups.includes(f.group)) return false;
    if (pregnant && f.tags.pregnancyCaution) return false;
    if (!processedMeatAllowed(p, f)) return false; // deli meats only when liked or locked (SPEC §5.15)
    // Preformed vitamin A (retinol) isn't tracked separately from RAE, so liver is left out for anyone who is,
    // or could become, pregnant, and while breastfeeding (data audit P1).
    if ((pregnantLike || youngChild) && f.tags.liver) return false;
    if ((pregnantLike || hasChild) && f.tags.fishMercury === "avoid") return false;
    return true;
  });
}

export interface PackOption {
  label: string;
  packageGrams: number;
  packagePrice: number;
}

/**
 * Package sizes a trip-bound food can be bought in (SPEC §5.9): the default quote plus every available user price
 * for a package or volume unit, keeping the cheapest price per size. Lets a plan buy a half gallon instead of a gallon.
 */
/** A user price counts when it's available and, for a sale price, its last day hasn't passed (journey audit D5). */
export function priceIsActive(u: UserPriceSource, today = new Date().toISOString().slice(0, 10)): boolean {
  return u.available && u.amount > 0 && (!u.validUntil || u.validUntil >= today);
}

export function packOptions(f: Food, userPrices: UserPriceSource[] = []): PackOption[] {
  const bySize = new Map<string, PackOption>();
  const add = (amount: number, unitLabel: string, grams?: number) => {
    const unit = unitFor(f, unitLabel, grams);
    if (unit.kind !== "package" && unit.kind !== "volume") return;
    const prev = bySize.get(unit.label);
    if (!prev || amount < prev.packagePrice) bySize.set(unit.label, { label: unit.label, packageGrams: unit.grams, packagePrice: amount });
  };
  add(f.defaultPrice.amount, f.defaultPrice.unitLabel);
  for (const u of userPrices) if (u.foodId === f.id && priceIsActive(u)) add(u.amount, u.unitLabel, u.grams);
  return [...bySize.values()].sort((a, b) => a.packageGrams - b.packageGrams);
}

export function priceTable(foods: Food[], userPrices: UserPriceSource[] = []): Map<string, PriceInfo> {
  const out = new Map<string, PriceInfo>();
  for (const f of foods) {
    const edible = 1 - f.refusePct / 100;
    const quote = (amount: number, unitLabel: string, grams?: number) => {
      const unit = unitFor(f, unitLabel, grams);
      return { perGram: amount / unit.grams / edible, packageGrams: unit.grams, packagePrice: amount, kind: unit.kind, label: unit.label };
    };
    let best: PriceInfo = { ...quote(f.defaultPrice.amount, f.defaultPrice.unitLabel), source: "default" };
    for (const u of userPrices) {
      if (u.foodId !== f.id || !priceIsActive(u)) continue;
      const q = quote(u.amount, u.unitLabel, u.grams);
      if (best.source === "default" || q.perGram < best.perGram) best = { ...q, source: "user", sourceId: u.id };
    }
    out.set(f.id, best);
  }
  return out;
}

function nutrientPerGram(f: Food, n: NutrientId, bound: "mid" | "low" | "high"): number {
  const band = f.bands?.[n];
  const v = bound === "low" && band ? band.p10 : bound === "high" && band ? band.p90 : f.per100g[n];
  return (v ?? 0) / 100;
}

/** What counts toward a minimum: the amount times the food's absorption factor (SPEC §5.15). Maxima use the full amount. */
function countedPerGram(f: Food, n: NutrientId, bound: "mid" | "low" | "high"): number {
  return nutrientPerGram(f, n, bound) * absorbFactor(f, n);
}

/**
 * Protein-dense foods (grams of protein per gram) whose protein counts toward the daily protein target only when they
 * are eaten every day (SPEC §5.18). Below this, a food's protein always counts: eaten a few times a week it adds at
 * most a few grams on those days.
 */
export const DAILY_PROTEIN_DENSE = 0.05;

/** "Same every day" (SPEC §5.18): at most this many foods (seasonings and fats aside) may be eaten only some days. */
export const SAME_DAY_EXTRAS = 3;

/**
 * Daily amounts (SPEC §5.18). `daily(f)` is a binary that is 1 only when food f is eaten at least one serving every day
 * (x_f ≥ serving · daily_f), or undefined when it can't be (shelf life, weekly caps). `counted(f, perGram, name)` is
 * a column holding f's amount of a nutrient that counts only when f is eaten daily (q ≤ perGram · x_f and
 * ≤ perGram · max · daily_f). Protein targets hold every day: the body keeps no protein store, and training outcomes
 * follow a consistent daily intake. So protein-dense foods count toward the protein target only when daily; foods
 * eaten a few times a week (fish twice a week) are extra on those days.
 */
function dailyAmounts(lp: LpBuilder, x: Map<string, number>, ub: Map<string, number>, scale: number) {
  const cols = new Map<string, number | undefined>();
  const daily = (f: Food): number | undefined => {
    if (cols.has(f.id)) return cols.get(f.id);
    const serving = f.caps.minServingG * scale;
    let d: number | undefined;
    if (serving <= ub.get(f.id)!) {
      d = lp.addCol(`daily_${f.id}`, 0, 1, true);
      lp.addRow(`daily_${f.id}`, [[x.get(f.id)!, 1], [d, -serving]], 0, Infinity);
    }
    cols.set(f.id, d);
    return d;
  };
  const counted = (f: Food, perGram: number, name: string): Array<[number, number]> => {
    const d = daily(f);
    if (d === undefined) return [];
    const max = ub.get(f.id)!;
    const q = lp.addCol(`${name}_${f.id}`, 0, perGram * max);
    lp.addRow(`${name}_x_${f.id}`, [[q, 1], [x.get(f.id)!, -perGram]], -Infinity, 0);
    lp.addRow(`${name}_d_${f.id}`, [[q, 1], [d, -perGram * max]], -Infinity, 0);
    return [[q, 1]];
  };
  return { daily, counted };
}

interface Built {
  lp: LpBuilder;
  x: Map<string, number>;
  y: Map<string, number>;
  slackBy: Map<NutrientId, number>;
  /** Soft floors pursued with micronutrients: fruit and vegetables vs the template, pregnancy seafood (audit round 3). */
  extraSlack: Array<[number, number]>;
  costTerms: Array<[number, number]>;
  /** Cost objective with form-preference weights (SPEC §5.12); budget rows use the real costTerms. */
  costObjTerms: Array<[number, number]>;
  feasibilityTerms: Array<[number, number]>;
  diversityTerms: Array<[number, number]>;
  varietyCol?: number;
  templateTerms: Array<[number, number]>;
  prefTerms: Array<[number, number]>;
  tripTerms: Array<[number, number]>;
  varyTerms: Array<[number, number]>;
  shuffleTerms: Array<[number, number]>;
  /** One term per included food whose form the user would rather avoid (SPEC §5.12). */
  avoidFormTerms: Array<[number, number]>;
  /** Usual foods and amounts (SPEC §5.17) plus the picked cuisines' familiar-food bonus (SPEC §5.14), dollars a week. */
  familiarTerms: Array<[number, number]>;
  /** The "familiar" stage objective: familiarTerms plus the week's cost, so familiarity is worth only so many dollars of the band. */
  familiarObjTerms: Array<[number, number]>;
  /** Round-out shortfall columns valued in dollars a week (SPEC §5.15); Balanced default plans only. */
  roundOutTerms: Array<[number, number]>;
  roundOutObjTerms: Array<[number, number]>;
  roundOutCols: Partial<Record<RoundOutId, number>>;
  /** Sodium the pantry reservation had to give up (mg/day), minimized right after the nutrition stages (SPEC §5.14). */
  reserveTerms: Array<[number, number]>;
  /**
   * Every day, not just on average (SPEC §5.18): slack for protein from daily foods, and for "same every day" calories
   * from daily foods and the extras. Its own stage after every nutrition stage, so it never costs another target.
   */
  dailyTerms: Array<[number, number]>;
  /** Whole-portion shaping (SPEC §5.14): grams per serving by food, for the "portions" stage. Empty when it doesn't apply. */
  portionShape: Map<string, number>;
  /** Packages-per-trip columns for trip-bound packaged foods, one per package size (SPEC §5.9). */
  packs: Map<string, Array<{ col: number; opt: PackOption }>>;
  budgetDay: number;
  foods: Food[];
  integer: boolean;
}

const PROTEINISH: TemplateGroupId[] = ["meat_poultry", "eggs", "seafood", "nuts_seeds", "soy", "legumes", "dairy"];

function build(req: PlanRequest, t: Targets, foods: Food[], prices: Map<string, PriceInfo>, cm: CuisineModel | null = null, portions: Map<string, FoodPortion> | null = null): Built {
  const p = req.profile;
  const integer = !req.fixedSet;
  const mode = req.mode ?? "default";
  const lp = new LpBuilder();
  const E = t.kcalBasket;
  const budgetDay = p.budget.amount / (t.weeks * 7);
  const x = new Map<string, number>();
  const y = new Map<string, number>();
  const ub = new Map<string, number>();
  const locked = new Set(p.likedFoods.filter((l) => l.locked).map((l) => l.foodId));
  const shop = shoppingOf(p);
  const W = tripWindow(shop);
  // Household scale (SPEC §5.10): per-person common-sense caps grow with the household's energy.
  const scale = t.household?.scale ?? 1;
  // "Same every day" (SPEC §5.18): calories too come from foods eaten daily, with only a few extras.
  const same = p.eatingRhythm === "same" && integer;

  for (const f of foods) {
    // Shelf-life cap (SPEC §5.9): a daily amount only on the days the food is still good.
    const shelf = usableDays(f, shop) / W;
    // Oil and butter: at most twice what 90% of US adults who use it have in a day (NHANES), for this energy.
    const fatCap = f.group === "fat-oil" && f.usual?.g90 ? 2 * f.usual.g90 * (t.kcalBasket / 2000) : Infinity;
    const max = Math.min(f.caps.maxGPerDay * scale * shelf, f.caps.maxGPerWeek ? (f.caps.maxGPerWeek * scale) / 7 : Infinity, fatCap);
    ub.set(f.id, max);
    // A food that's included must be at least two servings a week (daily average), so foods eaten a few
    // times a week (fish, liver, cheese) fit; display rounding and packages handle the rest.
    const minDay = Math.min((f.caps.minServingG * MIN_SERVINGS_PER_WEEK) / 7, max);
    x.set(f.id, lp.addCol(`x_${f.id}`, 0, max));
    if (integer) {
      const yi = lp.addCol(`y_${f.id}`, locked.has(f.id) ? 1 : 0, 1, true);
      y.set(f.id, yi);
      lp.addRow(`ub_${f.id}`, [[x.get(f.id)!, 1], [yi, -max]], -Infinity, 0);
      lp.addRow(`lb_${f.id}`, [[x.get(f.id)!, 1], [yi, -Math.min(minDay, max)]], 0, Infinity);
    } else if (locked.has(f.id)) {
      lp.cols[x.get(f.id)!]!.lb = Math.min((f.caps.minServingG * MIN_SERVINGS_PER_WEEK) / 7, max);
    }
  }

  const feasibilityTerms: Array<[number, number]> = [];
  const dailyOf = dailyAmounts(lp, x, ub, scale);
  const dailyTerms: Array<[number, number]> = [];
  // Nutrient-share diversity is solved after protein and micronutrients: adequacy beats diversity.
  const diversityTerms: Array<[number, number]> = [];
  const elastic = (name: string, weight: number) => {
    const c = lp.addCol(`el_${name}`, 0, Infinity);
    feasibilityTerms.push([c, weight]);
    return c;
  };
  const sumBy = (fn: (f: Food) => number): Array<[number, number]> => foods.map((f) => [x.get(f.id)!, fn(f)]);

  // Energy ±3% (elastic, weighted per kcal relative to target)
  const eRow = sumBy((f) => f.per100g.energy_kcal / 100);
  const eLo = elastic("energy_lo", 100 / E);
  const eHi = elastic("energy_hi", 100 / E);
  lp.addRow("energy_lo", [...eRow, [eLo, 1]], 0.97 * E, Infinity);
  if (same) {
    const sk = lp.addCol("s_daily_kcal", 0, 1);
    lp.addRow("daily_kcal", [...foods.flatMap((f) => (f.per100g.energy_kcal > 0 ? dailyOf.counted(f, f.per100g.energy_kcal / 100, "dkcal") : [])), [sk, 0.97 * E]], 0.97 * E, Infinity);
    dailyTerms.push([sk, 1]);
  }
  lp.addRow("energy_hi", [...eRow, [eHi, -1]], -Infinity, 1.03 * E);

  // Macro bands ±5 percentage points of basket energy
  const band = (name: string, kcalPerG: number, nut: NutrientId, pct: number, floorPct = 0) => {
    const row = sumBy((f) => (kcalPerG * f.per100g[nut]) / 100);
    const lo = elastic(`${name}_lo`, 50 / E);
    const hi = elastic(`${name}_hi`, 50 / E);
    lp.addRow(`${name}_lo`, [...row, [lo, 1]], Math.max(0, pct - 0.05, floorPct) * E, Infinity);
    lp.addRow(`${name}_hi`, [...row, [hi, -1]], -Infinity, (pct + 0.05) * E);
  };
  band("carb", 4, "carb_g", t.carbPct, t.carbMinPct ?? 0);
  band("fat", 9, "fat_g", t.fatPct);
  const sat = elastic("satfat", 20 / E);
  lp.addRow("satfat", [...sumBy((f) => (9 * f.per100g.satfat_g) / 100), [sat, -1]], -Infinity, t.satFatMaxPct * E);
  lp.addRow("added_sugar", sumBy((f) => (4 * f.per100g.added_sugar_g) / 100), -Infinity, t.addedSugarMaxPct * E);

  // Nutrient minimums (soft, bucketed) and maximums (hard)
  const slackBy = new Map<NutrientId, number>();
  const reserveTerms: Array<[number, number]> = [];
  const conservative = p.conservativeMode;
  const stretch = mode === "stretch";
  for (const nt of t.nutrients) {
    const hasSource = foods.some((f) => f.per100g[nt.nutrient] > 0);
    // Supplement doses (SPEC §5.13): food supplies what the dose doesn't.
    const dose = nt.supplementDose ?? 0;
    const ntMin = nt.min !== undefined ? nt.min - dose : undefined;
    if (ntMin !== undefined && ntMin > 0 && nt.counted && hasSource) {
      const s = lp.addCol(`s_${nt.nutrient}`, 0, 1);
      slackBy.set(nt.nutrient, s);
      const amount = sumBy((f) => countedPerGram(f, nt.nutrient, conservative ? "low" : "mid"));
      if (nt.nutrient === "protein_g" && integer) {
        // Daily protein (SPEC §5.18): the same target, from foods eaten every day; pursued in the "daily" stage.
        const daily = foods.flatMap((f): Array<[number, number]> => {
          const pg = countedPerGram(f, "protein_g", conservative ? "low" : "mid");
          return pg <= 0 ? [] : pg < DAILY_PROTEIN_DENSE ? [[x.get(f.id)!, pg]] : dailyOf.counted(f, pg, "dprot");
        });
        const sd = lp.addCol("s_daily_protein", 0, 1);
        lp.addRow("daily_protein", [...daily, [sd, ntMin]], ntMin, Infinity);
        dailyTerms.push([sd, 1]);
      }
      if (nt.nutrient === "iron_mg" && t.ironRamp) {
        // Iron ramp (SPEC §5.15): need = R − c·m, where R is the no-meat requirement (maxFactor × RDA, under the UL)
        // and m ≤ full is the cooked meat, fish and poultry credited, so m = full brings the need back to the RDA.
        const full = t.ironRamp.fullCreditCookedGPerDay * scale;
        const R = Math.max(ntMin, Math.min(t.ironRamp.maxFactor * (nt.min ?? 0), nt.max ?? Infinity) - dose);
        const m = lp.addCol("iron_mfp_credit", 0, full);
        lp.addRow("iron_mfp_credit", [[m, 1], ...sumBy((f) => -cookedMfpPerGram(f))], -Infinity, 0);
        lp.addRow(`min_${nt.nutrient}`, [...amount, [m, (R - ntMin) / full], [s, R]], R, Infinity);
      } else lp.addRow(`min_${nt.nutrient}`, [...amount, [s, ntMin]], ntMin, Infinity);
      // Diversity: no food supplies > 40% of a nutrient, unless fewer than 3 meaningful sources (SPEC §5.2)
      if (integer) {
        const meaningful = foods.filter((f) => countedPerGram(f, nt.nutrient, "mid") * ub.get(f.id)! >= 0.1 * ntMin);
        const capped = meaningful.filter((f) => countedPerGram(f, nt.nutrient, "mid") * ub.get(f.id)! > 0.4 * ntMin);
        if (meaningful.length >= 3 && capped.length) {
          // One helper column holds the nutrient total, so each share row has 3 entries instead of one per food
          // (backend audit P1: share rows were 77% of nonzeros and grew with foods²).
          const total = lp.addCol(`tot_${nt.nutrient}`, 0, Infinity);
          lp.addRow(`tot_${nt.nutrient}`, [...sumBy((g) => countedPerGram(g, nt.nutrient, "mid")), [total, -1]], 0, 0);
          for (const f of capped) {
            const sl = lp.addCol(`el_share_${nt.nutrient}_${f.id}`, 0, Infinity);
            diversityTerms.push([sl, 1 / ntMin]);
            lp.addRow(`share_${nt.nutrient}_${f.id}`, [[x.get(f.id)!, countedPerGram(f, nt.nutrient, "mid")], [total, -0.4], [sl, -1]], -Infinity, 0);
          }
        }
      }
    }
    if (nt.max !== undefined && !nt.supplementOverUl) {
      const row = sumBy((f) => nutrientPerGram(f, nt.nutrient, conservative ? "high" : "mid"));
      const reserve = nt.nutrient === "sodium_mg" && cm?.reserve ? cm.reserve.sodiumMgPerDay : 0;
      if (reserve > 0) {
        // Pantry sodium (SPEC §5.14, research §5.3): foods get the limit minus the kit's estimated share. The limit itself
        // stays hard (the give is bounded by the reservation). The reservation is pursued in its own stage right after
        // the nutrition stages, so it never costs a nutrient target and never makes a plan infeasible.
        const el = lp.addCol("pantry_sodium", 0, reserve);
        reserveTerms.push([el, 1]);
        lp.addRow(`max_${nt.nutrient}`, [...row, [el, -1]], -Infinity, nt.max - dose - reserve);
      } else lp.addRow(`max_${nt.nutrient}`, row, -Infinity, nt.max - dose);
    }
  }
  void stretch;

  // Red & processed meat ≤ 350 g/week (NNR 2023)
  // "Use ordinary amounts" (SPEC §5.18): a food-pattern group kept at its usual high, scaled to the basket's energy.
  // Elastic, so a cap that can't hold with every target met never makes the plan infeasible.
  for (const [g, per2000] of Object.entries(p.amountCaps ?? {}) as Array<[TemplateGroupId, number]>) {
    const row = foods.filter((f) => (f.equiv[g] ?? 0) > 0).map((f) => [x.get(f.id)!, f.equiv[g]! / 100] as [number, number]);
    if (row.length) lp.addRow(`amount_cap_${g}`, [...row, [elastic(`amount_cap_${g}`, 50 / Math.max(per2000, 0.1)), -1]], -Infinity, (per2000 * E) / 2000);
  }
  const red = foods.filter((f) => f.tags.redMeat || f.tags.processedMeat);
  if (red.length) lp.addRow("red_meat", red.map((f) => [x.get(f.id)!, 1] as [number, number]), -Infinity, 50 * scale);
  // Rice arsenic: one weekly budget across rice types (SPEC §5.15). A locked rice wins only as far as the lock forces
  // it in: the budget grows by the locked minimum, so the plan never adds more rice on top of it.
  const rice = foods.filter((f) => (f.iAsUgPerG ?? 0) > 0);
  const lockedIas = rice.filter((f) => locked.has(f.id)).reduce((s, f) => s + f.iAsUgPerG! * Math.min((f.caps.minServingG * MIN_SERVINGS_PER_WEEK) / 7, ub.get(f.id)!), 0);
  if (rice.length) lp.addRow("rice_arsenic", rice.map((f) => [x.get(f.id)!, f.iAsUgPerG!] as [number, number]), -Infinity, (RICE_IAS_UG_PER_WEEK / 7) * scale + lockedIas);
  // FDA/EPA: 8–12 oz seafood a week for pregnant, breastfeeding or could-become-pregnant users (340 g/week)
  const fish = foods.filter((f) => f.tags.allergens.includes("fish") || f.tags.allergens.includes("shellfish"));
  // Households: each pregnant-like adult's and child's energy share of the seafood stays within their limit (§5.10).
  const seafoodCap = t.household?.seafoodMaxGPerDay ?? (p.lifeStage !== "none" || p.couldBecomePregnant ? 340 / 7 : undefined);
  if (fish.length && seafoodCap !== undefined) lp.addRow("seafood_lifestage", fish.map((f) => [x.get(f.id)!, 1] as [number, number]), -Infinity, seafoodCap);
  // FDA/EPA advise at least 8 oz seafood a week in pregnancy and breastfeeding: a soft floor, pursued like a
  // micronutrient, inside the cap above (persona audit P1).
  const extraSlack: Array<[number, number]> = [];
  const pregnantLikeAdult = p.lifeStage !== "none" || p.couldBecomePregnant === true;
  if (fish.length && pregnantLikeAdult && (p.eatingPattern === "omnivore" || p.eatingPattern === "pescatarian")) {
    const floor = Math.min(227 / 7, seafoodCap ?? Infinity);
    const sf = lp.addCol("s_seafood", 0, 1);
    lp.addRow("seafood_floor", [...fish.map((f) => [x.get(f.id)!, 1] as [number, number]), [sf, floor]], floor, Infinity);
    extraSlack.push([sf, 1]);
  }
  // B12 at 51+: at least half from fortified foods or a supplement (SPEC §5.15), pursued like a micronutrient.
  const b12Need = (t.b12FortifiedMin ?? 0) - (t.nutrients.find((n) => n.nutrient === "vit_b12_ug")?.supplementDose ?? 0);
  const fortB12 = foods.filter((f) => f.tags.fortified?.includes("vit_b12_ug"));
  if (b12Need > 0 && fortB12.length) {
    const sb = lp.addCol("s_b12_fortified", 0, 1);
    lp.addRow("b12_fortified", [...fortB12.map((f) => [x.get(f.id)!, nutrientPerGram(f, "vit_b12_ug", "mid")] as [number, number]), [sb, b12Need]], b12Need, Infinity);
    extraSlack.push([sb, 1]);
  }
  const good = foods.filter((f) => f.tags.fishMercury === "good");
  if (good.length && t.household?.goodFishMaxGPerDay !== undefined) lp.addRow("good_fish", good.map((f) => [x.get(f.id)!, 1] as [number, number]), -Infinity, t.household.goodFishMaxGPerDay);

  // Anti-collapse: kcal share ≤ 25% (and cost share ≤ 25%) per food
  // Lazily created total columns keep the share rows sparse (3 entries each).
  let kcalTot: number | undefined;
  let costTot: number | undefined;
  const kcalTotal = () => {
    if (kcalTot === undefined) {
      kcalTot = lp.addCol("tot_kcal", 0, Infinity);
      lp.addRow("tot_kcal", [...sumBy((g) => g.per100g.energy_kcal / 100), [kcalTot, -1]], 0, 0);
    }
    return kcalTot;
  };
  const costTotal = () => {
    if (costTot === undefined) {
      costTot = lp.addCol("tot_cost", 0, Infinity);
      lp.addRow("tot_cost", [...sumBy((g) => prices.get(g.id)!.perGram), [costTot, -1]], 0, 0);
    }
    return costTot;
  };
  for (const f of foods) {
    const e = f.per100g.energy_kcal / 100;
    if (e * ub.get(f.id)! > 0.25 * E) {
      const sl = elastic(`kshare_${f.id}`, 5 / E);
      lp.addRow(`kshare_${f.id}`, [[x.get(f.id)!, e], [kcalTotal(), -0.25], [sl, -1]], -Infinity, 0);
    }
    const pg = prices.get(f.id)!.perGram;
    if (pg * ub.get(f.id)! > 0.25 * Math.min(budgetDay, 3)) {
      const sl = elastic(`cshare_${f.id}`, 5 / Math.max(budgetDay, 1));
      lp.addRow(`cshare_${f.id}`, [[x.get(f.id)!, pg], [costTotal(), -0.25], [sl, -1]], -Infinity, 0);
    }
  }

  // Integer structure: distinct foods, groups, plants
  let varietyCol: number | undefined;
  if (integer) {
    // "Same every day" drops the minimum number of different foods: a short list eaten daily (SPEC §5.18).
    if (!same) {
      const minDistinct = Math.min(req.minDistinct ?? 15, foods.length);
      const dShort = elastic("distinct", 3);
      lp.addRow("distinct", [...foods.map((f) => [y.get(f.id)!, 1] as [number, number]), [dShort, 1]], minDistinct, Infinity);
    } else {
      // Only a few foods eaten some days, not daily (seasonings and fats aside, which are used in small amounts).
      const extras: Array<[number, number]> = [];
      for (const f of foods) {
        if (f.group === "fat-oil" || f.group === "other") continue;
        extras.push([y.get(f.id)!, 1]);
        const d = dailyOf.daily(f);
        if (d !== undefined) extras.push([d, -1]);
      }
      const over = lp.addCol("same_extras_over", 0, Infinity);
      lp.addRow("same_extras", [...extras, [over, -1]], -Infinity, SAME_DAY_EXTRAS);
      dailyTerms.push([over, 0.1]);
    }
    // One form of a food a week (SPEC §5.2): not two tunas or dried and canned chickpeas; locks win.
    for (const g of SAME_FOOD) {
      const ids = g.filter((id) => y.has(id));
      if (ids.length > 1 && ids.filter((id) => locked.has(id)).length < 2) lp.addRow(`same_food_${ids[0]}`, ids.map((id) => [y.get(id)!, 1] as [number, number]), -Infinity, 1);
    }
    const groups = new Map<FoodGroup, Food[]>();
    for (const f of foods) groups.set(f.group, [...(groups.get(f.group) ?? []), f]);
    const wCols: Array<[number, number]> = [];
    for (const [g, fs] of groups) {
      const w = lp.addCol(`w_${g}`, 0, 1, true);
      wCols.push([w, 1]);
      for (const f of fs) lp.addRow(`wg_${f.id}`, [[y.get(f.id)!, 1], [w, -1]], -Infinity, 0);
      lp.addRow(`wmin_${g}`, [...fs.map((f) => [y.get(f.id)!, 1] as [number, number]), [w, -Math.min(2, fs.length)]], 0, Infinity);
    }
    const gShort = elastic("groups", 3);
    lp.addRow("groups", [...wCols, [gShort, 1]], Math.min(4, groups.size), Infinity);
    // Plants: distinct plant keys, only when the opt-in 30-plants target is on (SPEC v0.5): otherwise these integer
    // columns would only slow the solve.
    if (t.plantsTarget > 0) {
    const keys = new Map<string, Food[]>();
    for (const f of foods) if (f.tags.plantKey) keys.set(f.tags.plantKey, [...(keys.get(f.tags.plantKey) ?? []), f]);
    const zCols: Array<[number, number]> = [];
    for (const [k, fs] of keys) {
      const z = lp.addCol(`z_${k}`, 0, 1, true);
      zCols.push([z, 1]);
      lp.addRow(`z_${k}`, [[z, 1], ...fs.map((f) => [y.get(f.id)!, -1] as [number, number])], -Infinity, 0);
    }
    varietyCol = lp.addCol("v_plants", 0, t.plantsTarget);
    lp.addRow("plants", [...zCols, [varietyCol, 1]], t.plantsTarget, Infinity);
    }
  }

  // Budget (hard via heavy elastic penalty; removed in stretch mode)
  // Trip-bound packaged foods (SPEC §5.9): pay for whole packages each trip; what can't be eaten in time is spoilage.
  const packs = new Map<string, Array<{ col: number; opt: PackOption }>>();
  const costTerms: Array<[number, number]> = [];
  const costObjTerms: Array<[number, number]> = [];
  for (const f of foods) {
    const pr = prices.get(f.id)!;
    const packaged = pr.kind === "package" || pr.kind === "volume";
    const fw = formWeight(f, p.formPrefs);
    const opts = packaged && isTripBound(f, shop) ? packOptions(f, req.userPrices) : [];
    if (opts.length) {
      // Whole packages every trip, in any size the user can buy; integer even in the first (fixed-set) result,
      // so the quick result and the refined one agree on cost (round 2 audit P2).
      const perTrip = (ub.get(f.id)! * W) / (1 - f.refusePct / 100);
      const cols = opts.map((opt, k) => ({ col: lp.addCol(`n_${f.id}_${k}`, 0, Math.ceil(perTrip / opt.packageGrams) + 1, true), opt }));
      packs.set(f.id, cols);
      lp.addRow(`pack_${f.id}`, [...cols.map((c) => [c.col, c.opt.packageGrams] as [number, number]), [x.get(f.id)!, -W / (1 - f.refusePct / 100)]], 0, Infinity);
      for (const c of cols) {
        costTerms.push([c.col, (shop.tripsPerWeek * c.opt.packagePrice) / 7]);
        costObjTerms.push([c.col, ((shop.tripsPerWeek * c.opt.packagePrice) / 7) * fw]);
      }
    } else {
      costTerms.push([x.get(f.id)!, pr.perGram]);
      costObjTerms.push([x.get(f.id)!, pr.perGram * fw]);
    }
  }
  if (mode !== "stretch") {
    const b = elastic("budget", 200 / Math.max(budgetDay, 0.5));
    lp.addRow("budget", [...costTerms, [b, -1]], -Infinity, budgetDay);
  }

  // Template deviation (SPEC §5.7): asymmetric, relative to the target amount
  const templateTerms: Array<[number, number]> = [];
  if (req.template) {
    const highProtein = t.proteinG / (t.household?.weightKg ?? p.weightKg) > 1.2;
    for (const [g, target] of Object.entries(req.template.daily) as Array<[TemplateGroupId, number]>) {
      if (!(target > 0)) continue;
      // U.S.- and Mediterranean-style tables count eggs inside "meats, poultry, eggs" (no separate eggs row).
      const eggsInMeat = g === "meat_poultry" && req.template.daily.eggs === undefined;
      const coef = (f: Food) => ((f.equiv[g] ?? 0) + (eggsInMeat ? f.equiv.eggs ?? 0 : 0)) / 100;
      const contributors = foods.filter((f) => coef(f) > 0);
      if (!contributors.length) continue; // group emptied by restrictions: drop the term
      const dU = lp.addCol(`tu_${g}`, 0, Infinity);
      const dO = lp.addCol(`to_${g}`, 0, Infinity);
      lp.addRow(`tmpl_${g}`, [...contributors.map((f) => [x.get(f.id)!, coef(f)] as [number, number]), [dU, 1], [dO, -1]], target, target);
      const overW = g === "red_processed_meat" ? 2 : highProtein && PROTEINISH.includes(g) ? 0 : 0.5;
      templateTerms.push([dU, 1 / target], [dO, overW / target]);
    }
  }

  // First trip: each included food means buying at least one package. Among equally good plans, prefer
  // fewer and cheaper packages so the checkout total stays close to the week's share (UI audit P0).
  if (req.template) {
    const d = req.template.daily;
    const sumEq = (groups: TemplateGroupId[]) => foods.map((f) => [x.get(f.id)!, groups.reduce((a, g) => a + (f.equiv[g] ?? 0), 0) / 100] as [number, number]).filter(([, v]) => v > 0);
    // Added fats capped at 1.5× the pattern's oils allowance: least-cost plans used canola oil for 13–20% of kcal.
    // Butter counts too, by its fat (81%): the Italian week had 3½ tbsp of oil and 2 of butter a day (F4).
    if ((d.oils ?? 0) > 0) {
      const fats = [...sumEq(["oils"]), ...foods.filter((f) => f.id === "butter").map((f) => [x.get(f.id)!, f.per100g.fat_g / 100] as [number, number])];
      if (fats.length) lp.addRow("oils_cap", fats, -Infinity, 1.5 * d.oils! * scale);
    }
    // Legumes at most 3 cup-equivalents a day (more for a bigger appetite): the vegetarian week had 4¼ cups of
    // cooked beans, lentils and split peas a day and 72 g of fiber (F3).
    const legumes = sumEq(["legumes"]);
    if (legumes.length) lp.addRow("legumes_cap", legumes, -Infinity, 3 * Math.max(1, t.kcalBasket / (2600 * scale)) * scale);
    // Dairy (milk, yogurt, cheese, soy milk) at most 4 cup-equivalents a day, 1 above the Dietary Guidelines' 3: the
    // vegetarian week reached 4.1 cups from milk, soy milk and yogurt together.
    const dairy = sumEq(["dairy"]);
    if (dairy.length) lp.addRow("dairy_cap", dairy, -Infinity, 4 * Math.max(1, t.kcalBasket / (2600 * scale)) * scale);
    // Fruit, vegetables and grains: soft floors at half the pattern's amounts, pursued with micronutrients. Grains
    // so that every week has bread, rice, pasta or oats (the vegetarian week had none, F3).
    const VEG: TemplateGroupId[] = ["veg_dark_green", "veg_red_orange", "veg_starchy", "veg_other"];
    for (const [name, groups] of [["fruit", ["fruit"]], ["veg", VEG], ["grain", ["grain_whole", "grain_refined"]]] as Array<[string, TemplateGroupId[]]>) {
      const target = groups.reduce((a, g) => a + (d[g] ?? 0), 0) * 0.5;
      const row = sumEq(groups);
      if (!(target > 0) || !row.length) continue;
      const sl = lp.addCol(`s_${name}`, 0, 1);
      lp.addRow(`${name}_floor`, [...row, [sl, target]], target, Infinity);
      extraSlack.push([sl, 1]);
    }
  }

  // First trip within the weekly budget (audit round 3, X2): whole packages of everything included plus one trip's
  // worth of what's sold by weight or item. Elastic with the same weight as the budget row, so a plan always exists.
  if (integer && mode !== "stretch") {
    const trip: Array<[number, number]> = [];
    for (const f of foods) {
      const pr = prices.get(f.id)!;
      const cols = packs.get(f.id);
      if (cols) { for (const c of cols) trip.push([c.col, c.opt.packagePrice]); continue; }
      // Split items are bought per trip; everything else is bought whole on the first trip (a full week).
      const split = shop.tripsPerWeek === 2 && (eatFirst(f, shop).useWithinDays !== undefined || isTripBound(f, shop));
      const days = split ? W : 7;
      if (pr.kind === "weight") {
        // Sold by weight: what's needed, to the quarter pound at checkout (a few cents).
        const ft = lp.addCol(`ft_${f.id}`, 0, Infinity);
        lp.addRow(`ftw_${f.id}`, [[ft, 1], [x.get(f.id)!, -pr.perGram * days]], 0, Infinity);
        trip.push([ft, 1]);
        continue;
      }
      // Packages and items: whole ones, as checkout charges them (F2: 2.1 boxes of pasta cost 3 boxes).
      const n = lp.addCol(`ftn_${f.id}`, 0, Math.ceil((ub.get(f.id)! * days) / (1 - f.refusePct / 100) / pr.packageGrams) + 1, true);
      lp.addRow(`ftn_${f.id}`, [[n, pr.packageGrams], [x.get(f.id)!, -days / (1 - f.refusePct / 100)]], 0, Infinity);
      trip.push([n, pr.packagePrice]);
    }
    const el = elastic("first_trip", 200 / Math.max(budgetDay * 7, 3.5));
    // Whole packages are counted exactly; 98% leaves room for weighed foods rounded to the quarter pound.
    lp.addRow("first_trip", [...trip, [el, -1]], -Infinity, 0.98 * budgetDay * 7);
  }

  const tripTerms: Array<[number, number]> = integer ? foods.map((f) => [y.get(f.id)!, prices.get(f.id)!.packagePrice / Math.max(budgetDay * 7, 1)] as [number, number]) : [];

  // Preferences: keep unlocked liked foods; discourage very large amounts
  const prefTerms: Array<[number, number]> = [];
  for (const f of foods) {
    prefTerms.push([x.get(f.id)!, 0.002 / Math.max(ub.get(f.id)!, 1)]);
    if (integer && p.likedFoods.some((l) => l.foodId === f.id && !l.locked)) prefTerms.push([y.get(f.id)!, -1]);
    // Form preferences also break ties among equally good plans (SPEC §5.12).
    const fp = formPrefFor(f, p.formPrefs);
    if (integer && fp) prefTerms.push([y.get(f.id)!, fp === "avoid" ? 0.5 : -0.25]);
    // Never buy packages the plan doesn't need (round 2 audit P1).
    for (const c of packs.get(f.id) ?? []) prefTerms.push([c.col, 0.01]);
  }

  // "Change it up" (SPEC §5.11): penalize foods from the previous plan; locked foods are exempt.
  const varyTerms: Array<[number, number]> = integer
    ? (req.vary?.avoid ?? []).filter((a) => y.has(a.foodId) && !locked.has(a.foodId) && !p.likedFoods.some((l) => l.foodId === a.foodId)).map((a) => [y.get(a.foodId)!, a.weight] as [number, number])
    : [];

  // Seeded variety: a random reward or penalty (−0.5…0.5) per unlocked, un-liked food. Runs after every real stage is locked.
  const shuffleTerms: Array<[number, number]> = integer && req.seed !== undefined
    ? foods.filter((f) => !locked.has(f.id) && !p.likedFoods.some((l) => l.foodId === f.id)).map((f) => [y.get(f.id)!, seededUnit(req.seed!, f.id) - 0.5] as [number, number])
    : [];

  // Usual foods and amounts (SPEC §5.17) and familiar foods (SPEC §5.14), one "familiar" stage for everyone: a charge per
  // food few people eat (integer model only), the picked cuisines' bonus per food their everyday dishes use, and a
  // charge for each amount above what people usually eat. Dollars a week, traded against the week's cost inside the
  // cost band. Kirby builds a grocery list, not a menu: it never counts or rewards complete dishes.
  const familiarTerms: Array<[number, number]> = [];
  if (integer && cm) for (const id of cm.familiarFoods) if (y.has(id)) familiarTerms.push([y.get(id)!, -(cm.familiarWeight.get(id) ?? FAMILIAR_FOOD_WEIGHT)]);
  const um = usualModel(foods, t, req.dishes, cm?.familiarFoods, req.profile.eatingPattern);
  if (integer) for (const [id, c] of um.charge) if (y.has(id)) familiarTerms.push([y.get(id)!, c]);
  for (const f of foods) {
    const high = um.highG.get(f.id);
    if (!high) continue;
    const over = lp.addCol(`over_${f.id}`, 0, Infinity);
    lp.addRow(`over_${f.id}`, [[x.get(f.id)!, 1], [over, -1]], -Infinity, high);
    familiarTerms.push([over, OVER_USUAL_PER_G90 / high]);
  }

  // Round-outs (SPEC §5.15, kind 3): Balanced headroom in an ordinary plan only (not "Cheapest week", trade-off modes
  // or matrix builds, which pass their own tolerance). Shortfalls in dollars a week per daily unit, like dish rewards.
  const roundOutTerms: Array<[number, number]> = [];
  const roundOutCols: Partial<Record<RoundOutId, number>> = {};
  if (mode === "default" && req.budgetTolerance === undefined && p.budgetMode !== "cheapest") {
    const coef = new Map(foods.map((f) => [f.id, roundOutCoef(f)]));
    const goals = roundOutGoals(req.template);
    const add = (id: RoundOutId, row: Array<[number, number]>, lo: number) => {
      const s = lp.addCol(`ro_${id}`, 0, Infinity);
      lp.addRow(`ro_${id}`, [...row, [s, 1]], lo, Infinity);
      roundOutTerms.push([s, ROUND_OUTS[id].dollarsPerUnit]);
      roundOutCols[id] = s;
    };
    for (const id of ["vegetables", "fruit", "nuts"] as const) {
      const goal = goals[id];
      const row = foods.filter((f) => coef.get(f.id)![id] > 0).map((f) => [x.get(f.id)!, coef.get(f.id)![id]] as [number, number]);
      if (goal && row.length) add(id, row, goal);
    }
    // Whole grains (rice excluded) ≥ half of all grains: Σ (whole − share·grain)·x + s ≥ 0.
    const share = ROUND_OUTS.wholeGrain.share;
    const wg = foods.filter((f) => coef.get(f.id)!.grain > 0).map((f) => [x.get(f.id)!, coef.get(f.id)!.wholeGrain - share * coef.get(f.id)!.grain] as [number, number]);
    if (wg.some(([, v]) => v > 0)) add("wholeGrain", wg, 0);
  }

  // Rewards are in dollars a week (FAMILIAR_FOOD_WEIGHT, ROUND_OUTS); the cost terms are per day.
  const weekCost = costObjTerms.map(([c, v]) => [c, v * 7] as [number, number]);
  const familiarObjTerms: Array<[number, number]> = familiarTerms.length ? [...familiarTerms, ...weekCost] : [];
  const roundOutObjTerms: Array<[number, number]> = roundOutTerms.length ? [...roundOutTerms, ...weekCost] : [];

  const avoidFormTerms: Array<[number, number]> = integer ? foods.filter((f) => formPrefFor(f, p.formPrefs) === "avoid" && !locked.has(f.id)).map((f) => [y.get(f.id)!, 1] as [number, number]) : [];

  const portionShape = new Map<string, number>();
  if (integer && portions && shapes(req)) for (const f of foods) { const g = portions.get(f.id)?.g; if (g && g > 0) portionShape.set(f.id, g); }

  return { lp, x, y, slackBy, extraSlack, costTerms, costObjTerms, avoidFormTerms, familiarTerms, roundOutTerms, roundOutObjTerms, roundOutCols, familiarObjTerms, reserveTerms, dailyTerms, feasibilityTerms, diversityTerms, varietyCol, templateTerms, prefTerms, tripTerms, varyTerms, shuffleTerms, portionShape, packs, budgetDay, foods, integer };
}

/** Whether this request gets the whole-portion stage: default mode, integer model, dish data, and the policy or override. */
function shapes(req: PlanRequest): boolean {
  if ((req.mode ?? "default") !== "default" || req.fixedSet || !req.dishes?.portions) return false;
  return req.portionShaping ?? shapingApplies(req.profile);
}

interface Stage {
  name: string;
  terms: Array<[number, number]>;
  relTol: number;
  absTol: number;
  /** What the lock row holds, when not the whole objective (the "dishes" stage locks its rewards, not its cost term). */
  lockTerms?: Array<[number, number]>;
}

function stagesFor(b: Built, t: Targets, req: PlanRequest): Stage[] {
  const mode = req.mode ?? "default";
  const pri: Priority[] = req.profile.priorities.length ? req.profile.priorities : ["protein", "micros", "budget", "variety"];
  const slack = (pred: (n: NutrientTarget) => boolean) =>
    t.nutrients.filter((n) => pred(n) && b.slackBy.has(n.nutrient)).map((n) => [b.slackBy.get(n.nutrient)!, 1] as [number, number]);
  const stages: Stage[] = [{ name: "feasibility", terms: b.feasibilityTerms, relTol: 0.001, absTol: 1e-4 }];
  // "Balanced basket" (the default, SPEC v0.5): later stages (template, preferences) may spend up to 25% above the
  // minimum cost for a basket closer to the USDA pattern. "Cheapest week" keeps the lock tight (2%, about the MIP gap).
  // This replaced "More usual basket", whose lock floor allowed up to the lower of 75% of the budget and 1.6× the
  // minimum. Explicit tolerances (matrix builds, trade-off modes) keep their exact meaning.
  const budgetTol = req.budgetTolerance ?? (req.profile.budgetMode === "cheapest" && mode === "default" ? 0.02 : 0.25);
  if (mode === "stretch" || mode === "balanced") {
    if (mode === "stretch") stages.push({ name: "all_targets", terms: [...slack(() => true), ...b.extraSlack], relTol: req.stretchSlack !== undefined ? 0.02 : 0.001, absTol: req.stretchSlack ?? 1e-3 });
    else stages.push({ name: "balanced", terms: [], relTol: 0.01, absTol: 1e-4 }); // max-shortfall handled in solve()
  }
  let costDone = false;
  let adequacyLeft = pri.filter((x) => x === "protein" || x === "micros").length;
  const diversity = () => {
    if (b.diversityTerms.length) stages.push({ name: "diversity", terms: b.diversityTerms, relTol: 0.01, absTol: 1e-3 });
  };
  for (const pr of pri) {
    // Stretch mode already settled every shortfall in "all_targets"; re-minimizing would undo its slack.
    if (mode === "stretch" && (pr === "protein" || pr === "micros")) {
      adequacyLeft--;
      if (adequacyLeft === 0) diversity();
      continue;
    }
    if (pr === "protein") stages.push({ name: "protein", terms: slack((n) => n.bucket === "protein"), relTol: 0.01, absTol: 1e-4 });
    else if (pr === "micros") stages.push({ name: "micros", terms: [...slack((n) => n.bucket === "micros"), ...b.extraSlack], relTol: 0.01, absTol: 1e-3 });
    else if (pr === "variety" && b.varietyCol !== undefined) stages.push({ name: "variety", terms: [[b.varietyCol, 1 / 30]], relTol: 0.0, absTol: 0.5 / 30 });
    else if (pr === "budget") {
      stages.push({ name: "cost", terms: b.costObjTerms, relTol: budgetTol, absTol: 0.01 });
      // Settle the first-trip (package) spend with the budget, before lower-ranked variety (UI audit P0).
      if (b.tripTerms.length) stages.push({ name: "trip", terms: b.tripTerms, relTol: 0.2, absTol: 0.05 });
      costDone = true;
    }
    if (pr === "protein" || pr === "micros") {
      adequacyLeft--;
      if (adequacyLeft === 0) diversity();
    }
  }
  // Pantry sodium reserve (SPEC §5.14): after every nutrition stage, so no target is traded for it, and before cost
  // wherever the ranking allows, so the week is costed with the seasonings' salt accounted for.
  if (b.reserveTerms.length) {
    const NUTRITION = ["feasibility", "all_targets", "balanced", "protein", "micros", "diversity"];
    let after = 0;
    stages.forEach((st, i) => { if (NUTRITION.includes(st.name)) after = i + 1; });
    stages.splice(after, 0, { name: "pantry_sodium", terms: b.reserveTerms, relTol: 0.01, absTol: 1 });
  }
  // Every day, not just on average (SPEC §5.18): after every nutrition stage, so daily protein (and for "same every
  // day", daily calories and few extras) never costs another target; before cost, so it isn't traded for money.
  if (b.dailyTerms.length) {
    const NUTRITION = ["feasibility", "all_targets", "balanced", "protein", "micros", "diversity", "pantry_sodium"];
    let after = 0;
    stages.forEach((st, i) => { if (NUTRITION.includes(st.name)) after = i + 1; });
    stages.splice(after, 0, { name: "daily", terms: b.dailyTerms, relTol: 0.01, absTol: 1e-3 });
  }
  if (!costDone) {
    stages.push({ name: "cost", terms: b.costObjTerms, relTol: budgetTol, absTol: 0.01 });
    if (b.tripTerms.length) stages.push({ name: "trip", terms: b.tripTerms, relTol: 0.2, absTol: 0.05 });
  }
  // "Change it up" runs right after nutrition (and diversity) and cost/trip are all settled, whatever the ranking
  // (round 2 audit P1), and before plant variety, which it would otherwise be unable to trade within.
  // Avoided food forms (SPEC §5.12) are settled at the same point, first: an avoided form stays only when nutrition
  // or cost needed it, never just to add plant variety or match the template.
  const settled = ["feasibility", "all_targets", "balanced", "protein", "micros", "diversity", "pantry_sodium", "daily", "cost", "trip"];
  let at = 0;
  stages.forEach((st, i) => { if (settled.includes(st.name)) at = i + 1; });
  const inserted: Stage[] = [];
  if (b.avoidFormTerms.length) inserted.push({ name: "forms", terms: b.avoidFormTerms, relTol: 0, absTol: 0.01 });
  if (b.varyTerms.length) inserted.push({ name: "variation", terms: b.varyTerms, relTol: 0, absTol: 0.01 });
  // Usual and familiar foods (SPEC §5.17, §5.14): after "Change it up", which is asked for this one plan, and before the seeded shuffle,
  // which is only a random pick among baskets the real stages found equal. Nutrition, diversity and cost/trip are locked.
  // Its amount terms are continuous, so the lock keeps a little slack for later stages (as round-outs do).
  if (b.familiarTerms.length) inserted.push({ name: "familiar", terms: b.familiarObjTerms, lockTerms: b.familiarTerms, relTol: 0.02, absTol: 0.1 });
  // Round-outs (SPEC §5.15) spend the headroom left after that small tiebreak.
  if (b.roundOutTerms.length) inserted.push({ name: "roundout", terms: b.roundOutObjTerms, lockTerms: b.roundOutTerms, relTol: 0.02, absTol: 0.25 });
  // Seeded variety goes last among these, so it only chooses among baskets the earlier stages found equal.
  if (b.shuffleTerms.length) inserted.push({ name: "shuffle", terms: b.shuffleTerms, relTol: 0, absTol: 0.01 });
  stages.splice(at, 0, ...inserted);
  if (b.templateTerms.length) stages.push({ name: "template", terms: b.templateTerms, relTol: 0.02, absTol: 1e-3 });
  // Locked only when the portions stage follows: with the basket fixed there, the slack lets it buy up to two more packages.
  stages.push({ name: "preferences", terms: b.prefTerms, relTol: 0, absTol: b.portionShape.size ? 0.02 : 0 });
  // Whole portions (SPEC §5.14): last, as a post-solve adjustment. The basket's foods are fixed and every stage above
  // stays locked (nutrition, diversity, cost band, trip, forms, variation, dishes, template), so only amounts move.
  if (b.portionShape.size) stages.push({ name: "portions", terms: [], relTol: 0, absTol: 0 });
  return stages;
}

/**
 * Familiar foods first (SPEC §5.17): solve within the curated pool (everyday and common foods), widening to uncommon
 * foods when the curated week costs more than FAMILIAR_COST_TOLERANCE above the uncommon one, and to every allowed food
 * only when no curated pool can meet every target within the budget. Cost alone never brings in rare foods: even the
 * cheapest week stays culinarily sensible. The cost check compares each curated pool's minimum cost, solving only as
 * far as the cost stage, so the plant-variety and nutrition stages ahead of it count (an LP relaxation misses them:
 * cheap rare plants make variety cheap). A fixed set (the matrix's quick result) was curated when the matrix was built,
 * so it is solved as given.
 */
export async function plan(req: PlanRequest): Promise<Blueprint> {
  if (req.fixedSet) return planIn(req, null);
  const t = req.targets ?? computeTargets(req.profile, req.dri);
  const cm = cuisineModel(req.profile, req.foods, t, req.dishes);
  const keep = [...req.profile.likedFoods.map((l) => l.foodId), ...(req.warmStart?.keys() ?? [])];
  const allowed = allowedFoods(req.profile, req.foods);
  const pools = curatedPools(allowed, req.dishes, cm?.familiarFoods, keep, req.profile.eatingPattern);
  const ok = (bp: Blueprint) => bp.status !== "infeasible" && !bp.overBudget && bp.targetsMet >= bp.targetsCounted;
  if (req.pool) {
    const p = pools.find((x) => x.label === req.pool) ?? pools[pools.length - 1]!;
    return { ...(await planIn({ ...req, targets: t }, p.ids)), pool: p.label };
  }
  let start = 0;
  const [familiar, uncommon] = pools;
  if (familiar?.label === "familiar" && uncommon?.label === "uncommon") {
    const minCost = async (ids: Set<string> | null) => {
      // The LP relaxation through the cost stage: exact (no time or node limit decides it), so the comparison is
      // like for like, and fast. It drops minimum servings and package sizes in both pools alike.
      const r = await planIn({ ...req, targets: t, stopAfterStage: "cost", relax: true }, ids);
      const c = r.stages.find((s) => s.name === "cost")?.objective;
      return r.status !== "infeasible" && c !== undefined && Number.isFinite(c) ? c : Infinity;
    };
    const wider = await minCost(uncommon.ids);
    if (Number.isFinite(wider) && (await minCost(familiar.ids)) > wider * (1 + familiarCostTolerance(req)) + 0.01) start = 1;
  }
  let bp: Blueprint | null = null;
  for (const pool of pools.slice(start)) {
    bp = await planIn({ ...req, targets: t }, pool.ids);
    if (ok(bp)) return { ...bp, pool: pool.label };
  }
  return { ...bp!, pool: "all" };
}

/**
 * How much more a week of everyday and common foods may cost than one that also uses uncommon foods (SPEC §5.17):
 * a little for "Cheapest week" (and tight explicit tolerances), more for the Balanced default.
 */
export const FAMILIAR_COST_TOLERANCE = { balanced: 0.15, cheapest: 0.05 } as const;
function familiarCostTolerance(req: PlanRequest): number {
  const tight = req.budgetTolerance !== undefined ? req.budgetTolerance <= 0.05 : req.profile.budgetMode === "cheapest";
  return tight ? FAMILIAR_COST_TOLERANCE.cheapest : FAMILIAR_COST_TOLERANCE.balanced;
}

async function planIn(req: PlanRequest, pool: Set<string> | null): Promise<Blueprint> {
  const t0 = performance.now();
  const highs = await loadHighs();
  const t = req.targets ?? computeTargets(req.profile, req.dri);
  let foods = allowedFoods(req.profile, req.foods);
  if (req.fixedSet) foods = foods.filter((f) => req.fixedSet!.includes(f.id));
  else if (req.neighbourhood) {
    const keep = new Set([...req.neighbourhood, ...req.profile.likedFoods.filter((l) => l.locked).map((l) => l.foodId)]);
    foods = foods.filter((f) => keep.has(f.id));
  }
  if (pool) foods = foods.filter((f) => pool.has(f.id) || req.profile.likedFoods.some((l) => l.locked && l.foodId === f.id));
  const prices = priceTable(foods, req.userPrices);
  if (!foods.length) return emptyBlueprint(req, t, t0);
  // From the whole food list, so the quick result and the refined one reserve the same pantry sodium.
  const cm = cuisineModel(req.profile, req.foods, t, req.dishes);

  // Real-world portions (SPEC §5.14): from the whole food list, so the quick and refined results agree.
  const portions = req.dishes?.portions ? portionTable(req.profile, req.foods, req.dishes) : null;

  let result = runModel(highs, build(req, t, foods, prices, cm, portions), t, req);
  // Fixed-set LP: drop foods below their minimum serving and re-solve once (SPEC §5.8)
  if (req.fixedSet) {
    const small = result.amounts.filter(([id, g]) => g > 0 && g < foods.find((f) => f.id === id)!.caps.minServingG * MIN_SERVINGS_PER_WEEK / 7 * 0.5).map(([id]) => id);
    if (small.length && small.length < foods.length - 3) {
      foods = foods.filter((f) => !small.includes(f.id));
      result = runModel(highs, build(req, t, foods, prices, cm, portions), t, req);
    }
  }
  return toBlueprint(req, t, foods, prices, result, t0, cm, portions);
}

interface RunResult {
  amounts: Array<[string, number]>;
  /** Packages per trip by size, for trip-bound packaged foods. */
  packs: Map<string, Array<{ n: number; opt: PackOption }>>;
  stages: Blueprint["stages"];
  ok: boolean;
}

function runModel(highs: Awaited<ReturnType<typeof loadHighs>>, b: Built, t: Targets, req: PlanRequest): RunResult {
  if (req.relax) {
    for (const c of b.lp.cols) c.integer = false;
    b.integer = false;
  }
  const nCols = b.lp.cols.length;
  const model = b.lp.toModel(highs, new Float64Array(nCols));
  const stagesOut: Blueprint["stages"] = [];
  const limit = req.timeLimitSec ?? 4;
  try {
    model.options.set({ output_flag: false, mip_rel_gap: 0.01, presolve: "on" });
    const all = stagesFor(b, t, req);
    const stop = req.stopAfterStage ? all.findIndex((s) => s.name === req.stopAfterStage) : -1;
    const stages = stop >= 0 ? all.slice(0, stop + 1) : all;
    let last: Float64Array | null = null;
    if (req.warmStart && b.integer) {
      const idx: number[] = [];
      const val: number[] = [];
      for (const [id, g] of req.warmStart) {
        const yi = b.y.get(id);
        if (yi !== undefined) {
          idx.push(yi);
          val.push(g > 0 ? 1 : 0);
        }
      }
      if (idx.length) {
        const order = idx.map((v, i) => [v, val[i]!] as const).sort((a, b2) => a[0] - b2[0]);
        model.setSolution({ indices: order.map((o) => o[0]), values: order.map((o) => o[1]) });
      }
    }
    // Adequacy stages get the most time and one retry: a timed-out micronutrient stage used to surface as a real
    // shortfall on a busy phone (persona audit P0). Refinement stages split what's left.
    const ADEQUACY = ["feasibility", "protein", "micros", "all_targets", "balanced"];
    const perStage = Math.max(0.5, limit / stages.length);
    const adequacyTime = Math.max(1.5, perStage * 2);
    let ok = false;
    for (const st of stages) {
      const s0 = performance.now();
      let terms = st.terms;
      let shaped: ShapeCols | null = null;
      if (st.name === "portions") {
        if (!last) continue;
        shaped = addShapeCols(model, b, last, highs.infinity);
        if (!shaped.terms.length) continue;
        terms = shaped.terms;
        last = shaped.start;
      }
      if (st.name === "balanced") {
        // minimize the maximum normalized shortfall: m ≥ s_n for all n
        model.addCol(0, 0, 1, { indices: [], values: [] });
        const m = model.getDimensions().numCols - 1;
        for (const s of b.slackBy.values()) model.addRow(-highs.infinity, 0, { indices: [Math.min(s, m), Math.max(s, m)], values: s < m ? [1, -1] : [-1, 1] });
        terms = [[m, 1]];
      }
      if (!terms.length) continue;
      const cost = new Float64Array(model.getDimensions().numCols);
      for (const [c, w] of terms) cost[c] = (cost[c] ?? 0) + w;
      model.changeColsCost({ kind: "range", from: 0, to: cost.length - 1 }, cost);
      // Adequacy stages need a tight gap; cost and trip 3%; refinements 5%. The cost stage gets double time.
      const gap = ["feasibility", "protein", "micros", "all_targets", "balanced"].includes(st.name) ? 0.01 : st.name === "cost" || st.name === "trip" ? 0.03 : st.name === "portions" ? 0 : 0.05;
      // Work-limited mode (reproducible: same input, same plan on any machine) caps search nodes per stage, with time
      // only as a backstop. It's 4–6× slower than the interactive time limits, so builds and tests use it, not the UI.
      if (req.workLimit) model.options.set({ time_limit: req.workLimit.backstopSec ?? 120, mip_max_nodes: req.workLimit.nodes, mip_rel_gap: gap });
      // The user-requested stages ("Change it up", avoided forms) get adequacy time too: they're the point of the request.
      else model.options.set({ time_limit: ADEQUACY.includes(st.name) || st.name === "variation" || st.name === "forms" || st.name === "familiar" || st.name === "shuffle" ? adequacyTime : st.name === "cost" ? Math.max(1.5, perStage * 3) : perStage, mip_rel_gap: gap });
      if (last) model.setSolution({ colValue: padTo(last, cost.length) });
      let r = model.run();
      let statusName = Object.entries(highs.constants.modelStatus).find(([, v]) => v === r.modelStatus)?.[0] ?? String(r.modelStatus);
      if (!req.workLimit && statusName === "timeLimit" && ADEQUACY.includes(st.name) && !(model.getObjectiveValue() <= 1e-6)) {
        // One retry with 3× the time, warm-started from where the first try stopped.
        if (model.info.get("primal_solution_status") === 2) model.setSolution({ colValue: model.getSolution().colValue });
        model.options.set({ time_limit: adequacyTime * 3 });
        r = model.run();
        statusName = Object.entries(highs.constants.modelStatus).find(([, v]) => v === r.modelStatus)?.[0] ?? String(r.modelStatus);
      }
      const hasSol = model.info.get("primal_solution_status") === 2;
      const sol = hasSol ? model.getSolution() : null;
      if (shaped) shaped.restore();
      stagesOut.push({ name: st.name, objective: hasSol ? model.getObjectiveValue() : NaN, ms: Math.round(performance.now() - s0), status: statusName });
      if (!hasSol) {
        if (!last) break;
        continue;
      }
      ok = true;
      last = sol!.colValue;
      // Lock this stage: objective ≤ opt + tolerance
      if (st.name !== "preferences" || stages[stages.length - 1]!.name === "portions") {
        const lock = st.lockTerms ?? terms;
        const opt = st.lockTerms ? lock.reduce((a, [c, w]) => a + w * (last![c] ?? 0), 0) : model.getObjectiveValue();
        const entries = new Map<number, number>();
        for (const [c, w] of lock) entries.set(c, (entries.get(c) ?? 0) + w);
        const sorted = [...entries.entries()].sort((a, b2) => a[0] - b2[0]);
        model.addRow(-highs.infinity, opt + Math.max(st.absTol, Math.abs(opt) * st.relTol), { indices: sorted.map((e) => e[0]), values: sorted.map((e) => e[1]) });
      }
    }
    const amounts: Array<[string, number]> = last ? b.foods.map((f) => [f.id, Math.max(0, last![b.x.get(f.id)!]!)]) : [];
    const packs = new Map<string, Array<{ n: number; opt: PackOption }>>(last ? [...b.packs].map(([id, cols]) => [id, cols.map((c) => ({ n: Math.max(0, Math.round(last![c.col]!)), opt: c.opt }))]) : []);
    return { amounts, packs, stages: stagesOut, ok };
  } finally {
    model.dispose();
  }
}

/** Dollars a week whole-portion shaping may add to the week's cost (SPEC §5.14). */
export const SHAPING_COST_SLACK = 0.25;

interface ShapeCols {
  /** Stage objective: Σ d_f / P_f (distance from a whole number of portions, in portions). */
  terms: Array<[number, number]>;
  /** The previous solution extended with k_f = round(week / P_f) and d_f, a feasible warm start. */
  start: Float64Array;
  /** Puts the basket's include binaries back to their original bounds (the stage fixes them). */
  restore: () => void;
}

/**
 * Whole-portion shaping (SPEC §5.14 "Portions"). For each food in the current basket with a real-world portion P_f
 * (grams per serving), an integer k_f (servings a week) and a deviation d_f ≥ |7·x_f − P_f·k_f|; the stage minimizes
 * Σ d_f / P_f. The include binaries are fixed at their current values, so foods are neither added nor dropped (a food
 * leaving the basket would otherwise "round" to zero), and every earlier stage's lock row still holds. k_f stays
 * within ±2 servings of the current amount, so it shapes rather than redesigns.
 */
function addShapeCols(model: ReturnType<LpBuilder["toModel"]>, b: Built, last: Float64Array, inf: number): ShapeCols {
  const terms: Array<[number, number]> = [];
  const extra: number[] = [];
  const fixed: Array<[number, number, number]> = [];
  for (const [c, v] of [...b.y.values()].map((c) => [c, last[c] ?? 0] as const)) {
    const val = v > 0.5 ? 1 : 0;
    fixed.push([c, b.lp.cols[c]!.lb, b.lp.cols[c]!.ub]);
    model.changeColBounds(c, val, val);
  }
  for (const [id, P] of b.portionShape) {
    const yi = b.y.get(id);
    const xi = b.x.get(id)!;
    if (yi === undefined || (last[yi] ?? 0) < 0.5) continue;
    const week = 7 * Math.max(0, last[xi] ?? 0);
    const k0 = Math.round(week / P);
    const n = model.getDimensions().numCols;
    model.addCol(0, Math.max(0, Math.floor(week / P) - 2), Math.ceil(week / P) + 2, { indices: [], values: [] });
    model.changeColIntegrality(n, 1);
    model.addCol(0, 0, inf, { indices: [], values: [] });
    const k = n;
    const d = n + 1;
    // 7x − P k − d ≤ 0 and −7x + P k − d ≤ 0
    const sorted = (e: Array<[number, number]>) => { const s = [...e].sort((a, c) => a[0] - c[0]); return { indices: s.map((x) => x[0]), values: s.map((x) => x[1]) }; };
    model.addRow(-inf, 0, sorted([[xi, 7], [k, -P], [d, -1]]));
    model.addRow(-inf, 0, sorted([[xi, -7], [k, P], [d, -1]]));
    terms.push([d, 1 / P]);
    extra.push(k0, Math.abs(week - k0 * P));
  }
  // Cost-neutral: the week may cost at most SHAPING_COST_SLACK more than before the stage (the cost band above still
  // holds), so shaping can't spend the band's money on rounding up.
  if (terms.length) {
    const cost = new Map<number, number>();
    for (const [c, v] of b.costTerms) cost.set(c, (cost.get(c) ?? 0) + v);
    const now = [...cost].reduce((a, [c, v]) => a + v * (last[c] ?? 0), 0);
    const e = [...cost].sort((a, c) => a[0] - c[0]);
    model.addRow(-inf, now + SHAPING_COST_SLACK / 7, { indices: e.map((x) => x[0]), values: e.map((x) => x[1]) });
  }
  const start = new Float64Array(model.getDimensions().numCols);
  start.set(last.subarray(0, Math.min(last.length, start.length)));
  start.set(extra, start.length - extra.length);
  return { terms, start, restore: () => { for (const [c, lb, ub] of fixed) model.changeColBounds(c, lb, ub); } };
}

function padTo(v: Float64Array, n: number): Float64Array {
  if (v.length === n) return v;
  const out = new Float64Array(n);
  out.set(v.subarray(0, Math.min(v.length, n)));
  return out;
}

function emptyBlueprint(req: PlanRequest, t: Targets, t0: number): Blueprint {
  return {
    status: "infeasible",
    overBudget: false,
    period: req.profile.budget.period,
    weeks: t.weeks,
    items: [],
    totals: { cost: 0, checkoutCost: 0, kcal: 0, proteinG: 0, carbG: 0, fatG: 0, satFatG: 0, spoilageCost: 0, firstTripCost: 0 },
    tripsPerWeek: shoppingOf(req.profile).tripsPerWeek,
    coverage: [],
    targetsMet: 0,
    targetsCounted: t.nutrients.filter((n) => n.counted).length,
    plantsCount: 0,
    plants: [],
    budget: req.profile.budget.amount,
    templateDrift: {},
    solveMs: Math.round(performance.now() - t0),
    stages: [],
  };
}

export function coverageFor(t: Targets, foods: Food[], gramsPerDay: Map<string, number>): CoverageRow[] {
  const cooked = foods.reduce((s, f) => s + (gramsPerDay.get(f.id) ?? 0) * cookedMfpPerGram(f), 0);
  return t.nutrients.map((target) => {
    let nt = target;
    // Iron ramp (SPEC §5.15): the minimum this basket must meet, given its cooked meat, fish and poultry.
    if (nt.nutrient === "iron_mg" && t.ironRamp && nt.min !== undefined) {
      const lack = Math.max(0, 1 - cooked / (t.ironRamp.fullCreditCookedGPerDay * (t.household?.scale ?? 1)));
      const min = Math.min(nt.min * (1 + (t.ironRamp.maxFactor - 1) * lack), Math.max(nt.max ?? Infinity, nt.min));
      if (min > nt.min + 0.05) nt = { ...nt, min: Math.round(min * 10) / 10, ruleIds: [...nt.ruleIds, "iron.meat_fish_ramp"] };
    }
    // Amount = food + the user's supplement dose (SPEC §5.13). Minimums count what's absorbed; limits count it all.
    const dose = nt.supplementDose ?? 0;
    let amount = dose;
    let total = dose;
    for (const f of foods) {
      const g = gramsPerDay.get(f.id) ?? 0;
      total += (g * f.per100g[nt.nutrient]) / 100;
      amount += (g * f.per100g[nt.nutrient] * absorbFactor(f, nt.nutrient)) / 100;
    }
    let status: CoverageRow["status"] = "met";
    if (nt.max !== undefined && total > nt.max * 1.001) status = "over";
    else if (nt.min !== undefined && amount < nt.min * 0.995) status = nt.basis === "AI" ? "below_ai" : "short";
    const pct = nt.min ? amount / nt.min : nt.max ? total / nt.max : 1;
    return { nutrient: nt.nutrient, amount, ...(Math.abs(total - amount) > 1e-6 ? { totalAmount: total } : {}), target: nt, status, pct };
  });
}

function toBlueprint(req: PlanRequest, t: Targets, foods: Food[], prices: Map<string, PriceInfo>, r: RunResult, t0: number, cm: CuisineModel | null = null, portions: Map<string, FoodPortion> | null = null): Blueprint {
  if (!r.ok) return emptyBlueprint(req, t, t0);
  const days = t.weeks * 7;
  const shop = shoppingOf(req.profile);
  const W = tripWindow(shop);
  const grams = new Map(r.amounts.filter(([, g]) => g > 0.5));
  const items: BlueprintItem[] = [];
  for (const f of foods) {
    const g = grams.get(f.id);
    if (!g) continue;
    const pr = prices.get(f.id)!;
    const gramsPeriod = g * days;
    const edible = 1 - f.refusePct / 100;
    const item: BlueprintItem = {
      foodId: f.id,
      gramsPerDay: g,
      gramsPeriod,
      displayQty: displayQuantity(f, gramsPeriod / edible),
      cost: gramsPeriod * pr.perGram,
      checkoutCost: checkoutCost(f, gramsPeriod, pr),
      priceSource: pr.source,
      ...eatFirst(f, shop),
      ...(formPrefFor(f, req.profile.formPrefs) === "avoid" ? { avoidedForm: formOf(f)! } : {}),
    };
    const portion = portions?.get(f.id);
    if (portion) {
      // Shown per week whatever the planning period; counted on the unrounded portion, displayed rounded.
      item.portionG = roundPortionG(portion.g);
      item.portionsPerWeek = portionsPerWeek(g * 7, portion.g);
      item.portionSource = portion.source;
      item.portionFrom = portion.from;
      if (portion.refLabel) item.portionRef = portion.refLabel;
    }
    const bought = (r.packs.get(f.id) ?? []).filter((c) => c.n > 0);
    let tripSpend: number | undefined;
    if (r.packs.has(f.id)) {
      // Whole packages every trip, in the sizes the solver chose. If rounding left none (a tiny amount), buy the
      // smallest size. Spend splits into what's eaten (cost) and what likely spoils (spoilageCost), at the price paid.
      const chosen = bought.length ? bought : [{ n: 1, opt: r.packs.get(f.id)![0]!.opt }];
      tripSpend = chosen.reduce((a, c) => a + c.n * c.opt.packagePrice, 0);
      const tripGrams = chosen.reduce((a, c) => a + c.n * c.opt.packageGrams, 0);
      const needGrams = (g * W) / edible;
      const spend = tripSpend * shop.tripsPerWeek * t.weeks;
      const spoilShare = Math.max(0, tripGrams - needGrams) / tripGrams;
      item.spoilageCost = spend * spoilShare;
      item.cost = spend - item.spoilageCost;
      item.checkoutCost = spend; // what's actually paid for these packages over the period
      item.packs = chosen.map((c) => ({ count: c.n, label: c.opt.label }));
    }
    // What goes in the cart, rounded exactly like checkout (audit round 3, X3). Short-lived foods in a 2- or 4-week
    // plan are bought weekly, so their line and first-trip cost are per week (R7).
    const weeklyPerishable = t.weeks > 1 && item.useWithinDays !== undefined && !item.packs;
    item.buyQty = item.packs
      ? `${item.packs.map((k) => `${k.count} × ${k.label}`).join(" + ")}${shop.tripsPerWeek === 2 ? " each trip" : t.weeks > 1 ? " a week" : ""}`
      : weeklyPerishable ? `${purchaseQuantity(f, g * 7, pr)} a week` : purchaseQuantity(f, gramsPeriod, pr);
    if (weeklyPerishable) item.firstTripCost = checkoutCost(f, g * 7, pr);
    // Two trips: short-lived and trip-bound foods are split evenly; everything else is bought on trip 1.
    if (shop.tripsPerWeek === 2 && storageOf(f) !== "freezer" && (item.useWithinDays !== undefined || isTripBound(f, shop))) {
      const qty = item.packs ? item.packs.map((k) => `${k.count} × ${k.label}`).join(" + ") : displayQuantity(f, (g * W) / edible);
      item.trips = [{ trip: 1, displayQty: qty }, { trip: 2, displayQty: qty }];
      item.firstTripCost = tripSpend ?? item.checkoutCost / (2 * t.weeks);
    }
    items.push(item);
  }
  items.sort((a, b) => b.cost - a.cost);
  const sum = (n: NutrientId) => foods.reduce((s, f) => s + ((grams.get(f.id) ?? 0) * f.per100g[n]) / 100, 0);
  const coverage = coverageFor(t, foods, grams);
  const counted = coverage.filter((c) => c.target.counted);
  const plantKeys = [...new Set(foods.filter((f) => grams.has(f.id) && f.tags.plantKey).map((f) => f.tags.plantKey!))];
  const drift: Blueprint["templateDrift"] = {};
  if (req.template) {
    for (const [g, target] of Object.entries(req.template.daily) as Array<[TemplateGroupId, number]>) {
      if (!(target > 0)) continue;
      const actual = foods.reduce((s, f) => s + ((grams.get(f.id) ?? 0) * (f.equiv[g] ?? 0)) / 100, 0);
      drift[g] = { actual, target, ratio: actual / target };
    }
  }
  // "Approximate" means the targets may not be as good as they could be: only adequacy-stage time-outs count. A cost
  // time-out only means the week might be a little cheaper, and the adequacy stages now get more time and a retry
  // (audit round 3, X1), so labelling those plans approximate overstated the problem.
  const approx = r.stages.some((s) => s.status === "timeLimit" && ["feasibility", "protein", "micros", "all_targets"].includes(s.name));
  const spoilage = items.reduce((s2, i) => s2 + (i.spoilageCost ?? 0), 0);
  return {
    status: req.fixedSet || approx ? "approximate" : "optimal",
    overBudget: (req.mode ?? "default") !== "stretch" && items.reduce((s2, i) => s2 + i.cost, 0) + spoilage > req.profile.budget.amount * 1.005 + 0.01,
    tripsPerWeek: shop.tripsPerWeek,
    ...(req.vary ? { variation: { avoided: req.vary.avoid.map((a) => a.foodId) } } : {}),
    period: req.profile.budget.period,
    weeks: t.weeks,
    items,
    totals: {
      cost: items.reduce((s, i) => s + i.cost, 0),
      checkoutCost: items.reduce((s, i) => s + i.checkoutCost, 0),
      kcal: sum("energy_kcal"),
      proteinG: sum("protein_g"),
      carbG: sum("carb_g"),
      fatG: sum("fat_g"),
      satFatG: sum("satfat_g"),
      spoilageCost: spoilage,
      // First trip (SPEC §5.9): with two trips, split items count only their trip-1 share.
      firstTripCost: items.reduce((a, i) => a + (i.firstTripCost ?? i.checkoutCost), 0),
      ...(cm?.reserve ? { pantrySodiumMgPerDay: cm.reserve.sodiumMgPerDay } : {}),
    },
    coverage,
    targetsMet: counted.filter((c) => c.status === "met" || c.status === "covered_by_supplement").length,
    targetsCounted: counted.length,
    plantsCount: plantKeys.length,
    plants: plantKeys,
    budget: req.profile.budget.amount,
    ...(req.template ? { templateId: req.template.templateId } : {}),
    templateDrift: drift,
    solveMs: Math.round(performance.now() - t0),
    stages: r.stages,
    // Round-out gaps (SPEC §5.15): what the headroom closed, or in "Cheapest week" what it leaves out.
    roundOut: roundOutGaps(items, new Map(foods.map((f) => [f.id, f])), req.template),
    ...(cm?.reserve ? { pantrySodium: { mgPerDay: cm.reserve.sodiumMgPerDay, mgPerWeek: cm.reserve.sodiumMgPerWeek, estimatedMgPerWeek: cm.reserve.estimatedSodiumMgPerWeek, capped: cm.reserve.capped, dishIds: cm.reserve.dishIds } } : {}),
  };
}

export { PLANT_BASED };
