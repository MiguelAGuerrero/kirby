import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { StorageLifeZ } from "../canonical";
import { runAdapter } from "../lib/run";
import { foodkeeperAdapter, readLocation, toDays } from "./fsis-foodkeeper";

const dir = join(__dirname, "..", "__fixtures__", "fsis-foodkeeper");
const files = [
  { path: "fixture/foodkeeper.json", data: readFileSync(join(dir, "foodkeeper.json")) },
  { path: "fixture/source.json", data: readFileSync(join(dir, "source.json")) },
];

describe("toDays", () => {
  it("converts FoodKeeper time metrics to days (week 7, month 30, year 365, hour 1/24)", () => {
    expect(toDays(3, "Days")).toBe(3);
    expect(toDays(3, "Weeks")).toBe(21);
    expect(toDays(9, "Months")).toBe(270);
    expect(toDays(2, "Years")).toBe(730);
    expect(toDays(2, "Hours")).toBeCloseTo(2 / 24, 3);
  });
});

describe("readLocation", () => {
  it("prefers the date-of-purchase (DOP_) range and notes the other field", () => {
    const r = readLocation({ ID: 392, Pantry_Metric: "Package use-by date", DOP_Pantry_Min: 2, DOP_Pantry_Max: 2, DOP_Pantry_Metric: "Months" }, "pantry");
    expect(r.range).toMatchObject({ kind: "range", minDays: 60, maxDays: 60, field: "DOP_Pantry", basis: "purchase", printed: "2 Months" });
    expect(r.notes.join(" ")).toMatch(/Pantry "Package use-by date" not used/);
  });

  it("falls back to the plain field when the DOP_ field has no day count", () => {
    const r = readLocation({ ID: 568, Refrigerate_Min: 1, Refrigerate_Max: 1, Refrigerate_Metric: "Months", DOP_Refrigerate_Metric: "Package use-by date" }, "fridge");
    expect(r.range).toMatchObject({ kind: "range", minDays: 30, field: "Refrigerate", basis: "unspecified" });
  });

  it("uses the single printed bound when one of min/max is missing", () => {
    const r = readLocation({ ID: 432, Pantry_Max: 18, Pantry_Metric: "Months" }, "pantry");
    expect(r.range).toMatchObject({ kind: "range", minDays: 540, maxDays: 540, printed: "?-18 Months" });
    expect(r.notes.join(" ")).toMatch(/min missing/);
  });

  it("maps the non-duration metrics to kinds with no day count", () => {
    expect(readLocation({ ID: 1, Freeze_Metric: "Not Recommended" }, "freezer").range).toMatchObject({ kind: "not-recommended" });
    expect(readLocation({ ID: 1, Refrigerate_Metric: "Package use-by date" }, "fridge").range).toMatchObject({ kind: "use-by" });
    expect(readLocation({ ID: 1, Pantry_Metric: "When Ripe" }, "pantry").range).toMatchObject({ kind: "when-ripe" });
    expect(readLocation({ ID: 1, Pantry_Metric: "Indefinitely" }, "pantry").range).toMatchObject({ kind: "indefinite" });
    for (const m of ["Not Recommended", "Package use-by date", "When Ripe", "Indefinitely"])
      expect(readLocation({ ID: 1, Pantry_Metric: m }, "pantry").range?.minDays).toBeUndefined();
  });

  it("rejects an unknown metric instead of guessing", () => {
    expect(() => readLocation({ ID: 1, Pantry_Metric: "Fortnights", Pantry_Min: 1, Pantry_Max: 1 }, "pantry")).toThrow(/unknown metric/);
  });
});

describe("FSIS FoodKeeper adapter", () => {
  const rows = runAdapter(foodkeeperAdapter, files);
  const byId = (id: number) => rows.find((r) => r.record.productId === id)!;

  it("emits one schema-valid record per product", () => {
    expect(rows).toHaveLength(14);
    for (const r of rows) expect(StorageLifeZ.safeParse(r.record).success).toBe(true);
  });

  it("normalizes per-location min/max days", () => {
    const chicken = byId(117).record;
    expect(chicken).toMatchObject({ name: "Chicken parts", subtitle: "breast halves, boneless", category: "Poultry / Fresh" });
    expect(chicken.fridge).toMatchObject({ kind: "range", minDays: 1, maxDays: 2, field: "DOP_Refrigerate" });
    expect(chicken.freezer).toMatchObject({ kind: "range", minDays: 270, maxDays: 270 });
    expect(chicken.pantry).toBeUndefined();
    expect(byId(21).record.fridge).toMatchObject({ minDays: 21, maxDays: 35 });
    expect(byId(21).record.freezer).toMatchObject({ kind: "not-recommended" });
    expect(byId(331).record.freezer).toMatchObject({ minDays: 300, maxDays: 540 });
  });

  it("keeps the odd metrics as kinds (milk use-by, bananas when ripe, salt indefinitely, pie hours)", () => {
    expect(byId(27).record.fridge).toMatchObject({ kind: "use-by", printed: "Package use-by date" });
    expect(byId(27).record.freezer).toMatchObject({ kind: "range", minDays: 90 });
    expect(byId(251).record.pantry).toMatchObject({ kind: "when-ripe" });
    expect(byId(251).record.fridge).toMatchObject({ minDays: 3 });
    expect(byId(468).record.pantry).toMatchObject({ kind: "indefinite" });
    expect(byId(209).record.pantry?.minDays).toBeCloseTo(2 / 24, 3);
    expect(byId(498).record.freezer).toMatchObject({ kind: "indefinite" });
  });

  it("keeps products with no storage ranges, with a note", () => {
    const r = byId(112).record;
    expect(r.pantry ?? r.fridge ?? r.freezer).toBeUndefined();
    expect(r.notes.join(" ")).toMatch(/no storage ranges/);
  });

  it("stamps derived provenance with the product id and name as locator", () => {
    const p = byId(117).provenance;
    expect(p).toMatchObject({ sourceId: "fsis.foodkeeper", edition: "v128-mirror", status: "derived", retrievedAt: "2026-11-28" });
    expect(p.locator).toMatch(/^FoodKeeper v128 \(mirror\) product 117 "Chicken parts, breast halves, boneless"/);
    expect(p.locator).toContain("fridge DOP_Refrigerate 1-2 Days");
    expect(p.rawChecksum).toMatch(/^sha256:[0-9a-f]{64}$/);
  });

  it("refuses a file that is not FoodKeeper-shaped", () => {
    const bad = [{ path: "x/foodkeeper.json", data: Buffer.from(JSON.stringify({ products: [{ ID: "1", Name: 3 }] })) }, files[1]!];
    expect(() => foodkeeperAdapter.parse(bad)).toThrow();
  });
});
