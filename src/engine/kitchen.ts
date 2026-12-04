/** Daily amounts in kitchen units (SPEC §5.18): the Each day guide and the large-amount note. */
import type { Food } from "../data/schema";

const G_PER_OZ = 28.35;
const G_PER_TBSP_OIL = 13.5;
const SIZE_WORDS = /^(small|medium|large|extra[- ]large|jumbo|each|item)$/i;

/** ¼-step amounts: 1.75 → "1¾", 0.5 → "½". */
export function quarters(v: number): string {
  const q = Math.max(0.25, Math.round(v * 4) / 4);
  const whole = Math.floor(q);
  const f = q - whole;
  const frac = f === 0.25 ? "¼" : f === 0.5 ? "½" : f === 0.75 ? "¾" : "";
  return `${whole || ""}${frac}` || "0";
}
export const halves = (v: number) => Math.max(0.5, Math.round(v * 2) / 2);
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

