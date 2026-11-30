import { describe, expect, it } from "vitest";
import { AmsRetailPriceZ } from "../canonical";
import { runAdapter } from "../lib/run";
import type { RawFile } from "../types";
import { AMS_DIR, amsRetailAdapter, assertRetail, marsAuth, toAmsRow } from "./ams-retail";

const file = (path: string, text: string): RawFile => ({ path, data: Buffer.from(text) });
const FILES = [
  file(`${AMS_DIR}/rows.tsv`, "report\tweek_end\titem\tpack\tunit\tstores\tprice\ndairy\t2026-11-20\tYogurt, Greek\t32 oz\tpack\t100\t5\ndairy\t2026-11-27\tYogurt, Greek\t32 oz\tpack\t300\t6\ndairy\t2026-11-27\tYogurt, Greek\t32 oz\tpack\t100\t4\nbeef\t2026-11-27\tLiver, Fresh\t\tlb\t52\t2.99\n"),
  file(`${AMS_DIR}/source.json`, JSON.stringify({ page: "p", retrievedAt: "2026-11-30", filter: "f", files: [] })),
];

describe("USDA AMS retail feature adapter", () => {
  it("keeps national conventional rows and reads dairy and meat layouts", () => {
    const dairy = { region: "National", commodity: "Yogurt", type: "Greek", package: "32 oz", organic: "No", store_count: 2302, wtd_avg_price: 5.41, report_end_date: "11/27/2026" };
    expect(toAmsRow("dairy", dairy)).toEqual({ report: "dairy", week_end: "2026-11-27", item: "Yogurt, Greek", pack: "32 oz", unit: "pack", stores: "2302", price: "5.41" });
    expect(toAmsRow("dairy", { ...dairy, type: "N/A", commodity: "Cottage Cheese" })!.item).toBe("Cottage Cheese");
    expect(toAmsRow("dairy", { ...dairy, organic: "Yes" })).toBeUndefined();
    expect(toAmsRow("dairy", { ...dairy, region: "Midwest" })).toBeUndefined();
    const meat = { region: "NATIONAL", type: "Thighs, Boneless/Skinless", condition: "Fresh", quality_grade: null, package_size: "Regular", price_unit: "Per lb", environment: "Conventional", price_avg: 3.09, store_count: 756, report_end_date: "11/27/2026" };
    expect(toAmsRow("chicken", meat)).toEqual({ report: "chicken", week_end: "2026-11-27", item: "Thighs, Boneless/Skinless, Fresh", pack: "Regular", unit: "lb", stores: "756", price: "3.09" });
    expect(toAmsRow("chicken", { ...meat, environment: "USDA Organic" })).toBeUndefined();
    expect(toAmsRow("chicken", { ...meat, price_unit: "Each" })).toBeUndefined();
    expect(toAmsRow("chicken", { ...meat, price_avg: null })).toBeUndefined();
  });
  it("averages weeks by store count", () => {
    const out = runAdapter(amsRetailAdapter, FILES);
    for (const r of out) expect(AmsRetailPriceZ.safeParse(r.record).success).toBe(true);
    const yogurt = out.find((r) => r.record.key === "dairy|Yogurt, Greek|32 oz")!;
    // week 1: 5.00 (100 stores); week 2: (300×6 + 100×4) / 400 = 5.50 (400 stores); mean = (500 + 2200) / 500
    expect(yogurt.record).toMatchObject({ per: "pack", price: 5.4, weeks: 2, stores: 500, period: "2026-11", latestWeek: "2026-11-27" });
    expect(yogurt.provenance).toMatchObject({ sourceId: "usda.ams", status: "derived", retrievedAt: "2026-11-30" });
    expect(out.find((r) => r.record.key === "beef|Liver, Fresh|")!.record).toMatchObject({ per: "lb", grams: 453.592, price: 2.99, weeks: 1 });
  });
  it("accepts only retail grocery feature reports, never wholesale ones", () => {
    const title = "Weekly Grocery Store Dairy Feature Activity";
    expect(() => assertRetail(title, { report_title: title, market_type: "Retail - Dairy" })).not.toThrow();
    expect(() => assertRetail(title, { report_title: title, market_type: null })).not.toThrow();
    expect(() => assertRetail(title, { report_title: title, market_type: "Terminal Market" })).toThrow(/not retail/);
    expect(() => assertRetail(title, { report_title: "National Dairy Products Sales Report", market_type: "Retail - Dairy" })).toThrow(/expected/);
    expect(() => assertRetail("Philadelphia Terminal Market Nuts Prices", {})).toThrow(/not a grocery store feature report/);
  });
  it("sends the API key as a basic-auth username only when one is set", () => {
    expect(marsAuth({})).toEqual({});
    expect(marsAuth({ MARS_API_KEY: "abc" })).toEqual({ Authorization: "Basic " + Buffer.from("abc:").toString("base64") });
  });
});
