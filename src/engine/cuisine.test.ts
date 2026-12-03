/**
 * Cuisine lean in the optimizer (SPEC §5.14): the "dishes" stage, the adapted set's staples and the pantry sodium
 * reserve. Fixture tests use a few made-up dishes over the fixture foods; the real-data test runs the app's pipeline.
 */
import { existsSync, readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { DishesFileZ, FoodsFileZ, ReferenceFileZ, type Dish, type PantryItem } from "../data/schema";
import { FIXTURE_DRI, FIXTURE_FOODS } from "./__fixtures__/foods";
import { cuisineModel, LEAN_WEIGHTS, stapleIds, type PlanDishes } from "./cuisine";
import { matchDishes } from "./dishes";
import { loadHighs } from "./highs";
import { adaptSet, MatrixFileZ, type MatrixFile } from "./matrix";
import { plan, type PlanRequest } from "./optimize";
import { firstResult, refine } from "./planner";
import { computeTargets, defaultProfile } from "./targets";
import { templateFor } from "./templates";
import type { Blueprint, Profile } from "./types";

const ALL = ["omnivore", "pescatarian", "vegetarian", "vegan"] as const;
const dish = (id: string, slots: string[][], pantry: Dish["pantry"] = []): Dish => ({
  id, name: id, cuisine: "italian", roles: slots.map((s, i) => ({ role: `r${i}`, slots: [s] })), pantry, patterns: [...ALL], kind: "dish",
});
const SOY: PantryItem = {
  id: "soy-sauce", name: "Soy sauce", packageLabel: "10 oz", price: { lo: 2, hi: 3, source: "estimate" }, sodium: "high",
  sodiumMgPerUse: { mg: 880, amount: 1, unit: "tbsp", basis: "fdc-recalled", approximate: true, provenance: { sourceId: "test", edition: "test", locator: "test", retrievedAt: "2026-12-01", rawChecksum: "sha256:0", status: "estimate" } },
  allergens: [], patternOk: [...ALL],
};
// Dishes the cheapest basket doesn't already make (it uses lentils, oats, milk, cabbage and the like).
const FIXTURE_DISHES: PlanDishes = {
  dishes: [
    dish("t-salmon-potato", [["salmon-canned"], ["potatoes"], ["spinach"]], [{ id: "soy-sauce" }]),
    dish("t-chicken-pepper", [["chicken-thigh", "chicken-breast"], ["bell-pepper"], ["brown-rice"]], [{ id: "soy-sauce" }]),
    dish("t-tofu-broccoli", [["tofu-firm"], ["broccoli-frozen"], ["sweet-potato"]]),
    dish("t-chickpea-spinach", [["chickpeas-canned"], ["spinach"], ["onions"]]),
  ],
  pantry: [SOY],
};

const base = defaultProfile({ ageYears: 35, sex: "female", heightCm: 165, weightKg: 62, activity: "light", budget: { amount: 70, period: "weekly" } });
const opts = { foods: FIXTURE_FOODS, dri: FIXTURE_DRI, minDistinct: 12, workLimit: { nodes: 2, backstopSec: 60 } } as const;
const run = (profile: Profile, extra: Partial<PlanRequest> = {}) => plan({ ...opts, profile, dishes: FIXTURE_DISHES, ...extra });
const complete = (bp: Blueprint, profile: Profile, data: PlanDishes = FIXTURE_DISHES, foods = FIXTURE_FOODS) =>
  matchDishes(bp.items, data.dishes, { profile, foods, pantry: data.pantry }).complete.filter((d) => d.selected).map((d) => d.id);
const strip = (bp: Blueprint) => JSON.stringify({ ...bp, solveMs: 0, stages: bp.stages.map((s) => ({ ...s, ms: 0 })) });

beforeAll(async () => {
  await loadHighs();
});

describe("cuisineModel", () => {
  const t = computeTargets(base, FIXTURE_DRI);
  it("is nothing for Anything or without dish data", () => {
    expect(cuisineModel(base, FIXTURE_FOODS, t, FIXTURE_DISHES)).toBeNull();
    expect(cuisineModel({ ...base, cuisines: ["italian"] }, FIXTURE_FOODS, t, undefined)).toBeNull();
  });
  it("lists the selected cuisines' eligible dishes, their foods and a capped sodium reserve", () => {
    const cm = cuisineModel({ ...base, cuisines: ["italian"], hiddenDishIds: ["t-tofu-broccoli"] }, FIXTURE_FOODS, t, FIXTURE_DISHES)!;
    expect(cm.dishes.map((e) => e.dish.id)).toEqual(["t-salmon-potato", "t-chicken-pepper", "t-chickpea-spinach"]);
    expect(cm.leanFoods.has("salmon-canned")).toBe(true);
    expect(cm.leanFoods.has("tofu-firm")).toBe(false);
    // 2 dishes × 2 servings × half a tablespoon × 880 mg = 1,760 mg a week
    expect(cm.reserve!.sodiumMgPerWeek).toBe(1760);
    expect(cm.reserve!.sodiumMgPerDay).toBe(251);
    const vegan = cuisineModel({ ...base, eatingPattern: "vegan", cuisines: ["italian"] }, FIXTURE_FOODS, t, FIXTURE_DISHES)!;
    expect(vegan.dishes.map((e) => e.dish.id)).toEqual(["t-tofu-broccoli", "t-chickpea-spinach"]);
    expect(vegan.reserve).toBeNull(); // no salty seasoning in those dishes
    expect(LEAN_WEIGHTS.light.dish).toBeLessThan(LEAN_WEIGHTS.moderate.dish);
    expect(LEAN_WEIGHTS.moderate.dish).toBeLessThan(LEAN_WEIGHTS.strong.dish);
  });
  it("caps the reserve at half the sodium limit", () => {
    const salty = { ...FIXTURE_DISHES, dishes: FIXTURE_DISHES.dishes.map((d) => ({ ...d, pantry: [{ id: "soy-sauce", perServing: { amount: 2, unit: "cup" as const } }] })) };
    const cm = cuisineModel({ ...base, cuisines: ["italian"] }, FIXTURE_FOODS, t, salty)!;
    expect(cm.reserve!.capped).toBe(true);
    expect(cm.reserve!.sodiumMgPerDay).toBe(1150);
  });
});

describe("the dishes stage", () => {
  // The cuisine layer adds nothing for Anything. (Whole-portion shaping does apply to Anything when the dish data has
  // real-world portions, SPEC §5.14 "Portions"; these fixture dishes have none, so the plans stay byte-identical.
  // portions.test.ts covers shaping.)
  it("leaves Anything plans exactly as they were, dish data or not (no portions)", async () => {
    for (const p of [base, { ...base, eatingPattern: "vegan" as const }, { ...base, hiddenDishIds: ["t-salmon-potato"], cuisineLean: "strong" as const }]) {
      const withDishes = await run(p);
      const without = await plan({ ...opts, profile: p });
      expect(strip(withDishes)).toBe(strip(without));
      expect(withDishes.stages.map((s) => s.name)).not.toContain("dishes");
      expect(withDishes.pantrySodium).toBeUndefined();
    }
  });

  it("completes more of the picked cuisine's dishes, keeping targets and the cost band", async () => {
    const anything = await run(base);
    const before = complete(anything, { ...base, cuisines: ["italian"] });
    const costStage = (bp: Blueprint) => bp.stages.find((s) => s.name === "cost")!.objective;
    for (const lean of ["moderate", "strong"] as const) {
      const p = { ...base, cuisines: ["italian" as const], cuisineLean: lean };
      const bp = await run(p);
      const after = complete(bp, p);
      expect(after.length).toBeGreaterThan(before.length);
      expect(bp.targetsMet).toBeGreaterThanOrEqual(anything.targetsMet);
      expect(bp.totals.cost).toBeLessThanOrEqual(bp.budget + 0.01);
      expect(bp.overBudget).toBe(false);
      // Same cost stage, same band (balanced: 25% above it), whatever the lean.
      expect(costStage(bp)).toBeCloseTo(costStage(anything), 1);
      expect(bp.stages.map((s) => s.name)).toContain("dishes");
    }
  });

  it("light leans on foods only: no dish binaries", async () => {
    const p = { ...base, cuisines: ["italian" as const], cuisineLean: "light" as const };
    const bp = await run(p);
    expect(bp.stages.map((s) => s.name)).toContain("dishes");
    expect(bp.targetsMet).toBeGreaterThanOrEqual((await run(base)).targetsMet);
  });

  it("runs after Change it up and before the seeded shuffle", async () => {
    const p = { ...base, cuisines: ["italian" as const] };
    const bp = await run(p, { seed: 3, vary: { avoid: [{ foodId: "oats", weight: 1 }] } });
    const names = bp.stages.map((s) => s.name);
    expect(names.indexOf("variation")).toBeLessThan(names.indexOf("dishes"));
    expect(names.indexOf("dishes")).toBeLessThan(names.indexOf("shuffle"));
    expect(names.indexOf("trip")).toBeLessThan(names.indexOf("variation"));
  });

  it("reserves pantry sodium inside the limit and reports it", async () => {
    const p = { ...base, cuisines: ["italian" as const] };
    const bp = await run(p);
    expect(bp.pantrySodium).toMatchObject({ mgPerDay: 251, mgPerWeek: 1760, capped: false });
    expect(bp.totals.pantrySodiumMgPerDay).toBe(251);
    const sodium = bp.coverage.find((c) => c.nutrient === "sodium_mg")!;
    expect(sodium.amount + bp.pantrySodium!.mgPerDay).toBeLessThanOrEqual(2300 + 1);
  });

  it("never makes a plan infeasible: a reserve the foods can't make room for gives way", async () => {
    // Every food much saltier: the food alone needs most of the limit, so the 50% reservation can't fully hold.
    const salty = FIXTURE_FOODS.map((f) => ({ ...f, per100g: { ...f.per100g, sodium_mg: f.per100g.sodium_mg + 120 } }));
    const heavy = { ...FIXTURE_DISHES, dishes: FIXTURE_DISHES.dishes.map((d) => ({ ...d, pantry: [{ id: "soy-sauce", perServing: { amount: 2, unit: "cup" as const } }] })) };
    const p = { ...base, cuisines: ["italian" as const] };
    const bp = await plan({ ...opts, foods: salty, profile: p, dishes: heavy });
    const ref = await plan({ ...opts, foods: salty, profile: base });
    expect(bp.status).not.toBe("infeasible");
    expect(bp.pantrySodium!.mgPerDay).toBe(1150);
    expect(bp.targetsMet).toBe(ref.targetsMet);
    expect(bp.coverage.find((c) => c.nutrient === "sodium_mg")!.amount).toBeLessThanOrEqual(2300 + 1);
  });
});

describe("the adapted set", () => {
  it("adds the picked cuisines' staples when allowed, and nothing for Anything", () => {
    expect(stapleIds(base, FIXTURE_DISHES)).toEqual([]);
    const staples = stapleIds({ ...base, cuisines: ["italian"] }, FIXTURE_DISHES);
    expect(staples).toContain("salmon-canned");
    const set = adaptSet(["oats"], { ...base, eatingPattern: "vegan" }, FIXTURE_FOODS, new Map(), staples);
    expect(set).toContain("tofu-firm");
    expect(set).not.toContain("salmon-canned");
    expect(adaptSet(["oats"], base, FIXTURE_FOODS, new Map())).toEqual(["oats"]);
  });
});

const hasData = ["foods", "reference", "dishes", "matrix"].every((f) => existsSync(`public/data/${f}.v1.json`));
describe.runIf(hasData)("on real data (the app's pipeline, work-limited)", () => {
  it("an Italian basket at 2,000 kcal makes more Italian dishes, same targets, cost within the band", async () => {
    const foods = FoodsFileZ.parse(JSON.parse(readFileSync("public/data/foods.v1.json", "utf8"))).foods;
    const ref = ReferenceFileZ.parse(JSON.parse(readFileSync("public/data/reference.v1.json", "utf8")));
    const data = DishesFileZ.parse(JSON.parse(readFileSync("public/data/dishes.v1.json", "utf8")));
    const matrix = MatrixFileZ.parse(JSON.parse(readFileSync("public/data/matrix.v1.json", "utf8"))) as MatrixFile;
    const solve = async (profile: Profile) => {
      const targets = computeTargets(profile, ref.dri);
      const template = templateFor(ref.patterns, { eatingPattern: profile.eatingPattern, kcal: targets.kcalBasket, carbShare: profile.macro.carbShareOfRemainder });
      const req: PlanRequest = { profile, foods, dri: ref.dri, template, targets, workLimit: { nodes: 2, backstopSec: 60 }, dishes: data };
      return (await refine(req, await firstResult(req, matrix), matrix)).blueprint;
    };
    const italian = defaultProfile({ cuisines: ["italian"] });
    const a = await solve(defaultProfile());
    const b = await solve(italian);
    const before = complete(a, italian, data, foods);
    const after = complete(b, italian, data, foods);
    expect(after.length).toBeGreaterThanOrEqual(before.length + 2);
    expect(b.targetsMet).toBeGreaterThanOrEqual(a.targetsMet);
    expect(b.totals.cost).toBeLessThanOrEqual(b.budget + 0.01);
    expect(b.pantrySodium!.mgPerDay).toBeGreaterThan(0);
  }, 240_000);
});
