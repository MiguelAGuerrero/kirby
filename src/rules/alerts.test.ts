import { describe, expect, it } from "vitest";
import { evaluateAlerts, groupAlerts } from "./alerts";
import { FIXTURE_FOODS } from "../engine/__fixtures__/foods";
import { defaultProfile } from "../engine/targets";
import type { Blueprint, CoverageRow, NutrientTarget, Targets } from "../engine/types";

const tgt = (nutrient: NutrientTarget["nutrient"], min?: number, max?: number, basis: NutrientTarget["basis"] = "RDA"): NutrientTarget => ({ nutrient, min, max, basis, counted: min !== undefined, bucket: "micros", ruleIds: [] });
const cov = (t: NutrientTarget, amount: number, status: CoverageRow["status"]): CoverageRow => ({ nutrient: t.nutrient, amount, target: t, status, pct: t.min ? amount / t.min : amount / (t.max ?? 1) });

function bp(over: Partial<Blueprint> = {}): Blueprint {
  return {
    status: "optimal", overBudget: false, period: "weekly", weeks: 1, items: [], budget: 60, tripsPerWeek: 1,
    totals: { cost: 50, checkoutCost: 60, kcal: 2000, proteinG: 100, carbG: 250, fatG: 70, satFatG: 15, spoilageCost: 0 },
    coverage: [], targetsMet: 20, targetsCounted: 24, plantsCount: 17, plants: [], templateDrift: {}, solveMs: 1, stages: [], ...over,
  };
}
const targets = { kcalBasket: 2000, carbPct: 0.5, fatPct: 0.3 } as Targets;
const foods = new Map(FIXTURE_FOODS.map((f) => [f.id, f]));

describe("evaluateAlerts", () => {
  it("flags when an even split leaves a pregnant member short of her own iron target", () => {
    const t2 = { ...targets, kcalBasket: 4000, household: { scale: 2, weightKg: 140, persons: [{ id: "me", label: "You", child: false, kcal: 2400, proteinG: 70, pregnantLike: false }, { id: "p", label: "Sam", child: false, kcal: 1600, proteinG: 70, pregnantLike: true, keyMins: { iron_mg: 27 } }] } } as Targets;
    const iron = tgt("iron_mg", 35);
    const a = evaluateAlerts({ profile: defaultProfile({ sex: "male" }), blueprint: bp({ coverage: [cov(iron, 36, "met")] }), targets: t2, foods });
    const row = a.find((x) => x.id === "household.share.iron_mg")!;
    expect(row.title).toMatch(/Sam/);
    expect(row.message).toMatch(/53%/); // 36 × 1600/4000 = 14.4 of 27
  });
  it("explains household-wide rules: a pregnant member and children (SPEC §5.10)", () => {
    const kid = { id: "k", label: "Kid", ageYears: 6, sex: "male" as const, heightCm: 116, weightKg: 21, activity: "moderate" as const, lifeStage: "none" as const, goal: "maintain" as const, proteinLevel: "standard" as const, supplements: [] };
    const partner = { ...kid, id: "p", label: "Partner", ageYears: 31, sex: "female" as const, heightCm: 165, weightKg: 62, lifeStage: "pregnant" as const, trimester: 2 as const };
    const ids = evaluateAlerts({ profile: defaultProfile({ sex: "male", members: [kid, partner] }), blueprint: bp(), targets, foods }).map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(["household.pregnancy", "household.children", "household.shares"]));
    const solo = evaluateAlerts({ profile: defaultProfile(), blueprint: bp(), targets, foods }).map((x) => x.id);
    expect(solo.some((id) => id.startsWith("household."))).toBe(false);
  });
  it("reports AI shortfalls as 'below the Adequate Intake', not 'short'", () => {
    const k = tgt("potassium_mg", 3400, undefined, "AI");
    const a = evaluateAlerts({ profile: defaultProfile(), blueprint: bp({ coverage: [cov(k, 3000, "below_ai")] }), targets, foods });
    const row = a.find((x) => x.id === "infeasible.nutrient")!;
    expect(row.title).toMatch(/below the Adequate Intake/i);
    expect(row.title).not.toMatch(/short/i);
  });
  it("shows enforced caps as info, never warning", () => {
    const p = defaultProfile({ sex: "female", lifeStage: "pregnant", trimester: 2, eatingPattern: "pescatarian" });
    const a = evaluateAlerts({ profile: p, blueprint: bp({ items: [{ foodId: "tuna-albacore", gramsPerDay: 16, gramsPeriod: 113, displayQty: "1 can", cost: 2, checkoutCost: 2.2, priceSource: "default" }] }), targets, foods });
    const tuna = a.find((x) => x.id === "fish.mercury.albacore")!;
    expect(tuna.severity).toBe("info");
    expect(a.some((x) => x.severity === "warning" && x.enforced)).toBe(false);
  });
  it("collapses all eating-pattern notes into one row", () => {
    const p = defaultProfile({ eatingPattern: "vegan" });
    const b12 = tgt("vit_b12_ug", 2.4);
    const a = evaluateAlerts({ profile: p, blueprint: bp({ coverage: [cov(b12, 1, "short")] }), targets, foods });
    const rows = groupAlerts(a);
    const vegan = rows.filter((r) => r.aggregate === "pattern:vegan");
    expect(vegan).toHaveLength(1);
    expect(vegan[0]!.children!.length).toBeGreaterThanOrEqual(3);
    expect(vegan[0]!.title).toMatch(/things to know as a vegan/i);
  });
  it("suppresses supplement-covered alerts and repeat B12 warnings", () => {
    const p = defaultProfile({ eatingPattern: "vegan", supplements: ["b12"] });
    const b12 = { ...tgt("vit_b12_ug", 2.4), coveredBySupplement: true };
    const a = evaluateAlerts({ profile: p, blueprint: bp({ coverage: [cov(b12, 0, "covered_by_supplement")] }), targets, foods });
    expect(a.find((x) => x.id === "vegan.b12")).toBeUndefined();
    expect(a.find((x) => x.id === "infeasible.nutrient")).toBeUndefined();
  });
  it("warns that vegan pregnancy needs a clinician's plan", () => {
    const p = defaultProfile({ sex: "female", lifeStage: "pregnant", trimester: 2, eatingPattern: "vegan" });
    expect(evaluateAlerts({ profile: p, blueprint: bp(), targets, foods }).find((x) => x.id === "pregnancy.vegan")!.severity).toBe("warning");
  });
  it("adds the cross-contact note when the user has allergies, and the scope note in scope mode", () => {
    const a = evaluateAlerts({ profile: defaultProfile({ allergens: ["peanut"], managesCondition: true }), blueprint: bp(), targets, foods });
    expect(a.some((x) => x.id === "allergen.crosscontact")).toBe(true);
    expect(a.some((x) => x.id === "scope.condition")).toBe(true);
  });
  it("flags limits near the upper limit", () => {
    const na = tgt("sodium_mg", undefined, 2300, "CDRR");
    const a = evaluateAlerts({ profile: defaultProfile(), blueprint: bp({ coverage: [cov(na, 2200, "met")] }), targets, foods });
    expect(a.find((x) => x.id === "ul.near")!.title).toMatch(/Sodium/);
  });
  it("never uses scare words or 'fine for many people'", () => {
    const p = defaultProfile({ eatingPattern: "vegan", allergens: ["milk"], lifeStage: "pregnant", sex: "female", trimester: 3 });
    const all = evaluateAlerts({ profile: p, blueprint: bp({ totals: { ...bp().totals, carbG: 100 } }), targets, foods });
    for (const a of all) expect(`${a.title} ${a.message}`).not.toMatch(/toxic|spike|danger|fine for many people|in moderation/i);
  });
});

