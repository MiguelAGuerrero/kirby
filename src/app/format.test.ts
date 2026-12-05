import { describe, expect, it } from "vitest";
import { daysSince, defaultPriceLabel, defaultSourcesLabel, exclusionReason, isoDay, matchesFood, monthYear, parsePrice, portionLine, portionSourceText, proteinRate, swapBasis, swapDelta, unitPrices } from "./format";
import foodsFile from "../../public/data/foods.v1.json";
import { defaultProfile } from "../engine/targets";
import type { Food } from "../data/schema";

describe("format", () => {
  it("parses prices strictly, with comma decimals", () => {
    expect(parsePrice("3.50")).toBe(3.5);
    expect(parsePrice("$3.50")).toBe(3.5);
    expect(parsePrice("3,50")).toBe(3.5);
    expect(parsePrice(" 4 ")).toBe(4);
    expect(parsePrice("0.004")).toBeNull();
    expect(parsePrice("1e2")).toBeNull();
    expect(parsePrice("-3")).toBeNull();
    expect(parsePrice("1,000")).toBeNull();
    expect(parsePrice("")).toBeNull();
    expect(parsePrice("0.00")).toBe(0);
  });
  it("labels default prices with source and month", () => {
    expect(monthYear("2026-11")).toBe("Nov 2026");
    expect(defaultPriceLabel({ source: "estimate", observedDate: "2026-11" })).toBe("Kirby estimate of US average (Nov 2026)");
    expect(defaultPriceLabel({ source: "ers", observedDate: "2023" })).toBe("USDA ERS US average (2023)");
    expect(defaultPriceLabel({ source: "ers", observedDate: "2026-10", adjustedFrom: "2023" })).toBe("USDA ERS 2023 US average, in Oct 2026 dollars");
    expect(defaultPriceLabel({ source: "bls", observedDate: "2026-10" })).toBe("BLS US average (Oct 2026)");
    expect(defaultPriceLabel({ source: "estimate", observedDate: "2027-01", adjustedFrom: "2026-11" })).toBe("Kirby Nov 2026 estimate of US average, in Jan 2027 dollars");
    expect(defaultPriceLabel({ source: "ams", observedDate: "2026-11" })).toBe("USDA average advertised US price (Nov 2026)");
    expect(defaultSourcesLabel(["ams", "estimate"])).toBe("est. · USDA + Kirby US averages");
    expect(defaultSourcesLabel([])).toBeNull();
    expect(defaultSourcesLabel(["estimate"])).toBe("est. · Kirby US averages");
    expect(defaultSourcesLabel(["bls", "ers", "estimate", "bls"])).toBe("est. · BLS + USDA + Kirby US averages");
    expect(defaultSourcesLabel(["ers"])).toBe("USDA US averages");
  });
  it("counts days and builds dates", () => {
    const now = new Date("2026-11-28T10:00:00");
    expect(isoDay(0, now)).toBe("2026-11-28");
    expect(isoDay(7, now)).toBe("2026-12-05");
    expect(daysSince("2026-08-01", now.getTime())).toBe(119);
  });
  it("search matches synonyms and plurals", () => {
    expect(matchesFood("Yogurt, plain, low-fat", "yoghurt")).toBe(true);
    expect(matchesFood("Chickpeas (garbanzo beans), dry", "garbanzo")).toBe(true);
    expect(matchesFood("Chickpeas (garbanzo beans), canned", "chick peas")).toBe(true);
    expect(matchesFood("Eggs, large", "eggs")).toBe(true);
    expect(matchesFood("Lentils, dry", "lentil")).toBe(true);
    expect(matchesFood("Lentils, dry", "rice")).toBe(false);
  });
});

const foods = (foodsFile as unknown as { foods: Food[] }).foods;
const food = (id: string) => foods.find((f) => f.id === id)!;
const perGram = (f: Food) => f.defaultPrice.amount / f.purchaseUnits.find((u) => u.label === f.defaultPrice.unitLabel)!.grams / (1 - f.refusePct / 100);

