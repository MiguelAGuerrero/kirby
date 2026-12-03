/**
 * Food know-how rules (SPEC §5.15): kind 1 (target correctness) and kind 2 (risk limits).
 * Target and coverage checks are pure; plan checks run on the real bundled data.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FoodsFileZ, ReferenceFileZ, type Food } from "../data/schema";
import { aboutYourList, B12_FORTIFIED_SHARE_51, cookedMfpPerGram, FOLIC_ACID_UG, IRON_RAMP, knowHowNotes, leftOut, RICE_IAS_UG_PER_WEEK, roundOutGaps } from "./knowhow";
import { allowedFoods, coverageFor, plan } from "./optimize";
import { computeTargets, defaultProfile } from "./targets";
import type { Profile } from "./types";

const foods = FoodsFileZ.parse(JSON.parse(readFileSync("public/data/foods.v1.json", "utf8"))).foods;
const dri = ReferenceFileZ.parse(JSON.parse(readFileSync("public/data/reference.v1.json", "utf8"))).dri;
const byId = new Map(foods.map((f) => [f.id, f]));
const food = (id: string) => byId.get(id)!;
const min = (p: Profile, n: string) => computeTargets(p, dri).nutrients.find((t) => t.nutrient === n)?.min;
const cheapest = (p: Partial<Profile>) => defaultProfile({ budget: { amount: 200, period: "weekly" }, budgetMode: "cheapest", ...p });

describe("food data carries the know-how values", () => {
  it("has absorption factors, rice arsenic and the weekly caps", () => {
    expect(food("spinach-fresh").absorb?.calcium_mg).toBe(0.18);
    expect(food("black-beans-canned").absorb?.calcium_mg).toBe(0.75);
    expect(food("milk-1pct").absorb).toBeUndefined();
    expect(food("white-rice-enriched").iAsUgPerG).toBe(0.102);
    expect(food("brown-rice").iAsUgPerG).toBe(0.156);
    expect(food("sunflower-seeds").caps.maxGPerWeek).toBe(150);
    expect(food("spinach-fresh").caps.maxGPerWeek).toBe(350);
    expect(food("tuna-light-canned").caps.maxGPerWeek).toBe(340);
  });
  it("counts cooked meat, poultry and fish, not eggs or whey", () => {
    expect(cookedMfpPerGram(food("chicken-breast"))).toBeGreaterThan(0.6);
    expect(cookedMfpPerGram(food("sardines-canned"))).toBeGreaterThan(0.5);
    expect(cookedMfpPerGram(food("eggs"))).toBe(0);
    expect(cookedMfpPerGram(food("whey-protein"))).toBe(0);
    expect(cookedMfpPerGram(food("lentils-dry"))).toBe(0);
  });
});

describe("kind 1: targets", () => {
  const base = defaultProfile({ ageYears: 30 });
  it("raises zinc 1.5× for plant-based patterns only", () => {
    const omni = min(base, "zinc_mg")!;
    expect(min({ ...base, eatingPattern: "vegan" }, "zinc_mg")).toBeCloseTo(omni * 1.5, 1);
    expect(min({ ...base, eatingPattern: "pescatarian" }, "zinc_mg")).toBe(omni);
  });
  it("sets a counted 400 µg folic acid minimum for anyone who could become pregnant", () => {
    const t = computeTargets({ ...base, couldBecomePregnant: true }, dri).nutrients.find((n) => n.nutrient === "folic_acid_ug")!;
    expect(t.min).toBe(FOLIC_ACID_UG);
    expect(t.counted).toBe(true);
    expect(t.max).toBe(1000); // the UL still applies
    expect(min({ ...base, sex: "male" }, "folic_acid_ug")).toBeUndefined();
    expect(min({ ...base, lifeStage: "pregnant", trimester: 2 }, "folic_acid_ug")).toBe(FOLIC_ACID_UG);
  });
  it("lets a prenatal's folic acid count toward the 400 µg", () => {
    const t = computeTargets({ ...base, couldBecomePregnant: true, supplements: ["prenatal"] }, dri).nutrients.find((n) => n.nutrient === "folic_acid_ug")!;
    expect(t.coveredBySupplement).toBe(true);
  });
  it("asks for half the B12 from fortified sources from age 51", () => {
    const t = computeTargets({ ...base, ageYears: 68 }, dri);
    expect(t.b12FortifiedMin).toBeCloseTo(min({ ...base, ageYears: 68 }, "vit_b12_ug")! * B12_FORTIFIED_SHARE_51, 2);
    expect(computeTargets({ ...base, ageYears: 50 }, dri).b12FortifiedMin).toBeUndefined();
  });
  it("ramps iron only for omnivore and pescatarian adults who aren't pregnant or breastfeeding", () => {
    expect(computeTargets(base, dri).ironRamp).toEqual(IRON_RAMP);
    expect(computeTargets({ ...base, eatingPattern: "pescatarian" }, dri).ironRamp).toBeDefined();
    expect(computeTargets({ ...base, eatingPattern: "vegetarian" }, dri).ironRamp).toBeUndefined(); // already ×1.8
    expect(computeTargets({ ...base, lifeStage: "pregnant", trimester: 2 }, dri).ironRamp).toBeUndefined();
    expect(computeTargets({ ...base, lifeStage: "breastfeeding" }, dri).ironRamp).toBeUndefined();
    // The target itself stays the RDA; the ramp is applied by the optimizer and coverage.
    expect(min(base, "iron_mg")).toBe(18);
  });
});

describe("kind 1: coverage counts what's absorbed", () => {
  const t = computeTargets(defaultProfile({ ageYears: 30 }), dri);
  const row = (grams: Record<string, number>, n: string) => coverageFor(t, foods, new Map(Object.entries(grams))).find((r) => r.nutrient === n)!;
  it("counts spinach calcium at 0.18 and keeps the total for the upper limit", () => {
    const r = row({ "spinach-fresh": 100 }, "calcium_mg");
    const total = food("spinach-fresh").per100g.calcium_mg;
    expect(r.amount).toBeCloseTo(total * 0.18, 3);
    expect(r.totalAmount).toBeCloseTo(total, 3);
    expect(row({ "milk-1pct": 244 }, "calcium_mg").totalAmount).toBeUndefined();
  });
  it("raises the iron minimum to 1.8× with no meat or fish, and back to the RDA at 50 g cooked", () => {
    expect(row({ "lentils-dry": 100 }, "iron_mg").target.min).toBeCloseTo(18 * 1.8, 1);
    const chickenFor50 = 50 / cookedMfpPerGram(food("chicken-thigh"));
    expect(row({ "chicken-thigh": chickenFor50 + 1 }, "iron_mg").target.min).toBe(18);
    const half = row({ "chicken-thigh": chickenFor50 / 2 }, "iron_mg").target;
    expect(half.min).toBeCloseTo(18 * 1.4, 1);
    expect(half.ruleIds).toContain("iron.meat_fish_ramp");
  });
});

describe("kind 2: allowed foods", () => {
  it("leaves deli ham out unless the user likes it", () => {
    const p = defaultProfile({ ageYears: 30, sex: "male" });
    expect(allowedFoods(p, [food("ham-deli")])).toHaveLength(0);
    expect(allowedFoods({ ...p, likedFoods: [{ foodId: "ham-deli", locked: false }] }, [food("ham-deli")])).toHaveLength(1);
  });
});

describe("plans on real data follow the rules", { timeout: 120_000 }, () => {
  const sumOf = (bp: Awaited<ReturnType<typeof plan>>, fn: (f: Food) => number) => bp.items.reduce((s, i) => s + i.gramsPerDay * fn(byId.get(i.foodId)!), 0);
  const rice = (f: Food) => f.iAsUgPerG ?? 0;

  it("keeps rice arsenic within the weekly budget on a rice-friendly, high-carb week", async () => {
    const bp = await plan({ profile: cheapest({ ageYears: 30, sex: "male", weightKg: 80, macro: { presetId: "higher_carb", carbShareOfRemainder: 0.75 }, likedFoods: [{ foodId: "white-rice-enriched", locked: false }] }), foods, dri });
    expect(sumOf(bp, rice) * 7).toBeLessThanOrEqual(RICE_IAS_UG_PER_WEEK + 0.05);
  });
  it("lets a locked rice in at its minimum, and adds no more rice on top", async () => {
    const bp = await plan({ profile: cheapest({ ageYears: 30, sex: "male", weightKg: 80, macro: { presetId: "higher_carb", carbShareOfRemainder: 0.75 }, likedFoods: [{ foodId: "brown-rice", locked: true }] }), foods, dri });
    expect(bp.items.some((i) => i.foodId === "brown-rice")).toBe(true);
    const lockMin = (food("brown-rice").caps.minServingG * 2) / 7; // two servings a week (MIN_SERVINGS_PER_WEEK)
    expect(sumOf(bp, rice) * 7).toBeLessThanOrEqual(RICE_IAS_UG_PER_WEEK + lockMin * 0.156 * 7 + 0.05);
  });
  it("meets folic acid for someone who could become pregnant, and iron by the ramp", async () => {
    const bp = await plan({ profile: cheapest({ ageYears: 30, couldBecomePregnant: true }), foods, dri });
    const fa = bp.coverage.find((c) => c.nutrient === "folic_acid_ug")!;
    expect(fa.status).toBe("met");
    expect(fa.amount).toBeGreaterThanOrEqual(FOLIC_ACID_UG * 0.995);
    const iron = bp.coverage.find((c) => c.nutrient === "iron_mg")!;
    const cooked = sumOf(bp, cookedMfpPerGram);
    const expected = 18 * (1 + 0.8 * Math.max(0, 1 - cooked / 50));
    expect(iron.target.min).toBeCloseTo(Math.round(expected * 10) / 10, 0);
    expect(iron.status).toBe("met");
    expect(bp.items.some((i) => i.foodId === "ham-deli")).toBe(false);
  });
  it("gets at least half of B12 from fortified foods at 68", async () => {
    const p = cheapest({ ageYears: 68, weightKg: 65, heightCm: 160 });
    const bp = await plan({ profile: p, foods, dri });
    const fortified = sumOf(bp, (f) => (f.tags.fortified?.includes("vit_b12_ug") ? f.per100g.vit_b12_ug / 100 : 0));
    expect(fortified).toBeGreaterThanOrEqual(computeTargets(p, dri).b12FortifiedMin! * 0.99);
  });
});

describe("on-tap reasons (step 2)", () => {
  const t30 = computeTargets(defaultProfile({ ageYears: 30, couldBecomePregnant: true }), dri);
  const ids = (id: string, t = t30) => knowHowNotes(food(id), 50, t).map((n) => n.id);
  it("explains only the rules that touched a food for this person", () => {
    expect(ids("spinach-fresh")).toEqual(expect.arrayContaining(["calcium.absorbed", "cap.cadmium"]));
    expect(ids("chicken-thigh")).toContain("iron.meat_fish_ramp");
    expect(ids("brown-rice")).toContain("rice.arsenic");
    expect(ids("milk-1pct")).toEqual([]);
    const vegan = computeTargets(defaultProfile({ ageYears: 30, eatingPattern: "vegan" }), dri);
    expect(ids("white-rice-enriched", vegan)).not.toContain("folic_acid.could_become_pregnant");
    expect(ids("white-rice-enriched")).toContain("folic_acid.could_become_pregnant");
  });
  it("lists what Kirby took care of, and nothing that didn't apply", async () => {
    const p = cheapest({ ageYears: 30, couldBecomePregnant: true });
    const bp = await plan({ profile: p, foods, dri });
    const lines = aboutYourList(bp, computeTargets(p, dri), p, byId).map((l) => l.id);
    expect(lines).toEqual(expect.arrayContaining(["iron.meat_fish_ramp", "folic_acid.could_become_pregnant", "processed_meat.default_off"]));
    expect(lines).not.toContain("b12.fortified_51");
    expect(lines).not.toContain("zinc.plant_based_1.5x");
  }, 120_000);
});

describe("kind 3: round-outs (step 3)", () => {
  const tmpl = { daily: { veg_dark_green: 0.3, veg_other: 1.5, fruit: 2, nuts_seeds: 0.5 } };
  it("measures gaps: whole grains against half the grains (rice excluded), vegetables, fruit and nuts", () => {
    const gaps = roundOutGaps([{ foodId: "brown-rice", gramsPerDay: 60 }, { foodId: "oats-rolled", gramsPerDay: 40 }, { foodId: "sunflower-seeds", gramsPerDay: 20 }], byId, tmpl);
    const by = Object.fromEntries(gaps.map((g) => [g.id, g]));
    expect(by.wholeGrain!.have).toBeCloseTo((40 * (food("oats-rolled").equiv.grain_whole ?? 0)) / 100, 3); // brown rice doesn't count
    expect(by.nuts!.have).toBe(0); // sunflower seeds don't count (cadmium)
    expect(by.fruit!.short).toBe(2);
    expect(by.vegetables!.goal).toBeCloseTo(1.8, 5);
  });
  it("prices what a cheapest week leaves out, and leaves out nothing that's met", () => {
    const gaps = roundOutGaps([{ foodId: "bananas", gramsPerDay: 300 }], byId, tmpl);
    const out = leftOut(gaps, foods, (id) => byId.get(id)!.defaultPrice.amount / (byId.get(id)!.purchaseUnits[0]?.grams ?? 100));
    expect(out.map((o) => o.id)).toEqual(expect.arrayContaining(["vegetables", "nuts"]));
    expect(out.some((o) => o.id === "fruit")).toBe(false); // 300 g bananas covers 2 cup-eq
    for (const o of out) expect(o.perWeek).toBeGreaterThan(0);
  });
  it("runs only for an ordinary Balanced plan, after nutrition and cost, without losing a target", async () => {
    const p = defaultProfile({ ageYears: 40, sex: "male", weightKg: 75, heightCm: 178, eatingPattern: "vegetarian", budget: { amount: 200, period: "weekly" } });
    const bal = await plan({ profile: p, foods, dri });
    const names = bal.stages.map((s) => s.name);
    expect(names).toContain("roundout");
    expect(names.indexOf("roundout")).toBeGreaterThan(names.indexOf("cost"));
    const cheap = await plan({ profile: { ...p, budgetMode: "cheapest" }, foods, dri });
    expect(cheap.stages.some((s) => s.name === "roundout")).toBe(false);
    expect(cheap.roundOut?.length).toBeGreaterThan(0);
    const off = await plan({ profile: p, foods, dri, budgetTolerance: 0.25 });
    expect(off.stages.some((s) => s.name === "roundout")).toBe(false);
    expect(bal.targetsMet).toBeGreaterThanOrEqual(off.targetsMet);
    const short = (bp: typeof bal) => bp.roundOut!.reduce((a, g) => a + g.short, 0);
    expect(short(bal)).toBeLessThanOrEqual(short(off) + 1e-6);
  }, 240_000);
});
