import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { RetailPriceZ, type AmsRetailPrice, type BlsAveragePrice, type CpiSeries } from "../ingest/canonical";
import { amsRetailAdapter } from "../ingest/adapters/ams-retail";
import { blsAveragePricesAdapter } from "../ingest/adapters/bls-average-prices";
import { blsCpiAdapter } from "../ingest/adapters/bls-cpi";
import type { Canonical } from "../ingest/types";
import { ersPricesAdapter, unitOf } from "../ingest/adapters/ers-fv-prices";
import { readRawFiles, runAdapter } from "../ingest/lib/run";
import { parseCurated } from "./lib/curated";
import { checkPriceMap, ESTIMATE_CPI_BASE, estimateFor, GRAMS_PER_LB, mergePriceHistory, parsePriceMap, priceFor, staleWithoutFallback, type PriceMapEntry, type PriceSources } from "./lib/price-map";

const root = join(__dirname, "..");
const records = runAdapter(ersPricesAdapter, readRawFiles(root, ersPricesAdapter.rawFiles));
const prices = new Map(records.map((r) => [r.record.key, r]));
const curated = parseCurated(readFileSync(join(root, "data/foods.curated.yaml"), "utf8"));
const map = parsePriceMap(readFileSync(join(root, "data/price-map.yaml"), "utf8"));

describe("USDA ERS fruit and vegetable prices adapter (SPEC §3.2)", () => {
  it("emits one valid, uniquely keyed record per product and form in the 2023 snapshot", () => {
    expect(records.length).toBe(155);
    for (const r of records) expect(RetailPriceZ.safeParse(r.record).success).toBe(true);
    expect(new Set(records.map((r) => r.record.key)).size).toBe(records.length);
    expect(prices.get("Bananas|Fresh")!.record).toMatchObject({ unit: "lb", dataYear: 2023 });
    expect(prices.get("Bananas|Fresh")!.record.price).toBeCloseTo(0.6095, 3);
    expect(prices.get("Black beans|Dried")!.provenance).toMatchObject({ sourceId: "usda.ers", status: "verified" });
  });
  it("reads units as printed and refuses unknown ones", () => {
    expect(unitOf("per pound")).toBe("lb");
    expect(unitOf("per pint (16 fluid ounces ready to drink)")).toBe("pint");
    expect(() => unitOf("per each")).toThrow(/unknown unit/);
  });
});

const byCode = <T extends { itemCode: string }>(rs: Canonical<T>[]) => new Map(rs.map((r) => [r.record.itemCode, r]));
/** The committed snapshots: these change every month, so tests on them assert structure, never amounts. */
const live: PriceSources = {
  ers: prices,
  bls: byCode(runAdapter(blsAveragePricesAdapter, readRawFiles(root, blsAveragePricesAdapter.rawFiles))),
  ams: new Map(runAdapter(amsRetailAdapter, readRawFiles(root, amsRetailAdapter.rawFiles)).map((r) => [r.record.key, r])),
  cpi: byCode(runAdapter(blsCpiAdapter, readRawFiles(root, blsCpiAdapter.rawFiles))),
};

