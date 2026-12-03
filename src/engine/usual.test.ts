/**
 * Usual foods and amounts (SPEC §5.17): survey tiers, the curated candidate pools and their widening, the over-usual
 * amount charge, and the preview. Fixture tests give the fixture foods made-up survey data; the real-data tests check
 * the shipped data and one app-pipeline solve.
 */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DishesFileZ, FoodsFileZ, ReferenceFileZ, type Dish, type Food } from "../data/schema";
import { FIXTURE_DRI, FIXTURE_FOODS } from "./__fixtures__/foods";
import { plan } from "./optimize";
import { computeTargets, defaultProfile } from "./targets";
import { templateFor } from "./templates";
import { curatedPools, dishUseCounts, usualHighG, usualModel, usualPreview, usualTier, USUAL_CHARGE } from "./usual";

const meals = (b: number, l: number, d: number, s: number) => ({ breakfast: b, lunch: l, dinner: d, snack: s });
const withUsual = (f: Food, reach: number, m = meals(0, 0.5, 0.5, 0)): Food => ({ ...f, usual: { reach, g50: 100, g90: 200, amounts: "survey", meals: m } });
const byId = new Map(FIXTURE_FOODS.map((f) => [f.id, f]));
const fx = (id: string) => byId.get(id)!;
const dish = (id: string, ids: string[], kind: Dish["kind"] = "dish"): Dish => ({
  id, name: id, cuisine: "italian", roles: ids.map((x, i) => ({ role: `r${i}`, slots: [[x]] })), pantry: [], patterns: ["omnivore"], kind,
});

describe("tiers", () => {
  it("everyday ≥ 10% of adults, common ≥ 3%, uncommon ≥ 0.5%, rare below", () => {
    const uses = new Map<string, number>();
    expect(usualTier(withUsual(fx("eggs"), 0.48), uses)).toBe("everyday");
    expect(usualTier(withUsual(fx("eggs"), 0.05), uses)).toBe("common");
    expect(usualTier(withUsual(fx("eggs"), 0.01), uses)).toBe("uncommon");
    expect(usualTier(withUsual(fx("eggs"), 0.001), uses)).toBe("rare");
    expect(usualTier(fx("eggs"), uses)).toBe("common"); // no survey data
  });
  it("traditional dishes vouch only for foods the survey barely sees", () => {
    const uses = dishUseCounts({ dishes: [dish("a", ["tofu-firm", "oats"]), dish("b", ["tofu-firm"]), dish("c", ["oats"], "side"), dish("d", ["oats"], "snack")] });
    expect(uses.get("tofu-firm")).toBe(2);
    expect(uses.get("oats")).toBe(1); // sides and snacks don't count
    expect(usualTier(withUsual(fx("tofu-firm"), 0.001), uses)).toBe("uncommon");
    expect(usualTier(withUsual(fx("oats"), 0.001), uses)).toBe("rare");
  });
  it("charges nothing for everyday foods or foods the picked cuisines use", () => {
    const foods = [withUsual(fx("eggs"), 0.4), withUsual(fx("tofu-firm"), 0.001), withUsual(fx("lentils-dry"), 0.02)];
    const m = usualModel(foods, { kcalBasket: 2000 }, undefined, new Set(["tofu-firm"]));
    expect(m.charge.get("eggs")).toBeUndefined();
    expect(m.charge.get("tofu-firm")).toBeUndefined();
    expect(m.charge.get("lentils-dry")).toBe(USUAL_CHARGE.uncommon);
  });
  it("scales the usual high amount with the basket's energy", () => {
    expect(usualHighG(withUsual(fx("eggs"), 0.4), 3000)).toBe(300);
    expect(usualHighG(fx("eggs"), 3000)).toBeNull();
  });
});

describe("curated pools", () => {
  const foods = [withUsual(fx("eggs"), 0.4), withUsual(fx("lentils-dry"), 0.05), withUsual(fx("tofu-firm"), 0.01), withUsual(fx("sardines-canned"), 0.002)];
  it("tries everyday and common foods, then adds uncommon ones, then everything", () => {
    const [a, b, all] = curatedPools(foods, undefined);
    expect([...a!].sort()).toEqual(["eggs", "lentils-dry"]);
    expect([...b!].sort()).toEqual(["eggs", "lentils-dry", "tofu-firm"]);
    expect(all).toBeNull();
  });
  it("always includes the picked cuisines' foods and kept (liked) foods", () => {
    const [a] = curatedPools([...foods, withUsual(fx("oats"), 0)], undefined, new Set(["sardines-canned"]), ["tofu-firm"]);
    expect([...a!].sort()).toEqual(["eggs", "lentils-dry", "sardines-canned", "tofu-firm"]);
    // When those leave nothing out, there is nothing to curate.
    expect(curatedPools(foods, undefined, new Set(["sardines-canned"]), ["tofu-firm"])).toEqual([null]);
  });
  it("skips pools that add nothing", () => {
    expect(curatedPools(foods.slice(0, 2), undefined)).toEqual([null]);
    expect(curatedPools(foods.slice(0, 3), undefined)).toHaveLength(2);
  });
});

