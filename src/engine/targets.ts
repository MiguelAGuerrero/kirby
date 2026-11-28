import type { DriGroup, DriRow, NutrientId } from "../data/schema";
import type { NutrientTarget, Profile, ProteinLevel, SupplementKind, Targets } from "./types";

export const ACTIVITY_FACTOR: Record<Profile["activity"], number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very: 1.725,
  extra: 1.9,
};

export const PROTEIN_G_PER_KG: Record<ProteinLevel, number> = {
  standard: 0.8,
  active: 1.4,
  high: 1.6,
  very_high: 2.0,
};

/** Approximate MET for endurance training sessions (Compendium of Physical Activities; verify edition). */
const ENDURANCE_MET = 8;

const SUPPLEMENT_COVERS: Record<SupplementKind, NutrientId[]> = {
  b12: ["vit_b12_ug"],
  vit_d: ["vit_d_ug"],
  prenatal: ["folate_ug", "iron_mg", "vit_d_ug"],
  calcium: ["calcium_mg"],
  fish_oil: ["epa_dha_mg"],
  multivitamin: ["vit_a_ug", "vit_c_mg", "vit_d_ug", "vit_e_mg", "vit_b6_mg", "vit_b12_ug", "thiamin_mg", "riboflavin_mg", "niacin_mg", "folate_ug", "zinc_mg"],
  iron: ["iron_mg"],
};

export function defaultProfile(p: Partial<Profile> = {}): Profile {
  return {
    ageYears: 30,
    sex: "female",
    heightCm: 168,
    weightKg: 70,
    activity: "light",
    lifeStage: "none",
    managesCondition: false,
    goal: "maintain",
    training: "none",
    supplements: [],
    proteinLevel: "standard",
    macro: { presetId: "balanced", carbShareOfRemainder: 0.6 },
    eatingPattern: "omnivore",
    allergens: [],
    excludeFoodIds: [],
    excludeGroups: [],
    likedFoods: [],
    bannedFoodIds: [],
    budget: { amount: 60, period: "weekly" },
    priorities: ["protein", "micros", "budget", "variety"],
    conservativeMode: false,
    ...p,
  };
}

export function weeksFor(period: Profile["budget"]["period"]): 1 | 2 | 4 {
  return period === "weekly" ? 1 : period === "biweekly" ? 2 : 4;
}

export function driGroupFor(p: Profile): DriGroup {
  const young = p.ageYears <= 30;
  if (p.lifeStage === "pregnant") return young ? "preg19_30" : "preg31_50";
  if (p.lifeStage === "breastfeeding") return young ? "lact19_30" : "lact31_50";
  const s = p.sex === "male" ? "m" : "f";
  const band = p.ageYears <= 30 ? "19_30" : p.ageYears <= 50 ? "31_50" : p.ageYears <= 70 ? "51_70" : "71p";
  return `${s}${band}` as DriGroup;
}