const prov = { sourceId: "bls.ap", edition: "t", locator: "t", retrievedAt: "2026-11-30", rawChecksum: "sha256:0", status: "verified" as const };
const bls = (itemCode: string, itemName: string, price: number, o: Partial<BlsAveragePrice> = {}): Canonical<BlsAveragePrice> => ({
  record: { itemCode, seriesId: "APU0000" + itemCode, itemName, per: itemName.split("per ")[1]!, price, period: "2026-10", stale: false, history: [{ period: "2026-09", price: price - 0.1 }, { period: "2026-10", price }], ...o },
  provenance: prov,
});
const cpi = (itemCode: string, value: number, base: number, o: Partial<CpiSeries> = {}): Canonical<CpiSeries> => ({
  record: { seriesId: "CUUR0000" + itemCode, itemCode, itemName: itemCode, period: "2026-10", value, monthly: { "2026-10": value }, annual: { "2023": base }, ...o },
  provenance: { ...prov, sourceId: "bls.cpi" },
});
const ams = (key: string, price: number, o: Partial<AmsRetailPrice> = {}): Canonical<AmsRetailPrice> => {
  const [report, item, pack] = key.split("|") as [string, string, string];
  return { record: { key, report, item, pack, per: "pack", price, weeks: 8, stores: 800, period: "2026-11", latestWeek: "2026-11-27", weekly: [{ week: "2026-11-27", price, stores: 800 }], ...o }, provenance: { ...prov, sourceId: "usda.ams", status: "derived" } };
};
/** Fixed sources: the real ERS 2023 edition plus hand-made BLS and CPI records. */
const fixed: PriceSources = {
  ers: prices,
  bls: byCode([bls("708111", "Eggs, grade A, large, per doz.", 2.4), bls("FF1101", "Chicken breast, boneless, per lb. (453.6 gm)", 4, { grams: GRAMS_PER_LB }), bls("711211", "Bananas, per lb. (453.6 gm)", 0.6, { grams: GRAMS_PER_LB, stale: true, period: "2026-01" })]),
  ams: new Map([ams("dairy|Yogurt, Greek|32 oz", 5.5), ams("chicken|Thighs, Boneless/Skinless, Fresh|Regular", 3, { per: "lb", grams: GRAMS_PER_LB }), ams("beef|Liver, Fresh|", 3.2, { per: "lb", grams: GRAMS_PER_LB, weeks: 2 })].map((r) => [r.record.key, r])),
  cpi: byCode([
    cpi("SEFL01", 110, 100),
    cpi("SEFK02", 105, 100),
    cpi("SEFL04", 120, 100),
    cpi("SAF11", 300, 100), // no later month than the estimates' base: estimates stay as curated
    cpi("SS07011", 210, 100, { period: "2027-01", monthly: { "2026-10": 200, "2027-01": 210 } }), // +5% since the base
    cpi("NOBASE", 100, 100, { monthly: { "2026-09": 100 } }),
  ]),
};
const food = (id: string) => curated.find((c) => c.id === id)!;

