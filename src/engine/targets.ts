import type { DriGroup, DriRow, NutrientId } from "../data/schema";
import type { HouseholdMember, HouseholdTargets, NutrientTarget, PersonSummary, Profile, ProteinLevel, Targets } from "./types";
import { supplementTotals } from "./supplements";
import { B12_FORTIFIED_SHARE_51, FOLIC_ACID_UG, IRON_RAMP, ZINC_PLANT_FACTOR } from "./knowhow";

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

const LEVEL_ORDER: ProteinLevel[] = ["standard", "active", "high", "very_high"];
/**
 * The protein level the app suggests for a goal and training type: the higher of the two (SPEC §5.1).
 * Training: none → Standard, cardio → Active, strength or mixed → High. Goal: building muscle → at least High
 * (Morton et al. 2018: gains plateau near 1.6 g/kg); losing fat → at least Active, since more protein helps keep
 * muscle in a calorie deficit (ISSN position stand, Jäger et al. 2017). The person can still pick another level.
 */
export function suggestedProteinLevel(goal: Profile["goal"], training: Profile["training"]): ProteinLevel {
  const byTraining: ProteinLevel = training === "none" ? "standard" : training === "endurance" ? "active" : "high";
  const byGoal: ProteinLevel = goal === "gain" ? "high" : goal === "lose" ? "active" : "standard";
  return LEVEL_ORDER[Math.max(LEVEL_ORDER.indexOf(byTraining), LEVEL_ORDER.indexOf(byGoal))]!;
}

/** Approximate MET for endurance training sessions (Compendium of Physical Activities; verify edition). */
const ENDURANCE_MET = 8;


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
    budgetMode: "balanced",
    plantsGoal: false,
    members: [],
    shopping: { tripsPerWeek: 1, freezer: true },
    cuisines: [],
    cuisineLean: "moderate",
    hiddenDishIds: [],
    pantryOwned: [],
    ...p,
  };
}

export function weeksFor(period: Profile["budget"]["period"]): 1 | 2 | 4 {
  return period === "weekly" ? 1 : period === "biweekly" ? 2 : 4;
}

/** Household members may be children aged 4–17 (SPEC §5.10). */
export const MIN_MEMBER_AGE = 4;
export const isChild = (p: { ageYears: number }) => p.ageYears < 18;

export function driGroupFor(p: Profile): DriGroup {
  if (isChild(p)) {
    if (p.ageYears <= 8) return "c4_8";
    const s = p.sex === "male" ? "m" : "f";
    return `${s}${p.ageYears <= 13 ? "9_13" : "14_18"}` as DriGroup;
  }
  const young = p.ageYears <= 30;
  if (p.lifeStage === "pregnant") return young ? "preg19_30" : "preg31_50";
  if (p.lifeStage === "breastfeeding") return young ? "lact19_30" : "lact31_50";
  const s = p.sex === "male" ? "m" : "f";
  const band = p.ageYears <= 30 ? "19_30" : p.ageYears <= 50 ? "31_50" : p.ageYears <= 70 ? "51_70" : "71p";
  return `${s}${band}` as DriGroup;
}

/** IOM (2005) EER physical-activity coefficients (sedentary, low active, active, very active). */
const CHILD_PA: Record<"male" | "female", [number, number, number, number]> = { male: [1.0, 1.13, 1.26, 1.42], female: [1.0, 1.16, 1.31, 1.56] };
const CHILD_PA_INDEX: Record<Profile["activity"], 0 | 1 | 2 | 3> = { sedentary: 0, light: 1, moderate: 2, very: 3, extra: 3 };

