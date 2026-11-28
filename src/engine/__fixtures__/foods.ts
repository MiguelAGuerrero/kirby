/**
 * Test-only food fixture with approximate nutrient values (per 100 g edible).
 * NOT shipped: the app uses public/data/foods.v1.json from the ingest pipeline.
 */
import { NUTRIENTS, type Food, type NutrientId, type DriRow } from "../../data/schema";

type N = Partial<Record<NutrientId, number>>;
const prov = [{ sourceId: "fixture", edition: "test", locator: "fixture", retrievedAt: "2026-11-27", rawChecksum: "x", status: "derived" as const }];

function food(id: string, group: Food["group"], n: N, o: Partial<Food> & { price: number; unit?: string; unitG?: number; equiv?: Food["equiv"] }): Food {
  const per100g = Object.fromEntries(NUTRIENTS.map((k) => [k, n[k] ?? 0])) as Food["per100g"];
  const unit = o.unit ?? "lb";
  const unitG = o.unitG ?? 453.6;
  return {
    id,
    name: o.name ?? id,
    group,
    fdcId: 1,
    per100g,
    equiv: o.equiv ?? {},
    purchaseUnits: [{ label: unit, grams: unitG, kind: unit === "lb" ? "weight" : unit === "item" ? "item" : "package" }],
    refusePct: 0,
    caps: o.caps ?? { minServingG: 30, maxGPerDay: 400 },
    perishability: { shelfDays: 7 },
    tags: o.tags ?? { allergens: [], patternOk: ["omnivore", "pescatarian", "vegetarian", "vegan"] },
    defaultPrice: { amount: o.price, unitLabel: unit, source: "estimate", observedDate: "2026-11" },
    provenance: prov,
  };
}

const ALL = ["omnivore", "pescatarian", "vegetarian", "vegan"] as Food["tags"]["patternOk"];
const OMNI = ["omnivore"] as Food["tags"]["patternOk"];
const PESC = ["omnivore", "pescatarian"] as Food["tags"]["patternOk"];
const VEG = ["omnivore", "pescatarian", "vegetarian"] as Food["tags"]["patternOk"];
const plant = (k: string, extra: Partial<Food["tags"]> = {}) => ({ allergens: [], patternOk: ALL, plantKey: k, ...extra }) as Food["tags"];