function energy(p: Profile, notes: string[]): number {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.ageYears + (p.sex === "male" ? 5 : -161);
  const hasHours = (p.training === "endurance" || p.training === "mixed") && (p.trainingHoursPerWeek ?? 0) > 0;
  // Activity levels describe training days; when training hours are given, count non-exercise activity
  // as at most "light" and add the training energy separately, so it isn't counted twice (data audit P1).
  const factor = hasHours ? Math.min(ACTIVITY_FACTOR[p.activity], ACTIVITY_FACTOR.light) : ACTIVITY_FACTOR[p.activity];
  let kcal = bmr * factor;
  notes.push(`Resting energy ${Math.round(bmr)} kcal (Mifflin-St Jeor) × activity ${factor}.`);
  if (hasHours && p.trainingHoursPerWeek) {
    const ex = ((ENDURANCE_MET - 1) * p.weightKg * p.trainingHoursPerWeek) / 7;
    kcal += ex;
    notes.push(`+${Math.round(ex)} kcal/day for ${p.trainingHoursPerWeek} h/week of training.`);
  }
  const pregnantOrNursing = p.lifeStage !== "none";
  if (!pregnantOrNursing && p.goal === "lose") {
    kcal *= 0.85;
    // Energy floor for weight loss (NHLBI obesity guidelines: ~1,200 kcal women, ~1,500 kcal men).
    const floor = Math.max(p.sex === "male" ? 1500 : 1200, bmr);
    if (kcal < floor) {
      kcal = floor;
      notes.push(`−15% for fat loss, kept at the ${Math.round(floor)} kcal floor.`);
    } else notes.push("−15% for fat loss.");
  } else if (p.goal === "gain") {
    kcal *= 1.1;
    notes.push("+10% to build muscle.");
  }
  if (p.lifeStage === "pregnant") {
    const add = p.trimester === 3 ? 452 : p.trimester === 2 ? 340 : 0;
    kcal += add;
    if (add) notes.push(`+${add} kcal for trimester ${p.trimester}.`);
  } else if (p.lifeStage === "breastfeeding") {
    kcal += 330;
    notes.push("+330 kcal while breastfeeding.");
  }
  return Math.round(kcal);
}

function protein(p: Profile, scope: boolean): number {
  if (p.overrides?.proteinGPerDay) return Math.round(p.overrides.proteinGPerDay);
  let gkg = p.overrides?.proteinGPerKg ?? (scope ? PROTEIN_G_PER_KG.standard : PROTEIN_G_PER_KG[p.proteinLevel]);
  // RDA: 1.1 g/kg in pregnancy, 1.3 g/kg while breastfeeding.
  if (p.lifeStage === "pregnant") gkg = Math.max(gkg, 1.1);
  if (p.lifeStage === "breastfeeding") gkg = Math.max(gkg, 1.3);
  return Math.round(gkg * p.weightKg);
}