/** Estimated energy requirement for ages 3–18, IOM (2005) DRI for energy (growth allowance +20 / +25 kcal). */
export function childEnergy(p: Pick<Profile, "ageYears" | "sex" | "weightKg" | "heightCm" | "activity">): number {
  const pa = CHILD_PA[p.sex][CHILD_PA_INDEX[p.activity]];
  const h = p.heightCm / 100;
  const growth = p.ageYears <= 8 ? 20 : 25;
  const eer = p.sex === "male" ? 88.5 - 61.9 * p.ageYears + pa * (26.7 * p.weightKg + 903 * h) : 135.3 - 30.8 * p.ageYears + pa * (10.0 * p.weightKg + 934 * h);
  return Math.round(eer + growth);
}

function energy(p: Profile, notes: string[]): number {
  if (isChild(p)) {
    const kcal = childEnergy(p);
    notes.push(`${kcal} kcal from the IOM energy equation for age ${p.ageYears}; children never get a deficit.`);
    return kcal;
  }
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
  // Children: the protein RDA (0.95 g/kg at 4–13, 0.85 g/kg at 14–18); no levels or overrides.
  if (isChild(p)) return Math.round((p.ageYears <= 13 ? 0.95 : 0.85) * p.weightKg);
  if (p.overrides?.proteinGPerDay) return Math.round(p.overrides.proteinGPerDay);
  let gkg = p.overrides?.proteinGPerKg ?? (scope ? PROTEIN_G_PER_KG.standard : PROTEIN_G_PER_KG[p.proteinLevel]);
  // RDA: 1.1 g/kg in pregnancy, 1.3 g/kg while breastfeeding.
  if (p.lifeStage === "pregnant") gkg = Math.max(gkg, 1.1);
  if (p.lifeStage === "breastfeeding") gkg = Math.max(gkg, 1.3);
  return Math.round(gkg * p.weightKg);
}

