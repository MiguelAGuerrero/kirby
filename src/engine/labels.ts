import type { NutrientId } from "../data/schema";

export const NUTRIENT_LABEL: Record<NutrientId, string> = {
  energy_kcal: "Energy",
  protein_g: "Protein",
  fat_g: "Fat",
  satfat_g: "Saturated fat",
  carb_g: "Carbs",
  fiber_g: "Fiber",
  added_sugar_g: "Added sugar",
  calcium_mg: "Calcium",
  iron_mg: "Iron",
  magnesium_mg: "Magnesium",
  phosphorus_mg: "Phosphorus",
  potassium_mg: "Potassium",
  sodium_mg: "Sodium",
  zinc_mg: "Zinc",
  copper_mg: "Copper",
  manganese_mg: "Manganese",
  selenium_ug: "Selenium",
  vit_a_ug: "Vitamin A",
  retinol_ug: "Vitamin A (preformed)",
  vit_c_mg: "Vitamin C",
  thiamin_mg: "Thiamin",
  riboflavin_mg: "Riboflavin",
  niacin_mg: "Niacin",
  vit_b6_mg: "Vitamin B6",
  folate_ug: "Folate",
  folic_acid_ug: "Folic acid (added)",
  vit_b12_ug: "Vitamin B12",
  vit_d_ug: "Vitamin D",
  vit_e_mg: "Vitamin E",
  vit_k_ug: "Vitamin K",
  choline_mg: "Choline",
  epa_dha_mg: "Omega-3 (EPA + DHA)",
  iodine_ug: "Iodine",
};

export function unitOf(n: NutrientId): string {
  if (n === "energy_kcal") return "kcal";
  if (n.endsWith("_ug")) return "µg";
  if (n.endsWith("_mg")) return "mg";
  return "g";
}

export function formatAmount(n: NutrientId, v: number): string {
  const u = unitOf(n);
  const abs = Math.abs(v);
  const s = abs >= 100 ? Math.round(v).toLocaleString("en-US") : abs >= 10 ? v.toFixed(0) : v.toFixed(1);
  return `${s} ${u}`;
}
