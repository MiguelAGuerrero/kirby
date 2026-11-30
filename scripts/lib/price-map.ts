/**
 * data/price-map.yaml: curated food id → the published average price behind its default price, and the rules that turn
 * that price into the food's price unit plus a provenance entry.
 *
 *   bls   BLS Average Price Data, US city average, latest month. Used as published.
 *   ams   USDA AMS weekly grocery feature reports: the national advertised price, store-weighted over the last 8 weeks.
 *   estimate  no published price: the curated estimate, moved by its BLS CPI-U category index since ESTIMATE_CPI_BASE.
 *   ers   USDA ERS Fruit and Vegetable Prices (2023 average per pound), brought to current dollars with a BLS CPI-U
 *         category index: price × index in the latest month ÷ the index's annual average for the ERS data year.
 */
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import type { Food, Provenance } from "../../src/data/schema";
import { weakestStatus, type Canonical } from "../../ingest/types";
import type { AmsRetailPrice, BlsAveragePrice, CpiSeries, RetailPrice } from "../../ingest/canonical";
import type { CuratedFood } from "./curated";

export const GRAMS_PER_LB = 453.592;
/** When the curated estimates in data/foods.curated.yaml were made. */
export const ESTIMATE_OBSERVED = "2026-11";
/** The CPI month the estimates are indexed from: the newest one published when they were made (November's came out in December). */
export const ESTIMATE_CPI_BASE = "2026-10";

const note = z.string().min(3);
const ErsShape = { ers: z.string().includes("|"), cpi: z.string().regex(/^[A-Z0-9]+$/) };
const ErsEntryZ = z.union([
  z.object({ ...ErsShape, match: z.literal("same"), note: note.optional() }).strict(),
  z.object({ ...ErsShape, match: z.literal("similar"), note }).strict(),
]);
const cpiCode = z.string().regex(/^[A-Z0-9]+$/);
const BlsShape = { bls: z.string().regex(/^[A-Z0-9]+$/), unit: z.string().min(1).optional(), fallback: ErsEntryZ.optional(), cpi: cpiCode.optional() };
const BlsEntryZ = z.union([
  z.object({ ...BlsShape, match: z.literal("same"), note: note.optional() }).strict(),
  z.object({ ...BlsShape, match: z.literal("similar"), note }).strict(),
]);
const AmsShape = { ams: z.string().regex(/^[a-z]+\|[^|]+\|[^|]*$/), unit: z.string().min(1).optional(), cpi: cpiCode.optional() };
const AmsEntryZ = z.union([
  z.object({ ...AmsShape, match: z.literal("same"), note: note.optional() }).strict(),
  z.object({ ...AmsShape, match: z.literal("similar"), note }).strict(),
]);
export const PriceMapEntryZ = z.union([z.object({ unmapped: note, cpi: cpiCode }).strict(), BlsEntryZ, AmsEntryZ, ErsEntryZ]);
export type AmsEntry = z.infer<typeof AmsEntryZ>;
/** A food mapped to an AMS item with fewer weekly reports than this keeps its curated estimate. */
export const AMS_MIN_WEEKS = 4;
export type ErsEntry = z.infer<typeof ErsEntryZ>;
export type BlsEntry = z.infer<typeof BlsEntryZ>;
export type PriceMapEntry = z.infer<typeof PriceMapEntryZ>;
const PriceMapZ = z.object({ foods: z.record(z.string(), PriceMapEntryZ) });

