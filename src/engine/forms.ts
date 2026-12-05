/**
 * Food forms and form preferences (SPEC §5.12): fresh / frozen / canned / dried, set per food type as
 * prefer / neutral / avoid. Preferences are soft: they reweight cost in the optimizer's objective only, so an
 * avoided form still appears when it's much cheaper or needed for a target. Reported costs stay real money.
 */
import type { Food } from "../data/schema";
import type { FoodForm, FormPrefs, FormScope } from "./types";

export const FORM_SCOPES: Record<FormScope, { label: string; forms: FoodForm[] }> = {
  vegetables: { label: "Vegetables", forms: ["fresh", "frozen", "canned"] },
  fruit: { label: "Fruit", forms: ["fresh", "frozen", "canned"] },
  beans: { label: "Beans", forms: ["dried", "canned"] },
  fish_meat: { label: "Fish and meat", forms: ["fresh", "frozen", "canned"] },
};

export const FORM_LABEL: Record<FoodForm, string> = { fresh: "Fresh", frozen: "Frozen", canned: "Canned", dried: "Dried" };

/** Soft weights on a food's price in the cost objective (not in budgets or reported costs). */
export const AVOID_WEIGHT = 1.35;
export const PREFER_WEIGHT = 0.9;

const BEAN_FOODS_EXCLUDED = /tofu|tempeh|soy-milk|edamame/;

export function formScopeOf(f: Food): FormScope | undefined {
  if (f.group === "vegetable") return "vegetables";
  if (f.group === "fruit") return "fruit";
  if (f.group === "legume") return BEAN_FOODS_EXCLUDED.test(f.id) ? undefined : "beans";
  if (f.group === "protein") {
    const animal = f.tags.redMeat || f.tags.processedMeat || f.tags.liver || f.tags.allergens.includes("fish") || f.tags.allergens.includes("shellfish") || (f.equiv.meat_poultry ?? 0) > 0;
    if (!animal || f.tags.allergens.includes("egg") || f.tags.allergens.includes("milk")) return undefined;
    return "fish_meat";
  }
  return undefined;
}

/** The food's form, read from its id and name; foods outside the four types have none. */
export function formOf(f: Food): FoodForm | undefined {
  if (!formScopeOf(f)) return undefined;
  const s = `${f.id} ${f.name}`.toLowerCase();
  if (/\bcanned\b|-canned\b/.test(s)) return "canned";
  if (/\bfrozen\b|-frozen\b/.test(s)) return "frozen";
  if (/-dry\b|, dry\b|\braisins\b|\bdried\b/.test(s)) return "dried";
  return "fresh";
}

export function formPrefFor(f: Food, prefs: FormPrefs | undefined): "prefer" | "avoid" | undefined {
  const scope = formScopeOf(f);
  const form = formOf(f);
  if (!scope || !form) return undefined;
  return prefs?.[scope]?.[form];
}

export function formWeight(f: Food, prefs: FormPrefs | undefined): number {
  const p = formPrefFor(f, prefs);
  return p === "avoid" ? AVOID_WEIGHT : p === "prefer" ? PREFER_WEIGHT : 1;
}

/**
 * Forms and varieties of one food that a cook buys one of in a week (SPEC §5.2): two tunas, dried and canned
 * chickpeas or two pastas on one list read as a mistake, not variety. The optimizer picks at most one per group,
 * unless the person locked more than one.
 */
export const SAME_FOOD: readonly (readonly string[])[] = [
  ["tuna-light-canned", "tuna-albacore-canned"],
  ["chickpeas-dry", "chickpeas-canned"],
  ["black-beans-dry", "black-beans-canned"],
  ["pasta-enriched", "whole-wheat-pasta"],
  ["whole-wheat-bread", "white-bread-enriched"],
  ["brown-rice", "white-rice-enriched"],
  ["mushrooms-white", "mushrooms-white-uv", "mushrooms-crimini-uv"],
  ["spinach-fresh", "spinach-frozen"],
  ["greek-yogurt-nonfat", "yogurt-plain-lowfat"],
  ["tilapia-frozen", "cod-frozen"],
];
