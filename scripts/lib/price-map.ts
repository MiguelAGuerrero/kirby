/**
 * data/price-map.yaml: curated food id → USDA ERS Fruit and Vegetable Prices product, and the rule that turns its price
 * per pound into the food's default price (in the curated price unit) plus a provenance entry.
 */
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import type { Food, Provenance } from "../../src/data/schema";
import type { Canonical } from "../../ingest/types";
import type { RetailPrice } from "../../ingest/canonical";
import type { CuratedFood } from "./curated";

export const GRAMS_PER_LB = 453.592;
/** Groups ERS covers: every curated food in these must have a map entry. */
export const PRICE_MAP_GROUPS = ["vegetable", "fruit", "legume"] as const;

export const PriceMapEntryZ = z.union([
  z.object({ unmapped: z.string().min(3) }).strict(),
  z.object({ ers: z.string().includes("|"), match: z.literal("same"), note: z.string().min(3).optional() }).strict(),
  z.object({ ers: z.string().includes("|"), match: z.literal("similar"), note: z.string().min(3) }).strict(),
]);
export type PriceMapEntry = z.infer<typeof PriceMapEntryZ>;
const PriceMapZ = z.object({ foods: z.record(z.string(), PriceMapEntryZ) });

export function parsePriceMap(text: string): Record<string, PriceMapEntry> {
  const res = PriceMapZ.safeParse(parseYaml(text));
  if (!res.success) throw new Error("data/price-map.yaml is invalid:\n" + res.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n"));
  return res.data.foods;
}

/** Every problem with the map (empty = OK). The build fails on any. */
export function checkPriceMap(curated: CuratedFood[], map: Record<string, PriceMapEntry>, prices: Map<string, Canonical<RetailPrice>>): string[] {
  const errors: string[] = [];
  const ids = new Set(curated.map((c) => c.id));
  for (const c of curated)
    if ((PRICE_MAP_GROUPS as readonly string[]).includes(c.group) && !map[c.id]) errors.push(`${c.id}: missing from data/price-map.yaml (add ers: or unmapped: <reason>)`);
  for (const [id, e] of Object.entries(map)) {
    if (!ids.has(id)) errors.push(`${id}: not a curated food`);
    if ("unmapped" in e) continue;
    const p = prices.get(e.ers)?.record;
    if (!p) errors.push(`${id}: unknown ERS product "${e.ers}"`);
    else if (p.unit !== "lb") errors.push(`${id}: ERS "${e.ers}" is priced ${p.unitPrinted}; only per-pound products convert by weight`);
  }
  return errors;
}

export interface PriceResult {
  quote: NonNullable<Food["defaultPrice"]>;
  provenance: Provenance;
  /** The curated estimate it replaces, for the build log. */
  estimate: number;
}

/** The ERS-based default price for one curated food, or undefined when unmapped or not listed. */
export function priceFor(c: CuratedFood, e: PriceMapEntry | undefined, prices: Map<string, Canonical<RetailPrice>>): PriceResult | undefined {
  if (!e || "unmapped" in e) return undefined;
  const p = prices.get(e.ers);
  if (!p) throw new Error(`${c.id}: unknown ERS product "${e.ers}"`);
  const unit = c.units.find((u) => u[0] === c.price[1]);
  if (!unit) throw new Error(`${c.id}: price unit "${c.price[1]}" is not one of its units`);
  const amount = Math.max(0.01, Math.round(((p.record.price * unit[1]) / GRAMS_PER_LB) * 100) / 100);
  return {
    estimate: c.price[0],
    quote: { amount, unitLabel: c.price[1], source: "ers", observedDate: String(p.record.dataYear), region: "US national" },
    provenance: {
      ...p.provenance,
      locator: `default price: ${p.provenance.locator}, $${p.record.price.toFixed(4)} per pound × ${unit[1]} g per ${c.price[1]} ÷ ${GRAMS_PER_LB} g/lb; data/price-map.yaml ${c.id}: match ${e.match}${e.note ? `: ${e.note}` : ""}`,
      status: e.match === "same" ? "derived" : "estimate",
    },
  };
}
