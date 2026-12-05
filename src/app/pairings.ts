/**
 * Pairing weights for Build a meal (SPEC §5.19; research in docs/research/pairings.md, data in data/pairings.yaml →
 * public/data/pairings.v1.json). How strongly two foods go together in the same meal, from what American adults eat
 * together at one eating occasion (NHANES/WWEIA 2015-2018), with recipe co-occurrence (Ahn et al. 2011) for cooking
 * fats and aromatics. Weights are between food categories, -1..1, with breakfast and main-meal weights where measured.
 * Kept in src/app (not src/data/schema.ts) so it isn't an input of the matrix build.
 */
import { z } from "zod";

export type MealStyle = "breakfast" | "main";

const W = z.number().min(-1).max(1);
export const PairingsFileZ = z.object({
  version: z.literal(1),
  /** Category → food ids. */
  categories: z.record(z.string(), z.array(z.string())),
  /** [a, b, weight, breakfast | null, main | null, sameRole (two alternatives for one role, not a clash)]. */
  pairs: z.array(z.tuple([z.string(), z.string(), W, W.nullable(), W.nullable(), z.boolean()])),
  /** Share of a category's meals that were breakfast or brunch. */
  breakfastShare: z.record(z.string(), z.number().min(0).max(1)),
  /** Groups of categories that fill one role on a plate (legumes, fish): one of them per meal. */
  onePerMeal: z.record(z.string(), z.array(z.string())).default({}),
});
export type PairingsFile = z.infer<typeof PairingsFileZ>;

export interface Pairings {
  /** Weight of two foods in one meal of this style: the style's weight when measured, else the overall weight; 0 when unknown. */
  weight: (a: string, b: string, style?: MealStyle) => number;
  /** Two alternatives for the same role (bread or tortillas): low together, but not a clash. */
  sameRole: (a: string, b: string) => boolean;
  /** Share of the food's meals that are breakfast, or null when unmeasured. */
  breakfastShare: (foodId: string) => number | null;
  /** The food's category (beans, poultry, bread...), or undefined when it has none (a label entry). */
  category: (foodId: string) => string | undefined;
  /** One of the two belongs in a meal, not both: the same category (pinto and black beans), alternatives for one role
   *  (chicken or beef), or one group (beans or chickpeas; tuna or salmon). */
  oneOf: (a: string, b: string) => boolean;
}

export function compilePairings(file: PairingsFile): Pairings {
  const cat = new Map<string, string>();
  for (const [c, ids] of Object.entries(file.categories)) for (const id of ids) cat.set(id, c);
  const group = new Map<string, string>();
  for (const [g, cs] of Object.entries(file.onePerMeal)) for (const c of cs) group.set(c, g);
  const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const pairs = new Map(file.pairs.map(([a, b, w, bf, main, same]) => [key(a, b), { w, bf, main, same }]));
  const get = (a: string, b: string) => { const ca = cat.get(a), cb = cat.get(b); return ca && cb ? pairs.get(key(ca, cb)) : undefined; };
  return {
    weight: (a, b, style) => { const p = get(a, b); if (!p) return 0; const ctx = style === "breakfast" ? p.bf : style === "main" ? p.main : null; return ctx ?? p.w; },
    sameRole: (a, b) => get(a, b)?.same ?? false,
    breakfastShare: (id) => { const c = cat.get(id); return c === undefined ? null : file.breakfastShare[c] ?? null; },
    category: (id) => cat.get(id),
    oneOf: (a, b) => {
      const ca = cat.get(a), cb = cat.get(b);
      if (ca === undefined || cb === undefined) return false;
      return ca === cb || (group.has(ca) && group.get(ca) === group.get(cb)) || (get(a, b)?.same ?? false);
    },
  };
}

let loading: Promise<Pairings | null> | null = null;
/** The pairing table, fetched once; null when the file is missing or invalid (Build a meal then uses dishes alone). */
export function loadPairings(base = import.meta.env?.BASE_URL ?? "/"): Promise<Pairings | null> {
  loading ??= fetch(`${base}data/pairings.v1.json`)
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => { const p = PairingsFileZ.safeParse(j); return p.success ? compilePairings(p.data) : null; })
    .catch(() => null);
  return loading;
}
