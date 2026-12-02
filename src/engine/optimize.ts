/**
 * The Kirby optimizer (SPEC §5.2): a lexicographic mixed-integer program over generic foods.
 * Decision variables are grams per day. Period amounts are derived at the end.
 */
import type { DriRow, Food, FoodGroup, NutrientId, TemplateGroupId } from "../data/schema";
import { loadHighs } from "./highs";
import { LpBuilder } from "./lp";
import { computeTargets } from "./targets";
import { displayQuantity, checkoutCost, packText, purchaseQuantity } from "./rounding";
import { formPrefFor, formWeight, formOf } from "./forms";
import { MEAL_WEIGHT, mealRows } from "./meals";
import { chooseSizes } from "./packs";
import { eatFirst, isTripBound, keepDays, shoppingOf, storageOf, tripWindow, usableDays } from "./storage";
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
}

export interface PriceInfo {
  perGram: number;
  source: "user" | "default";
  sourceId?: string;
  packageGrams: number;
  packagePrice: number;
  kind: Food["purchaseUnits"][number]["kind"];
}

const PLANT_BASED: Profile["eatingPattern"][] = ["vegetarian", "vegan"];
export const MIN_SERVINGS_PER_WEEK = 2;
/** A package of a food that isn't a cooking staple should be finished within about a month (SPEC §5.15). */
export const FINISH_DAYS = 28;

/** The picks a week is built from, when "only my picks" is on (SPEC §5.16); empty otherwise. */
export function picksOnly(p: Profile): string[] {
  return p.picks?.only ? p.picks.foodIds : [];
}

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

export function packOptions(f: Food, userPrices: UserPriceSource[] = [], o: { bulk?: boolean } = {}): PackOption[] {
  const bySize = new Map<string, PackOption>();
  const sizes = f.sizes ?? [];
  const add = (amount: number, unitLabel: string) => {
    const size = sizes.find((s) => s.label === unitLabel);
    const unit = size ? { label: size.label, grams: size.grams, kind: size.kind } : f.purchaseUnits.find((u) => u.label === unitLabel) ?? f.purchaseUnits[0]!;
    if (unit.kind !== "package" && unit.kind !== "volume") return;
    const prev = bySize.get(unit.label);
    if (!prev || amount < prev.packagePrice) bySize.set(unit.label, { label: unit.label, packageGrams: unit.grams, packagePrice: amount });
  };
  add(f.defaultPrice.amount, f.defaultPrice.unitLabel);
  // Extra sizes (SPEC §5.15) only for foods sold by the package: a food priced loose (per lb, each) stays loose.
  // Warehouse sizes only when the person shops in bulk.
  if (bySize.size) for (const s of sizes) if (!s.bulk || o.bulk) add(s.price, s.label);
  for (const u of userPrices) if (u.foodId === f.id && priceIsActive(u)) add(u.amount, u.unitLabel);
  return [...bySize.values()].sort((a, b) => a.packageGrams - b.packageGrams);
}

/**
 * Share of a leftover package's price counted back when choosing sizes (SPEC §5.15): half for foods that keep a month
 * or more (pantry, freezer), a quarter for two weeks or more (eggs), nothing otherwise. Checkout always pays in full.
 */
export function pantryCredit(f: Food, s: ReturnType<typeof shoppingOf>): number {
  const days = keepDays(f, s);
  return days >= 28 ? 0.5 : days >= 14 ? 0.25 : 0;
}

