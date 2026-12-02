/**
 * Package sizes for foods that keep (SPEC §5.15). The optimizer chooses foods and amounts on each food's default
 * size; this picks, for one food's week, the mix of sizes that's cheapest once leftovers are counted: every package
 * is paid at checkout, and what's left over is credited back at κ of its price (it saves money next week, but might
 * not get used). Never more than can be eaten before it goes off, beyond one package of the smallest size.
 * Exact: sizes per food are few and counts small, so every mix is enumerated.
 */
import type { PackOption } from "./optimize";

export interface SizeChoice {
  packs: Array<{ n: number; opt: PackOption }>;
  /** Paid at checkout for the period. */
  spend: number;
  boughtGrams: number;
}

/**
 * @param needGrams grams as purchased the period needs
 * @param keepGrams most grams that can be eaten before the food goes off (need × keep weeks)
 * @param credit κ, the share of a leftover's price counted back
 */
export function chooseSizes(opts: PackOption[], needGrams: number, keepGrams: number, credit: number): SizeChoice {
  if (!opts.length) throw new Error("chooseSizes: no package options");
  const smallest = Math.min(...opts.map((o) => o.packageGrams));
  const cap = Math.max(needGrams, keepGrams) + smallest;
  let best: SizeChoice | null = null;
  let bestScore = Infinity;
  const counts = new Array<number>(opts.length).fill(0);
  const visit = (i: number, grams: number, spend: number) => {
    if (i === opts.length) {
      if (grams < needGrams - 1e-6 || grams === 0) return;
      // Leftover value at the average price paid; uncredited share counts against the choice.
      const leftover = grams > 0 ? (spend * Math.max(0, grams - needGrams)) / grams : 0;
      const score = spend - credit * leftover;
      // Ties: fewer packages, then fewer grams.
      const n = counts.reduce((a, c) => a + c, 0);
      if (score < bestScore - 1e-9 || (Math.abs(score - bestScore) <= 1e-9 && best && (n < best.packs.reduce((a, p) => a + p.n, 0) || grams < best.boughtGrams))) {
        bestScore = score;
        best = { packs: opts.map((opt, k) => ({ n: counts[k]!, opt })).filter((p) => p.n > 0), spend, boughtGrams: grams };
      }
      return;
    }
    const o = opts[i]!;
    const max = Math.ceil(needGrams / o.packageGrams) + 1;
    for (let n = 0; n <= max; n++) {
      const g = grams + n * o.packageGrams;
      if (n > 0 && g > cap + 1e-6 && g - o.packageGrams >= needGrams) break; // already covered; more is waste
      counts[i] = n;
      visit(i + 1, g, spend + n * o.packagePrice);
    }
    counts[i] = 0;
  };
  visit(0, 0, 0);
  if (!best) {
    // Nothing within the keep cap covers the need (shouldn't happen): enough of the cheapest-per-gram size.
    const o = [...opts].sort((a, b) => a.packagePrice / a.packageGrams - b.packagePrice / b.packageGrams)[0]!;
    const n = Math.max(1, Math.ceil(needGrams / o.packageGrams - 1e-9));
    return { packs: [{ n, opt: o }], spend: n * o.packagePrice, boughtGrams: n * o.packageGrams };
  }
  return best;
}
