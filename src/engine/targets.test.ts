import { describe, expect, it } from "vitest";
import { computeTargets, driGroupFor, defaultProfile, suggestedProteinLevel } from "./targets";
import type { DriRow } from "../data/schema";

const prov = { sourceId: "test", edition: "t", locator: "t", retrievedAt: "2026-11-27", rawChecksum: "x", status: "verified" as const };
const dri: DriRow[] = [
  { nutrient: "vit_d_ug", group: "m19_30", min: 15, basis: "RDA", ul: 100, citationIds: ["dri"], provenance: prov },
  { nutrient: "vit_d_ug", group: "f19_30", min: 15, basis: "RDA", ul: 100, citationIds: ["dri"], provenance: prov },
  { nutrient: "vit_d_ug", group: "preg31_50", min: 15, basis: "RDA", ul: 100, citationIds: ["dri"], provenance: prov },
  { nutrient: "iron_mg", group: "m19_30", min: 8, basis: "RDA", ul: 45, citationIds: ["dri"], provenance: prov },
  { nutrient: "iron_mg", group: "f19_30", min: 18, basis: "RDA", ul: 45, citationIds: ["dri"], provenance: prov },
  { nutrient: "potassium_mg", group: "m19_30", min: 3400, basis: "AI", citationIds: ["dri"], provenance: prov },
  { nutrient: "sodium_mg", group: "m19_30", basis: "CDRR", ul: 2300, citationIds: ["dri"], provenance: prov },
  { nutrient: "magnesium_mg", group: "m19_30", min: 400, basis: "RDA", ulNote: "350 mg from supplements only", citationIds: ["dri"], provenance: prov },
  { nutrient: "vit_b12_ug", group: "f19_30", min: 2.4, basis: "RDA", citationIds: ["dri"], provenance: prov },
  { nutrient: "folate_ug", group: "preg31_50", min: 600, basis: "RDA", citationIds: ["dri"], provenance: prov },
];

const lifter = defaultProfile({ ageYears: 30, sex: "male", heightCm: 178, weightKg: 80, activity: "moderate", training: "strength", proteinLevel: "high" });

describe("energy", () => {
  it("uses Mifflin-St Jeor × activity factor", () => {
    const t = computeTargets(lifter, dri);
    // BMR = 10*80 + 6.25*178 - 5*30 + 5 = 1767.5; ×1.55 = 2739.6
    expect(t.kcalTotal).toBe(2740);
    expect(t.kcalBasket).toBe(2740);
  });
  it("adds exercise energy for endurance training hours", () => {
    const runner = defaultProfile({ ageYears: 34, sex: "female", heightCm: 165, weightKg: 58, activity: "light", training: "endurance", trainingHoursPerWeek: 10 });
    const t = computeTargets(runner, dri);
    // BMR = 580 + 1031.25 - 170 - 161 = 1280.25; ×1.375 = 1760; + (8-1)*58*10/7 = 580 → ~2340
    expect(t.kcalTotal).toBeGreaterThan(2300);
    expect(t.notes.join(" ")).toMatch(/training/i);
  });
  it("subtracts calories eaten outside the basket", () => {
    const t = computeTargets({ ...lifter, kcalOutsideBasket: 400 }, dri);
    expect(t.kcalBasket).toBe(t.kcalTotal - 400);
  });
  it("never applies a deficit when pregnant and adds trimester energy", () => {
    const p = defaultProfile({ ageYears: 32, sex: "female", heightCm: 165, weightKg: 65, lifeStage: "pregnant", trimester: 2, goal: "lose" });
    const base = computeTargets({ ...p, lifeStage: "none", goal: "maintain" }, dri);
    const t = computeTargets(p, dri);
    expect(t.kcalTotal).toBe(base.kcalTotal + 340);
  });
  it("respects a kcal override", () => {
    expect(computeTargets({ ...lifter, overrides: { kcal: 2200 } }, dri).kcalTotal).toBe(2200);
  });
});

describe("protein", () => {
  it("maps level to g/kg", () => {
    expect(computeTargets(lifter, dri).proteinG).toBe(128);
    expect(computeTargets({ ...lifter, proteinLevel: "standard" }, dri).proteinG).toBe(64);
  });
  it("supports fixed g/day override", () => {
    expect(computeTargets({ ...lifter, overrides: { proteinGPerDay: 150 } }, dri).proteinG).toBe(150);
  });
  it("scope mode uses the RDA unless overridden", () => {
    expect(computeTargets({ ...lifter, managesCondition: true }, dri).proteinG).toBe(64);
    expect(computeTargets({ ...lifter, managesCondition: true }, dri).scopeMode).toBe(true);
  });
  it("pregnancy raises protein to at least 1.1 g/kg", () => {
    const p = defaultProfile({ ageYears: 32, sex: "female", heightCm: 165, weightKg: 65, lifeStage: "pregnant", trimester: 2, proteinLevel: "standard" });
    expect(computeTargets(p, dri).proteinG).toBe(72);
  });
});

