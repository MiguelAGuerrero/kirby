import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DRI_GROUPS, DriRowZ } from "../../src/data/schema";
import { driAdapter } from "./dri-nasem";
import { runAdapter } from "../lib/run";

const files = [{ path: "fixture/dri.yaml", data: readFileSync(join(__dirname, "..", "__fixtures__", "dri", "dri.yaml")) }];

describe("DRI adapter", () => {
  const rows = runAdapter(driAdapter, files);
  const row = (n: string, g: string) => rows.find((r) => r.record.nutrient === n && r.record.group === g)!;

  it("emits one valid DriRow per (nutrient, group) for all 12 groups", () => {
    expect(rows.length).toBe(5 * DRI_GROUPS.length);
    for (const r of rows) expect(DriRowZ.safeParse(r.record).success).toBe(true);
  });

  it("expands wildcard keys with the most specific key winning", () => {
    expect(row("calcium_mg", "m31_50").record.min).toBe(1000);
    expect(row("calcium_mg", "m71p").record.min).toBe(1200);
    expect(row("calcium_mg", "f51_70").record.ul).toBe(2000);
    expect(row("folate_ug", "preg19_30").record.min).toBe(600);
    expect(row("folate_ug", "lact31_50").record.min).toBe(500);
  });

  it("converts source units (vitamin D IU → µg) and marks the value derived", () => {
    expect(row("vit_d_ug", "f71p").record.min).toBe(20);
    expect(row("vit_d_ug", "m19_30").record.min).toBe(15);
  });

  it("never applies a supplements/fortified-only UL to food; keeps the number in ulNote", () => {
    const r = row("folate_ug", "f19_30").record;
    expect(r.ul).toBeUndefined();
    expect(r.ulNote).toMatch(/1,?000/);
    expect(r.ulNote).toMatch(/supplements and fortified foods/);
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
