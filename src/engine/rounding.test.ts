import { describe, expect, it } from "vitest";
import { checkoutCost, displayQuantity } from "./rounding";
import { FIXTURE_FOODS } from "./__fixtures__/foods";

const get = (id: string) => FIXTURE_FOODS.find((f) => f.id === id)!;

describe("displayQuantity", () => {
  it("shows weights in quarter pounds above half a pound and ounces below", () => {
    expect(displayQuantity(get("chicken-thigh"), 1361)).toBe("3 lb");
    expect(displayQuantity(get("chicken-thigh"), 1000)).toBe("2.25 lb");
    expect(displayQuantity(get("chicken-thigh"), 200)).toBe("7 oz");
  });
  it("counts whole packages and items", () => {
    expect(displayQuantity(get("sardines-canned"), 318)).toBe("3 cans");
    expect(displayQuantity(get("bananas"), 826)).toBe("7");
  });
  it("shows oils in tablespoons", () => {
    expect(displayQuantity(get("olive-oil"), 81)).toBe("6 tbsp");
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