export const FIXTURE_FOODS: Food[] = [
  food("chicken-breast", "protein", { energy_kcal: 120, protein_g: 22.5, fat_g: 2.6, satfat_g: 0.6, sodium_mg: 45, potassium_mg: 370, phosphorus_mg: 210, niacin_mg: 10, vit_b6_mg: 0.8, selenium_ug: 23, vit_b12_ug: 0.2, zinc_mg: 0.8, choline_mg: 73 }, { price: 3.49, tags: { allergens: [], patternOk: OMNI }, equiv: { meat_poultry: 3.53 } }),
  food("chicken-thigh", "protein", { energy_kcal: 121, protein_g: 19.7, fat_g: 4.1, satfat_g: 1.1, sodium_mg: 95, potassium_mg: 240, niacin_mg: 5.6, vit_b6_mg: 0.4, selenium_ug: 21, vit_b12_ug: 0.6, zinc_mg: 1.6, iron_mg: 0.8, choline_mg: 60 }, { price: 2.99, tags: { allergens: [], patternOk: OMNI }, equiv: { meat_poultry: 3.53 } }),
  food("ground-beef-90", "protein", { energy_kcal: 176, protein_g: 20, fat_g: 10, satfat_g: 4, sodium_mg: 66, iron_mg: 2.3, zinc_mg: 4.8, vit_b12_ug: 2.2, niacin_mg: 5.5, selenium_ug: 17, choline_mg: 60 }, { price: 5.99, tags: { allergens: [], patternOk: OMNI, redMeat: true }, equiv: { meat_poultry: 3.53, red_processed_meat: 3.53 } }),
  food("eggs", "protein", { energy_kcal: 143, protein_g: 12.6, fat_g: 9.5, satfat_g: 3.1, sodium_mg: 142, vit_d_ug: 2, vit_b12_ug: 0.9, riboflavin_mg: 0.46, selenium_ug: 31, choline_mg: 294, vit_a_ug: 160, iron_mg: 1.8, folate_ug: 47 }, { price: 3.0, unit: "dozen", unitG: 600, tags: { allergens: ["egg"], patternOk: VEG }, equiv: { eggs: 2 } }),
  food("sardines-canned", "protein", { energy_kcal: 208, protein_g: 24.6, fat_g: 11.5, satfat_g: 1.5, calcium_mg: 382, vit_d_ug: 4.8, vit_b12_ug: 8.9, sodium_mg: 307, epa_dha_mg: 980, selenium_ug: 53, iron_mg: 2.9, phosphorus_mg: 490, niacin_mg: 5.2 }, { price: 1.5, unit: "can", unitG: 106, caps: { minServingG: 53, maxGPerDay: 106 }, tags: { allergens: ["fish"], patternOk: PESC, fishMercury: "best" }, equiv: { seafood: 3.53 } }),
  food("salmon-canned", "protein", { energy_kcal: 139, protein_g: 23, fat_g: 5, satfat_g: 1, calcium_mg: 210, vit_d_ug: 15, vit_b12_ug: 4, sodium_mg: 300, epa_dha_mg: 1200, selenium_ug: 35, niacin_mg: 7 }, { price: 4.5, unit: "can", unitG: 418, caps: { minServingG: 60, maxGPerDay: 150 }, tags: { allergens: ["fish"], patternOk: PESC, fishMercury: "best" }, equiv: { seafood: 3.53 } }),
  food("tuna-albacore", "protein", { energy_kcal: 128, protein_g: 23.6, fat_g: 3, epa_dha_mg: 860, vit_d_ug: 1.2, selenium_ug: 65, sodium_mg: 377, niacin_mg: 5.8, vit_b12_ug: 1.2 }, { price: 2.2, unit: "can", unitG: 142, caps: { minServingG: 56, maxGPerDay: 113, maxGPerWeek: 113 }, tags: { allergens: ["fish"], patternOk: PESC, fishMercury: "good" }, equiv: { seafood: 3.53 } }),
  food("greek-yogurt", "dairy", { energy_kcal: 59, protein_g: 10.2, fat_g: 0.4, carb_g: 3.6, calcium_mg: 110, potassium_mg: 141, vit_b12_ug: 0.75, riboflavin_mg: 0.28, phosphorus_mg: 135, sodium_mg: 36, iodine: 0 } as N, { price: 4.5, unit: "tub", unitG: 907, tags: { allergens: ["milk"], patternOk: VEG }, equiv: { dairy: 0.41 } }),
  food("milk-lowfat", "dairy", { energy_kcal: 42, protein_g: 3.4, fat_g: 1, satfat_g: 0.6, carb_g: 5, calcium_mg: 125, vit_d_ug: 1.2, potassium_mg: 150, vit_b12_ug: 0.5, riboflavin_mg: 0.19, phosphorus_mg: 95, sodium_mg: 44, vit_a_ug: 58 }, { price: 3.8, unit: "gallon", unitG: 3900, caps: { minServingG: 240, maxGPerDay: 720 }, tags: { allergens: ["milk"], patternOk: VEG }, equiv: { dairy: 0.41 } }),
  food("soy-milk-fortified", "dairy", { energy_kcal: 43, protein_g: 2.9, fat_g: 1.6, carb_g: 3.5, calcium_mg: 123, vit_d_ug: 1.1, vit_b12_ug: 1.1, potassium_mg: 120, riboflavin_mg: 0.2, sodium_mg: 47 }, { price: 3.5, unit: "half-gallon", unitG: 1890, caps: { minServingG: 240, maxGPerDay: 720 }, tags: { allergens: ["soy"], patternOk: ALL, plantKey: "soy", fortified: ["vit_b12_ug", "vit_d_ug", "calcium_mg"] }, equiv: { dairy: 0.41 } }),
  food("tofu-firm", "legume", { energy_kcal: 144, protein_g: 17.3, fat_g: 8.7, satfat_g: 1.3, carb_g: 2.8, fiber_g: 2.3, calcium_mg: 683, iron_mg: 2.7, magnesium_mg: 58, zinc_mg: 1.6, potassium_mg: 237, selenium_ug: 17, manganese_mg: 1.2, copper_mg: 0.4 }, { price: 2.29, unit: "block", unitG: 397, tags: plant("soy", { allergens: ["soy"] }), equiv: { soy: 2.5 } }),
  food("lentils-dry", "legume", { energy_kcal: 352, protein_g: 24.6, fat_g: 1.1, carb_g: 63, fiber_g: 10.7, iron_mg: 6.5, potassium_mg: 677, magnesium_mg: 47, folate_ug: 479, zinc_mg: 3.3, thiamin_mg: 0.87, manganese_mg: 1.4, copper_mg: 0.75, phosphorus_mg: 281, vit_b6_mg: 0.54 }, { price: 1.6, caps: { minServingG: 30, maxGPerDay: 120 }, tags: plant("lentil"), equiv: { legumes: 1.3 } }),
  food("black-beans-dry", "legume", { energy_kcal: 341, protein_g: 21.6, fat_g: 1.4, carb_g: 62, fiber_g: 15.5, iron_mg: 5, potassium_mg: 1483, magnesium_mg: 171, folate_ug: 444, zinc_mg: 3.7, thiamin_mg: 0.9, manganese_mg: 1, copper_mg: 0.84, calcium_mg: 123 }, { price: 1.5, caps: { minServingG: 30, maxGPerDay: 120 }, tags: plant("black-bean"), equiv: { legumes: 1.2 } }),
  food("chickpeas-canned", "legume", { energy_kcal: 139, protein_g: 7, fat_g: 2.8, carb_g: 22.5, fiber_g: 7, iron_mg: 1.3, folate_ug: 64, magnesium_mg: 29, sodium_mg: 246, potassium_mg: 110, manganese_mg: 0.8 }, { price: 1.0, unit: "can", unitG: 250, tags: plant("chickpea"), equiv: { legumes: 0.4 } }),
  food("peanut-butter", "nut-seed", { energy_kcal: 588, protein_g: 25, fat_g: 50, satfat_g: 10, carb_g: 20, fiber_g: 6, magnesium_mg: 154, niacin_mg: 13, vit_e_mg: 9, potassium_mg: 649, sodium_mg: 430, added_sugar_g: 6, zinc_mg: 2.5, copper_mg: 0.5, manganese_mg: 1.5 }, { price: 3.0, unit: "jar", unitG: 454, caps: { minServingG: 16, maxGPerDay: 64 }, tags: plant("peanut", { allergens: ["peanut"] }), equiv: { nuts_seeds: 6.25 } }),
  food("sunflower-seeds", "nut-seed", { energy_kcal: 584, protein_g: 21, fat_g: 51, satfat_g: 4.5, carb_g: 20, fiber_g: 8.6, vit_e_mg: 35, magnesium_mg: 325, selenium_ug: 53, folate_ug: 227, copper_mg: 1.8, manganese_mg: 1.9, zinc_mg: 5, iron_mg: 5.2, thiamin_mg: 1.5, vit_b6_mg: 1.3, potassium_mg: 645, phosphorus_mg: 660 }, { price: 4.0, caps: { minServingG: 14, maxGPerDay: 45 }, tags: plant("sunflower"), equiv: { nuts_seeds: 7 } }),
  food("oats", "grain", { energy_kcal: 379, protein_g: 13, fat_g: 6.5, satfat_g: 1.1, carb_g: 68, fiber_g: 10, iron_mg: 4.3, magnesium_mg: 138, zinc_mg: 3.6, thiamin_mg: 0.46, manganese_mg: 4.9, phosphorus_mg: 410, potassium_mg: 362, copper_mg: 0.4, selenium_ug: 29 }, { price: 1.4, caps: { minServingG: 40, maxGPerDay: 150 }, tags: plant("oat", { crossContactCommon: ["wheat"] }), equiv: { grain_whole: 3.57 } }),
  food("brown-rice", "grain", { energy_kcal: 367, protein_g: 7.5, fat_g: 3.2, carb_g: 76, fiber_g: 3.6, magnesium_mg: 116, manganese_mg: 3.7, selenium_ug: 23, niacin_mg: 5, vit_b6_mg: 0.5, thiamin_mg: 0.4, phosphorus_mg: 264, potassium_mg: 250, zinc_mg: 2 }, { price: 1.3, caps: { minServingG: 45, maxGPerDay: 200 }, tags: plant("rice"), equiv: { grain_whole: 3.57 } }),
  food("ww-bread", "grain", { energy_kcal: 252, protein_g: 12.5, fat_g: 3.5, carb_g: 43, fiber_g: 6, sodium_mg: 450, iron_mg: 2.5, thiamin_mg: 0.4, niacin_mg: 4.4, folate_ug: 50, selenium_ug: 26, magnesium_mg: 75, manganese_mg: 2.1, added_sugar_g: 4 }, { price: 3.0, unit: "loaf", unitG: 567, caps: { minServingG: 28, maxGPerDay: 170 }, tags: plant("wheat", { allergens: ["wheat"] }), equiv: { grain_whole: 3.57 } }),
  food("potatoes", "vegetable", { energy_kcal: 77, protein_g: 2, carb_g: 17, fiber_g: 2.2, potassium_mg: 425, vit_c_mg: 19.7, vit_b6_mg: 0.3, magnesium_mg: 23, iron_mg: 0.8, manganese_mg: 0.15 }, { price: 0.8, caps: { minServingG: 100, maxGPerDay: 400 }, tags: plant("potato"), equiv: { veg_starchy: 0.66 } }),
  food("sweet-potato", "vegetable", { energy_kcal: 86, protein_g: 1.6, carb_g: 20, fiber_g: 3, vit_a_ug: 709, potassium_mg: 337, vit_c_mg: 2.4, manganese_mg: 0.26, vit_b6_mg: 0.2 }, { price: 1.2, caps: { minServingG: 100, maxGPerDay: 300 }, tags: plant("sweet-potato"), equiv: { veg_red_orange: 0.75 } }),
  food("broccoli-frozen", "vegetable", { energy_kcal: 28, protein_g: 3, carb_g: 5, fiber_g: 3, vit_c_mg: 56, vit_k_ug: 89, folate_ug: 56, calcium_mg: 33, potassium_mg: 212, vit_a_ug: 20 }, { price: 1.5, caps: { minServingG: 80, maxGPerDay: 300 }, tags: plant("broccoli"), equiv: { veg_dark_green: 1.1 } }),
  food("spinach", "vegetable", { energy_kcal: 23, protein_g: 2.9, carb_g: 3.6, fiber_g: 2.2, vit_k_ug: 483, vit_a_ug: 469, folate_ug: 194, iron_mg: 2.7, magnesium_mg: 79, calcium_mg: 99, potassium_mg: 558, vit_c_mg: 28, manganese_mg: 0.9, vit_e_mg: 2 }, { price: 3.0, unit: "bag", unitG: 283, caps: { minServingG: 30, maxGPerDay: 300 }, tags: plant("spinach"), equiv: { veg_dark_green: 3.3 } }),
  food("carrots", "vegetable", { energy_kcal: 41, protein_g: 0.9, carb_g: 9.6, fiber_g: 2.8, vit_a_ug: 835, vit_k_ug: 13, potassium_mg: 320, vit_c_mg: 6 }, { price: 0.9, caps: { minServingG: 50, maxGPerDay: 250 }, tags: plant("carrot"), equiv: { veg_red_orange: 0.78 } }),
  food("cabbage", "vegetable", { energy_kcal: 25, protein_g: 1.3, carb_g: 5.8, fiber_g: 2.5, vit_c_mg: 36.6, vit_k_ug: 76, folate_ug: 43, potassium_mg: 170, calcium_mg: 40 }, { price: 0.7, caps: { minServingG: 50, maxGPerDay: 250 }, tags: plant("cabbage"), equiv: { veg_other: 1.1 } }),
  food("onions", "vegetable", { energy_kcal: 40, protein_g: 1.1, carb_g: 9.3, fiber_g: 1.7, vit_c_mg: 7.4, potassium_mg: 146, vit_b6_mg: 0.12 }, { price: 0.9, caps: { minServingG: 30, maxGPerDay: 150 }, tags: plant("onion"), equiv: { veg_other: 0.62 } }),
  food("bell-pepper", "vegetable", { energy_kcal: 31, protein_g: 1, carb_g: 6, fiber_g: 2.1, vit_c_mg: 128, vit_a_ug: 157, vit_b6_mg: 0.3, potassium_mg: 211, vit_e_mg: 1.6 }, { price: 1.0, unit: "item", unitG: 160, caps: { minServingG: 50, maxGPerDay: 200 }, tags: plant("bell-pepper"), equiv: { veg_red_orange: 0.67 } }),
  food("bananas", "fruit", { energy_kcal: 89, protein_g: 1.1, carb_g: 23, fiber_g: 2.6, potassium_mg: 358, vit_b6_mg: 0.37, vit_c_mg: 8.7, magnesium_mg: 27, manganese_mg: 0.27 }, { price: 0.25, unit: "item", unitG: 118, caps: { minServingG: 100, maxGPerDay: 360 }, tags: plant("banana"), equiv: { fruit: 0.67 } }),
  food("berries-frozen", "fruit", { energy_kcal: 50, protein_g: 0.7, carb_g: 12, fiber_g: 3, vit_c_mg: 30, manganese_mg: 0.4, vit_k_ug: 15, vit_e_mg: 0.6 }, { price: 3.2, caps: { minServingG: 75, maxGPerDay: 300 }, tags: plant("berry"), equiv: { fruit: 0.7 } }),
  food("oranges", "fruit", { energy_kcal: 47, protein_g: 0.9, carb_g: 12, fiber_g: 2.4, vit_c_mg: 53, folate_ug: 30, potassium_mg: 181, calcium_mg: 40, thiamin_mg: 0.09 }, { price: 1.3, caps: { minServingG: 100, maxGPerDay: 400 }, tags: plant("orange"), equiv: { fruit: 0.55 } }),
  food("olive-oil", "fat-oil", { energy_kcal: 884, fat_g: 100, satfat_g: 14, vit_e_mg: 14, vit_k_ug: 60 }, { price: 9.0, unit: "bottle", unitG: 460, caps: { minServingG: 5, maxGPerDay: 45 }, tags: plant("olive"), equiv: { oils: 100 } }),
  food("canola-oil", "fat-oil", { energy_kcal: 884, fat_g: 100, satfat_g: 7, vit_e_mg: 17, vit_k_ug: 71 }, { price: 4.5, unit: "bottle", unitG: 1400, caps: { minServingG: 5, maxGPerDay: 45 }, tags: plant("canola"), equiv: { oils: 100 } }),
];

