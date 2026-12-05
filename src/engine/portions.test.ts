/**
 * Real-world portions (SPEC §5.14 "Portions"): the pure helpers, the matcher's role minimum, and the whole-portion
 * shaping stage on the fixture foods (made-up role portions, so the test doesn't depend on the built data).
 */
import { beforeAll, describe, expect, it } from "vitest";
import type { Dish, PortionRef, Portions } from "../data/schema";
import { FIXTURE_DRI, FIXTURE_FOODS } from "./__fixtures__/foods";
import type { PlanDishes } from "./cuisine";
import { matchDishes } from "./dishes";
import { loadHighs } from "./highs";
import { plan, SHAPING_COST_SLACK } from "./optimize";
import { portionFor, portionsPerWeek, portionTable, rolePortionG, roleMinGPerWeek, roundPortionG } from "./portions";
import { defaultProfile } from "./targets";
import type { Blueprint, Profile } from "./types";

const ALL = ["omnivore", "pescatarian", "vegetarian", "vegan"] as const;
const ref = (source: PortionRef["source"], label: string): PortionRef => ({
  source, label, provenance: { sourceId: "test", edition: "test", locator: label, retrievedAt: "2026-12-03", rawChecksum: "sha256:0", status: "estimate" },
});
const dish = (id: string, cuisine: Dish["cuisine"], roles: Array<[string[], Record<string, number>]>): Dish => ({
  id, name: id, cuisine, kind: "dish", pantry: [], patterns: [...ALL],
  roles: roles.map(([slot, g], i) => ({ role: `r${i}`, slots: [slot], portionG: g, portionRef: Object.fromEntries(Object.keys(g).map((k) => [k, i === 0 ? "f1" : "r1"])) })),
});
const PORTIONS: Portions = {
  refs: { f1: ref("fndds", "USDA FNDDS: test recipe"), r1: ref("racc", "FDA RACC: test") },
  foods: { oats: { g: 40, ref: "r1" }, spinach: { g: 85, ref: "r1" } },
};
const DATA: PlanDishes = {
  dishes: [
    dish("Lentil soup", "italian", [[["lentils-dry"], { "lentils-dry": 50 }], [["onions"], { onions: 40 }]]),
    dish("Lentil curry", "south-asian", [[["lentils-dry"], { "lentils-dry": 70 }], [["spinach"], { spinach: 60 }]]),
    dish("Dal", "south-asian", [[["lentils-dry"], { "lentils-dry": 60 }], [["onions"], { onions: 20 }]]),
    dish("Bean stew", "italian", [[["chickpeas-canned"], { "chickpeas-canned": 90 }], [["potatoes"], { potatoes: 150 }]]),
  ],
  pantry: [],
  portions: PORTIONS,
};
const base = defaultProfile({ ageYears: 35, sex: "female", heightCm: 165, weightKg: 62, activity: "light", budget: { amount: 70, period: "weekly" } });

describe("portion helpers", () => {
  it("rounds for display and counts portions to the nearest half", () => {
    expect([roundPortionG(7.4), roundPortionG(72.4), roundPortionG(246)]).toEqual([7, 70, 250]);
    expect(portionsPerWeek(280, 70)).toBe(4);
    expect(portionsPerWeek(300, 70)).toBe(4.5);
    expect(portionsPerWeek(10, 70)).toBe(0.5); // a food in the basket is never "0 servings"
    expect(portionsPerWeek(0, 70)).toBe(0);
  });
  it("fills a role at 2 servings of the role's own portion, else minServingG", () => {
    const f = { caps: { minServingG: 30, maxGPerDay: 400 } };
    expect(rolePortionG({ portionG: { a: 70 } }, "a", f)).toBe(70);
    expect(rolePortionG({}, "a", f)).toBe(30);
    expect(roleMinGPerWeek({ portionG: { a: 70 } }, "a", f)).toBe(140);
    expect(roleMinGPerWeek({ portionG: { a: 70 }, minGPerWeek: 10 }, "a", f)).toBe(10);
  });
});

describe("portionTable / portionFor", () => {
  it("takes the upper median over every cuisine's dishes for Anything, with up to 3 examples nearest it", () => {
    const p = portionFor("lentils-dry", { profile: base, foods: FIXTURE_FOODS, data: DATA })!;
    expect(p.g).toBe(60);
    expect(p.from).toEqual(["Dal", "Lentil curry", "Lentil soup"]);
    const onions = portionFor("onions", { profile: base, foods: FIXTURE_FOODS, data: DATA })!;
    expect(onions.g).toBe(40); // upper median of 20 and 40
    expect(onions.source).toBe("racc");
    expect(onions.refLabel).toBe("FDA RACC: test");
  });
  it("prefers the picked cuisines' dishes", () => {
    const p = portionFor("lentils-dry", { profile: { ...base, cuisines: ["italian"] }, foods: FIXTURE_FOODS, data: DATA })!;
    expect(p).toMatchObject({ g: 50, from: ["Lentil soup"], source: "fndds" });
    // Spinach is only in a South Asian dish: picked cuisines have none, so every cuisine counts.
    expect(portionFor("spinach", { profile: { ...base, cuisines: ["italian"] }, foods: FIXTURE_FOODS, data: DATA })!.g).toBe(60);
  });
  it("falls back to the food's own reference serving, then minServingG", () => {
    const t = portionTable(base, FIXTURE_FOODS, DATA);
    expect(t.get("oats")).toMatchObject({ g: 40, source: "racc", from: [] });
    const milk = FIXTURE_FOODS.find((f) => f.id === "milk-lowfat")!;
    expect(t.get("milk-lowfat")).toMatchObject({ g: milk.caps.minServingG, source: "estimate", from: [] });
    expect(t.size).toBe(FIXTURE_FOODS.length);
  });
});

