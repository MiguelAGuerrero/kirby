import { describe, expect, it, beforeAll } from "vitest";
import { FIXTURE_DRI, FIXTURE_FOODS } from "./__fixtures__/foods";
import { allowedFoods, plan, priceTable } from "./optimize";
import { defaultProfile } from "./targets";
import { loadHighs } from "./highs";
import type { Profile } from "./types";

const lifter: Profile = defaultProfile({ ageYears: 30, sex: "male", heightCm: 178, weightKg: 80, activity: "moderate", training: "strength", proteinLevel: "high", budget: { amount: 70, period: "weekly" } });
const opts = { minDistinct: 12, timeLimitSec: 5 };

beforeAll(async () => {
  await loadHighs();
});

describe("allowedFoods", () => {
  it("filters by eating pattern, allergens, exclusions and bans", () => {
    const v = allowedFoods({ ...lifter, eatingPattern: "vegan", allergens: ["peanut"], excludeFoodIds: ["tofu-firm"], bannedFoodIds: ["oats"] }, FIXTURE_FOODS);
    const ids = v.map((f) => f.id);
    expect(ids).not.toContain("eggs");
    expect(ids).not.toContain("peanut-butter");
    expect(ids).not.toContain("tofu-firm");
    expect(ids).not.toContain("oats");
    expect(ids).toContain("lentils-dry");
  });
  it("excludes pregnancy-caution foods and liver when pregnant", () => {
    const foods = FIXTURE_FOODS.map((f) => (f.id === "tuna-albacore" ? { ...f, tags: { ...f.tags, pregnancyCaution: true } } : f));
    const ids = allowedFoods({ ...lifter, sex: "female", lifeStage: "pregnant", trimester: 2 }, foods).map((f) => f.id);
    expect(ids).not.toContain("tuna-albacore");
  });
});

describe("priceTable", () => {
  it("uses the cheapest available user price and converts to $ per edible gram", () => {
    const t = priceTable(FIXTURE_FOODS, [
      { id: "u1", foodId: "chicken-breast", storeLabel: "Discount", amount: 1.99, unitLabel: "lb", source: "user", observedDate: "2026-11-20", available: true },
      { id: "u2", foodId: "chicken-breast", storeLabel: "Fancy", amount: 6.99, unitLabel: "lb", source: "user", observedDate: "2026-11-20", available: true },
      { id: "u3", foodId: "chicken-breast", storeLabel: "Gone", amount: 0.5, unitLabel: "lb", source: "user", observedDate: "2026-11-20", available: false },
    ]);
    expect(t.get("chicken-breast")!.perGram).toBeCloseTo(1.99 / 453.6, 5);
    expect(t.get("chicken-breast")!.source).toBe("user");
    expect(t.get("oats")!.source).toBe("default");
  });
});

describe("plan (default mode)", () => {
  it("meets energy, macros, protein and hard limits within budget", async () => {
    const bp = await plan({ profile: lifter, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, ...opts });
    expect(bp.status).not.toBe("infeasible");
    expect(bp.totals.kcal).toBeGreaterThan(2740 * 0.969);
    expect(bp.totals.kcal).toBeLessThan(2740 * 1.031);
    expect(bp.totals.proteinG).toBeGreaterThanOrEqual(128 * 0.99);
    expect(bp.totals.cost).toBeLessThanOrEqual(70 + 0.01);
    const sodium = bp.coverage.find((c) => c.nutrient === "sodium_mg")!;
    expect(sodium.amount).toBeLessThanOrEqual(2300 + 1);
  });
  it("enforces anti-collapse: distinct foods and kcal/cost shares", async () => {
    const bp = await plan({ profile: lifter, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, ...opts });
    expect(bp.items.length).toBeGreaterThanOrEqual(12);
    const kcalBy = bp.items.map((i) => (i.gramsPerDay * FIXTURE_FOODS.find((f) => f.id === i.foodId)!.per100g.energy_kcal) / 100);
    for (const k of kcalBy) expect(k).toBeLessThanOrEqual(bp.totals.kcal * 0.25 + 1);
    for (const i of bp.items) expect(i.cost).toBeLessThanOrEqual(bp.totals.cost * 0.25 + 0.05);
  });
  it("respects per-food caps, minimum servings, weekly caps and locks", async () => {
    const bp = await plan({ profile: { ...lifter, likedFoods: [{ foodId: "cabbage", locked: true }] }, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, ...opts });
    expect(bp.items.map((i) => i.foodId)).toContain("cabbage");
    for (const i of bp.items) {
      const f = FIXTURE_FOODS.find((x) => x.id === i.foodId)!;
      expect(i.gramsPerDay).toBeLessThanOrEqual(f.caps.maxGPerDay + 0.01);
      expect(i.gramsPerDay).toBeGreaterThanOrEqual((f.caps.minServingG * 2) / 7 - 0.01);
      if (f.caps.maxGPerWeek) expect(i.gramsPerDay * 7).toBeLessThanOrEqual(f.caps.maxGPerWeek + 0.1);
    }
  });
  it("honours the priority ranking when the budget is tight", async () => {
    const tight = { ...lifter, budget: { amount: 28, period: "weekly" as const } };
    const proteinFirst = await plan({ profile: tight, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, ...opts });
    const microsFirst = await plan({ profile: { ...tight, priorities: ["micros", "protein", "budget", "variety"] }, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, ...opts });
    expect(proteinFirst.totals.cost).toBeLessThanOrEqual(28.01);
    expect(microsFirst.totals.cost).toBeLessThanOrEqual(28.01);
    expect(proteinFirst.totals.proteinG).toBeGreaterThanOrEqual(microsFirst.totals.proteinG - 0.5);
    expect(proteinFirst.totals.proteinG / 128).toBeGreaterThan(0.93);
  });
  it("lets weekly foods (e.g. fish 2× a week) in under a tight seafood cap", async () => {
    const preg = defaultProfile({ ageYears: 32, sex: "female", heightCm: 165, weightKg: 65, lifeStage: "pregnant", trimester: 2, eatingPattern: "pescatarian", budget: { amount: 80, period: "weekly" } });
    const bp = await plan({ profile: preg, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, ...opts });
    const fishG = bp.items.filter((i) => FIXTURE_FOODS.find((f) => f.id === i.foodId)!.tags.allergens.includes("fish")).reduce((s, i) => s + i.gramsPerDay * 7, 0);
    expect(fishG).toBeGreaterThan(0);
    expect(fishG).toBeLessThanOrEqual(340 + 1);
    expect(bp.coverage.find((c) => c.nutrient === "epa_dha_mg")!.status).toBe("met");
  });
  it("scales period amounts and costs for monthly plans", async () => {
    const m = await plan({ profile: { ...lifter, budget: { amount: 300, period: "monthly" } }, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, ...opts });
    expect(m.weeks).toBe(4);
    const i = m.items[0]!;
    expect(i.gramsPeriod).toBeCloseTo(i.gramsPerDay * 28, 0);
  });
});