describe("food facts", () => {
  it("unit prices say edible, give $/lb and $/10 g protein for eggs, lentils and peanut butter", () => {
    for (const id of ["eggs", "lentils-dry", "peanut-butter"]) {
      const line = unitPrices(food(id), perGram(food(id)));
      expect(line).toMatch(/per 100 g edible/);
      expect(line).toMatch(/\/lb edible/);
      expect(line).toMatch(/per 10 g protein/);
    }
  });
  it("compares swaps at an equal amount of the main nutrient", () => {
    const milk = food("milk-1pct"), cheddar = food("cheddar");
    expect(swapBasis(milk).nutrient).toBe("calcium_mg");
    expect(swapBasis(food("eggs")).nutrient).toBe("protein_g");
    const d = swapDelta(milk, perGram(milk), cheddar, perGram(cheddar), 3500)!;
    // Equal calcium, not equal weight: a few dollars, not +$51.
    expect(Math.abs(d)).toBeLessThan(10);
  });
  it("explains exclusions", () => {
    const p = { ...defaultProfile(), eatingPattern: "vegetarian" as const, allergens: ["peanut" as const], bannedFoodIds: ["oats"] };
    const chicken = foods.find((f) => !f.tags.patternOk.includes("vegetarian"))!;
    expect(exclusionReason(p, chicken)).toEqual({ kind: "pattern", text: "Not vegetarian" });
    expect(exclusionReason(p, food("peanut-butter"))?.text).toBe("Your allergy");
    expect(exclusionReason(p, food("lentils-dry"))).toBeNull();
    if (foods.some((f) => f.id === "oats")) expect(exclusionReason(p, food("oats"))?.kind).toBe("banned");
  });
});

describe("proteinRate", () => {
  it("uses the person's chosen units", () => {
    expect(proteinRate(0.8, "metric")).toBe("0.8 g/kg");
    expect(proteinRate(0.8, "us")).toBe("0.36 g/lb");
    expect(proteinRate(1.6, "us")).toBe("0.73 g/lb");
  });
});

describe("portionLine (SPEC §5.14 Portions)", () => {
  it("describes the food: servings this week, serving size, two example dishes", () => {
    expect(portionLine({ portionG: 70, portionsPerWeek: 4, portionFrom: ["Stir-fry", "Saag", "Dal"] })).toBe("About 4 servings this week · a serving is about 70 g, as used in stir-fry and saag");
    expect(portionLine({ portionG: 85, portionsPerWeek: 2.5, portionFrom: ["Cuban picadillo"] })).toBe("About 2½ servings this week · a serving is about 85 g, as used in Cuban picadillo");
    expect(portionLine({ portionG: 30, portionsPerWeek: 1, portionFrom: [] })).toBe("About 1 serving this week · a serving is about 30 g");
    expect(portionLine({ portionG: 240, portionsPerWeek: 0.5 }, "monthly")).toBe("About half a serving a week · a serving is about 240 g");
    expect(portionLine({})).toBeNull();
  });
  it("names the source in plain words", () => {
    expect(portionSourceText({ portionSource: "racc", portionRef: "FDA/USDA reference amount: Tofu, tempeh: 85 g" })).toBe("Serving size from FDA/USDA reference amount: Tofu, tempeh: 85 g.");
    expect(portionSourceText({ portionSource: "fndds" })).toBe("Serving size from USDA survey recipe (FNDDS 2021–2023).");
    expect(portionSourceText({ portionSource: "estimate", portionRef: "Estimate: about ¼ cup a serving" })).toBe("Serving size: Kirby estimate (about ¼ cup a serving).");
  });
  it("never implies a schedule or a split between dishes", () => {
    const line = portionLine({ portionG: 70, portionsPerWeek: 6, portionFrom: ["Stir-fry", "Saag"] })!;
    expect(line).not.toMatch(/\b(day|days|monday|tuesday|dinner|lunch|breakfast|meal|per dish|each dish|for the)\b/i);
  });
});
