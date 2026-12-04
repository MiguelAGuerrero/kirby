/** Explanations and trade-offs (SPEC §5.5–5.6). */
import type { Food, NutrientId } from "../data/schema";
import { NUTRIENT_LABEL } from "./labels";
import { allowedFoods, plan, type PlanRequest } from "./optimize";
import { absorbFactor, processedMeatAllowed } from "./knowhow";
import { computeTargets } from "./targets";
import type { Blueprint, Targets } from "./types";

export interface Share {
  nutrient: NutrientId;
  share: number;
}

/** Top-3 nutrients this food supplies, as a share of the week's total (Food detail "why it's here"). */
export function whyIncluded(foodId: string, bp: Blueprint, foods: Food[]): Share[] {
  const f = foods.find((x) => x.id === foodId);
  const item = bp.items.find((i) => i.foodId === foodId);
  if (!f || !item) return [];
  const shares: Share[] = [];
  for (const row of bp.coverage) {
    if (!row.target.counted || row.amount <= 0) continue;
    // Counted the same way as coverage: what's absorbed (SPEC §5.15).
    const mine = (item.gramsPerDay * f.per100g[row.nutrient] * absorbFactor(f, row.nutrient)) / 100;
    if (mine > 0) shares.push({ nutrient: row.nutrient, share: mine / row.amount });
  }
  return shares.sort((a, b) => b.share - a.share).slice(0, 3);
}

export type WhyNotReason = "pattern" | "allergen" | "excluded" | "banned" | "pregnancy" | "default_off" | "cap" | "cheaper_alternatives" | "fits" | "unknown";

export interface WhyNot {
  reason: WhyNotReason;
  message: string;
  costDelta?: number;
}

/** "Why isn't this in my week?" (SPEC §2.3, §5.6). Forces the food in and compares cost. */
export async function whyNot(foodId: string, req: PlanRequest, bp: Blueprint): Promise<WhyNot> {
  const p = req.profile;
  const f = req.foods.find((x) => x.id === foodId);
  if (!f) return { reason: "unknown", message: "Kirby doesn't know this food yet." };
  if (!f.tags.patternOk.includes(p.eatingPattern)) return { reason: "pattern", message: `Not part of a ${p.eatingPattern} eating pattern.` };
  if (f.tags.allergens.some((a) => p.allergens.includes(a))) return { reason: "allergen", message: "Left out because of your allergies." };
  if (p.bannedFoodIds.includes(foodId)) return { reason: "banned", message: "You banned this food." };
  if (p.excludeFoodIds.includes(foodId) || p.excludeGroups.includes(f.group)) return { reason: "excluded", message: "You chose to never include this." };
  if (!processedMeatAllowed(p, f)) return { reason: "default_off", message: "Kirby leaves processed meats out unless you add them, following advice to eat very little of them (World Cancer Research Fund)." };
  if (!allowedFoods(p, [f]).length) return { reason: "pregnancy", message: "Left out during pregnancy." };
  if (bp.items.some((i) => i.foodId === foodId)) return { reason: "fits", message: "It's already in your week." };
  const forced = await plan({ ...req, profile: { ...p, likedFoods: [...p.likedFoods.filter((l) => l.foodId !== foodId), { foodId, locked: true }] } });
  const costDelta = Math.round((forced.totals.cost - bp.totals.cost) * 100) / 100;
  const lostTargets = bp.targetsMet - forced.targetsMet;
  if (lostTargets > 0) return { reason: "cap", message: `Adding it would cost ${lostTargets} target${lostTargets > 1 ? "s" : ""} within your budget.`, costDelta };
  if (costDelta > 0.05) return { reason: "cheaper_alternatives", message: `Cheaper foods cover the same nutrients. Adding it costs about +$${costDelta.toFixed(2)}.`, costDelta };
  return { reason: "fits", message: "It fits at about the same cost. Lock it to include it.", costDelta };
}

export interface CompromiseOption {
  mode: "default" | "balanced" | "stretch";
  label: string;
  cost: number;
  targetsMet: number;
  targetsCounted: number;
  minPct: number;
  short: NutrientId[];
  addedFoods: string[];
  blueprint: Blueprint;
}

/** What the plan actually costs this period: eaten share plus likely spoilage. */
export const spendOf = (bp: Blueprint) => bp.totals.cost + (bp.totals.spoilageCost ?? 0);
/** The budget is the binding limit only when the plan already spends (nearly) all of it (audit round 3, X1). */
export const budgetBound = (bp: Blueprint) => spendOf(bp) >= 0.95 * bp.budget;

function summarize(mode: CompromiseOption["mode"], bp: Blueprint, base: Blueprint): CompromiseOption {
  const short = bp.coverage.filter((c) => c.target.counted && (c.status === "short" || c.status === "below_ai")).map((c) => c.nutrient);
  const minPct = Math.min(1, ...bp.coverage.filter((c) => c.target.counted && c.target.min).map((c) => c.pct));
  // "Stretch budget" only when it really goes over; otherwise it's using more of the budget you set.
  const label = mode === "default" ? "Protect priorities" : mode === "balanced" ? "Even out" : spendOf(bp) > bp.budget + 0.005 ? "Stretch budget" : "Use more of your budget";
  const baseIds = new Set(base.items.map((i) => i.foodId));
  return { mode, label, cost: spendOf(bp), targetsMet: bp.targetsMet, targetsCounted: bp.targetsCounted, minPct, short, addedFoods: bp.items.filter((i) => !baseIds.has(i.foodId)).map((i) => i.foodId), blueprint: bp };
}

