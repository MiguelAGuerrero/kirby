import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { RetailPriceZ } from "../ingest/canonical";
import { ersPricesAdapter, unitOf } from "../ingest/adapters/ers-fv-prices";
import { readRawFiles, runAdapter } from "../ingest/lib/run";
import { parseCurated } from "./lib/curated";
import { checkPriceMap, GRAMS_PER_LB, parsePriceMap, priceFor } from "./lib/price-map";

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

describe("data/price-map.yaml", () => {
  it("covers every fruit, vegetable and legume food and names only per-pound ERS products", () => {
    expect(checkPriceMap(curated, map, prices)).toEqual([]);
  });
  it("flags a missing produce food, an unknown product and a per-pint product", () => {
    const bad = { ...map, bananas: { ers: "Bananas|Frozen", match: "same" as const }, apples: { ers: "Apples, ready to drink|Juice", match: "same" as const } };
    delete (bad as Record<string, unknown>).carrots;
    const errors = checkPriceMap(curated, bad, prices).join("\n");
    expect(errors).toMatch(/carrots: missing/);
    expect(errors).toMatch(/bananas: unknown ERS product/);
    expect(errors).toMatch(/apples: .*per pint/);
  });
  it("converts the price per pound to the food's price unit, with provenance by match quality", () => {
    const potatoes = curated.find((c) => c.id === "potatoes")!; // priced per 5-lb bag
    const r = priceFor(potatoes, map.potatoes, prices)!;
    const grams = potatoes.units.find((u) => u[0] === potatoes.price[1])![1];
    expect(r.quote).toMatchObject({ source: "ers", observedDate: "2023", unitLabel: "5-lb bag" });
    expect(r.quote.amount).toBeCloseTo((prices.get("Potatoes|Fresh")!.record.price * grams) / GRAMS_PER_LB, 2);
    expect(r.provenance.status).toBe("derived");
    const spinach = curated.find((c) => c.id === "spinach-fresh")!;
    expect(priceFor(spinach, map["spinach-fresh"], prices)!.provenance.status).toBe("estimate"); // match: similar
    expect(priceFor(curated.find((c) => c.id === "garlic")!, map.garlic, prices)).toBeUndefined();
    expect(priceFor(curated.find((c) => c.id === "eggs")!, undefined, prices)).toBeUndefined();
  });
});
