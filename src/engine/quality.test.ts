import { describe, expect, it } from "vitest";
import { hei2020, kirbyMedas } from "./quality";
import { FIXTURE_FOODS } from "./__fixtures__/foods";

const foods = new Map(FIXTURE_FOODS.map((f) => [f.id, f]));
const g = (o: Record<string, number>) => new Map(Object.entries(o));

describe("hei2020", () => {
  it("scores a varied whole-food basket highly and a refined/high-sodium one low", () => {
    const good = hei2020(g({ "berries-frozen": 200, bananas: 150, spinach: 60, "broccoli-frozen": 150, carrots: 100, "lentils-dry": 60, oats: 80, "brown-rice": 80, "greek-yogurt": 300, "milk-lowfat": 300, "sardines-canned": 40, "chicken-breast": 100, "olive-oil": 25, "sunflower-seeds": 20 }), foods);
    const poor = hei2020(g({ "ww-bread": 170, "ground-beef-90": 50, "chickpeas-canned": 250, "peanut-butter": 64, potatoes: 300 }), foods);
    expect(good.total).toBeGreaterThan(75);
    expect(poor.total).toBeLessThan(good.total - 15);
    expect(good.components.length).toBe(13);
  });
});

describe("kirbyMedas", () => {
  it("scores only applicable items and drops wine and sofrito", () => {
    const r = kirbyMedas(g({ "olive-oil": 30, spinach: 100, carrots: 120, "berries-frozen": 150, bananas: 120, oranges: 150, "lentils-dry": 50, "sardines-canned": 50, "sunflower-seeds": 20, "chicken-breast": 80 }), foods, "omnivore");
    expect(r.applicable).toBe(12);
    expect(r.met).toBeGreaterThanOrEqual(8);
    const vegan = kirbyMedas(g({ "olive-oil": 30 }), foods, "vegan");
    expect(vegan.applicable).toBeLessThan(12);
  });
});
