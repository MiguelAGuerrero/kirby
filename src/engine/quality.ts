/**
 * Diet-quality validation scores (SPEC §5.7). Used as build/CI gates, never in the objective or the UI.
 * HEI-2020 adult standards (same as HEI-2015) per 1,000 kcal; legumes count as protein first, then vegetables.
 * Kirby-MEDAS: the PREDIMED 14-item screener minus the wine and sofrito items.
 */
import type { EatingPattern, Food, TemplateGroupId } from "../data/schema";

type Grams = Map<string, number>;

function totals(grams: Grams, foods: Map<string, Food>) {
  const eq: Partial<Record<TemplateGroupId, number>> = {};
  let kcal = 0, sat = 0, fat = 0, sodium = 0, added = 0;
  for (const [id, g] of grams) {
    const f = foods.get(id);
    if (!f || g <= 0) continue;
    kcal += (g * f.per100g.energy_kcal) / 100;
    sat += (g * f.per100g.satfat_g) / 100;
    fat += (g * f.per100g.fat_g) / 100;
    sodium += (g * f.per100g.sodium_mg) / 100;
    added += (g * f.per100g.added_sugar_g) / 100;
    for (const [k, v] of Object.entries(f.equiv) as Array<[TemplateGroupId, number]>) eq[k] = (eq[k] ?? 0) + (g * v) / 100;
  }
  return { eq, kcal: Math.max(kcal, 1), sat, fat, sodium, added };
}

const linear = (v: number, zeroAt: number, fullAt: number, max: number) => {
  if (fullAt > zeroAt) return Math.max(0, Math.min(max, (max * (v - zeroAt)) / (fullAt - zeroAt)));
  return Math.max(0, Math.min(max, (max * (zeroAt - v)) / (zeroAt - fullAt)));
};

export interface HeiResult {
  total: number;
  components: Array<{ name: string; score: number; max: number }>;
}

export function hei2020(grams: Grams, foods: Map<string, Food>): HeiResult {
  const t = totals(grams, foods);
  const per = (v: number | undefined) => ((v ?? 0) * 1000) / t.kcal;
  const e = t.eq;
  // HEI-2015/2020: legumes count toward Total vegetables and Greens & beans (cup-eq) AND toward Total protein
  // foods and Seafood & plant proteins (1 cup-eq = 4 oz-eq) (data audit P2: the old split was HEI-2010).
  const legumeCup = e.legumes ?? 0;
  const legumeOz = legumeCup * 4;
  const veg = (e.veg_dark_green ?? 0) + (e.veg_red_orange ?? 0) + (e.veg_starchy ?? 0) + (e.veg_other ?? 0) + legumeCup;
  const greensBeans = (e.veg_dark_green ?? 0) + legumeCup;
  const protein = (e.meat_poultry ?? 0) + (e.eggs ?? 0) + (e.seafood ?? 0) + (e.nuts_seeds ?? 0) + (e.soy ?? 0) + legumeOz;
  const seaPlant = (e.seafood ?? 0) + (e.nuts_seeds ?? 0) + (e.soy ?? 0) + legumeOz;
  const fruit = e.fruit ?? 0;
  // HEI "Whole fruits" excludes 100% juice (it still counts toward Total fruits).
  let juice = 0;
  for (const [id, g] of grams) { const f = foods.get(id); if (f && id.includes("juice")) juice += (g * (f.equiv.fruit ?? 0)) / 100; }
  const pufaMufa = Math.max(0, t.fat - t.sat);
  const faRatio = t.sat > 0 ? pufaMufa / t.sat : 10;
  const components = [
    { name: "Total fruits", score: linear(per(fruit), 0, 0.8, 5), max: 5 },
    { name: "Whole fruits", score: linear(per(fruit - juice), 0, 0.4, 5), max: 5 },
    { name: "Total vegetables", score: linear(per(veg), 0, 1.1, 5), max: 5 },
    { name: "Greens and beans", score: linear(per(greensBeans), 0, 0.2, 5), max: 5 },
    { name: "Whole grains", score: linear(per(e.grain_whole), 0, 1.5, 10), max: 10 },
    { name: "Dairy", score: linear(per(e.dairy), 0, 1.3, 10), max: 10 },
    { name: "Total protein foods", score: linear(per(protein), 0, 2.5, 5), max: 5 },
    { name: "Seafood and plant proteins", score: linear(per(seaPlant), 0, 0.8, 5), max: 5 },
    { name: "Fatty acids", score: linear(faRatio, 1.2, 2.5, 10), max: 10 },
    { name: "Refined grains", score: linear(per(e.grain_refined), 4.3, 1.8, 10), max: 10 },
    { name: "Sodium", score: linear(((t.sodium / 1000) * 1000) / t.kcal, 2.0, 1.1, 10), max: 10 },
    { name: "Added sugars", score: linear((4 * t.added) / t.kcal, 0.26, 0.065, 10), max: 10 },
    { name: "Saturated fats", score: linear((9 * t.sat) / t.kcal, 0.16, 0.08, 10), max: 10 },
  ];
  return { total: Math.round(components.reduce((s, c) => s + c.score, 0) * 10) / 10, components };
}