/** The three trade-off options shown when the budget can't cover every target (SPEC §5.5). */
export async function compromises(req: PlanRequest, current: Blueprint): Promise<CompromiseOption[]> {
  // The current plan's candidate pool (SPEC §5.17): like-for-like options, one solve each.
  const pool = current.pool ?? "all";
  const [balanced, stretch] = await Promise.all([plan({ ...req, mode: "balanced", pool }), plan({ ...req, mode: "stretch", pool })]);
  return [summarize("default", current, current), summarize("balanced", balanced, current), summarize("stretch", stretch, current)];
}

export interface Cause {
  kind: "budget" | "restrictions" | "conflict";
  message: string;
  extraCost?: number;
}

/** Why each target is short (SPEC §5.6): budget → restrictions → conflict. */
export function diagnoseShortfalls(req: PlanRequest, bp: Blueprint, stretch: Blueprint): Partial<Record<NutrientId, Cause>> {
  const out: Partial<Record<NutrientId, Cause>> = {};
  const allowed = allowedFoods(req.profile, req.foods);
  const days = bp.weeks * 7;
  for (const row of bp.coverage) {
    if (!row.target.counted || (row.status !== "short" && row.status !== "below_ai") || row.target.min === undefined) continue;
    const label = NUTRIENT_LABEL[row.nutrient];
    const s = stretch.coverage.find((c) => c.nutrient === row.nutrient);
    if (s && (s.status === "met" || s.pct >= 0.995)) {
      const extra = Math.max(0, spendOf(stretch) - spendOf(bp));
      const perWeek = `+$${(extra / (days / 7)).toFixed(2)}/week`;
      // Only call it the budget when the money is actually used up (audit round 3, X1/P2).
      out[row.nutrient] = spendOf(stretch) > bp.budget + 0.005 && budgetBound(bp)
        ? { kind: "budget", extraCost: extra, message: `The budget is the limit: about ${perWeek} covers ${label} and the other gaps.` }
        : { kind: "conflict", extraCost: extra, message: `This fits your budget: "Use more of your budget" covers ${label} for about ${perWeek}.` };
      continue;
    }
    const potential = allowed.reduce((sum, f) => sum + (Math.min(f.caps.maxGPerDay, f.caps.maxGPerWeek ? f.caps.maxGPerWeek / 7 : Infinity) * f.per100g[row.nutrient] * absorbFactor(f, row.nutrient)) / 100, 0);
    if (potential < row.target.min) {
      const best = req.foods
        .filter((f) => !allowed.includes(f))
        .sort((a, b) => b.per100g[row.nutrient] - a.per100g[row.nutrient])
        .slice(0, 2)
        .map((f) => f.name.split(",")[0]!.toLowerCase());
      out[row.nutrient] = { kind: "restrictions", message: `Your eating pattern or exclusions leave out the best sources${best.length ? ` (${best.join(", ")})` : ""}. Fortified foods or a supplement can cover it.` };
    } else {
      out[row.nutrient] = { kind: "conflict", message: `Meeting ${label} would push past another limit, such as calories or an upper limit.` };
    }
  }
  return out;
}

export interface TargetCost {
  nutrient: NutrientId;
  /** Extra spend per week this target adds to the basket (≥ 0). */
  perWeek: number;
  /** Protein only: the cost is measured against the RDA level, not against no target. */
  vsRda?: boolean;
}

/**
 * "What each target costs" (SPEC v0.5, §2.2 and §5.5): for each counted minimum, the weekly cost of the cheapest diet
 * from the allowed foods that meets every target, minus the same without that one target (protein: at the RDA level
 * instead). Targets under $0.10 a week are left out.
 */
export async function targetCosts(req: PlanRequest, bp: Blueprint): Promise<TargetCost[]> {
  const t = req.targets ?? computeTargets(req.profile, req.dri);
  // Continuous LP over every allowed food (the least-cost-diet relaxation): free food choice, no minimum servings or
  // variety rules, so each figure is what the target costs at the cheapest margin, in milliseconds.
  const fixedSet = allowedFoods(req.profile, req.foods).map((f) => f.id);
  if (!fixedSet.length || !bp.items.length) return [];
  const base = { ...req, targets: t, fixedSet, mode: "stretch" as const, timeLimitSec: Math.min(req.timeLimitSec ?? 2, 2) };
  delete (base as Partial<PlanRequest>).vary;
  const full = await plan(base);
  const weeks = bp.weeks;
  const out: TargetCost[] = [];
  for (const n of t.nutrients) {
    if (!n.counted || n.min === undefined || n.coveredBySupplement) continue;
    let alt: Targets = { ...t, nutrients: t.nutrients.map((x) => (x === n ? { ...x, min: undefined } : x)) };
    if (n.nutrient === "protein_g") {
      // Protein's share of calories is also set by the carb and fat bands, so dropping its minimum alone changes
      // nothing. Compare with the RDA level instead (0.8 g/kg), bands recomputed: what your protein level costs.
      const rda = computeTargets({ ...req.profile, proteinLevel: "standard", overrides: { ...req.profile.overrides, proteinGPerDay: undefined, proteinGPerKg: undefined } }, req.dri);
      if (rda.proteinG >= t.proteinG - 1) continue;
      alt = { ...t, carbPct: rda.carbPct, fatPct: rda.fatPct, carbMinPct: rda.carbMinPct, nutrients: t.nutrients.map((x) => (x === n ? { ...x, min: rda.proteinG } : x)) };
    }
    const without = await plan({ ...base, targets: alt });
    const perWeek = (spendOf(full) - spendOf(without)) / weeks;
    if (perWeek < 0.1) continue;
    out.push({ nutrient: n.nutrient, perWeek: Math.round(perWeek * 100) / 100, ...(n.nutrient === "protein_g" ? { vsRda: true } : {}) });
  }
  return out.sort((a, b) => b.perWeek - a.perWeek);
}