describe("macros", () => {
  it("splits remaining calories by the carb share and keeps a 20% fat floor", () => {
    const t = computeTargets({ ...lifter, macro: { presetId: "balanced", carbShareOfRemainder: 0.6 } }, dri);
    expect(t.carbPct).toBeCloseTo(0.488, 2);
    expect(t.fatPct).toBeCloseTo(0.325, 2);
    const hi = computeTargets({ ...lifter, macro: { presetId: "higher_carb", carbShareOfRemainder: 0.95 } }, dri);
    expect(hi.fatPct).toBeGreaterThanOrEqual(0.2);
  });
});

describe("micronutrients", () => {
  it("picks the DRI group by age, sex and life stage", () => {
    expect(driGroupFor(lifter)).toBe("m19_30");
    expect(driGroupFor(defaultProfile({ ageYears: 45, sex: "female", lifeStage: "pregnant" }))).toBe("preg31_50");
    expect(driGroupFor(defaultProfile({ ageYears: 72, sex: "female" }))).toBe("f71p");
  });
  it("labels AI-based targets and applies ULs as hard max (not supplement-only ULs)", () => {
    const t = computeTargets(lifter, dri);
    const k = t.nutrients.find((n) => n.nutrient === "potassium_mg")!;
    expect(k.basis).toBe("AI");
    expect(t.nutrients.find((n) => n.nutrient === "vit_d_ug")!.max).toBe(100);
    expect(t.nutrients.find((n) => n.nutrient === "magnesium_mg")!.max).toBeUndefined();
    expect(t.nutrients.find((n) => n.nutrient === "sodium_mg")!.max).toBe(2300);
  });
  it("raises iron 1.8× for vegetarians and vegans", () => {
    const v = computeTargets({ ...lifter, eatingPattern: "vegan" }, dri);
    expect(v.nutrients.find((n) => n.nutrient === "iron_mg")!.min).toBeCloseTo(14.4, 1);
  });
  it("lets overrides only tighten maxima and never raise a minimum above the UL", () => {
    const t = computeTargets({ ...lifter, overrides: { nutrients: { sodium_mg: { max: 1500 }, vit_d_ug: { min: 500 } } } }, dri);
    expect(t.nutrients.find((n) => n.nutrient === "sodium_mg")!.max).toBe(1500);
    expect(t.nutrients.find((n) => n.nutrient === "vit_d_ug")!.min).toBe(100);
    const loose = computeTargets({ ...lifter, overrides: { nutrients: { sodium_mg: { max: 5000 } } } }, dri);
    expect(loose.nutrients.find((n) => n.nutrient === "sodium_mg")!.max).toBe(2300);
  });
  it("records a supplement's typical daily dose against its nutrients (SPEC §5.13)", () => {
    const t = computeTargets({ ...lifter, supplements: ["vit_d"] }, dri);
    const d = t.nutrients.find((n) => n.nutrient === "vit_d_ug")!;
    expect(d.supplementDose).toBe(25);
    expect(d.counted).toBe(true);
    expect(d.min).toBe(15); // the target itself is unchanged; the optimizer asks food for min − dose
  });
  it("lets the user override a supplement's dose", () => {
    const t = computeTargets({ ...lifter, supplements: ["vit_d"], supplementDoses: { vit_d: { vit_d_ug: 10 } } }, dri);
    expect(t.nutrients.find((n) => n.nutrient === "vit_d_ug")!.supplementDose).toBe(10);
  });
  it("flags a supplement that alone exceeds the upper limit instead of squeezing food", () => {
    const t = computeTargets({ ...lifter, supplements: ["iron"] }, dri);
    const iron = t.nutrients.find((n) => n.nutrient === "iron_mg")!;
    expect(iron.supplementDose).toBe(65);
    expect(iron.supplementOverUl).toBe(true);
  });
  it("adds fiber (14 g / 1000 kcal) and EPA+DHA guideline targets", () => {
    const t = computeTargets(lifter, dri);
    expect(t.nutrients.find((n) => n.nutrient === "fiber_g")!.min).toBeCloseTo(38.4, 0);
    expect(t.nutrients.find((n) => n.nutrient === "epa_dha_mg")!.min).toBe(250);
  });
  it("doesn't count EPA+DHA as a food target for plant-based patterns (no reliable plant source)", () => {
    const v = computeTargets({ ...lifter, eatingPattern: "vegan" }, dri);
    expect(v.nutrients.find((n) => n.nutrient === "epa_dha_mg")!.counted).toBe(false);
    expect(computeTargets({ ...lifter, eatingPattern: "pescatarian" }, dri).nutrients.find((n) => n.nutrient === "epa_dha_mg")!.counted).toBe(true);
  });
  it("sets a carbohydrate floor at the RDA (130 g; 175 g pregnant; 210 g breastfeeding)", () => {
    const preg = defaultProfile({ ageYears: 30, sex: "female", heightCm: 165, weightKg: 65, lifeStage: "pregnant", trimester: 2, macro: { presetId: "low_carb", carbShareOfRemainder: 0.3 } });
    const t = computeTargets(preg, dri);
    expect((t.carbPct * t.kcalBasket) / 4).toBeGreaterThanOrEqual(175 - 0.5);
    const lact = computeTargets({ ...preg, lifeStage: "breastfeeding" }, dri);
    expect((lact.carbPct * lact.kcalBasket) / 4).toBeGreaterThanOrEqual(210 - 0.5);
  });
  it("never drops below an energy floor when losing weight", () => {
    const small = defaultProfile({ ageYears: 80, sex: "female", heightCm: 150, weightKg: 45, activity: "sedentary", goal: "lose" });
    expect(computeTargets(small, dri).kcalTotal).toBeGreaterThanOrEqual(1200);
  });
  it("uses 1.3 g/kg protein while breastfeeding", () => {
    const p = defaultProfile({ ageYears: 30, sex: "female", weightKg: 70, lifeStage: "breastfeeding", proteinLevel: "standard" });
    expect(computeTargets(p, dri).proteinG).toBe(91);
  });
  it("keeps supplemented nutrients in the 'targets met' count, now that the dose is known", () => {
    const t = computeTargets(defaultProfile({ ageYears: 25, sex: "female", supplements: ["b12"] }), dri);
    const b12 = t.nutrients.find((n) => n.nutrient === "vit_b12_ug")!;
    expect(b12.counted).toBe(true);
    expect(b12.supplementDose).toBe(250);
    expect(b12.coveredBySupplement).toBe(true); // 250 µg ≥ 2.4 µg: food needn't supply any
  });
  it("never sets a minimum above the upper limit (vegetarian pregnancy iron)", () => {
    const rows = [...dri, { nutrient: "iron_mg" as const, group: "preg31_50" as const, min: 27, basis: "RDA" as const, ul: 45, citationIds: ["dri"], provenance: prov }];
    const t = computeTargets(defaultProfile({ ageYears: 32, sex: "female", lifeStage: "pregnant", trimester: 2, eatingPattern: "vegetarian" }), rows);
    const iron = t.nutrients.find((n) => n.nutrient === "iron_mg")!;
    expect(iron.min!).toBeLessThanOrEqual(iron.max!);
  });
  it("doesn't double count training: with training hours, non-exercise activity is capped at light", () => {
    const runner = defaultProfile({ ageYears: 34, sex: "female", heightCm: 165, weightKg: 58, activity: "very", training: "endurance", trainingHoursPerWeek: 10 });
    const t = computeTargets(runner, dri);
    // 1280.25 × 1.375 + 580 ≈ 2340, not 1280.25 × 1.725 + 580 ≈ 2788
    expect(t.kcalTotal).toBeLessThan(2400);
  });
  it("keeps the default balanced preset inside the AMDR fat range", () => {
    const t = computeTargets(defaultProfile(), dri);
    expect(t.fatPct).toBeLessThanOrEqual(0.35 + 1e-9);
  });
  it("scales targets to the planning period", () => {
    expect(computeTargets({ ...lifter, budget: { amount: 240, period: "monthly" } }, dri).weeks).toBe(4);
  });
});

describe("suggested protein level", () => {
  it("takes the higher of the goal and training suggestions", () => {
    const table = (["lose", "maintain", "gain"] as const).map((g) => (["none", "endurance", "strength", "mixed"] as const).map((t) => suggestedProteinLevel(g, t)));
    expect(table).toEqual([
      ["active", "active", "high", "high"],
      ["standard", "active", "high", "high"],
      ["high", "high", "high", "high"],
    ]);
  });
});