export function priceTable(foods: Food[], userPrices: UserPriceSource[] = []): Map<string, PriceInfo> {
  const out = new Map<string, PriceInfo>();
  for (const f of foods) {
    const edible = 1 - f.refusePct / 100;
    const quote = (amount: number, unitLabel: string) => {
      const unit = f.purchaseUnits.find((u) => u.label === unitLabel) ?? f.purchaseUnits[0]!;
      return { perGram: amount / unit.grams / edible, packageGrams: unit.grams, packagePrice: amount, kind: unit.kind };
    };
    let best: PriceInfo = { ...quote(f.defaultPrice.amount, f.defaultPrice.unitLabel), source: "default" };
    for (const u of userPrices) {
      if (u.foodId !== f.id || !priceIsActive(u)) continue;
      const q = quote(u.amount, u.unitLabel);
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
  /** One term per included food whose form the user would rather avoid (SPEC §5.12). */
  avoidFormTerms: Array<[number, number]>;
  /** Packages-per-trip columns for trip-bound packaged foods, one per package size (SPEC §5.9). */
  packs: Map<string, Array<{ col: number; opt: PackOption }>>;
  budgetDay: number;
  foods: Food[];
  integer: boolean;
}

const PROTEINISH: TemplateGroupId[] = ["meat_poultry", "eggs", "seafood", "nuts_seeds", "soy", "legumes", "dairy"];

function build(req: PlanRequest, t: Targets, foods: Food[], prices: Map<string, PriceInfo>): Built {
  const p = req.profile;
  const integer = !req.fixedSet;
  const mode = req.mode ?? "default";
  const lp = new LpBuilder();
  const E = t.kcalBasket;
  const budgetDay = p.budget.amount / (t.weeks * 7);
  const x = new Map<string, number>();
  const y = new Map<string, number>();
  const ub = new Map<string, number>();
  const locked = new Set([...p.likedFoods.filter((l) => l.locked).map((l) => l.foodId), ...picksOnly(p)]);
  const shop = shoppingOf(p);
  const W = tripWindow(shop);
  // Household scale (SPEC §5.10): per-person common-sense caps grow with the household's energy.
  const scale = t.household?.scale ?? 1;

  for (const f of foods) {
    // Shelf-life cap (SPEC §5.9): a daily amount only on the days the food is still good.
    const shelf = usableDays(f, shop) / W;
    const max = Math.min(f.caps.maxGPerDay * scale * shelf, f.caps.maxGPerWeek ? (f.caps.maxGPerWeek * scale) / 7 : Infinity);
    ub.set(f.id, max);
    // A food that's included must be at least two servings a week (daily average), so foods eaten a few
    // times a week (fish, liver, cheese) fit; display rounding and packages handle the rest.
    // Packaged foods that keep (SPEC §5.15): if it's in the basket, eat enough to finish a package within
    // FINISH_DAYS (or before it goes off, if sooner). A $4 bag used at 12¢ a week isn't a cheap food. Cooking
    // staples (oil, salt, garlic: kitchen role "pantry") only need finishing before they go off. Trip-bound foods
    // are handled by whole packages per trip and their spoilage cost instead.
    const pr0 = prices.get(f.id)!;
    // Without kitchen roles (test fixtures) a staple can't be told apart, so only "before it goes off" applies.
    const staple = !f.kitchen || f.kitchen.roles[0] === "pantry";
    const finishDays = staple ? keepDays(f, shop) : Math.min(keepDays(f, shop), FINISH_DAYS);
    const finish = (pr0.kind === "package" || pr0.kind === "volume") && !isTripBound(f, shop)
      ? (pr0.packageGrams * (1 - f.refusePct / 100)) / finishDays : 0;
    const minDay = Math.min(Math.max((f.caps.minServingG * MIN_SERVINGS_PER_WEEK) / 7, finish), max);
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
      lp.addRow(`min_${nt.nutrient}`, [...sumBy((f) => nutrientPerGram(f, nt.nutrient, conservative ? "low" : "mid")), [s, ntMin]], ntMin, Infinity);
      // Diversity: no food supplies > 40% of a nutrient, unless fewer than 3 meaningful sources (SPEC §5.2)
      if (integer) {
        const meaningful = foods.filter((f) => nutrientPerGram(f, nt.nutrient, "mid") * ub.get(f.id)! >= 0.1 * ntMin);
        const capped = meaningful.filter((f) => nutrientPerGram(f, nt.nutrient, "mid") * ub.get(f.id)! > 0.4 * ntMin);
        if (meaningful.length >= 3 && capped.length) {
          // One helper column holds the nutrient total, so each share row has 3 entries instead of one per food
          // (backend audit P1: share rows were 77% of nonzeros and grew with foods²).
          const total = lp.addCol(`tot_${nt.nutrient}`, 0, Infinity);
          lp.addRow(`tot_${nt.nutrient}`, [...sumBy((g) => nutrientPerGram(g, nt.nutrient, "mid")), [total, -1]], 0, 0);
          for (const f of capped) {
            const sl = lp.addCol(`el_share_${nt.nutrient}_${f.id}`, 0, Infinity);
            diversityTerms.push([sl, 1 / ntMin]);
            lp.addRow(`share_${nt.nutrient}_${f.id}`, [[x.get(f.id)!, nutrientPerGram(f, nt.nutrient, "mid")], [total, -0.4], [sl, -1]], -Infinity, 0);
          }
        }
      }
    }
    if (nt.max !== undefined && !nt.supplementOverUl) {
      lp.addRow(`max_${nt.nutrient}`, sumBy((f) => nutrientPerGram(f, nt.nutrient, conservative ? "high" : "mid")), -Infinity, nt.max - dose);
    }
  }
  void stretch;

  // Red & processed meat ≤ 350 g/week (NNR 2023)
  const red = foods.filter((f) => f.tags.redMeat || f.tags.processedMeat);
  if (red.length) lp.addRow("red_meat", red.map((f) => [x.get(f.id)!, 1] as [number, number]), -Infinity, 50 * scale);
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

  // Meal coverage: the basket holds a breakfast base, and a starch, protein and vegetable for lunch and dinner, most
  // days of the week (src/engine/meals.ts). Settled with feasibility, before nutrition: a list you can't make meals
  // from isn't a usable answer however well it scores on nutrients.
  for (const r of mealRows(p, foods, scale)) {
    const sl = elastic(r.name, MEAL_WEIGHT);
    lp.addRow(r.name, [...r.foods.map(({ food, perPortion }) => [x.get(food.id)!, perPortion] as [number, number]), [sl, 1]], r.perDay, Infinity);
    if (integer && r.minFoods > 1) {
      const sd = elastic(`${r.name}_foods`, 3);
      lp.addRow(`${r.name}_foods`, [...r.foods.map(({ food }) => [y.get(food.id)!, 1] as [number, number]), [sd, 1]], r.minFoods, Infinity);
    }
  }

  // Integer structure: distinct foods, groups, plants
  let varietyCol: number | undefined;
  if (integer) {
    const minDistinct = Math.min(req.minDistinct ?? 15, foods.length);
    const dShort = elastic("distinct", 3);
    lp.addRow("distinct", [...foods.map((f) => [y.get(f.id)!, 1] as [number, number]), [dShort, 1]], minDistinct, Infinity);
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
    const opts = packaged && isTripBound(f, shop) ? packOptions(f, req.userPrices, { bulk: shop.bulk }) : [];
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
    // Added oils capped at 1.5× the pattern's allowance: least-cost plans used canola oil for 13–20% of kcal.
    if ((d.oils ?? 0) > 0) {
      const oils = sumEq(["oils"]);
      if (oils.length) lp.addRow("oils_cap", oils, -Infinity, 1.5 * d.oils! * scale);
    }
    // Fruit and vegetables: soft floors at half the pattern's amounts, pursued with micronutrients.
    const VEG: TemplateGroupId[] = ["veg_dark_green", "veg_red_orange", "veg_starchy", "veg_other"];
    for (const [name, groups] of [["fruit", ["fruit"]], ["veg", VEG]] as Array<[string, TemplateGroupId[]]>) {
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
      const ft = lp.addCol(`ft_${f.id}`, 0, Infinity);
      if (pr.kind === "package" || pr.kind === "volume") lp.addRow(`ftp_${f.id}`, [[ft, 1], [y.get(f.id)!, -pr.packagePrice]], 0, Infinity);
      // Split items are bought per trip; everything else is bought whole on the first trip (a full week).
      const split = shop.tripsPerWeek === 2 && (eatFirst(f, shop).useWithinDays !== undefined || isTripBound(f, shop));
      lp.addRow(`ftw_${f.id}`, [[ft, 1], [x.get(f.id)!, -pr.perGram * (split ? W : 7)]], 0, Infinity);
      trip.push([ft, 1]);
    }
    const el = elastic("first_trip", 200 / Math.max(budgetDay * 7, 3.5));
    // 92% leaves room for rounding up to whole packages at checkout, which this linear model can't see.
    lp.addRow("first_trip", [...trip, [el, -1]], -Infinity, 0.92 * budgetDay * 7);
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

  const avoidFormTerms: Array<[number, number]> = integer ? foods.filter((f) => formPrefFor(f, p.formPrefs) === "avoid" && !locked.has(f.id)).map((f) => [y.get(f.id)!, 1] as [number, number]) : [];

  return { lp, x, y, slackBy, extraSlack, costTerms, costObjTerms, avoidFormTerms, feasibilityTerms, diversityTerms, varietyCol, templateTerms, prefTerms, tripTerms, varyTerms, packs, budgetDay, foods, integer };
}

interface Stage {
  name: string;
  terms: Array<[number, number]>;
  relTol: number;
  absTol: number;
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
  if (!costDone) {
    stages.push({ name: "cost", terms: b.costObjTerms, relTol: budgetTol, absTol: 0.01 });
    if (b.tripTerms.length) stages.push({ name: "trip", terms: b.tripTerms, relTol: 0.2, absTol: 0.05 });
  }
  // "Change it up" runs right after nutrition (and diversity) and cost/trip are all settled, whatever the ranking
  // (round 2 audit P1), and before plant variety, which it would otherwise be unable to trade within.
  // Avoided food forms (SPEC §5.12) are settled at the same point, first: an avoided form stays only when nutrition
  // or cost needed it, never just to add plant variety or match the template.
  const settled = ["feasibility", "all_targets", "balanced", "protein", "micros", "diversity", "cost", "trip"];
  let at = 0;
  stages.forEach((st, i) => { if (settled.includes(st.name)) at = i + 1; });
  const inserted: Stage[] = [];
  if (b.avoidFormTerms.length) inserted.push({ name: "forms", terms: b.avoidFormTerms, relTol: 0, absTol: 0.01 });
  if (b.varyTerms.length) inserted.push({ name: "variation", terms: b.varyTerms, relTol: 0, absTol: 0.01 });
  stages.splice(at, 0, ...inserted);
  if (b.templateTerms.length) stages.push({ name: "template", terms: b.templateTerms, relTol: 0.02, absTol: 1e-3 });
  stages.push({ name: "preferences", terms: b.prefTerms, relTol: 0, absTol: 0 });
  return stages;
}

export async function plan(req: PlanRequest): Promise<Blueprint> {
  const t0 = performance.now();
  const highs = await loadHighs();
  const t = req.targets ?? computeTargets(req.profile, req.dri);
  let foods = allowedFoods(req.profile, req.foods);
  // Built from the person's picks (SPEC §5.16): only those foods, each one in the week (locked in build()).
  const picked = picksOnly(req.profile);
  if (picked.length) foods = foods.filter((f) => picked.includes(f.id));
  if (req.fixedSet) foods = foods.filter((f) => req.fixedSet!.includes(f.id));
  else if (req.neighbourhood) {
    const keep = new Set([...req.neighbourhood, ...req.profile.likedFoods.filter((l) => l.locked).map((l) => l.foodId)]);
    foods = foods.filter((f) => keep.has(f.id));
  }
  const prices = priceTable(foods, req.userPrices);
  if (!foods.length) return emptyBlueprint(req, t, t0);

  let result = runModel(highs, build(req, t, foods, prices), t, req);
  // Fixed-set LP: drop foods below their minimum serving and re-solve once (SPEC §5.8)
  if (req.fixedSet) {
    const small = result.amounts.filter(([id, g]) => g > 0 && g < foods.find((f) => f.id === id)!.caps.minServingG * MIN_SERVINGS_PER_WEEK / 7 * 0.5).map(([id]) => id);
    if (small.length && small.length < foods.length - 3) {
      foods = foods.filter((f) => !small.includes(f.id));
      result = runModel(highs, build(req, t, foods, prices), t, req);
    }
  }
  return toBlueprint(req, t, foods, prices, result, t0);
}

interface RunResult {
  amounts: Array<[string, number]>;
  /** Packages per trip by size, for trip-bound packaged foods. */
  packs: Map<string, Array<{ n: number; opt: PackOption }>>;
  stages: Blueprint["stages"];
  ok: boolean;
}

function runModel(highs: Awaited<ReturnType<typeof loadHighs>>, b: Built, t: Targets, req: PlanRequest): RunResult {
  const nCols = b.lp.cols.length;
  const model = b.lp.toModel(highs, new Float64Array(nCols));
  const stagesOut: Blueprint["stages"] = [];
  const limit = req.timeLimitSec ?? 4;
  try {
    model.options.set({ output_flag: false, mip_rel_gap: 0.01, presolve: "on" });
    const stages = stagesFor(b, t, req);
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
    // The last stage (preferences) only breaks ties between equally good weeks, so it stops after a fixed amount of
    // search (nodes), not a time limit: a time limit picked between ties by machine load (same input, different week).
    const PREF_NODES = 10;
    const PREF_BACKSTOP_SEC = 15;
    const perStage = Math.max(0.5, limit / stages.length);
    const adequacyTime = Math.max(1.5, perStage * 2);
    let ok = false;
    for (const st of stages) {
      const s0 = performance.now();
      let terms = st.terms;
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
      const gap = ["feasibility", "protein", "micros", "all_targets", "balanced"].includes(st.name) ? 0.01 : st.name === "cost" || st.name === "trip" ? 0.03 : 0.05;
      // Work-limited mode (reproducible: same input, same plan on any machine) caps search nodes per stage, with time
      // only as a backstop. It's 4–6× slower than the interactive time limits, so builds and tests use it, not the UI.
      if (req.workLimit) model.options.set({ time_limit: req.workLimit.backstopSec ?? 120, mip_max_nodes: req.workLimit.nodes, mip_rel_gap: gap });
      // The user-requested stages ("Change it up", avoided forms) get adequacy time too: they're the point of the request.
      else if (st.name === "preferences") model.options.set({ time_limit: PREF_BACKSTOP_SEC, mip_max_nodes: PREF_NODES, mip_rel_gap: gap });
      else model.options.set({ time_limit: ADEQUACY.includes(st.name) || st.name === "variation" || st.name === "forms" ? adequacyTime : st.name === "cost" ? Math.max(1.5, perStage * 3) : perStage, mip_max_nodes: 2147483647, mip_rel_gap: gap });
      if (last) model.setSolution({ colValue: padTo(last, cost.length) });
      let r = model.run();
      let statusName = Object.entries(highs.constants.modelStatus).find(([, v]) => v === r.modelStatus)?.[0] ?? String(r.modelStatus);
      // "Change it up" that timed out without swapping anything also gets the retry: a variation that returns the
      // same week isn't an answer (SPEC §5.11), and the finish-a-package rule (§5.15) leaves fewer easy swaps.
      const stuck = st.name === "variation" && last !== null && Math.abs(model.getObjectiveValue() - st.terms.reduce((a, [c, w]) => a + w * (last![c] ?? 0), 0)) < 1e-6;
      if (!req.workLimit && statusName === "timeLimit" && ((ADEQUACY.includes(st.name) && !(model.getObjectiveValue() <= 1e-6)) || stuck)) {
        // One retry with 3× the time, warm-started from where the first try stopped.
        if (model.info.get("primal_solution_status") === 2) model.setSolution({ colValue: model.getSolution().colValue });
        model.options.set({ time_limit: adequacyTime * 3 });
        r = model.run();
        statusName = Object.entries(highs.constants.modelStatus).find(([, v]) => v === r.modelStatus)?.[0] ?? String(r.modelStatus);
      }
      const hasSol = model.info.get("primal_solution_status") === 2;
      const sol = hasSol ? model.getSolution() : null;
      stagesOut.push({ name: st.name, objective: hasSol ? model.getObjectiveValue() : NaN, ms: Math.round(performance.now() - s0), status: statusName });
      if (!hasSol) {
        if (!last) break;
        continue;
      }
      ok = true;
      last = sol!.colValue;
      // Lock this stage: objective ≤ opt + tolerance
      if (st.name !== "preferences") {
        const opt = model.getObjectiveValue();
        const entries = new Map<number, number>();
        for (const [c, w] of terms) entries.set(c, (entries.get(c) ?? 0) + w);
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
  return t.nutrients.map((nt) => {
    // Amount = food + the user's supplement dose (SPEC §5.13).
    let amount = nt.supplementDose ?? 0;
    for (const f of foods) amount += ((gramsPerDay.get(f.id) ?? 0) * f.per100g[nt.nutrient]) / 100;
    let status: CoverageRow["status"] = "met";
    if (nt.max !== undefined && amount > nt.max * 1.001) status = "over";
    else if (nt.min !== undefined && amount < nt.min * 0.995) status = nt.basis === "AI" ? "below_ai" : "short";
    const pct = nt.min ? amount / nt.min : nt.max ? amount / nt.max : 1;
    return { nutrient: nt.nutrient, amount, target: nt, status, pct };
  });
}

function toBlueprint(req: PlanRequest, t: Targets, foods: Food[], prices: Map<string, PriceInfo>, r: RunResult, t0: number): Blueprint {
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
    const keeps = (pr.kind === "package" || pr.kind === "volume") && !r.packs.has(f.id) && !isTripBound(f, shop);
    if (keeps) {
      // Foods that keep (SPEC §5.15): whole packages, in the mix of sizes that's cheapest once leftovers are
      // counted. Checkout pays for all of it; cost is what's eaten at the average price paid; the rest carries over.
      const needGrams = gramsPeriod / edible;
      const keepGrams = (needGrams / days) * keepDays(f, shop);
      const choice = chooseSizes(packOptions(f, req.userPrices, { bulk: shop.bulk }), needGrams, keepGrams, pantryCredit(f, shop));
      item.checkoutCost = Math.round(choice.spend * 100) / 100;
      // What's eaten is priced like the optimizer prices it (default size), so cost, the cheapest-week hint and
      // the cost stage agree; the size mix shows in checkout and carryover.
      item.cost = Math.min(choice.spend, gramsPeriod * pr.perGram);
      item.carryover = Math.max(0, choice.spend - item.cost);
      item.packs = choice.packs.map((c) => ({ count: c.n, label: c.opt.label }));
    }
    // What goes in the cart, rounded exactly like checkout (audit round 3, X3). Short-lived foods in a 2- or 4-week
    // plan are bought weekly, so their line and first-trip cost are per week (R7).
    const weeklyPerishable = t.weeks > 1 && item.useWithinDays !== undefined && !item.packs;
    item.buyQty = item.packs
      ? `${item.packs.map((k) => packText(k.count, k.label)).join(" + ")}${keeps ? "" : shop.tripsPerWeek === 2 ? " each trip" : t.weeks > 1 ? " a week" : ""}`
      : weeklyPerishable ? `${purchaseQuantity(f, g * 7, pr)} a week` : purchaseQuantity(f, gramsPeriod, pr);
    if (weeklyPerishable) item.firstTripCost = checkoutCost(f, g * 7, pr);
    // Two trips: short-lived and trip-bound foods are split evenly; everything else is bought on trip 1.
    if (shop.tripsPerWeek === 2 && !keeps && storageOf(f) !== "freezer" && (item.useWithinDays !== undefined || isTripBound(f, shop))) {
      const qty = item.packs ? item.packs.map((k) => packText(k.count, k.label)).join(" + ") : displayQuantity(f, (g * W) / edible);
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
    // The week's checkout must fit the budget (SPEC §5.15): every package is paid for, leftovers included.
    overBudget: (req.mode ?? "default") !== "stretch" && items.reduce((s2, i) => s2 + i.checkoutCost, 0) > req.profile.budget.amount * 1.005 + 0.01,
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
      carryover: items.reduce((a, i) => a + (i.carryover ?? 0), 0),
      // First trip (SPEC §5.9): with two trips, split items count only their trip-1 share.
      firstTripCost: items.reduce((a, i) => a + (i.firstTripCost ?? i.checkoutCost), 0),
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
  };
}

export { PLANT_BASED };