describe("food know-how alerts (SPEC §5.15)", () => {
  const base = FIXTURE_FOODS.find((f) => f.id === "eggs")!;
  const cereal = { ...structuredClone(base), id: "cereal-fortified", per100g: { ...base.per100g, vit_b12_ug: 6 }, tags: { ...base.tags, fortified: ["vit_b12_ug" as const] } };
  const rice = { ...structuredClone(base), id: "brown-rice", iAsUgPerG: 0.156 };
  const fm = new Map([...foods, [cereal.id, cereal], [rice.id, rice]]);
  const item = (foodId: string, gramsPerDay: number) => ({ foodId, gramsPerDay }) as Blueprint["items"][number];
  const ids = (profile: ReturnType<typeof defaultProfile>, b: Blueprint, t: Targets = targets) => evaluateAlerts({ profile, blueprint: b, targets: t, foods: fm }).map((x) => x.id);

  it("warns at 51+ when fortified B12 is under half the target, and offers 'I take B12'", () => {
    const t = { ...targets, b12FortifiedMin: 1.2 } as Targets;
    const p = defaultProfile({ ageYears: 68 });
    const a = evaluateAlerts({ profile: p, blueprint: bp({ items: [item("eggs", 100)] }), targets: t, foods: fm }).find((x) => x.id === "b12.fortified_51")!;
    expect(a.citationIds).toEqual(["nasem-appj-b12-older"]);
    expect(a.action).toMatchObject({ op: "addSupplement", arg: "b12" });
    expect(ids(p, bp({ items: [item("cereal-fortified", 25)] }), t)).not.toContain("b12.fortified_51"); // 1.5 µg fortified
  });
  it("replaces the generic folic acid shortfall with the before-pregnancy alert", () => {
    const fa = tgt("folic_acid_ug", 400);
    const b = bp({ coverage: [cov(fa, 250, "short")] });
    const p = defaultProfile({ ageYears: 30, couldBecomePregnant: true });
    const a = evaluateAlerts({ profile: p, blueprint: b, targets, foods: fm });
    expect(a.map((x) => x.id)).toContain("folic.before_pregnancy");
    expect(a.some((x) => x.id === "infeasible.nutrient" && /folic/i.test(x.title))).toBe(false);
    expect(a.find((x) => x.id === "folic.before_pregnancy")!.action?.arg).toBe("prenatal");
    expect(ids({ ...p, supplements: ["prenatal"] }, b)).toContain("folic.before_pregnancy"); // still says it, no button
    expect(evaluateAlerts({ profile: { ...p, supplements: ["prenatal"] }, blueprint: b, targets, foods: fm }).find((x) => x.id === "folic.before_pregnancy")!.action).toBeUndefined();
  });
  it("explains a locked rice over the arsenic allowance, and stays quiet when it isn't locked", () => {
    const b = bp({ items: [item("brown-rice", 30)] }); // 30 g/day × 7 × 0.156 = 32.8 µg/week
    const locked = defaultProfile({ likedFoods: [{ foodId: "brown-rice", locked: true }] });
    expect(ids(locked, b)).toContain("rice.arsenic.locked");
    expect(ids(defaultProfile({ likedFoods: [{ foodId: "brown-rice", locked: false }] }), b)).not.toContain("rice.arsenic.locked");
    expect(ids(locked, bp({ items: [item("brown-rice", 10)] }))).not.toContain("rice.arsenic.locked"); // 10.9 µg
  });
});