/** One person's targets (adult or child). */
export function personTargets(p: Profile, dri: DriRow[]): Targets {
  const notes: string[] = [];
  const scopeMode = p.managesCondition;
  const child = isChild(p);
  const kcalTotal = p.overrides?.kcal && !child ? Math.round(p.overrides.kcal) : energy(p, notes);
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
  const doses = supplementTotals(p);

  const plantBased = p.eatingPattern === "vegan" || p.eatingPattern === "vegetarian";
  const nutrients: NutrientTarget[] = [
    { nutrient: "protein_g", min: proteinG, basis: p.overrides?.proteinGPerDay || p.overrides?.proteinGPerKg ? "override" : "guideline", counted: true, bucket: "protein", ruleIds: ["protein.level"] },
    { nutrient: "fiber_g", min: Math.round((14 * kcalTotal) / 100) / 10, basis: "AI", counted: true, bucket: "micros", ruleIds: ["fiber.ai"] },
    // No plant food reliably supplies EPA/DHA, so for plant-based patterns it's an alert (algae oil), not a food target.
    // Children: no established EPA+DHA amount, so no food target (seafood still allowed within FDA/EPA child servings).
    { nutrient: "epa_dha_mg", min: child ? 0 : 250, basis: "guideline", counted: !plantBased && !child, bucket: "micros", ruleIds: ["epa_dha.guideline"] },
  ];
  for (const r of rows) {
    const t: NutrientTarget = { nutrient: r.nutrient, basis: r.basis === "CDRR" ? "CDRR" : r.basis === "AI" ? "AI" : r.basis === "RDA" ? "RDA" : "guideline", counted: r.min !== undefined, bucket: "micros", ruleIds: [`dri.${r.nutrient}`] };
    if (r.min !== undefined) t.min = r.min;
    if (r.ul !== undefined) t.max = r.ul;
    if (r.nutrient === "iron_mg" && plantBased && t.min !== undefined) {
      t.min = Math.round(t.min * 1.8 * 10) / 10;
      t.ruleIds.push("iron.plant_based_1.8x");
    }
    // Phytate in plant-based diets lowers zinc absorption (SPEC §5.15).
    if (r.nutrient === "zinc_mg" && plantBased && !child && t.min !== undefined) {
      t.min = Math.round(t.min * ZINC_PLANT_FACTOR * 10) / 10;
      t.ruleIds.push("zinc.plant_based_1.5x");
    }
    // Age 18 falls in the 14–18 DRI group for a few nutrients (adult tables start at 19).
    if (!child && p.ageYears < 19 && t.min !== undefined) {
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
  // Folic acid for anyone who is, or could become, pregnant (CDC; SPEC §5.15). A prenatal or multivitamin dose counts.
  if (pregnantLikeOf(p)) {
    let fa = nutrients.find((n) => n.nutrient === "folic_acid_ug");
    if (!fa) nutrients.push((fa = { nutrient: "folic_acid_ug", basis: "guideline", counted: true, bucket: "micros", ruleIds: [] }));
    fa.min = FOLIC_ACID_UG;
    fa.counted = true;
    fa.ruleIds.push("folic_acid.could_become_pregnant");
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
    // Supplement doses (SPEC §5.13): food + dose must reach the minimum and stay under the upper limit.
    const dose = doses[t.nutrient] ?? 0;
    if (dose > 0) {
      t.supplementDose = dose;
      t.coveredBySupplement = t.min !== undefined && dose >= t.min;
      if (t.nutrient === "epa_dha_mg" && !child) { t.min = 250; t.counted = true; } // algae or fish oil counts, even plant-based
      if (t.max !== undefined && dose >= t.max) {
        t.supplementOverUl = true; // the supplement alone is at or above the limit: flag it, don't squeeze food
        t.ruleIds.push("supplement.over_ul");
      }
    }
    if (scopeMode && t.nutrient === "potassium_mg") t.counted = false; // no potassium push in scope mode (§2.1)
    // Upper limits cover the whole day: with calories eaten elsewhere, food in the basket gets its energy share of
    // what the supplement leaves under the UL (assumes outside food is about as dense; round 2 audit P1).
    if (outside > 0 && t.max !== undefined && !t.supplementOverUl) t.max = Math.floor(((t.max - dose) * (kcalBasket / kcalTotal) + dose) * 10) / 10;
    if (t.min !== undefined && t.max !== undefined && t.min > t.max && !t.supplementOverUl) t.min = t.max;
  }
  // B12 at 51+: at least half from fortified foods or a supplement (SPEC §5.15).
  const b12 = nutrients.find((n) => n.nutrient === "vit_b12_ug");
  const b12Fortified = !child && p.ageYears >= 51 && b12?.min ? Math.round(b12.min * B12_FORTIFIED_SHARE_51 * 100) / 100 : 0;
  // Supplement-only nutrients without a DRI row here (e.g. retinol, folic acid when the data lacks them) still show.
  for (const [n, dose] of Object.entries(doses) as Array<[NutrientId, number]>) {
    if (!nutrients.some((t) => t.nutrient === n)) nutrients.push({ nutrient: n, basis: "guideline", counted: false, bucket: "micros", ruleIds: ["supplement.only"], supplementDose: dose });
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
    plantsTarget: p.plantsGoal ? 30 : 0,
    notes,
    scopeMode,
    weeks: weeksFor(p.budget.period),
    // Iron: the RDA assumes a mixed diet with meat or fish; with less, absorption is closer to vegetarian (SPEC §5.15).
    ...(!plantBased && !child && p.lifeStage === "none" ? { ironRamp: { ...IRON_RAMP } } : {}),
    ...(b12Fortified > 0 ? { b12FortifiedMin: b12Fortified } : {}),
  };
}

/** A member as a full profile: household-wide settings come from the primary person. */
export function memberProfile(primary: Profile, m: HouseholdMember): Profile {
  const child = isChild(m);
  return {
    ...primary,
    ageYears: m.ageYears,
    sex: m.sex,
    heightCm: m.heightCm,
    weightKg: m.weightKg,
    activity: m.activity,
    lifeStage: child ? "none" : m.lifeStage,
    ...(m.trimester !== undefined && !child ? { trimester: m.trimester } : { trimester: undefined }),
    couldBecomePregnant: !child && m.couldBecomePregnant === true,
    managesCondition: !child && m.managesCondition === true,
    goal: child ? "maintain" : m.goal,
    training: "none",
    trainingHoursPerWeek: undefined,
    proteinLevel: child ? "standard" : m.proteinLevel,
    supplements: m.supplements,
    kcalOutsideBasket: m.kcalOutsideBasket ?? 0,
    overrides: undefined,
    members: [],
  };
}

const pregnantLikeOf = (p: Profile) => !isChild(p) && (p.lifeStage !== "none" || p.couldBecomePregnant === true);

/** FDA/EPA child serving sizes (oz) by age: 2 oz at 4–7, 3 oz at 8–10, 4 oz at 11+. */
const childFishServingOz = (age: number) => (age <= 7 ? 2 : age <= 10 ? 3 : 4);

/**
 * Household targets (SPEC §5.10). Minimums are summed; each person's upper limits and seafood caps are checked
 * against their energy share of the basket. A household of one returns that person's targets unchanged.
 */
export function computeTargets(p: Profile, dri: DriRow[]): Targets {
  const people: Array<{ id: string; label: string; profile: Profile }> = [
    { id: "me", label: "You", profile: p },
    ...(p.members ?? []).filter((m) => m.ageYears >= MIN_MEMBER_AGE).map((m) => ({ id: m.id, label: m.label, profile: memberProfile(p, m) })),
  ];
  const per = people.map((x) => ({ ...x, t: personTargets(x.profile, dri) }));
  const K = per.reduce((a, x) => a + x.t.kcalBasket, 0);
  // Pregnancy and breastfeeding minimums that an even split could leave short (round 2 audit P1): kept per person
  // so the report can check each person's energy share, since the household minimum is a sum.
  const KEY: NutrientId[] = ["iron_mg", "folate_ug"];
  const persons: PersonSummary[] = per.map((x) => {
    const keyMins = x.profile.lifeStage !== "none" && !isChild(x.profile)
      ? Object.fromEntries(KEY.flatMap((k) => { const n = x.t.nutrients.find((n2) => n2.nutrient === k); const need = (n?.min ?? 0) - (n?.supplementDose ?? 0); return need > 0 ? [[k, need]] : []; }))
      : undefined;
    return { id: x.id, label: x.label, child: isChild(x.profile), kcal: x.t.kcalBasket, proteinG: x.t.proteinG, pregnantLike: pregnantLikeOf(x.profile), ...(keyMins && Object.keys(keyMins).length ? { keyMins } : {}) };
  });
  // Seafood caps (g/day for the whole basket): this person's share k_i/K of the basket's seafood stays within their limit.
  let seafood: number | undefined;
  for (const x of per) {
    const limitWeek = isChild(x.profile) ? 3 * childFishServingOz(x.profile.ageYears) * 28.35 : pregnantLikeOf(x.profile) ? 340 : undefined;
    if (limitWeek === undefined) continue;
    const cap = (limitWeek / 7) * (K / Math.max(x.t.kcalBasket, 1));
    seafood = seafood === undefined ? cap : Math.min(seafood, cap);
  }
  // "Good choice" fish such as albacore: one serving a week per pregnant-like adult (4 oz) or child (child serving).
  let goodFish: number | undefined;
  for (const x of per) {
    const oz = isChild(x.profile) ? childFishServingOz(x.profile.ageYears) : pregnantLikeOf(x.profile) ? 4 : undefined;
    if (oz === undefined) continue;
    const cap = ((oz * 28.35) / 7) * (K / Math.max(x.t.kcalBasket, 1));
    goodFish = goodFish === undefined ? cap : Math.min(goodFish, cap);
  }
  const household: HouseholdTargets = {
    persons,
    scale: K / Math.max(per[0]!.t.kcalBasket, 1),
    weightKg: per.reduce((a, x) => a + x.profile.weightKg, 0),
    ...(seafood !== undefined ? { seafoodMaxGPerDay: seafood } : {}),
    ...(goodFish !== undefined ? { goodFishMaxGPerDay: goodFish } : {}),
  };
  if (per.length === 1) return { ...per[0]!.t, household };

  const sum = (fn: (t: Targets) => number) => per.reduce((a, x) => a + fn(x.t), 0);
  const ids = [...new Set(per.flatMap((x) => x.t.nutrients.map((n) => n.nutrient)))];
  const nutrients: NutrientTarget[] = ids.map((id) => {
    const rows = per.map((x) => ({ k: x.t.kcalBasket, n: x.t.nutrients.find((n) => n.nutrient === id) }));
    const first = rows.find((r) => r.n)!.n!;
    // A person counts toward the minimum only when their own target counts (not scope-mode potassium, not a child's
    // EPA+DHA; round 2 audit P0). Doses add up; each person's food share must stay under (their UL − their dose).
    const contributing = rows.filter((r) => r.n && r.n.min !== undefined && r.n.counted);
    const min = contributing.reduce((a, r) => a + (r.n!.min ?? 0), 0);
    const dose = rows.reduce((a, r) => a + (r.n?.supplementDose ?? 0), 0);
    const maxes = rows.filter((r) => r.n?.max !== undefined && !r.n.supplementOverUl).map((r) => ((r.n!.max! - (r.n!.supplementDose ?? 0)) * K) / Math.max(r.k, 1));
    const t: NutrientTarget = { nutrient: id, basis: first.basis, counted: rows.some((r) => r.n?.counted), bucket: first.bucket, ruleIds: [...new Set(rows.flatMap((r) => r.n?.ruleIds ?? []))] };
    if (min > 0) t.min = Math.round(min * 10) / 10;
    if (dose > 0) t.supplementDose = dose;
    if (rows.some((r) => r.n?.supplementOverUl)) t.supplementOverUl = true;
    if (maxes.length) {
      t.max = Math.floor((Math.min(...maxes) + dose) * 10) / 10; // round down: never above anyone's limit
      if (maxes.length > 1 || per.length > 1) t.ruleIds.push("household.ul_by_energy_share");
    }
    if (t.min !== undefined && dose >= t.min) t.coveredBySupplement = true;
    if (t.min !== undefined && t.max !== undefined && t.min > t.max) {
      t.min = t.max;
      t.ruleIds.push("min.capped_at_ul");
    }
    if (t.min === undefined && t.max === undefined) t.counted = false;
    if (id === "potassium_mg" && per.some((x) => x.t.scopeMode)) t.counted = false; // scope mode is household-wide
    return t;
  });
  const kcalTotal = sum((t) => t.kcalTotal);
  const w = (fn: (t: Targets) => number) => per.reduce((a, x) => a + fn(x.t) * x.t.kcalBasket, 0) / Math.max(K, 1);
  const notes = [
    ...per[0]!.t.notes,
    `Household of ${per.length}: ${per.map((x) => `${x.label} ${x.t.kcalBasket} kcal`).join(", ")}.`,
    "Upper limits assume food is shared in proportion to each person's calories.",
  ];
  return {
    kcalTotal,
    kcalBasket: K,
    proteinG: sum((t) => t.proteinG),
    carbPct: w((t) => t.carbPct),
    fatPct: w((t) => t.fatPct),
    carbMinPct: w((t) => t.carbMinPct),
    satFatMaxPct: 0.1,
    addedSugarMaxPct: 0.1,
    nutrients,
    plantsTarget: p.plantsGoal ? 30 : 0,
    notes,
    scopeMode: per.some((x) => x.t.scopeMode),
    weeks: weeksFor(p.budget.period),
    household,
    ...(sum((t) => t.b12FortifiedMin ?? 0) > 0 ? { b12FortifiedMin: sum((t) => t.b12FortifiedMin ?? 0) } : {}),
  };
}
