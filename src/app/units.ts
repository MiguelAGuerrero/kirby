/**
 * Kitchen units for setting amounts (SPEC §5.19): "2 cups cooked", "3 eggs", "4 oz cooked", "2 tbsp". Cups and ounce
 * equivalents come from the food's USDA food-pattern equivalents (`equiv`, per 100 g): 1 cup-eq of dairy, fruit,
 * vegetables or beans; 1 oz-eq of grains = ½ cup cooked or 1 cup ready-to-eat cereal; 1 oz-eq of nuts = 1 tbsp nut
 * butter (USDA Food Patterns).
 * USDA counts 2 cups of raw leafy greens or cottage cheese and ½ cup of dried fruit as one equivalent; those are
 * converted to kitchen cups (engine/kitchen.ts `cupGrams`).
 * Pieces come from the food's item purchase unit, less its peel or shell, when a serving is at least ¼ of one. A few
 * foods have their own unit (a clove of garlic, a tablespoon of chia). Grams are always offered.
 */
import type { Food } from "../data/schema";
import { cupGrams, OWN_UNIT, pieceOf, quarters } from "../engine/kitchen";

export interface KitchenUnit {
  id: string;
  one: string;
  many: string;
  /** Edible grams in one unit. */
  grams: number;
  /** Steps the picker moves in, in units. */
  step: number;
}

const G_PER_OZ = 28.35;
const G_PER_TBSP_OIL = 13.5;
const SIZE_WORDS = /^(small|medium|large|extra[- ]large|jumbo|each|item)$/i;
const COOKED_GRAIN = /oats|rice|pasta|quinoa|bulgur|barley|couscous|noodle|grits|cornmeal|farro|millet/;
const NUT_BUTTER = /butter|tahini/;

function pieceName(f: Food, label: string): { one: string; many: string } {
  if (!SIZE_WORDS.test(label)) return { one: label, many: /(ch|sh|x|s)$/.test(label) || /(tomato|potato)$/.test(label) ? `${label}es` : `${label}s` };
  const base = f.name.split(",")[0]!.toLowerCase();
  const one = base.replace(/(ies)$/, "y").replace(/(es)$/, (m) => (/(ch|sh|x|o)es$/.test(base) ? "" : m === "es" ? "e" : m)).replace(/s$/, "");
  return { one, many: /s$/.test(base) ? base : `${base}s` };
}

/** The units a food can be measured in, the most natural first; grams last. */
export function kitchenUnits(f: Food): KitchenUnit[] {
  const e = f.equiv;
  const out: KitchenUnit[] = [];
  const cooked = /-dry$/.test(f.id) ? " cooked" : "";
  const own = OWN_UNIT[f.id];
  if (own) out.push({ ...own });
  if (f.group === "fat-oil") out.push({ id: "tbsp", one: "tbsp", many: "tbsp", grams: G_PER_TBSP_OIL, step: 0.5 });
  const item = pieceOf(f);
  // Quarter pieces when a serving is under half of one (¼ onion, ¼ avocado).
  if (item) out.push({ id: "piece", ...pieceName(f, item.label), grams: item.grams, step: f.caps.minServingG < item.grams / 2 ? 0.25 : 0.5 });
  const meatOz = (e.meat_poultry ?? 0) + (e.seafood ?? 0);
  if (meatOz > 0) out.push({ id: "oz-cooked", one: "oz cooked", many: "oz cooked", grams: 100 / meatOz, step: 0.5 });
  if ((e.dairy ?? 0) > 0 && /cheddar|mozzarella|cheese/.test(f.id) && !/cottage/.test(f.id)) out.push({ id: "oz", one: "oz", many: "oz", grams: G_PER_OZ, step: 0.5 });
  else {
    const cup = cupGrams(f);
    if (cup !== null) out.push({ id: "cup", one: `cup${cooked}`, many: `cups${cooked}`, grams: cup, step: 0.25 });
  }
  const grain = (e.grain_whole ?? 0) + (e.grain_refined ?? 0);
  if (grain > 0 && COOKED_GRAIN.test(f.id)) out.push({ id: "cup", one: "cup cooked", many: "cups cooked", grams: 200 / grain, step: 0.25 });
  // Ready-to-eat cereal: 1 cup = 1 oz-eq.
  if (grain > 0 && /cereal/.test(f.id)) out.push({ id: "cup", one: "cup", many: "cups", grams: 100 / grain, step: 0.25 });
  if ((e.nuts_seeds ?? 0) > 0) {
    if (NUT_BUTTER.test(f.id)) out.push({ id: "tbsp", one: "tbsp", many: "tbsp", grams: 100 / e.nuts_seeds!, step: 0.5 });
    else out.push({ id: "oz", one: "oz", many: "oz", grams: G_PER_OZ, step: 0.5 });
  }
  if ((e.soy ?? 0) > 0) out.push({ id: "oz", one: "oz", many: "oz", grams: G_PER_OZ, step: 1 });
  const seen = new Set<string>();
  const unique = out.filter((u) => (seen.has(u.id) ? false : (seen.add(u.id), true)));
  unique.push({ id: "g", one: "g", many: "g", grams: 1, step: f.caps.minServingG >= 50 ? 10 : 5 });
  return unique;
}

/** How many units, rounded to the unit's step: "1¾", "2½", "120". */
export function unitCount(grams: number, u: KitchenUnit): number {
  return Math.round(grams / u.grams / u.step) * u.step;
}

export function unitText(grams: number, u: KitchenUnit): string {
  const v = unitCount(grams, u);
  if (u.id === "g") return `${Math.round(grams)} g`;
  // A little of something is never "0 tbsp": anything above zero shows at least one step.
  if (v <= 0) return grams > 0 ? `${quarters(u.step)} ${u.one}` : `0 ${u.one}`;
  return `${quarters(v)} ${v > 1 ? u.many : u.one}`;
}

/** One step up or down from the current amount, never below one step. Returns grams. */
export function stepGrams(grams: number, u: KitchenUnit, dir: 1 | -1): number {
  const v = Math.max(u.step, unitCount(grams, u) + dir * u.step);
  return u.id === "g" ? v : Math.round(v * u.grams * 10) / 10;
}