export function computeTargets(p: Profile, dri: DriRow[]): Targets {
  const notes: string[] = [];
  const scopeMode = p.managesCondition;
  const kcalTotal = p.overrides?.kcal ? Math.round(p.overrides.kcal) : energy(p, notes);
  const outside = Math.max(0, Math.min(p.kcalOutsideBasket ?? 0, kcalTotal * 0.6));
  const kcalBasket = Math.round(kcalTotal - outside);
  if (outside) notes.push(`${Math.round(outside)} kcal/day come from outside this list; nutrients from those calories aren't counted.`);

  const proteinG = protein(p, scopeMode);
  const proteinPct = Math.min(0.5, (proteinG * 4) / kcalBasket);
  const rem = 1 - proteinPct;
  const share = Math.max(0, Math.min(1, p.macro.carbShareOfRemainder));
  let carbPct = rem * share;
  let fatPct = rem - carbPct;
  if (fatPct < 0.2) {
    fatPct = 0.2;
    carbPct = Math.max(0, rem - 0.2);
  }
  // Balanced and carb-forward presets stay inside the AMDR fat ceiling (35%).
  if (share >= 0.55 && fatPct > 0.35) {
    carbPct += fatPct - 0.35;
    fatPct = 0.35;
  }
  // Carbohydrate RDA floor: 130 g adults, 175 g pregnancy, 210 g lactation (National Academies).
  const carbFloorG = p.lifeStage === "pregnant" ? 175 : p.lifeStage === "breastfeeding" ? 210 : 130;
  const floorPct = (carbFloorG * 4) / kcalBasket;
  if (carbPct < floorPct) {
    const move = Math.min(floorPct - carbPct, Math.max(0, fatPct - 0.2));
    carbPct += move;
    fatPct -= move;
    notes.push(`Carbs kept at or above the ${carbFloorG} g RDA.`);
  }

  const group = driGroupFor(p);
  const rows = dri.filter((r) => r.group === group);
  const covered = new Set<NutrientId>(p.supplements.flatMap((s) => SUPPLEMENT_COVERS[s]));

  const plantBased = p.eatingPattern === "vegan" || p.eatingPattern === "vegetarian";
  const nutrients: NutrientTarget[] = [
    { nutrient: "protein_g", min: proteinG, basis: p.overrides?.proteinGPerDay || p.overrides?.proteinGPerKg ? "override" : "guideline", counted: true, bucket: "protein", ruleIds: ["protein.level"] },
    { nutrient: "fiber_g", min: Math.round((14 * kcalTotal) / 100) / 10, basis: "AI", counted: true, bucket: "micros", ruleIds: ["fiber.ai"] },
    // No plant food reliably supplies EPA/DHA, so for plant-based patterns it's an alert (algae oil), not a food target.
    { nutrient: "epa_dha_mg", min: 250, basis: "guideline", counted: !plantBased, bucket: "micros", ruleIds: ["epa_dha.guideline"] },
  ];
  for (const r of rows) {
    const t: NutrientTarget = { nutrient: r.nutrient, basis: r.basis === "CDRR" ? "CDRR" : r.basis === "AI" ? "AI" : r.basis === "RDA" ? "RDA" : "guideline", counted: r.min !== undefined, bucket: "micros", ruleIds: [`dri.${r.nutrient}`] };
    if (r.min !== undefined) t.min = r.min;
    if (r.ul !== undefined) t.max = r.ul;
    if (r.nutrient === "iron_mg" && plantBased && t.min !== undefined) {
      t.min = Math.round(t.min * 1.8 * 10) / 10;
      t.ruleIds.push("iron.plant_based_1.8x");
    }
    // Age 18 falls in the 14–18 DRI group for a few nutrients (adult tables start at 19).
    if (p.ageYears < 19 && t.min !== undefined) {
      const teen: Partial<Record<NutrientId, number>> = p.sex === "male" ? { calcium_mg: 1300, phosphorus_mg: 1250, magnesium_mg: 410 } : { calcium_mg: 1300, phosphorus_mg: 1250, magnesium_mg: 360, iron_mg: plantBased ? 27 : 15 };
      const v = teen[r.nutrient];
      if (v !== undefined && p.lifeStage === "none") t.min = v;
    }
    // A minimum may never exceed the upper limit (e.g. vegetarian pregnancy iron 27 × 1.8 > 45).
    if (t.min !== undefined && t.max !== undefined && t.min > t.max) {
      t.min = t.max;
      t.ruleIds.push("min.capped_at_ul");
    }
    nutrients.push(t);
  }
  // Overrides: maxima may only tighten; minima are clamped to the UL.
  for (const [id, o] of Object.entries(p.overrides?.nutrients ?? {}) as Array<[NutrientId, { min?: number; max?: number }]>) {
    const t = nutrients.find((n) => n.nutrient === id);
    if (!t) continue;
    if (o.max !== undefined && (t.max === undefined || o.max < t.max)) t.max = o.max;
    if (o.min !== undefined) t.min = t.max !== undefined ? Math.min(o.min, t.max) : o.min;
    t.ruleIds.push("override");
  }
  for (const t of nutrients) {
    // Kirby doesn't know the dose, so a supplemented nutrient isn't counted as "met" (data audit P0).
    if (covered.has(t.nutrient)) {
      t.coveredBySupplement = true;
      t.counted = false;
    }
    if (scopeMode && t.nutrient === "potassium_mg") t.counted = false; // no potassium push in scope mode (§2.1)
  }

  return {
    kcalTotal,
    kcalBasket,
    proteinG,
    carbPct,
    fatPct,
    carbMinPct: Math.min(floorPct, carbPct),
    satFatMaxPct: 0.1,
    addedSugarMaxPct: 0.1,
    nutrients,
    plantsTarget: 30,
    notes,
    scopeMode,
    weeks: weeksFor(p.budget.period),
  };
}