describe("matcher realism", () => {
  it("fills a role only at 2 × the role's portion a week", () => {
    const d = dish("Bean stew", "italian", [[["chickpeas-canned"], { "chickpeas-canned": 90 }]]);
    const at = (g: number) => matchDishes([{ foodId: "chickpeas-canned", gramsPerDay: g / 7 }], [d], { profile: base, foods: FIXTURE_FOODS }).complete.length;
    expect(at(179)).toBe(0);
    expect(at(180)).toBe(1);
  });
});

describe("whole-portion shaping (the portions stage)", () => {
  beforeAll(async () => {
    await loadHighs();
  });
  const opts = { foods: FIXTURE_FOODS, dri: FIXTURE_DRI, minDistinct: 12, workLimit: { nodes: 2, backstopSec: 60 } } as const;
  const run = (profile: Profile, portionShaping?: boolean) => plan({ ...opts, profile, dishes: DATA, ...(portionShaping === undefined ? {} : { portionShaping }) });
  const offWhole = (bp: Blueprint, t: Map<string, { g: number }>) =>
    bp.items.reduce((a, i) => { const n = (i.gramsPerDay * 7) / t.get(i.foodId)!.g; return a + Math.abs(n - Math.round(n)); }, 0) / bp.items.length;
  const met = (bp: Blueprint) => bp.coverage.filter((c) => c.target.counted && c.status === "met").map((c) => c.nutrient).sort();

  it("moves amounts toward whole portions, with the same foods, every target kept and cost within the slack", async () => {
    for (const p of [base, { ...base, cuisines: ["italian" as const] }]) {
      const before = await run(p, false);
      const after = await run(p, true);
      const t = portionTable(p, FIXTURE_FOODS, DATA);
      expect(after.stages.map((s) => s.name).at(-1)).toBe("portions");
      expect(before.stages.map((s) => s.name)).not.toContain("portions");
      expect(after.items.map((i) => i.foodId).sort()).toEqual(before.items.map((i) => i.foodId).sort());
      for (const n of met(before)) expect(met(after)).toContain(n);
      // The model's cost (spend: eaten + likely spoiled) rises by at most the slack. The eaten share can rise a little
      // more when shaping uses more of a package already bought, which is spoilage turning into food.
      const spend = (bp: Blueprint) => bp.totals.cost + bp.totals.spoilageCost;
      expect(spend(after)).toBeLessThanOrEqual(spend(before) + SHAPING_COST_SLACK + 0.01);
      expect(after.totals.cost).toBeLessThanOrEqual(after.budget + 0.01);
      expect(offWhole(after, t)).toBeLessThan(offWhole(before, t));
    }
  });

  it("reports each item's portion, food-centred (no dish split)", async () => {
    const bp = await run(base, true);
    const lentils = bp.items.find((i) => i.portionG && i.portionFrom?.length);
    expect(lentils).toBeDefined();
    for (const i of bp.items) {
      expect(i.portionG).toBeGreaterThan(0);
      expect(i.portionsPerWeek! * 2).toBe(Math.round(i.portionsPerWeek! * 2));
      expect(["fndds", "racc", "estimate"]).toContain(i.portionSource);
      expect(i.portionFrom!.length).toBeLessThanOrEqual(3);
    }
  });

  it("is deterministic", async () => {
    const strip = (bp: Blueprint) => JSON.stringify({ ...bp, solveMs: 0, stages: bp.stages.map((s) => ({ ...s, ms: 0 })) });
    expect(strip(await run(base, true))).toBe(strip(await run(base, true)));
  });

  it("keeps the seeded shuffle meaningful: same seed same plan, seeds still vary the basket, locks hold", async () => {
    const basket = (bp: Blueprint) => bp.items.map((i) => i.foodId).sort().join(",");
    const locked = { ...base, likedFoods: [{ foodId: "spinach", locked: true }] };
    const plans: Blueprint[] = [];
    for (const seed of [1, 2, 3, 4]) plans.push(await plan({ ...opts, profile: locked, dishes: DATA, portionShaping: true, seed }));
    expect(new Set(plans.map(basket)).size).toBeGreaterThan(1);
    for (const bp of plans) {
      expect(bp.stages.at(-1)!.name).toBe("portions");
      expect(bp.items.some((i) => i.foodId === "spinach")).toBe(true);
    }
    const again = await plan({ ...opts, profile: locked, dishes: DATA, portionShaping: true, seed: 2 });
    expect(JSON.stringify(again.items)).toBe(JSON.stringify(plans[1]!.items));
  });

  it("is skipped without portion data", async () => {
    const noPortions = await plan({ ...opts, profile: base, dishes: { dishes: DATA.dishes, pantry: [] }, portionShaping: true });
    expect(noPortions.stages.map((s) => s.name)).not.toContain("portions");
    expect(noPortions.items[0]!.portionG).toBeUndefined();
  });
});
