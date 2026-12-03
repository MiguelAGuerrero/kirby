import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseLabelText } from "./labelText";

/** Text as the on-device reader really produced it from two label photos, misreadings included. */
const real = JSON.parse(readFileSync("src/scan/__fixtures__/label-text.json", "utf8")) as { cereal: string; yogurt: string };

const clean = `Nutrition Facts
8 servings per container
Serving size 2/3 cup (55g)
Calories 230
Total Fat 8g 10%
Saturated Fat 1g 5%
Trans Fat 0g
Cholesterol 0mg 0%
Sodium 160mg 7%
Total Carbohydrate 37g 13%
Dietary Fiber 4g 14%
Total Sugars 12g
Includes 10g Added Sugars 20%
Protein 3g
Vitamin D 2mcg 10% • Calcium 260mg 20%
Iron 8mg 45% • Potassium 240mg 6%`;

describe("parseLabelText", () => {
  it("reads a current Nutrition Facts panel, two nutrients to a line included", () => {
    expect(parseLabelText(clean)).toEqual({
      servingG: 55,
      servings: 8,
      perServing: { energy_kcal: 230, fat_g: 8, satfat_g: 1, sodium_mg: 160, carb_g: 37, fiber_g: 4, added_sugar_g: 10, protein_g: 3, vit_d_ug: 2, calcium_mg: 260, iron_mg: 8, potassium_mg: 240 },
    });
  });
  it("undoes the reader's usual slips: O for 0, 9 or 0 for g, checked against the % Daily Value", () => {
    const r = parseLabelText("Serving size 1 cup (240mL)\nTotal Fat 2g 3%\nCholesterol Omg 0%\nSodium Omg 0%\nTotal Carbohydrate 299 10%\nProtein 50 10%\nSaturated Fat 0.59 3%\nDietary Fiber 3q 11%\nCalcium 30 2%");
    expect(r.perServing).toMatchObject({ fat_g: 2, sodium_mg: 0, carb_g: 29, protein_g: 5, satfat_g: 0.5, calcium_mg: 30 });
    expect(r.servingG).toBe(240);
  });
  it("leaves out what it can't trust instead of guessing", () => {
    // Percent-only vitamins (older panels), calories the macros contradict, added sugar above the carbohydrate.
    const r = parseLabelText("Calories 500\nTotal Fat 2g\nTotal Carbohydrate 20g\nProtein 3g\nIncludes 40g Added Sugars\nVitamin A 10%\nIron 45%\nSodium 1400mg 6%");
    expect(r.perServing).toEqual({ fat_g: 2, carb_g: 20, protein_g: 3 });
    expect(parseLabelText("").perServing).toEqual({});
    expect(parseLabelText("Calories from Fat 15\nbased on a 2,000 calorie diet").perServing).toEqual({});
  });
  it("converts units, including International Units on older panels", () => {
    expect(parseLabelText("Vitamin D 400IU\nVitamin A 1000 IU\nPotassium 0.2g\nFolate 200mcg DFE\nVitamin B12 1.2mcg\nSodium less than 5mg").perServing).toEqual({ vit_d_ug: 10, vit_a_ug: 300, potassium_mg: 200, folate_ug: 200, vit_b12_ug: 1.2, sodium_mg: 5 });
    expect(parseLabelText("Serving Size 6 0z").servingG).toBe(170);
    expect(parseLabelText("Serving size 2/3 Sup £559)").servingG).toBe(55); // "(55g)" as the reader saw it
  });
  it("reads the servings in the package, however the panel words it", () => {
    expect(parseLabelText("About 7 servings per container").servings).toBe(7);
    expect(parseLabelText("Servings Per Container: about 2.5").servings).toBe(2.5);
    expect(parseLabelText("Servings per package 4").servings).toBe(4);
    expect(parseLabelText("Serving size 1 cup").servings).toBeUndefined();
  });
  it("reads real photos of labels without inventing a value", () => {
    // Cheerios (old panel): everything it returns is on the box; the misread calories ("S00") are left out.
    expect(parseLabelText(real.cereal)).toEqual({ servingG: 28, servings: 18, perServing: { fat_g: 2, satfat_g: 0.5, sodium_mg: 140, potassium_mg: 180, carb_g: 20, fiber_g: 3, protein_g: 3 } });
    // A low-resolution yogurt label: "299" is 29 g and "50" is 5 g, by their % Daily Value.
    expect(parseLabelText(real.yogurt)).toEqual({ servingG: 170, servings: 4, perServing: { sodium_mg: 75, potassium_mg: 260, carb_g: 29, protein_g: 5 } });
  });
});