export interface MedasResult {
  met: number;
  applicable: number;
  items: Array<{ name: string; met: boolean }>;
}

/** Daily grams in; weekly frequencies derived assuming one serving ≈ the screener's serving size. */
export function kirbyMedas(grams: Grams, foods: Map<string, Food>, pattern: EatingPattern): MedasResult {
  let olive = 0, oils = 0, veg = 0, fruit = 0, red = 0, butter = 0, legumes = 0, fish = 0, nuts = 0, poultry = 0, sweets = 0;
  for (const [id, g] of grams) {
    const f = foods.get(id);
    if (!f || g <= 0) continue;
    if (f.group === "fat-oil") {
      oils += g;
      if (f.tags.plantKey === "olive" || id.includes("olive")) olive += g;
      if (id.includes("butter") && !id.includes("peanut")) butter += g;
    }
    if (f.group === "vegetable") veg += g;
    if (f.group === "fruit") fruit += g;
    if (f.tags.redMeat || f.tags.processedMeat) red += g;
    if (f.group === "legume" && !id.includes("tofu") && !id.includes("soy")) legumes += g;
    if (f.tags.allergens.includes("fish") || f.tags.allergens.includes("shellfish")) fish += g;
    if (f.group === "nut-seed") nuts += g;
    if (f.group === "protein" && !f.tags.redMeat && !f.tags.allergens.includes("fish") && !f.tags.allergens.includes("egg") && !f.tags.allergens.includes("milk") && (f.equiv.meat_poultry ?? 0) > 0) poultry += g;
    sweets += (g * f.per100g.added_sugar_g) / 100;
  }
  const week = 7;
  const items: Array<{ name: string; met: boolean; applies: boolean }> = [
    { name: "Olive oil is the main added fat", met: oils === 0 || olive >= 0.5 * oils, applies: true },
    { name: "≥ 4 tbsp olive oil a day", met: olive >= 54, applies: true },
    { name: "≥ 2 servings of vegetables a day (2 × 200 g)", met: veg >= 400, applies: true },
    { name: "≥ 3 servings of fruit a day (≈ 300 g)", met: fruit >= 300, applies: true },
    { name: "< 1 serving red or processed meat a day (100 g)", met: red < 100, applies: pattern === "omnivore" },
    { name: "< 1 serving butter or cream a day (12 g)", met: butter < 12, applies: pattern !== "vegan" },
    { name: "< 1 sugary drink a day", met: true, applies: true },
    { name: "≥ 3 servings of legumes a week (150 g cooked ≈ 50 g dry each)", met: legumes * week >= 150, applies: true },
    { name: "≥ 3 servings of fish or seafood a week (100–150 g each)", met: fish * week >= 300, applies: pattern === "omnivore" || pattern === "pescatarian" },
    { name: "< 2 servings of commercial sweets a week", met: sweets * week < 50, applies: true },
    { name: "≥ 3 servings of nuts a week (30 g each)", met: nuts * week >= 90, applies: true },
    { name: "Poultry preferred over red meat", met: poultry >= red, applies: pattern === "omnivore" },
  ];
  const applicable = items.filter((i) => i.applies);
  return { met: applicable.filter((i) => i.met).length, applicable: applicable.length, items: applicable.map(({ name, met }) => ({ name, met })) };
}
