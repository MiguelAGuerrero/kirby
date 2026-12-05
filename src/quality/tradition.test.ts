/**
 * Culinary tradition: the pairing weights (public/data/pairings.v1.json, SPEC §5.19) know the classic pairs and veto
 * the odd ones, and the dish library (public/data/dishes.v1.json) that Build a meal draws on is internally consistent.
 * Failing rules are recorded as F6 and F13 in docs/research/quality-findings.md.
 */
import { describe, expect, it } from "vitest";
import { PAIR_VETO } from "../app/asyougo";
import type { MealStyle } from "../app/pairings";
import { dishes, foods, pairings, pairingsFile } from "./setup";

const STYLES: Array<MealStyle | undefined> = [undefined, "breakfast", "main"];

describe("classic pairs score well", () => {
  // [a, b, style, why]. Each should be clearly positive (> 0.3) in the meal it belongs to.
  const classics: Array<[string, string, MealStyle, string]> = [
    ["white-rice-enriched", "black-beans-dry", "main", "rice and beans"],
    ["corn-tortillas", "pinto-beans-dry", "main", "bean tacos and burritos"],
    ["pasta-enriched", "tomatoes-canned", "main", "pasta with tomato sauce"],
    ["tomatoes-canned", "onions", "main", "a sofrito or soffritto"],
    ["chicken-thigh", "white-rice-enriched", "main", "chicken and rice"],
    ["romaine", "tomatoes-fresh", "main", "a salad"],
    ["eggs", "whole-wheat-bread", "breakfast", "eggs and toast"],
    ["fortified-cereal", "milk-1pct", "breakfast", "cereal and milk"],
    ["oats-rolled", "milk-1pct", "breakfast", "oatmeal made with milk"],
    ["oats-rolled", "blueberries-frozen", "breakfast", "oatmeal with berries"],
    ["greek-yogurt-nonfat", "strawberries-frozen", "breakfast", "yogurt and berries"],
    ["peanut-butter", "whole-wheat-bread", "main", "a peanut butter sandwich"],
    ["peanut-butter", "bananas", "breakfast", "peanut butter and banana"],
    ["cheddar", "white-bread-enriched", "main", "a cheese sandwich"],
    ["ground-beef-90", "pasta-enriched", "main", "pasta with meat sauce"],
  ];
  for (const [a, b, style, why] of classics) it(`${why} (${a} + ${b}, ${style})`, () => {
    expect(pairings.weight(a, b, style)).toBeGreaterThan(0.3);
    expect(pairings.oneOf(a, b)).toBe(false);
  });
});

describe("odd pairs are ruled out", () => {
  it("chicken and peanut butter can't share a main meal", () => {
    expect(pairings.weight("chicken-thigh", "peanut-butter", "main")).toBeLessThanOrEqual(PAIR_VETO);
    expect(pairings.weight("chicken-breast", "peanut-butter", "main")).toBeLessThanOrEqual(PAIR_VETO);
  });
  it("cereal never goes with chicken or beans, at any meal", () => {
    for (const style of STYLES) {
      expect(pairings.weight("fortified-cereal", "chicken-breast", style)).toBeLessThanOrEqual(PAIR_VETO);
      expect(pairings.weight("fortified-cereal", "black-beans-dry", style)).toBeLessThanOrEqual(PAIR_VETO);
    }
  });
  it("oatmeal never goes with beans at breakfast", () => {
    expect(pairings.weight("oats-rolled", "pinto-beans-dry", "breakfast")).toBeLessThanOrEqual(PAIR_VETO);
  });
});

describe("one food per role", () => {
  const sameRole: Array<[string, string, string]> = [
    ["pinto-beans-dry", "black-beans-dry", "two kinds of beans"],
    ["chickpeas-dry", "lentils-dry", "two legumes"],
    ["black-beans-canned", "kidney-beans-canned", "two kinds of canned beans"],
    ["tuna-light-canned", "salmon-canned", "two canned fish"],
    ["tilapia-frozen", "shrimp-frozen", "two fish or seafood"],
    ["chicken-thigh", "pork-loin-chops", "chicken or pork"],
    ["chicken-breast", "ground-beef-90", "chicken or beef"],
    ["whole-wheat-bread", "corn-tortillas", "bread or tortillas"],
    ["white-rice-enriched", "pasta-enriched", "rice or pasta"],
    ["olive-oil", "canola-oil", "two cooking oils"],
  ];
  for (const [a, b, why] of sameRole) it(`${why} is one role (${a}, ${b})`, () => expect(pairings.oneOf(a, b)).toBe(true));

  const different: Array<[string, string]> = [["pinto-beans-dry", "white-rice-enriched"], ["chicken-thigh", "broccoli-frozen"], ["eggs", "whole-wheat-bread"], ["tuna-light-canned", "whole-wheat-bread"]];
  for (const [a, b] of different) it(`${a} and ${b} fill different roles`, () => expect(pairings.oneOf(a, b)).toBe(false));
});

describe("the pairing table covers the food list", () => {
  it("every food has a category, and every category's foods exist", () => {
    for (const id of foods.keys()) expect(pairings.category(id), id).toBeDefined();
    for (const ids of Object.values(pairingsFile.categories)) for (const id of ids) expect(foods.has(id), id).toBe(true);
  });
  it("breakfast foods are measured as breakfast foods, and dinner foods as not", () => {
    // NHANES/WWEIA meal shares: cereal and oats are mostly breakfast, chicken and rice almost never.
    for (const id of ["oats-rolled", "fortified-cereal", "eggs", "orange-juice-fortified"]) expect(pairings.breakfastShare(id)!, id).toBeGreaterThanOrEqual(0.6);
    for (const id of ["chicken-thigh", "white-rice-enriched", "pasta-enriched", "broccoli-frozen", "black-beans-dry"]) expect(pairings.breakfastShare(id)!, id).toBeLessThan(0.2);
  });
});

describe("the dish library is internally consistent", () => {
  const meals = dishes.dishes.filter((d) => d.kind === "dish");

  it("every dish names only real foods, with at least two roles", () => {
    for (const d of dishes.dishes) {
      expect(d.roles.length, d.id).toBeGreaterThanOrEqual(2);
      for (const r of d.roles) {
        expect(r.slots.length, `${d.id} ${r.role}`).toBeGreaterThan(0);
        for (const s of r.slots) {
          expect(s.length, `${d.id} ${r.role}`).toBeGreaterThan(0);
          for (const id of s) expect(foods.has(id), `${d.id}: ${id}`).toBe(true);
        }
      }
    }
  });

  it("the classics are there: rice and beans, pasta with tomato sauce, oatmeal with fruit", () => {
    const uses = (d: (typeof meals)[number], ...ids: string[]) => ids.every((id) => d.roles.some((r) => r.slots.some((s) => s.includes(id))));
    expect(meals.some((d) => uses(d, "white-rice-enriched", "black-beans-dry") || uses(d, "white-rice-enriched", "black-beans-canned") || uses(d, "white-rice-enriched", "kidney-beans-canned"))).toBe(true);
    expect(meals.some((d) => uses(d, "pasta-enriched", "tomatoes-canned"))).toBe(true);
    expect(meals.some((d) => uses(d, "oats-rolled", "bananas") || uses(d, "oats-rolled", "blueberries-frozen"))).toBe(true);
  });
});
