import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DRI_GROUPS, DriRowZ } from "../../src/data/schema";
import { CHILD_GROUPS, driAdapter, valueFor } from "./dri-nasem";
import { runAdapter } from "../lib/run";

const fixture = readFileSync(join(__dirname, "..", "__fixtures__", "dri", "dri.yaml"));
const files = [{ path: "fixture/dri.yaml", data: fixture }];

describe("DRI adapter", () => {
  const rows = runAdapter(driAdapter, files);
  const row = (n: string, g: string) => rows.find((r) => r.record.nutrient === n && r.record.group === g)!;

  it("emits one valid DriRow per (nutrient, group) for every group, children included", () => {
    expect(rows.length).toBe(5 * DRI_GROUPS.length);
    for (const r of rows) expect(DriRowZ.safeParse(r.record).success).toBe(true);
    for (const g of CHILD_GROUPS) expect(row("calcium_mg", g)).toBeDefined();
  });

  it("expands wildcard keys with the most specific key winning", () => {
    expect(row("calcium_mg", "m31_50").record.min).toBe(1000);
    expect(row("calcium_mg", "m71p").record.min).toBe(1200);
    expect(row("calcium_mg", "f51_70").record.ul).toBe(2000);
    expect(row("folate_ug", "preg19_30").record.min).toBe(600);
    expect(row("folate_ug", "lact31_50").record.min).toBe(500);
  });

  it("\"all\" and prefix wildcards cover adults 19+ (and pregnancy/lactation) only, never child groups", () => {
    const v = { all: 1, "m*": 2, "f*": 3 };
    for (const g of CHILD_GROUPS) expect(valueFor(v, g)).toBeUndefined();
    expect(valueFor(v, "m19_30")?.value).toBe(2);
    expect(valueFor(v, "preg19_30")?.value).toBe(1);
    expect(valueFor({ ...v, "m9_13 f9_13": 9 }, "f9_13")?.value).toBe(9);
  });

  it("fails loudly when a part has adult values but no value for a child group", () => {
    const broken = fixture.toString("utf8").replace('c4_8: 0.44, "m9_13 f9_13": 0.7, ', "");
    expect(() => runAdapter(driAdapter, [{ path: "fixture/dri.yaml", data: Buffer.from(broken) }])).toThrow(/copper_mg min.*c4_8.*m9_13.*f9_13/);
  });

  it("child values come from their own keys and carry a per-page DGA locator", () => {
    expect(row("calcium_mg", "c4_8").record).toMatchObject({ min: 1000, ul: 2500 });
    expect(row("calcium_mg", "f14_18").record).toMatchObject({ min: 1300, ul: 3000 });
    expect(row("sodium_mg", "c4_8").record).toMatchObject({ basis: "CDRR", ul: 1500 });
    expect(row("sodium_mg", "m9_13").record.ul).toBe(1800);
    expect(row("sodium_mg", "f14_18").provenance).toMatchObject({ status: "verified" });
    expect(row("sodium_mg", "f14_18").provenance.locator).toContain("UL [verified]: DGA 2020-2025 Table A1-2, PDF page 146");
    expect(row("folate_ug", "m9_13").provenance.locator).toContain("min [verified]: DGA 2020-2025 Table A1-2, PDF page 147");
    expect(row("copper_mg", "m14_18").record.min).toBe(0.89);
  });

  it("converts source units (vitamin D IU → µg) and marks the value derived", () => {
    expect(row("vit_d_ug", "f71p").record.min).toBe(20);
    expect(row("vit_d_ug", "m19_30").record.min).toBe(15);
    expect(row("vit_d_ug", "c4_8").record).toMatchObject({ min: 15, ul: 75 });
    expect(row("vit_d_ug", "c4_8").provenance.locator).toMatch(/min \[derived\]: DGA 2020-2025 Table A1-2, PDF page 147 \[600 IU × 0.025\]/);
  });

  it("never applies a supplements/fortified-only UL to food; keeps the number in ulNote", () => {
    const r = row("folate_ug", "f19_30").record;
    expect(r.ul).toBeUndefined();
    expect(r.ulNote).toMatch(/1,?000/);
    expect(r.ulNote).toMatch(/supplements and fortified foods/);
    const c = row("folate_ug", "c4_8").record;
    expect(c.ul).toBeUndefined();
    expect(c.ulNote).toMatch(/^UL 400\b/);
  });

  it("sodium uses the CDRR as the hard max with basis CDRR", () => {
    expect(row("sodium_mg", "m19_30").record).toMatchObject({ basis: "CDRR", ul: 2300 });
    expect(row("sodium_mg", "m19_30").record.min).toBeUndefined();
  });

  it("row status is the weakest of its parts and the locator names each part", () => {
    const ca = row("calcium_mg", "m71p");
    expect(ca.provenance.status).toBe("recalled");
    expect(ca.provenance.locator).toMatch(/min \[verified\]: DGA 2020-2025 Appendix 1, Table A1-2.*footnote b/);
    expect(ca.provenance.locator).toMatch(/UL \[recalled\]: NASEM/);
    expect(row("sodium_mg", "preg31_50").provenance.status).toBe("verified");
    expect(row("sodium_mg", "preg31_50").provenance.locator).toContain("Table A1-3");
    expect(row("vit_d_ug", "m19_30").provenance.status).toBe("recalled");
    expect(row("calcium_mg", "m19_30").record.citationIds).toEqual(["usda-dga-2020-2025", "nasem-dri"]);
  });
});

