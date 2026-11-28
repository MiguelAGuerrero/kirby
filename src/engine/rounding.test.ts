import { describe, expect, it } from "vitest";
import { checkoutCost, displayQuantity } from "./rounding";
import { FIXTURE_FOODS } from "./__fixtures__/foods";
import type { Food } from "../data/schema";

const get = (id: string) => FIXTURE_FOODS.find((f) => f.id === id)!;
const withUnits = (id: string, units: Food["purchaseUnits"]): Food => ({ ...get(id), purchaseUnits: units });

describe("displayQuantity", () => {
  it("shows quarter pounds from 1 lb and ounces below, so weekly and daily figures agree", () => {
    expect(displayQuantity(get("chicken-thigh"), 1361)).toBe("3 lb");
    expect(displayQuantity(get("chicken-thigh"), 1000)).toBe("2.25 lb");
    expect(displayQuantity(get("chicken-thigh"), 287)).toBe("10 oz");
    expect(displayQuantity(get("chicken-thigh"), 200)).toBe("7 oz");
  });
  it("counts whole packages, with × for labels that start with a size", () => {
    expect(displayQuantity(get("sardines-canned"), 318)).toBe("3 cans");
    expect(displayQuantity(withUnits("lentils-dry", [{ label: "1-lb bag", grams: 453.6, kind: "package" }]), 907)).toBe("2 × 1-lb bag");
  });
  it("prefers item counts when the food is sold by the item", () => {
    expect(displayQuantity(get("bananas"), 826)).toBe("7");
    expect(displayQuantity(withUnits("eggs", [{ label: "dozen large", grams: 680, kind: "package" }, { label: "large egg", grams: 57, kind: "item" }]), 1026)).toBe("18 large eggs");
    expect(displayQuantity(withUnits("onions", [{ label: "head", grams: 50, kind: "item" }]), 40)).toBe("1 head");
    expect(displayQuantity(withUnits("bell-pepper", [{ label: "large", grams: 164, kind: "item" }]), 492)).toBe("3");
  });
  it("shows liquids in the largest container that fits", () => {
    const milk = { ...get("milk-lowfat"), purchaseUnits: [{ label: "gallon", grams: 3904, kind: "volume" as const }, { label: "half gallon", grams: 1952, kind: "volume" as const }] };
    expect(displayQuantity(milk, 3060)).toBe("1 gallon");
    expect(displayQuantity(milk, 1900)).toBe("1 half gallon");
    expect(displayQuantity(milk, 900)).toBe("4 cups");
  });
  it("shows oils in tablespoons, and cups from a cup up", () => {
    expect(displayQuantity(get("olive-oil"), 81)).toBe("6 tbsp");
    expect(displayQuantity(get("olive-oil"), 270)).toBe("1¼ cups");
  });
});

describe("checkoutCost", () => {
  it("rounds packages up and weights up to the quarter pound", () => {
    const oil = get("olive-oil");
    expect(checkoutCost(oil, 81, { perGram: 9 / 460, packageGrams: 460, packagePrice: 9, kind: "package", source: "default" })).toBe(9);
    const ch = get("chicken-thigh");
    expect(checkoutCost(ch, 1000, { perGram: 2.99 / 453.6, packageGrams: 453.6, packagePrice: 2.99, kind: "weight", source: "default" })).toBeCloseTo(2.25 * 2.99, 2);
  });
});
