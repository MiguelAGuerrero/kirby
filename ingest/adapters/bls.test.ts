import { describe, expect, it } from "vitest";
import { BlsAveragePriceZ, CpiSeriesZ } from "../canonical";
import { blsUserAgent, monthsBetween, observationsBySeries, parseBlsTsv } from "../lib/bls";
import { runAdapter } from "../lib/run";
import type { RawFile } from "../types";
import { BLS_AP_DIR, blsAveragePricesAdapter, quantityOf } from "./bls-average-prices";
import { BLS_CPI_DIR, blsCpiAdapter } from "./bls-cpi";

const file = (path: string, text: string): RawFile => ({ path, data: Buffer.from(text) });
const source = JSON.stringify({ page: "p", retrievedAt: "2026-11-30", filter: "f", files: [] });
// BLS pads cells with spaces and marks an unpublished month with "-".
const AP = [
  file(`${BLS_AP_DIR}/prices.tsv`, "series_id        \tyear\tperiod\t       value\tfootnote_codes\nAPU0000708111    \t2026\tM09\t       2.500\t\nAPU0000708111    \t2026\tM10\t       2.320\t\nAPU0000708111    \t2026\tM08\t           -\t\nAPU0000711417\t2026\tM02\t3.1\t\nAPU0000FF1101\t2025\tM12\t4.2\t\nAPU0000FF1101\t2026\tM10\t4.099\t\n"),
  file(`${BLS_AP_DIR}/items.tsv`, "item_code\titem_name\n708111\tEggs, grade A, large, per doz.\n711417\tGrapes, Thompson Seedless, per lb. (453.6 gm)\nFF1101\tChicken breast, boneless, per lb. (453.6 gm)\n"),
  file(`${BLS_AP_DIR}/source.json`, source),
];
const CPI = [
  file(`${BLS_CPI_DIR}/cpi.tsv`, "series_id\tyear\tperiod\tvalue\tfootnote_codes\nCUUR0000SEFL\t2023\tM13\t100.0\t\nCUUR0000SEFL\t2023\tM12\t101.0\t\nCUUR0000SEFL\t2026\tM10\t108.3\t\nCUUR0000SEFL\t2025\tM13\t104.0\t\nCUUR0000SEFL\t2026\tS01\t107.0\t\n"),
  file(`${BLS_CPI_DIR}/items.tsv`, "item_code\titem_name\nSEFL\tFresh vegetables\n"),
  file(`${BLS_CPI_DIR}/source.json`, source),
];

describe("BLS flat files", () => {
  it("trims padded cells and drops unpublished values and non-monthly periods", () => {
    const series = observationsBySeries(parseBlsTsv(AP[0]!.data.toString()));
    expect(series.get("APU0000708111")).toEqual([{ period: "2026-09", annual: false, value: 2.5 }, { period: "2026-10", annual: false, value: 2.32 }]);
    expect(monthsBetween("2025-12", "2026-10")).toBe(10);
  });
  it("sends a contact address only when one is configured", () => {
    expect(blsUserAgent({})).toBe("kirby-price-pipeline/0.1");
    expect(blsUserAgent({ BLS_CONTACT_EMAIL: " someone@example.org " })).toBe("kirby-price-pipeline/0.1 (someone@example.org)");
    expect(() => blsUserAgent({ BLS_CONTACT_EMAIL: "not an address" })).toThrow(/not an email/);
  });
});

describe("BLS average prices adapter", () => {
  it("reads the quantity an item is priced for", () => {
    expect(quantityOf("Bananas, per lb. (453.6 gm)")).toEqual({ per: "lb. (453.6 gm)", grams: 453.592 });
    expect(quantityOf("Yogurt, per 8 oz. (226.8 gm)")).toEqual({ per: "8 oz. (226.8 gm)", grams: 226.8 });
    expect(quantityOf("Eggs, grade A, large, per doz.")).toEqual({ per: "doz." });
    expect(quantityOf("Milk, fresh, whole, fortified, per gal. (3.8 lit)")).toEqual({ per: "gal. (3.8 lit)" });
  });
  it("emits each item's latest published month and marks items with nothing recent as stale", () => {
    const out = runAdapter(blsAveragePricesAdapter, AP);
    for (const r of out) expect(BlsAveragePriceZ.safeParse(r.record).success).toBe(true);
    const by = new Map(out.map((r) => [r.record.itemCode, r]));
    expect(by.get("708111")!.record).toMatchObject({ seriesId: "APU0000708111", price: 2.32, period: "2026-10", stale: false, per: "doz.", history: [{ period: "2026-09", price: 2.5 }, { period: "2026-10", price: 2.32 }] });
    expect(by.get("708111")!.provenance).toMatchObject({ sourceId: "bls.ap", status: "verified", retrievedAt: "2026-11-30", edition: "average-price-data-2026-10" });
    expect(by.get("FF1101")!.record).toMatchObject({ price: 4.099, grams: 453.592, stale: false });
    expect(by.get("711417")!.record).toMatchObject({ period: "2026-02", stale: true }); // 8 months behind October
  });
  it("refuses a series with no item name", () => {
    const noItems = [AP[0]!, file(`${BLS_AP_DIR}/items.tsv`, "item_code\titem_name\n"), AP[2]!];
    expect(() => runAdapter(blsAveragePricesAdapter, noItems)).toThrow(/has no row in items.tsv/);
  });
});

describe("BLS CPI adapter", () => {
  it("emits the latest month and the printed annual averages", () => {
    const out = runAdapter(blsCpiAdapter, CPI);
    expect(out).toHaveLength(1);
    expect(CpiSeriesZ.safeParse(out[0]!.record).success).toBe(true);
    expect(out[0]!.record).toEqual({ seriesId: "CUUR0000SEFL", itemCode: "SEFL", itemName: "Fresh vegetables", period: "2026-10", value: 108.3, monthly: { "2023-12": 101, "2026-10": 108.3 }, annual: { "2023": 100, "2025": 104 } });
    expect(out[0]!.provenance).toMatchObject({ sourceId: "bls.cpi", status: "verified" });
  });
});