describe("DRI snapshot (data/raw/dri-nasem/summary/dri.yaml)", () => {
  const snap = readFileSync(join(__dirname, "..", "..", "data", "raw", "dri-nasem", "summary", "dri.yaml"));
  const rows = runAdapter(driAdapter, [{ path: "data/raw/dri-nasem/summary/dri.yaml", data: snap }]);
  const rec = (n: string, g: string) => rows.find((r) => r.record.nutrient === n && r.record.group === g)?.record;

  it("every nutrient with adult rows has a row for each child group with the same parts", () => {
    const nutrients = [...new Set(rows.map((r) => r.record.nutrient))];
    for (const n of nutrients) {
      const adult = rec(n, "m19_30")!;
      for (const g of CHILD_GROUPS) {
        const c = rec(n, g);
        expect(c, `${n} ${g}`).toBeDefined();
        expect(c!.min === undefined, `${n} ${g} min`).toBe(adult.min === undefined);
        expect(c!.ul === undefined, `${n} ${g} ul`).toBe(adult.ul === undefined);
        expect(c!.ulNote === undefined, `${n} ${g} ulNote`).toBe(adult.ulNote === undefined);
      }
    }
  });

  it("transcribes DGA Table A1-2 child columns (spot checks)", () => {
    expect(rec("zinc_mg", "f14_18")).toMatchObject({ min: 9, ul: 34 });
    expect(rec("zinc_mg", "c4_8")).toMatchObject({ min: 5, ul: 12 });
    expect(rec("iron_mg", "f14_18")).toMatchObject({ min: 15, ul: 45 });
    expect(rec("iron_mg", "m9_13")).toMatchObject({ min: 8, ul: 40 });
    expect(rec("potassium_mg", "m9_13")?.min).toBe(2500);
    expect(rec("potassium_mg", "m14_18")?.min).toBe(3000);
    expect(rec("magnesium_mg", "m14_18")?.min).toBe(410);
    expect(rec("magnesium_mg", "c4_8")?.ulNote).toMatch(/^UL 110 mg/);
    expect(rec("vit_a_ug", "m14_18")?.ulNote).toMatch(/^UL 2,800/);
    expect(rec("vit_k_ug", "m14_18")?.min).toBe(75);
    expect(rec("choline_mg", "f14_18")?.min).toBe(400);
    expect(rec("vit_d_ug", "f9_13")).toMatchObject({ min: 15, ul: 100 });
    expect(rec("sodium_mg", "m9_13")?.ul).toBe(1800);
    expect(rec("vit_b6_mg", "m14_18")).toMatchObject({ min: 1.3, ul: 80 });
  });
});