describe("plans start from familiar foods (fixture)", () => {
  // The cheap, nutrient-dense fixture foods are made rare, so the familiar pool costs more.
  const rare = new Set(["sardines-canned", "sunflower-seeds", "tofu-firm", "lentils-dry", "soy-milk-fortified", "black-beans-dry"]);
  const foods = FIXTURE_FOODS.map((f) => withUsual(f, rare.has(f.id) ? 0.001 : 0.3));
  const profile = defaultProfile({ ageYears: 35, sex: "female", heightCm: 165, weightKg: 62, activity: "light", budget: { amount: 90, period: "weekly" } });
  const opts = { foods, dri: FIXTURE_DRI, minDistinct: 12, workLimit: { nodes: 2, backstopSec: 60 } } as const;

  it("Balanced uses only familiar foods when they cost little more", async () => {
    const bp = await plan({ ...opts, profile });
    expect(bp.targetsMet).toBe(bp.targetsCounted);
    if (bp.pool === "familiar") expect(bp.items.filter((i) => rare.has(i.foodId))).toEqual([]);
    else expect(bp.pool).toBe("all"); // the familiar week cost too much more: widening is the soft part
  });
  it("widens when the familiar foods can't meet the budget", async () => {
    const bp = await plan({ ...opts, profile: { ...profile, budget: { amount: 1, period: "weekly" } } });
    expect(bp.pool).toBe("all");
  });
  it("keeps a liked rare food available", async () => {
    const bp = await plan({ ...opts, profile: { ...profile, likedFoods: [{ foodId: "sardines-canned", locked: true }] } });
    expect(bp.items.map((i) => i.foodId)).toContain("sardines-canned");
  });
  it("charges amounts above what people usually eat", async () => {
    // A usual high of 1 g/day for every food: any amount is over, so the charge is visible in the familiar stage.
    const tiny = foods.map((f) => ({ ...f, usual: { ...f.usual!, g90: 1, g50: 1 } }));
    const bp = await plan({ ...opts, foods: tiny, profile });
    expect(bp.stages.find((s) => s.name === "familiar")?.objective).toBeGreaterThan(bp.totals.cost);
  });
});

describe("preview", () => {
  it("groups allowed familiar foods by meal, the picked cuisines' foods first, leaving out seasonings and uncommon foods", () => {
    const foods = [
      withUsual(fx("milk-lowfat"), 0.55, meals(0.6, 0.1, 0.1, 0.2)),
      withUsual(fx("oats"), 0.1, meals(0.9, 0, 0, 0.1)),
      withUsual(fx("chicken-thigh"), 0.3),
      withUsual(fx("brown-rice"), 0.04),
      withUsual(fx("tofu-firm"), 0.01),
      withUsual(fx("bananas"), 0.27, meals(0.3, 0.1, 0.05, 0.55)),
      withUsual(fx("olive-oil"), 0.6),
    ];
    const p = usualPreview(foods, undefined, new Map([["brown-rice", 2]]));
    expect(p.breakfast.map((f) => f.id)).toEqual(["milk-lowfat", "oats"]);
    expect(p.meals.map((f) => f.id)).toEqual(["brown-rice", "chicken-thigh"]);
    expect(p.snacks.map((f) => f.id)).toEqual(["bananas"]);
  });
});

const realFoods = "public/data/foods.v1.json";
describe.runIf(existsSync(realFoods))("real data", () => {
  const foods = FoodsFileZ.parse(JSON.parse(readFileSync(realFoods, "utf8"))).foods;
  const tier = (id: string) => usualTier(foods.find((f) => f.id === id)!, dishUseCounts(undefined));
  it("every food has survey reach and usual amounts", () => {
    for (const f of foods) {
      expect(f.usual, f.id).toBeDefined();
      expect(f.usual!.g90, f.id).toBeGreaterThanOrEqual(f.usual!.g50);
    }
    expect(tier("eggs")).toBe("everyday");
    expect(tier("milk-1pct")).toBe("everyday");
    expect(tier("chia-seeds")).toBe("rare");
    expect(tier("tempeh")).toBe("rare");
  });
  it("an ordinary omnivore week uses no rare foods", async () => {
    const ref = ReferenceFileZ.parse(JSON.parse(readFileSync("public/data/reference.v1.json", "utf8")));
    const dishes = DishesFileZ.parse(JSON.parse(readFileSync("public/data/dishes.v1.json", "utf8")));
    const profile = defaultProfile();
    const targets = computeTargets(profile, ref.dri);
    const template = templateFor(ref.patterns, { eatingPattern: profile.eatingPattern, kcal: targets.kcalBasket, carbShare: profile.macro.carbShareOfRemainder });
    const bp = await plan({ profile, foods, dri: ref.dri, template, targets, dishes, workLimit: { nodes: 2, backstopSec: 60 } });
    const uses = dishUseCounts(dishes);
    expect(bp.targetsMet).toBe(bp.targetsCounted);
    expect(bp.items.filter((i) => usualTier(foods.find((f) => f.id === i.foodId)!, uses) === "rare").map((i) => i.foodId)).toEqual([]);
  }, 300_000);
});
