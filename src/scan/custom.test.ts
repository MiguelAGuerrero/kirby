import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FoodZ, NUTRIENTS, type Food } from "../data/schema";
import { firstResult, refine } from "../engine/planner";
import { loadHighs } from "../engine/highs";
import { MatrixFileZ, type MatrixFile } from "../engine/matrix";
import { cleanFoods, parseImport, exportState } from "../store/persist";
import { buildCustomFood, patternsFor, unknownNutrients } from "./custom";
import type { ScannedProduct } from "./lookup";

const foods = (JSON.parse(readFileSync("public/data/foods.v1.json", "utf8")) as { foods: Food[] }).foods;
const plain = foods.find((f) => f.id === "yogurt-plain-lowfat")!;
const product: ScannedProduct = {
  code: "078742100173", name: "Light Vanilla Non Fat Yogurt", brand: "Great Value", categories: ["en:yogurts"],
  nutrition: { per100g: { energy_kcal: 53.3, protein_g: 8, fat_g: 0, carb_g: 6.7, calcium_mg: 67, sodium_mg: 27 }, servingG: 150, servingText: "1 container (150 g)" },
  traces: ["tree_nut"],
};
const base = { product, name: "Light Vanilla Non Fat Yogurt", like: plain, allergens: ["milk" as const], sizeLabel: "32 oz", grams: 907.2, date: "2026-12-03" };

describe("buildCustomFood", () => {
  it("makes a valid food whose nutrients are the label's, with unlisted ones at zero", () => {
    const f = buildCustomFood({ ...base, price: 3.64, store: "Walmart" })!;
    expect(FoodZ.safeParse(f).success).toBe(true);
    expect(f.id).toBe("my-078742100173");
    expect(f.per100g.protein_g).toBe(8);
    expect(f.per100g.vit_b12_ug).toBe(0); // plain yogurt has B12; it is not borrowed
    expect(plain.per100g.vit_b12_ug).toBeGreaterThan(0);
    expect(f.custom!.known).toEqual(["energy_kcal", "protein_g", "fat_g", "carb_g", "calcium_mg", "sodium_mg"]);
    expect(unknownNutrients(f.custom!.known)).toHaveLength(NUTRIENTS.length - 6);
    expect(f.defaultPrice).toMatchObject({ amount: 3.64, unitLabel: "32 oz", source: "Walmart" });
    expect(f.purchaseUnits).toEqual([{ label: "32 oz", grams: 907.2, kind: "package" }]);
  });
  it("borrows the food group, servings and shelf life, and the price when none is typed", () => {
    const f = buildCustomFood(base)!;
    expect(f.group).toBe("dairy");
    expect(f.equiv).toEqual(plain.equiv);
    expect(f.caps).toEqual(plain.caps);
    expect(f.perishability.shelfDays).toBe(plain.perishability.shelfDays);
    expect(f.tags.crossContactCommon).toContain("tree_nut");
    expect(f.custom!.priceBorrowed).toBe(true);
    const unit = plain.purchaseUnits.find((u) => u.label === plain.defaultPrice.unitLabel)!;
    expect(f.defaultPrice.amount).toBeCloseTo((plain.defaultPrice.amount / unit.grams) * 907.2, 1);
  });
  it("refuses what can't be planned with", () => {
    expect(buildCustomFood({ ...base, like: null })).toBeNull(); // no price and nothing to borrow one from
    expect(buildCustomFood({ ...base, grams: 0, price: 3 })).toBeNull();
    expect(buildCustomFood({ ...base, price: 3, product: { ...product, nutrition: { per100g: { protein_g: 8 } } } })).toBeNull();
    expect(buildCustomFood({ ...base, like: null, price: 3 })!.group).toBe("other");
  });
  it("never reuses an id", () => {
    expect(buildCustomFood({ ...base, takenIds: ["my-078742100173"] })!.id).toBe("my-078742100173-2");
  });
});

describe("patternsFor", () => {
  it("narrows by allergens and the ingredient analysis, and assumes little when nothing is known", () => {
    expect(patternsFor({}, plain, ["milk"])).toEqual(plain.tags.patternOk.filter((p) => p !== "vegan"));
    expect(patternsFor({ diet: "non-vegetarian" }, plain, ["milk"])).not.toContain("vegetarian");
    expect(patternsFor({}, null, [])).toEqual(["omnivore"]);
    expect(patternsFor({ diet: "vegan" }, null, [])).toContain("vegan");
    expect(patternsFor({ diet: "vegan" }, null, ["fish"])).not.toContain("vegan");
  });
});

describe("scanned-label foods in backups", () => {
  it("round-trip through export and import; anything that isn't one is dropped", () => {
    const f = buildCustomFood({ ...base, price: 3.64 })!;
    const text = exportState({ profile: null, userPrices: [], onboarded: false, customFoods: [f] });
    expect(parseImport(text).state.customFoods).toEqual([f]);
    // A bundled food, or a food pretending to be one, can't come in this way.
    expect(cleanFoods([plain, { ...f, id: "eggs" }, { ...f, per100g: {} }, "x"])).toEqual([]);
  });
});

describe("planning with a scanned-label food", () => {
  it("considers it alongside the cached food set, and uses it when it is locked", async () => {
    await loadHighs();
    const { computeTargets } = await import("../engine/targets");
    const { templateFor } = await import("../engine/templates");
    const { defaultProfile } = await import("../engine/targets");
    const ref = JSON.parse(readFileSync("public/data/reference.v1.json", "utf8"));
    const matrix = MatrixFileZ.parse(JSON.parse(readFileSync("public/data/matrix.v1.json", "utf8"))) as MatrixFile;
    const f = buildCustomFood({ ...base, price: 3.64 })!;
    const profile = { ...defaultProfile(), likedFoods: [{ foodId: f.id, locked: true }] };
    const targets = computeTargets(profile, ref.dri);
    const template = templateFor(ref.patterns, { eatingPattern: profile.eatingPattern, kcal: targets.kcalBasket, carbShare: profile.macro.carbShareOfRemainder });
    const req = { profile, foods: [...foods, f], dri: ref.dri, userPrices: [], template, targets, workLimit: { nodes: 2, backstopSec: 60 } };
    const first = await firstResult(req, matrix);
    expect(first.foodSet ?? [f.id]).toContain(f.id);
    const done = await refine(req, first, matrix);
    expect(done.blueprint.items.map((i) => i.foodId)).toContain(f.id);
  }, 120_000);
});
