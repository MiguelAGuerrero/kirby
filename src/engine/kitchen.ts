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

/**
 * A food's piece, if it's bought by the piece and a serving is at least a quarter of one: its label and edible grams
 * (the item's weight less the peel, shell or core, `refusePct`). A 185 g banana is 118 g of banana.
 * Too big for a serving (a bunch of kale, a head of garlic or cabbage): no piece.
 */
export function pieceOf(f: Food): { label: string; grams: number; sizeWord: boolean } | null {
  const item = f.purchaseUnits.find((u) => u.kind === "item" && u.grams <= 250);
  if (!item) return null;
  const grams = item.grams * (1 - (f.refusePct ?? 0) / 100);
  if (f.caps.minServingG < grams / 4) return null;
  return { label: item.label, grams, sizeWord: SIZE_WORDS.test(item.label) };
}

/**
 * Kitchen cups in one USDA cup-equivalent. USDA counts 2 cups of raw leafy greens, 2 cups of cottage cheese (as 1 cup
 * of milk) and ½ cup of dried fruit as 1 cup-equivalent (Dietary Guidelines 2020-2025, Appendix 3); for everything
 * else a cup-equivalent is a cup.
 */
const CUPS_PER_EQ: Record<string, number> = { "spinach-fresh": 2, kale: 2, romaine: 2, "cottage-cheese-1pct": 2, raisins: 0.5 };
/** Edible grams in one kitchen cup, from the food's USDA cup-equivalents, or null when it has none. */
export function cupGrams(f: Food): number | null {
  const e = f.equiv;
  const eq = (e.dairy ?? 0) + (e.legumes ?? 0) + (e.fruit ?? 0) + (e.veg_starchy ?? 0) + (e.veg_red_orange ?? 0) + (e.veg_other ?? 0) + (e.veg_dark_green ?? 0);
  if (eq <= 0 || f.group === "nut-seed") return null;
  return 100 / eq / (CUPS_PER_EQ[f.id] ?? 1);
}

/** Units that USDA equivalents don't give: FDC household measures (garlic clove 3 g, chia 1 tbsp 12 g, ground flaxseed
 *  1 tbsp 7 g, raisins 1 tbsp 9 g, Brazil nut 5 g) and a typical whey scoop (30 g). */
export const OWN_UNIT: Record<string, { id: string; one: string; many: string; grams: number; step: number }> = {
  garlic: { id: "piece", one: "clove", many: "cloves", grams: 3, step: 1 },
  "chia-seeds": { id: "tbsp", one: "tbsp", many: "tbsp", grams: 12, step: 0.5 },
  "flaxseed-ground": { id: "tbsp", one: "tbsp", many: "tbsp", grams: 7, step: 0.5 },
  raisins: { id: "tbsp", one: "tbsp", many: "tbsp", grams: 9, step: 1 },
  "brazil-nuts": { id: "piece", one: "nut", many: "nuts", grams: 5, step: 1 },
  "whey-protein": { id: "scoop", one: "scoop", many: "scoops", grams: 30, step: 0.5 },
};

/** A daily amount in kitchen units: pieces, cups (USDA cup-equivalents), cooked ounces, tablespoons, else grams. */
export function kitchenAmount(f: Food, grams: number): string {
  const e = f.equiv;
  const own = OWN_UNIT[f.id];
  if (own) { const n = Math.max(own.step, Math.round(grams / own.grams / own.step) * own.step); return `${quarters(n)} ${n > 1 ? own.many : own.one}`; }
  if (f.group === "fat-oil") return `${quarters(grams / G_PER_TBSP_OIL)} tbsp`;
  // Nut butters and tahini: 1 tbsp = 1 oz-eq of nuts (USDA Food Patterns).
  if ((e.nuts_seeds ?? 0) > 0 && /butter|tahini/.test(f.id)) return `${quarters((grams * e.nuts_seeds!) / 100)} tbsp`;
  const item = pieceOf(f);
  if (item) {
    const n = halves(grams / item.grams);
    const label = item.sizeWord ? "" : ` ${n > 1 && !/s$/.test(item.label) ? `${item.label}s` : item.label}`;
    return `${halvesText(grams / item.grams)}${label}`;
  }
  const cooked = /-dry$/.test(f.id) || ["brown-rice", "white-rice-enriched", "quinoa", "bulgur"].includes(f.id) ? " cooked" : "";
  const meatOz = (e.meat_poultry ?? 0) + (e.seafood ?? 0);
  if (meatOz > 0) return `${Math.max(1, Math.round((meatOz * grams) / 100))} oz cooked`;
  // Cheese: ounces read better than cup-equivalents.
  if ((e.dairy ?? 0) > 0 && /cheddar|mozzarella|cheese/.test(f.id) && !/cottage/.test(f.id)) return `${quarters(grams / G_PER_OZ)} oz`;
  const cup = cupGrams(f);
  if (cup !== null) {
    const c = grams / cup;
    return `${quarters(c)} ${c > 1.125 ? "cups" : "cup"}${cooked}`;
  }
  if (/-dry$/.test(f.id) || ["oats-rolled", "brown-rice", "white-rice-enriched", "pasta-enriched", "whole-wheat-pasta", "quinoa", "bulgur"].includes(f.id)) return `${Math.round(grams)} g dry`;
  return `${Math.round(grams)} g`;
}