const p = { sourceId: "fixture", edition: "test", locator: "fixture", retrievedAt: "2026-11-27", rawChecksum: "x", status: "derived" as const };
const row = (nutrient: DriRow["nutrient"], min: number | undefined, basis: DriRow["basis"], ul?: number): DriRow[] =>
  (["m19_30", "f19_30", "m31_50", "f31_50", "preg31_50"] as const).map((group) => ({
    nutrient,
    group,
    ...(min !== undefined ? { min: nutrient === "iron_mg" && group.startsWith("f") ? 18 : min } : {}),
    basis,
    ...(ul !== undefined ? { ul } : {}),
    citationIds: ["dri"],
    provenance: p,
  }));

export const FIXTURE_DRI: DriRow[] = [
  ...row("calcium_mg", 1000, "RDA", 2500),
  ...row("iron_mg", 8, "RDA", 45),
  ...row("magnesium_mg", 400, "RDA"),
  ...row("potassium_mg", 3400, "AI"),
  ...row("sodium_mg", undefined, "CDRR", 2300),
  ...row("zinc_mg", 11, "RDA", 40),
  ...row("vit_c_mg", 90, "RDA", 2000),
  ...row("vit_d_ug", 15, "RDA", 100),
  ...row("vit_b12_ug", 2.4, "RDA"),
  ...row("folate_ug", 400, "RDA"),
  ...row("vit_a_ug", 900, "RDA", 3000),
  ...row("vit_e_mg", 15, "RDA"),
  ...row("selenium_ug", 55, "RDA", 400),
];
