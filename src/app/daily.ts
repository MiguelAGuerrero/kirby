/**
 * "Each day" (SPEC §5.18): the week as one day. Kirby plans daily averages, so eating each daily food's amount every
 * day reaches the targets on every day. This splits the list into foods eaten daily (at least one serving a day) and
 * foods eaten a few times a week, says each daily amount in kitchen units, and adds up the macros. A reference, not
 * a menu: it never assigns foods to days or meals.
 */
import type { Food } from "../data/schema";
import type { Targets } from "../engine/types";

const G_PER_OZ = 28.35;
const G_PER_TBSP_OIL = 13.5;
const SIZE_WORDS = /^(small|medium|large|extra[- ]large|jumbo|each|item)$/i;

export interface DailyRow {
  food: Food;
  gramsPerDay: number;
  /** Kitchen amount a day ("2½ eggs", "1¾ cups cooked", "5 oz cooked"), or grams when there's no better unit. */
  amount: string;
  proteinG: number;
  kcal: number;
}

export interface OccasionalRow {
  food: Food;
  /** Servings a week (minimum serving size), rounded to halves. */
  servingsPerWeek: number;
  servingG: number;
}

export interface Macros { proteinG: number; kcal: number; carbG: number; fatG: number }

export interface DailyGuide {
  daily: DailyRow[];
  occasional: OccasionalRow[];
  /** From the daily foods alone: what every day gets. */
  dailyTotals: Macros;
  /** Daily average with the foods eaten a few times a week. */
  averageTotals: Macros;
  /** Targets: protein minimum, energy, and carb and fat ranges in grams. */
  targets: { proteinG: number; kcal: number; carbG: [number, number]; fatG: [number, number] };
}

/** ¼-step amounts: 1.75 → "1¾", 0.5 → "½". */
export function quarters(v: number): string {
  const q = Math.max(0.25, Math.round(v * 4) / 4);
  const whole = Math.floor(q);
  const f = q - whole;
  const frac = f === 0.25 ? "¼" : f === 0.5 ? "½" : f === 0.75 ? "¾" : "";
  return `${whole || ""}${frac}` || "0";
}
const halves = (v: number) => Math.max(0.5, Math.round(v * 2) / 2);
const halvesText = (v: number) => { const h = halves(v); return `${Math.floor(h) || ""}${h % 1 ? "½" : ""}` || "½"; };

/** A daily amount in kitchen units: pieces, cups (USDA cup-equivalents), cooked ounces, tablespoons, else grams. */
export function kitchenAmount(f: Food, grams: number): string {
  const e = f.equiv;
  if (f.group === "fat-oil") return `${quarters(grams / G_PER_TBSP_OIL)} tbsp`;
  const item = f.purchaseUnits.find((u) => u.kind === "item" && u.grams <= 250);
  if (item) {
    const n = halves(grams / item.grams);
    const label = SIZE_WORDS.test(item.label) ? "" : ` ${n > 1 && !/s$/.test(item.label) ? `${item.label}s` : item.label}`;
    return `${halvesText(grams / item.grams)}${label}`;
  }
  const cooked = /-dry$/.test(f.id) || ["brown-rice", "white-rice-enriched", "quinoa", "bulgur"].includes(f.id) ? " cooked" : "";
  const meatOz = (e.meat_poultry ?? 0) + (e.seafood ?? 0);
  if (meatOz > 0) return `${Math.max(1, Math.round((meatOz * grams) / 100))} oz cooked`;
  // Cheese: ounces read better than cup-equivalents.
  if ((e.dairy ?? 0) > 0 && /cheddar|mozzarella|cheese/.test(f.id) && !/cottage/.test(f.id)) return `${quarters(grams / G_PER_OZ)} oz`;
  const cups = (e.dairy ?? 0) + (e.legumes ?? 0) + (e.fruit ?? 0) + (e.veg_starchy ?? 0) + (e.veg_red_orange ?? 0) + (e.veg_other ?? 0) + (e.veg_dark_green ?? 0);
  if (cups > 0 && f.group !== "nut-seed") {
    const c = (cups * grams) / 100;
    return `${quarters(c)} ${c > 1.125 ? "cups" : "cup"}${cooked}`;
  }
  if (/-dry$/.test(f.id) || ["oats-rolled", "brown-rice", "white-rice-enriched", "pasta-enriched", "whole-wheat-pasta", "quinoa", "bulgur"].includes(f.id)) return `${Math.round(grams)} g dry`;
  return `${Math.round(grams)} g`;
}

const macrosOf = (f: Food, g: number): Macros => ({
  proteinG: (f.per100g.protein_g * g) / 100,
  kcal: (f.per100g.energy_kcal * g) / 100,
  carbG: (f.per100g.carb_g * g) / 100,
  fatG: (f.per100g.fat_g * g) / 100,
});
const add = (a: Macros, b: Macros): Macros => ({ proteinG: a.proteinG + b.proteinG, kcal: a.kcal + b.kcal, carbG: a.carbG + b.carbG, fatG: a.fatG + b.fatG });
const ZERO: Macros = { proteinG: 0, kcal: 0, carbG: 0, fatG: 0 };

/**
 * Splits the week's items into daily and occasional foods. A food is daily when its daily average is at least one
 * serving (`caps.minServingG`, times the household scale), the same test the optimizer uses (SPEC §5.18). Seasonings
 * and oils are always daily: they are used in small amounts.
 */
export function dailyGuide(items: ReadonlyArray<{ foodId: string; gramsPerDay: number }>, foods: ReadonlyMap<string, Food>, t: Targets): DailyGuide {
  const scale = t.household?.scale ?? 1;
  const daily: DailyRow[] = [];
  const occasional: OccasionalRow[] = [];
  let dailyTotals = ZERO, averageTotals = ZERO;
  for (const i of items) {
    const f = foods.get(i.foodId);
    if (!f || i.gramsPerDay <= 0) continue;
    const m = macrosOf(f, i.gramsPerDay);
    averageTotals = add(averageTotals, m);
    const serving = f.caps.minServingG * scale;
    if (i.gramsPerDay >= serving - 1e-6 || f.group === "fat-oil" || f.group === "other") {
      dailyTotals = add(dailyTotals, m);
      daily.push({ food: f, gramsPerDay: i.gramsPerDay, amount: kitchenAmount(f, i.gramsPerDay), proteinG: m.proteinG, kcal: m.kcal });
    } else {
      occasional.push({ food: f, servingsPerWeek: halves((i.gramsPerDay * 7) / serving), servingG: serving });
    }
  }
  daily.sort((a, b) => b.proteinG - a.proteinG || b.kcal - a.kcal);
  occasional.sort((a, b) => b.servingsPerWeek - a.servingsPerWeek);
  const E = t.kcalBasket;
  return {
    daily, occasional, dailyTotals, averageTotals,
    targets: {
      proteinG: t.proteinG, kcal: E,
      carbG: [((t.carbPct - 0.05) * E) / 4, ((t.carbPct + 0.05) * E) / 4],
      fatG: [((t.fatPct - 0.05) * E) / 9, ((t.fatPct + 0.05) * E) / 9],
    },
  };
}