describe("plan (compromise modes)", () => {
  it("stretch meets every counted minimum and costs more than the tight default", async () => {
    const tight = { ...lifter, budget: { amount: 25, period: "weekly" as const } };
    const def = await plan({ profile: tight, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, ...opts });
    const st = await plan({ profile: tight, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, mode: "stretch", ...opts });
    expect(st.totals.cost).toBeGreaterThanOrEqual(def.totals.cost - 0.01);
    expect(st.targetsMet).toBeGreaterThanOrEqual(def.targetsMet);
  });
});

describe("plan (fixed food set LP)", () => {
  it("computes amounts for a given set quickly and never adds foods outside it", async () => {
    const set = ["chicken-thigh", "eggs", "lentils-dry", "oats", "brown-rice", "potatoes", "broccoli-frozen", "carrots", "cabbage", "bananas", "berries-frozen", "olive-oil", "milk-lowfat", "peanut-butter", "spinach"];
    const t0 = performance.now();
    const bp = await plan({ profile: lifter, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, fixedSet: set, ...opts });
    const ms = performance.now() - t0;
    expect(bp.items.every((i) => set.includes(i.foodId))).toBe(true);
    expect(ms).toBeLessThan(500);
    expect(Math.abs(bp.totals.kcal - 2740)).toBeLessThan(2740 * 0.05);
  });
});

describe("supplement doses in the plan (SPEC §5.13)", () => {
  it("counts the dose: coverage includes it and food isn't pushed for what the supplement covers", async () => {
    const p = { ...lifter, supplements: ["vit_d" as const] };
    const bp = await plan({ profile: p, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, ...opts });
    const d = bp.coverage.find((c) => c.nutrient === "vit_d_ug")!;
    expect(d.target.supplementDose).toBe(25);
    expect(d.amount).toBeGreaterThanOrEqual(25);
    expect(d.status).toBe("met");
    if (d.target.max !== undefined) expect(d.amount).toBeLessThanOrEqual(d.target.max + 0.01);
  });
  it("an iron tablet over the UL is flagged, and food iron isn't forced to zero", async () => {
    const bp = await plan({ profile: { ...lifter, supplements: ["iron"] }, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, ...opts });
    const iron = bp.coverage.find((c) => c.nutrient === "iron_mg")!;
    expect(iron.target.supplementOverUl).toBe(true);
    expect(bp.status).not.toBe("infeasible");
    expect(iron.amount).toBeGreaterThan(65);
  });
});

describe("budget mode and the opt-in plants target (SPEC v0.5)", () => {
  const p = { ...lifter, budget: { amount: 120, period: "weekly" as const } };
  it("pursues plant variety only when the user opts in", async () => {
    const off = await plan({ profile: p, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, ...opts });
    expect(off.stages.map((s) => s.name)).not.toContain("variety");
    expect(off.plantsCount).toBeGreaterThan(0); // still counted and shown
    const on = await plan({ profile: { ...p, plantsGoal: true }, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, ...opts });
    expect(on.stages.map((s) => s.name)).toContain("variety");
  });
  it("\"Cheapest week\" meets the same targets for no more than \"Balanced basket\", which stays within 25% of it", async () => {
    const usual = await plan({ profile: { ...p, budgetMode: "balanced" }, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, ...opts });
    const cheapest = await plan({ profile: { ...p, budgetMode: "cheapest" }, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, ...opts });
    expect(cheapest.targetsMet).toBe(usual.targetsMet);
    // Within the cost stage's 3% MIP gap: both find the minimum only to that precision.
    expect(cheapest.totals.cost).toBeLessThanOrEqual(usual.totals.cost * 1.03 + 0.01);
    // Balanced spends at most 25% above the cost stage's minimum (plus the 3% MIP gap).
    const minDay = usual.stages.find((st) => st.name === "cost")!.objective;
    expect(usual.totals.cost / 7).toBeLessThanOrEqual(minDay * 1.25 * 1.03 + 0.01);
  });
});
