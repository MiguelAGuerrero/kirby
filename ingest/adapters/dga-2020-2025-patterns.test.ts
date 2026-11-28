import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PatternTableRowZ } from "../../src/data/schema";
import { dgaPatternsAdapter, otherUsesFrom, parseAmount } from "./dga-2020-2025-patterns";
import { runAdapter } from "../lib/run";

const files = [{ path: "fixture/appendix3.yaml", data: readFileSync(join(__dirname, "..", "__fixtures__", "dga", "appendix3.yaml")) }];

describe("parseAmount (as printed in the DGA tables)", () => {
  it("reads unicode fractions, spaced fractions, ranges and percents", () => {
    expect(parseAmount("1½").value).toBe(1.5);
    expect(parseAmount("⅔").value).toBeCloseTo(2 / 3, 6);
    expect(parseAmount("10 ½").value).toBe(10.5);
    expect(parseAmount("2-3")).toEqual({ value: 2.5, range: [2, 3] });
    expect(parseAmount("13%").value).toBe(13);
  });
});

describe("DGA 2020–2025 Appendix 3 adapter", () => {
  const rows = runAdapter(dgaPatternsAdapter, files);
  const find = (p: string, k: number, g: string) => rows.find((r) => r.record.patternId === p && r.record.kcalLevel === k && r.record.group === g);

  it("emits valid PatternTableRow records with units and periods", () => {
    for (const r of rows) expect(PatternTableRowZ.safeParse({ ...r.record, provenance: r.provenance }).success).toBe(true);
    expect(find("us_style", 2000, "veg_dark_green")?.record).toMatchObject({ amount: 1.5, unit: "cup_eq", period: "week" });
    expect(find("us_style", 2000, "fruit")?.record).toMatchObject({ amount: 2, unit: "cup_eq", period: "day" });
    expect(find("us_style", 2000, "oils")?.record).toMatchObject({ amount: 27, unit: "g", period: "day" });
  });

  it("transcribed rows are verified with a table + page locator", () => {
    const r = find("us_style", 2000, "veg_dark_green")!;
    expect(r.provenance.status).toBe("verified");
    expect(r.provenance.locator).toContain("Table A3-2");
    expect(r.provenance.locator).toContain("p. 144");
    expect(r.provenance.locator).toContain("2,000 kcal");
  });

  it("puts combined meats/poultry/eggs into meat_poultry and notes it", () => {
    const r = find("us_style", 2000, "meat_poultry")!;
    expect(r.record).toMatchObject({ amount: 26, unit: "oz_eq", period: "week" });
    expect(r.provenance.locator).toMatch(/includes eggs/i);
    expect(find("us_style", 2000, "eggs")).toBeUndefined();
  });

  it("uses the midpoint of a printed range and says so", () => {
    const r = find("us_style", 1000, "seafood")!;
    expect(r.record.amount).toBe(2.5);
    expect(r.provenance.locator).toMatch(/range 2-3/);
  });

  it("splits combined nuts/seeds/soy using the vegetarian table's ratio at the same kcal level (derived)", () => {
    const nuts = find("us_style", 2000, "nuts_seeds")!;
    const soy = find("us_style", 2000, "soy")!;
    expect(nuts.record.amount + soy.record.amount).toBeCloseTo(5, 6);
    expect(nuts.record.amount).toBeCloseTo((5 * 7) / 15, 6);
    expect(nuts.provenance.status).toBe("derived");
  });

  it("vegetarian legumes = vegetable cup-eq + protein-subgroup oz-eq / 4 (Table A3-4 footnote d)", () => {
    const r = find("vegetarian", 2000, "legumes")!;
    expect(r.record).toMatchObject({ amount: 3, unit: "cup_eq", period: "week" });
    expect(r.provenance.status).toBe("derived");
    expect(find("vegetarian", 2000, "eggs")?.record.amount).toBe(3);
    expect(find("vegetarian", 2000, "soy")?.record.amount).toBe(8);
    expect(find("vegetarian", 2000, "nuts_seeds")?.provenance.status).toBe("verified");
  });

  it("derives refined grains when only total and whole are printed", () => {
    expect(find("vegetarian", 2000, "grain_refined")?.record.amount).toBe(3);
  });

  it("captures the limit on calories for other uses separately", () => {
    const ou = otherUsesFrom(files);
    expect(ou.find((o) => o.record.patternId === "us_style" && o.record.kcalLevel === 2000)?.record).toMatchObject({ kcalPerDay: 240, pctOfKcal: 12 });
  });
});

describe("committed Appendix 3 snapshot (transcription QA)", () => {
  const snap = [{ path: "data/raw/dga-2020-2025/appendix3.yaml", data: readFileSync(join(__dirname, "..", "..", "data", "raw", "dga-2020-2025", "appendix3.yaml")) }];
  const raw = dgaPatternsAdapter.parse(snap)[0]!;
  const v = (t: (typeof raw.tables)[number], k: string, i: number) => (t.rows[k] ? parseAmount(t.rows[k]!.values[i]!).value : 0);

  it("has all 12 calorie levels for all three patterns", () => {
    expect(raw.kcalLevels).toEqual([1000, 1200, 1400, 1600, 1800, 2000, 2200, 2400, 2600, 2800, 3000, 3200]);
    expect(raw.tables.map((t) => t.patternId).sort()).toEqual(["mediterranean_style", "us_style", "vegetarian"]);
    expect(runAdapter(dgaPatternsAdapter, snap).length).toBe((14 + 14 + 13) * 12); // US & Med: 14 groups; vegetarian: 13 (no meat/seafood rows)
  });

  it("subgroups add up to the printed totals (within table rounding)", () => {
    for (const t of raw.tables) {
      raw.kcalLevels.forEach((k, i) => {
        const vegWeek = ["dark_green", "red_orange", "beans_peas_lentils", "starchy", "other_veg"].reduce((s, key) => s + v(t, key, i), 0);
        expect(Math.abs(vegWeek / 7 - v(t, "vegetables", i)), `${t.table} veg ${k}`).toBeLessThanOrEqual(0.3);
        expect(v(t, "whole_grains", i) + v(t, "refined_grains", i), `${t.table} grains ${k}`).toBeCloseTo(v(t, "grains", i), 6);
        const protWeek = ["meats_poultry_eggs", "seafood", "nuts_seeds_soy", "eggs", "beans_peas_lentils_protein", "soy_products", "nuts_seeds"].reduce((s, key) => s + v(t, key, i), 0);
        expect(Math.abs(protWeek / 7 - v(t, "protein_foods", i)), `${t.table} protein ${k}`).toBeLessThanOrEqual(0.4);
      });
    }
  });
});