describe("data/price-map.yaml", () => {
  it("covers every curated food and names only products, items and series the snapshots have", () => {
    expect(checkPriceMap(curated, map, live)).toEqual([]);
    expect(Object.keys(map).sort()).toEqual(curated.map((c) => c.id).sort());
  });
  it("draws only on retail consumer price series", () => {
    for (const r of live.bls.values()) expect(r.record.seriesId).toMatch(/^APU0000/); // BLS AP: average consumer prices, U.S. city average
    for (const r of live.ams.values()) expect(["dairy", "chicken", "turkey", "beef"]).toContain(r.record.report); // grocery store feature reports
    for (const r of live.ers.values()) expect(r.record.unitPrinted).toMatch(/^per (pound|pint)/); // ERS AverageRetailPrice column
  });
  it("prices every mapped food from the committed snapshots, in its own price unit", () => {
    for (const c of curated) {
      const r = priceFor(c, map[c.id], live);
      if (!r) continue;
      expect(r.quote.unitLabel).toBe(c.price[1]);
      expect(r.quote.amount).toBeGreaterThan(0);
      expect(r.quote.observedDate).toMatch(/^\d{4}-\d{2}$/);
      // A published price more than 4× or under ¼ of the curated estimate means a wrong item or unit.
      expect(r.quote.amount / c.price[0], c.id).toBeGreaterThan(0.25);
      expect(r.quote.amount / c.price[0], c.id).toBeLessThan(4);
    }
  });
  it("flags a missing food, unknown products, items and series, and unit mistakes", () => {
    const bad: Record<string, PriceMapEntry> = {
      ...map,
      bananas: { ers: "Bananas|Frozen", cpi: "SEFK02", match: "same" },
      apples: { ers: "Apples, ready to drink|Juice", cpi: "NOPE", match: "same" },
      eggs: { bls: "708111", match: "same" },
      "chicken-breast": { bls: "FF1101", unit: "lb", match: "same" },
      butter: { bls: "999999", match: "same" },
      "milk-1pct": { bls: "708111", unit: "quart", match: "same" },
      nope: { unmapped: "not a food", cpi: "SAF11" },
      almonds: { unmapped: "no series", cpi: "NOBASE" },
      walnuts: { bls: "708111", unit: "nope", match: "same" },
    };
    delete bad.carrots;
    const errors = checkPriceMap(curated, bad, fixed).join("\n");
    expect(errors).toMatch(/carrots: missing/);
    expect(errors).toMatch(/bananas: unknown ERS product/);
    expect(errors).toMatch(/apples: .*per pint/);
    expect(errors).toMatch(/apples: unknown CPI series "NOPE"/);
    expect(errors).toMatch(/eggs: BLS 708111 is priced per doz\., not by weight/);
    expect(errors).toMatch(/chicken-breast: .*remove unit/);
    expect(errors).toMatch(/butter: unknown BLS item "999999"/);
    expect(errors).toMatch(/milk-1pct: unit "quart" is not one of its purchase units/);
    expect(errors).toMatch(/nope: not a curated food/);
    expect(errors).toMatch(new RegExp(`almonds: CPI series NOBASE has no ${ESTIMATE_CPI_BASE} index`));
    expect(errors).toMatch(/walnuts: add cpi: <series>/);
  });
  it("brings an ERS price to current dollars with its CPI series, with provenance by match quality", () => {
    const potatoes = food("potatoes"); // priced per 5-lb bag
    const r = priceFor(potatoes, { ers: "Potatoes|Fresh", cpi: "SEFL01", match: "same" }, fixed)!;
    const grams = potatoes.units.find((u) => u[0] === potatoes.price[1])![1];
    expect(r.quote).toMatchObject({ source: "ers", observedDate: "2026-10", adjustedFrom: "2023", unitLabel: "5-lb bag" });
    expect(r.quote.amount).toBeCloseTo(((prices.get("Potatoes|Fresh")!.record.price * grams) / GRAMS_PER_LB) * 1.1, 2);
    expect(r.provenance).toMatchObject({ sourceId: "usda.ers", status: "derived" });
    expect(r.provenance.locator).toMatch(/× 1\.1000 \(BLS CPI-U CUUR0000SEFL01/);
    const similar = priceFor(food("spinach-fresh"), { ers: "Spinach, eaten raw|Fresh", cpi: "SEFL04", match: "similar", note: "bunches and bags" }, fixed)!;
    expect(similar.provenance.status).toBe("estimate");
    expect(priceFor(food("garlic"), { unmapped: "ERS has no garlic", cpi: "SEFL04" }, fixed)).toBeUndefined();
    expect(priceFor(food("eggs"), undefined, fixed)).toBeUndefined();
  });
  it("uses a BLS average price as published, converting by weight or by the named unit", () => {
    const eggs = priceFor(food("eggs"), { bls: "708111", unit: "dozen large", match: "same" }, fixed)!;
    expect(eggs.quote).toEqual({ amount: 2.4, unitLabel: "dozen large", source: "bls", observedDate: "2026-10", region: "US national" });
    expect(eggs.provenance).toMatchObject({ sourceId: "bls.ap", status: "derived" });
    const chicken = priceFor(food("chicken-breast"), { bls: "FF1101", match: "similar", note: "test" }, fixed)!;
    expect(chicken.quote.amount).toBeCloseTo((4 * 453.6) / GRAMS_PER_LB, 2);
    expect(chicken.provenance.status).toBe("estimate");
  });
  it("uses an AMS advertised price per pound or per named pack, and skips thinly advertised items", () => {
    const thigh = priceFor(food("chicken-thigh"), { ams: "chicken|Thighs, Boneless/Skinless, Fresh|Regular", match: "same" }, fixed)!;
    expect(thigh.quote).toMatchObject({ source: "ams", observedDate: "2026-11", unitLabel: "lb" });
    expect(thigh.quote.amount).toBeCloseTo((3 * 453.6) / GRAMS_PER_LB, 2);
    expect(thigh.provenance).toMatchObject({ sourceId: "usda.ams", status: "derived" });
    const yogurt: PriceMapEntry = { ams: "dairy|Yogurt, Greek|32 oz", unit: "32-oz tub", match: "similar", note: "all fat levels" };
    expect(priceFor(food("greek-yogurt-nonfat"), yogurt, fixed)!.quote.amount).toBe(5.5);
    expect(priceFor(food("greek-yogurt-nonfat"), yogurt, fixed)!.provenance.status).toBe("estimate");
    const liver: PriceMapEntry = { ams: "beef|Liver, Fresh|", match: "same" };
    expect(priceFor(food("beef-liver"), liver, fixed)).toBeUndefined();
    expect(staleWithoutFallback(curated, { "beef-liver": liver }, fixed)).toEqual([expect.stringMatching(/^beef-liver: AMS .* only 2 of the last weekly reports/)]);
    const errors = checkPriceMap(curated, { ...map, "greek-yogurt-nonfat": { ams: "dairy|Yogurt, Greek|32 oz", match: "same" }, "chicken-thigh": { ams: "chicken|Nope|Regular", match: "same" } }, fixed).join("\n");
    expect(errors).toMatch(/greek-yogurt-nonfat: AMS .* priced per pack; add unit/);
    expect(errors).toMatch(/chicken-thigh: unknown AMS retail item/);
  });
  it("falls back to ERS × CPI when the BLS item is stale, or to the estimate when there is no fallback", () => {
    const withFallback: PriceMapEntry = { bls: "711211", match: "same", fallback: { ers: "Bananas|Fresh", cpi: "SEFK02", match: "same" } };
    const r = priceFor(food("bananas"), withFallback, fixed)!;
    expect(r.quote).toMatchObject({ source: "ers", adjustedFrom: "2023" });
    expect(r.warning).toMatch(/BLS 711211 .* last published for 2026-01; using ERS × CPI/);
    const none: PriceMapEntry = { bls: "711211", match: "same" };
    expect(priceFor(food("bananas"), none, fixed)).toBeUndefined();
    expect(staleWithoutFallback(curated, { bananas: none }, fixed)).toEqual([expect.stringMatching(/^bananas: BLS 711211 .* keeping the curated estimate$/)]);
    expect(staleWithoutFallback(curated, { bananas: withFallback }, fixed)).toEqual([]);
  });
  it("indexes a curated estimate to its CPI category once a later month is published", () => {
    const tuna = food("tuna-light-canned"); // curated $1.29 per 5-oz can
    const moved = estimateFor(tuna, { unmapped: "no series", cpi: "SS07011" }, fixed);
    expect(moved.quote).toEqual({ amount: 1.35, unitLabel: "5-oz can", source: "estimate", observedDate: "2027-01", adjustedFrom: "2026-11", region: "US national" });
    expect(moved.locator).toMatch(/\$1\.29 × 1\.0500 \(BLS CPI-U CUUR0000SS07011.*210 in 2027-01 ÷ 200 in 2026-10/);
    // No month after the base yet: the estimate as curated, dated when it was made.
    const still = estimateFor(food("almonds"), { unmapped: "no series", cpi: "SAF11" }, fixed);
    expect(still.quote).toEqual({ amount: 6.99, unitLabel: "16-oz bag", source: "estimate", observedDate: "2026-11", region: "US national" });
    // A food whose published price is unusable falls back to its indexed estimate, not the raw one.
    const liver: PriceMapEntry = { ams: "beef|Liver, Fresh|", match: "same", cpi: "SS07011" };
    expect(priceFor(food("beef-liver"), liver, fixed)).toBeUndefined();
    expect(estimateFor(food("beef-liver"), liver, fixed).quote).toMatchObject({ amount: 4.19, adjustedFrom: "2026-11" });
  });
  it("gives every food a published price, an ERS fallback, or a CPI series for its estimate", () => {
    for (const c of curated) {
      const e = map[c.id]!;
      const covered = "ers" in e || ("bls" in e && e.fallback !== undefined) || ("cpi" in e && e.cpi !== undefined);
      expect(covered, c.id).toBe(true);
    }
  });
  it("keeps earlier months in the price history and fills BLS months from the series", () => {
    const entries: Record<string, PriceMapEntry> = { eggs: { bls: "708111", unit: "dozen large", match: "same" } };
    const prev = [
      { foodId: "eggs", observed: "2026-08", amount: 3, unit: "dozen large", source: "bls" },
      { foodId: "eggs", observed: "2026-10", amount: 9, unit: "dozen large", source: "bls" },
    ];
    const defaults = new Map([["eggs", priceFor(food("eggs"), entries.eggs, fixed)!.quote], ["garlic", { amount: 0.59, unitLabel: "head", source: "estimate", observedDate: "2026-11" }]]);
    const rows = mergePriceHistory(prev, curated, entries, fixed, defaults);
    expect(rows.filter((r) => r.foodId === "eggs").map((r) => [r.observed, r.amount])).toEqual([["2026-08", 3], ["2026-09", 2.3], ["2026-10", 2.4]]);
    expect(rows.find((r) => r.foodId === "garlic")).toEqual({ foodId: "garlic", observed: "2026-11", amount: 0.59, unit: "head", source: "estimate" });
    expect(mergePriceHistory(rows, curated, entries, fixed, defaults)).toEqual(rows);
  });
});