export function parsePriceMap(text: string): Record<string, PriceMapEntry> {
  const res = PriceMapZ.safeParse(parseYaml(text));
  if (!res.success) throw new Error("data/price-map.yaml is invalid:\n" + res.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n"));
  return res.data.foods;
}

/** The canonical price records the map points into. */
export interface PriceSources {
  /** data/canonical/prices.json, by "Item|Form". */
  ers: Map<string, Canonical<RetailPrice>>;
  /** data/canonical/bls-prices.json, by BLS item code. */
  bls: Map<string, Canonical<BlsAveragePrice>>;
  /** data/canonical/ams-retail.json, by "report|item|pack". */
  ams: Map<string, Canonical<AmsRetailPrice>>;
  /** data/canonical/cpi.json, by CPI item code. */
  cpi: Map<string, Canonical<CpiSeries>>;
}

function checkErs(id: string, e: ErsEntry, src: PriceSources, errors: string[]) {
  const p = src.ers.get(e.ers)?.record;
  if (!p) errors.push(`${id}: unknown ERS product "${e.ers}"`);
  else if (p.unit !== "lb") errors.push(`${id}: ERS "${e.ers}" is priced ${p.unitPrinted}; only per-pound products convert by weight`);
  const c = src.cpi.get(e.cpi)?.record;
  if (!c) errors.push(`${id}: unknown CPI series "${e.cpi}"`);
  else if (p && c.annual[String(p.dataYear)] === undefined) errors.push(`${id}: CPI series ${e.cpi} has no ${p.dataYear} annual average to adjust from`);
}

/** The CPI series that indexes a food's curated estimate when no published price is used (absent: an ERS fallback covers it). */
export function estimateCpi(e: PriceMapEntry | undefined): string | undefined {
  return e && !("ers" in e) ? e.cpi : undefined;
}

/** Every problem with the map (empty = OK). The build fails on any. */
export function checkPriceMap(curated: CuratedFood[], map: Record<string, PriceMapEntry>, src: PriceSources): string[] {
  const errors: string[] = [];
  const byId = new Map(curated.map((c) => [c.id, c]));
  for (const c of curated) if (!map[c.id]) errors.push(`${c.id}: missing from data/price-map.yaml (add bls:, ers: or unmapped: <reason>)`);
  for (const [id, e] of Object.entries(map)) {
    const c = byId.get(id);
    if (!c) {
      errors.push(`${id}: not a curated food`);
      continue;
    }
    if ("ers" in e) {
      checkErs(id, e, src, errors);
      continue;
    }
    const idx = estimateCpi(e);
    if (idx) {
      const s = src.cpi.get(idx)?.record;
      if (!s) errors.push(`${id}: unknown CPI series "${idx}"`);
      else if (s.monthly[ESTIMATE_CPI_BASE] === undefined) errors.push(`${id}: CPI series ${idx} has no ${ESTIMATE_CPI_BASE} index to move the estimate from`);
    } else if (!("bls" in e && e.fallback)) errors.push(`${id}: add cpi: <series> so its estimate follows inflation when no published price is used`);
    if ("unmapped" in e) continue;
    if ("ams" in e) {
      const a = src.ams.get(e.ams)?.record;
      if (!a) errors.push(`${id}: unknown AMS retail item "${e.ams}"`);
      else if (a.per === "pack" && !e.unit) errors.push(`${id}: AMS "${e.ams}" is priced per pack; add unit: "<purchase unit equal to that pack>"`);
      else if (a.per === "lb" && e.unit) errors.push(`${id}: AMS "${e.ams}" is priced per pound; remove unit:`);
      if (e.unit && !c.units.some((u) => u[0] === e.unit)) errors.push(`${id}: unit "${e.unit}" is not one of its purchase units`);
      continue;
    }
    const b = src.bls.get(e.bls)?.record;
    if (!b) errors.push(`${id}: unknown BLS item "${e.bls}"`);
    else if (b.grams === undefined && !e.unit) errors.push(`${id}: BLS ${e.bls} is priced per ${b.per}, not by weight; add unit: "<purchase unit equal to that quantity>"`);
    else if (b.grams !== undefined && e.unit) errors.push(`${id}: BLS ${e.bls} is priced by weight (per ${b.per}); remove unit:`);
    if (e.unit && !c.units.some((u) => u[0] === e.unit)) errors.push(`${id}: unit "${e.unit}" is not one of its purchase units`);
    if (e.fallback) checkErs(id, e.fallback, src, errors);
  }
  return errors;
}

export interface PriceResult {
  quote: NonNullable<Food["defaultPrice"]>;
  provenance: Provenance;
  /** The curated estimate it replaces, for the build log. */
  estimate: number;
  /** Set when the first-choice source could not be used (stale BLS item) and the fallback was. */
  warning?: string;
}

const cents = (x: number) => Math.max(0.01, Math.round(x * 100) / 100);
const matchText = (id: string, e: { match: string; note?: string }) => `data/price-map.yaml ${id}: match ${e.match}${e.note ? `: ${e.note}` : ""}`;

function priceUnit(c: CuratedFood): [string, number] {
  const unit = c.units.find((u) => u[0] === c.price[1]);
  if (!unit) throw new Error(`${c.id}: price unit "${c.price[1]}" is not one of its units`);
  return [unit[0], unit[1]];
}

function ersPrice(c: CuratedFood, e: ErsEntry, src: PriceSources): PriceResult {
  const p = src.ers.get(e.ers);
  const cpi = src.cpi.get(e.cpi);
  if (!p) throw new Error(`${c.id}: unknown ERS product "${e.ers}"`);
  if (!cpi) throw new Error(`${c.id}: unknown CPI series "${e.cpi}"`);
  const year = String(p.record.dataYear);
  const base = cpi.record.annual[year];
  if (base === undefined) throw new Error(`${c.id}: CPI series ${e.cpi} has no ${year} annual average`);
  const [label, grams] = priceUnit(c);
  const factor = cpi.record.value / base;
  return {
    estimate: c.price[0],
    quote: { amount: cents(((p.record.price * grams) / GRAMS_PER_LB) * factor), unitLabel: label, source: "ers", observedDate: cpi.record.period, adjustedFrom: year, region: "US national" },
    provenance: {
      ...p.provenance,
      locator:
        `default price: ${p.provenance.locator}, $${p.record.price.toFixed(4)} per pound × ${grams} g per ${label} ÷ ${GRAMS_PER_LB} g/lb` +
        ` × ${factor.toFixed(4)} (BLS CPI-U ${cpi.record.seriesId} "${cpi.record.itemName}": ${cpi.record.value} in ${cpi.record.period} ÷ ${base} average ${year}, retrieved ${cpi.provenance.retrievedAt}); ${matchText(c.id, e)}`,
      status: weakestStatus([p.provenance.status, cpi.provenance.status, e.match === "same" ? "derived" : "estimate"]),
    },
  };
}

function blsPrice(c: CuratedFood, e: BlsEntry, b: Canonical<BlsAveragePrice>): PriceResult {
  const [label, grams] = priceUnit(c);
  // Grams of the quantity BLS prices: printed for weights, else the purchase unit the map names as equal to it.
  const perGrams = b.record.grams ?? c.units.find((u) => u[0] === e.unit)?.[1];
  if (!perGrams) throw new Error(`${c.id}: BLS ${e.bls} is priced per ${b.record.per}; data/price-map.yaml needs a valid unit:`);
  const basis = b.record.grams !== undefined ? `${b.record.grams} g per ${b.record.per}` : `${perGrams} g per ${e.unit} (= ${b.record.per})`;
  return {
    estimate: c.price[0],
    quote: { amount: cents((b.record.price * grams) / perGrams), unitLabel: label, source: "bls", observedDate: b.record.period, region: "US national" },
    provenance: {
      ...b.provenance,
      locator: `default price: ${b.provenance.locator}, $${b.record.price} × ${grams} g per ${label} ÷ ${basis}; ${matchText(c.id, e)}`,
      status: weakestStatus([b.provenance.status, e.match === "same" ? "derived" : "estimate"]),
    },
  };
}

function amsPrice(c: CuratedFood, e: AmsEntry, a: Canonical<AmsRetailPrice>): PriceResult {
  const [label, grams] = priceUnit(c);
  const perGrams = a.record.grams ?? c.units.find((u) => u[0] === e.unit)?.[1];
  if (!perGrams) throw new Error(`${c.id}: AMS "${e.ams}" is priced per pack; data/price-map.yaml needs a valid unit:`);
  const basis = a.record.grams !== undefined ? `${a.record.grams} g/lb` : `${perGrams} g per ${e.unit} (= ${a.record.pack})`;
  return {
    estimate: c.price[0],
    quote: { amount: cents((a.record.price * grams) / perGrams), unitLabel: label, source: "ams", observedDate: a.record.period, region: "US national" },
    provenance: {
      ...a.provenance,
      locator: `default price: ${a.provenance.locator}, $${a.record.price} × ${grams} g per ${label} ÷ ${basis}; ${matchText(c.id, e)}`,
      status: weakestStatus([a.provenance.status, e.match === "same" ? "derived" : "estimate"]),
    },
  };
}

/**
 * The default for a food with no usable published price: its curated estimate × (category index in the latest month ÷
 * the index in ESTIMATE_CPI_BASE). Until a later month is published the estimate is returned as curated.
 */
export function estimateFor(c: CuratedFood, e: PriceMapEntry | undefined, src: PriceSources): { quote: NonNullable<Food["defaultPrice"]>; locator: string } {
  const [amount, label] = c.price;
  const plain = { quote: { amount, unitLabel: label, source: "estimate", observedDate: ESTIMATE_OBSERVED, region: "US national" }, locator: `curated US national price estimate, ${ESTIMATE_OBSERVED}, per ${label}` };
  const code = estimateCpi(e);
  const cpi = code ? src.cpi.get(code) : undefined;
  const base = cpi?.record.monthly[ESTIMATE_CPI_BASE];
  if (!cpi || base === undefined || cpi.record.period <= ESTIMATE_CPI_BASE) return plain;
  const factor = cpi.record.value / base;
  return {
    quote: { ...plain.quote, amount: cents(amount * factor), observedDate: cpi.record.period, adjustedFrom: ESTIMATE_OBSERVED },
    locator: `${plain.locator}, $${amount.toFixed(2)} × ${factor.toFixed(4)} (BLS CPI-U ${cpi.record.seriesId} "${cpi.record.itemName}": ${cpi.record.value} in ${cpi.record.period} ÷ ${base} in ${ESTIMATE_CPI_BASE}, retrieved ${cpi.provenance.retrievedAt})`,
  };
}

/** The published-price default for one curated food, or undefined when it keeps the curated estimate. */
export function priceFor(c: CuratedFood, e: PriceMapEntry | undefined, src: PriceSources): PriceResult | undefined {
  if (!e || "unmapped" in e) return undefined;
  if ("ers" in e) return ersPrice(c, e, src);
  if ("ams" in e) {
    const a = src.ams.get(e.ams);
    if (!a) throw new Error(`${c.id}: unknown AMS retail item "${e.ams}"`);
    return a.record.weeks >= AMS_MIN_WEEKS ? amsPrice(c, e, a) : undefined;
  }
  const b = src.bls.get(e.bls);
  if (!b) throw new Error(`${c.id}: unknown BLS item "${e.bls}"`);
  if (!b.record.stale) return blsPrice(c, e, b);
  const why = `${c.id}: BLS ${e.bls} (${b.record.itemName}) was last published for ${b.record.period}`;
  return e.fallback ? { ...ersPrice(c, e.fallback, src), warning: `${why}; using ERS × CPI instead` } : undefined;
}

/** Foods mapped to a BLS item with no recent value and no fallback, or to a thinly advertised AMS item: they keep the curated estimate. */
export function staleWithoutFallback(curated: CuratedFood[], map: Record<string, PriceMapEntry>, src: PriceSources): string[] {
  return curated.flatMap((c) => {
    const e = map[c.id];
    if (e && "ams" in e) {
      const a = src.ams.get(e.ams)?.record;
      return a && a.weeks < AMS_MIN_WEEKS ? [`${c.id}: AMS "${e.ams}" was advertised in only ${a.weeks} of the last weekly reports; keeping the curated estimate`] : [];
    }
    if (!e || !("bls" in e) || e.fallback) return [];
    const b = src.bls.get(e.bls)?.record;
    return b?.stale ? [`${c.id}: BLS ${e.bls} (${b.itemName}) was last published for ${b.period}; keeping the curated estimate`] : [];
  });
}

export interface PriceHistoryRow {
  foodId: string;
  /** "YYYY-MM" (or "YYYY") the price describes. */
  observed: string;
  amount: number;
  unit: string;
  source: string;
}

/**
 * data/canonical/price-history.json: every default price Kirby has shipped, one row per food, month and source.
 * A rebuild replaces rows it recomputes and keeps the rest, so each refresh adds a month. For BLS-priced foods the
 * months still in the snapshot (up to 13) are filled in from the published series.
 */
export function mergePriceHistory(prev: PriceHistoryRow[], curated: CuratedFood[], map: Record<string, PriceMapEntry>, src: PriceSources, defaults: Map<string, NonNullable<Food["defaultPrice"]>>): PriceHistoryRow[] {
  const rows = new Map(prev.map((r) => [`${r.foodId}|${r.observed}|${r.source}`, r]));
  const put = (r: PriceHistoryRow) => rows.set(`${r.foodId}|${r.observed}|${r.source}`, r);
  for (const c of curated) {
    const q = defaults.get(c.id);
    if (!q) continue;
    const e = map[c.id];
    if (q.source === "bls" && e && "bls" in e) {
      const b = src.bls.get(e.bls)!;
      for (const h of b.record.history) put({ foodId: c.id, observed: h.period, amount: blsPrice(c, e, { ...b, record: { ...b.record, price: h.price } }).quote.amount, unit: q.unitLabel, source: "bls" });
    }
    put({ foodId: c.id, observed: q.observedDate, amount: q.amount, unit: q.unitLabel, source: q.source });
  }
  return [...rows.values()].sort((a, b) => a.foodId.localeCompare(b.foodId) || a.observed.localeCompare(b.observed) || a.source.localeCompare(b.source));
}
