import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DRI_GROUPS, DriRowZ } from "../../src/data/schema";
import { CHILD_GROUPS, driAdapter, valueFor } from "./dri-nasem";
import { runAdapter } from "../lib/run";

const fixture = readFileSync(join(__dirname, "..", "__fixtures__", "dri", "dri.yaml"));
const appjTables = { path: "data/raw/nasem-appj/2019/tables.json", data: readFileSync(join(__dirname, "..", "..", "data", "raw", "nasem-appj", "2019", "tables.json")) };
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

describe("DRI adapter: parts checked against NASEM Appendix J (data/raw/nasem-appj/2019/tables.json)", () => {
  const head = `sources:
  nasem-appj:
    citationIds: [nasem-appj]
    status: verified
    retrievedAt: "2026-11-28"
    appendixJ: true
nutrients:
`;
  const run = (body: string, withTables = true) =>
    runAdapter(driAdapter, [{ path: "fixture/dri.yaml", data: Buffer.from(head + body) }, ...(withTables ? [appjTables] : [])]);
  const phosphorus = (ul: string) => `  phosphorus_mg:
    basis: RDA
    unit: mg
    min: { source: nasem-appj, table: rda-elements, column: "Phosphorus (mg/d)", values: { all: 700, c4_8: 500, "m9_13 f9_13 m14_18 f14_18": 1250 } }
    ul: { source: nasem-appj, table: ul-elements, column: "Phosphorus (g/d)", sourceUnit: g, factor: 1000, values: ${ul} }
`;
  const goodUl = '{ all: 4, "m71p f71p": 3, "preg*": 3.5, c4_8: 3, "m9_13 f9_13 m14_18 f14_18": 4 }';

  it("accepts values equal to the printed cells, converts units, and names table, column, row and page", () => {
    const rows = run(phosphorus(goodUl));
    const r = (g: string) => rows.find((x) => x.record.group === g)!;
    expect(r("m71p").record).toMatchObject({ min: 700, ul: 3000, citationIds: ["nasem-appj"] });
    expect(r("preg31_50").record.ul).toBe(3500);
    expect(r("lact19_30").record.ul).toBe(4000);
    expect(r("c4_8").record).toMatchObject({ min: 500, ul: 3000 });
    // the g → mg conversion makes the UL part derived; the RDA part is verified as printed
    expect(r("f9_13").provenance.status).toBe("derived");
    expect(r("f9_13").provenance.locator).toContain('min [verified]: NASEM 2019 Appendix J, Table "Recommended Dietary Allowances and Adequate Intakes, Elements", column "Phosphorus (mg/d)", row "Females 9–13 y", p. 571');
    expect(r("f9_13").provenance.locator).toContain('UL [derived]: NASEM 2019 Appendix J, Table "Tolerable Upper Intake Levels, Elements", column "Phosphorus (g/d)", row "Females 9–13 y", p. 577 [4 g × 1000]');
  });

  it("fails on a value that differs from the printed cell", () => {
    expect(() => run(phosphorus('{ all: 4, "preg*": 3.5, c4_8: 3, "m9_13 f9_13 m14_18 f14_18": 4 }'))).toThrow(/phosphorus_mg UL m71p: dri\.yaml 4 but Appendix J prints "3"/);
  });

  it("fails when Appendix J prints a value for a group the part leaves out", () => {
    expect(() => run(phosphorus('{ "m*": 4, "m71p": 3, c4_8: 3, "m9_13 f9_13 m14_18 f14_18": 4 }'))).toThrow(/phosphorus_mg UL f19_30: Appendix J prints "4" but dri\.yaml has no value/);
  });

  it("fails when the basis disagrees with the printed AI asterisk", () => {
    const body = `  manganese_mg:
    basis: RDA
    min: { source: nasem-appj, table: rda-elements, column: "Manganese (mg/d)", values: { "m*": 2.3, "f*": 1.8, "preg*": 2.0, "lact*": 2.6, c4_8: 1.5, m9_13: 1.9, "f9_13 f14_18": 1.6, m14_18: 2.2 } }
`;
    expect(() => run(body)).toThrow(/manganese_mg min c4_8: basis RDA but Appendix J prints "1\.5\*" \(AI\)/);
    expect(run(body.replace("basis: RDA", "basis: AI")).every((r) => r.provenance.status === "verified")).toBe(true);
  });

  it("fails without the tables file, or with a column that isn't printed", () => {
    expect(() => run(phosphorus(goodUl), false)).toThrow(/tables\.json/);
    expect(() => run(phosphorus(goodUl).replace('"Phosphorus (g/d)"', '"Phosphorus (mg/d)"'))).toThrow(/no column "Phosphorus \(mg\/d\)"/);
  });
});

describe("DRI snapshot (data/raw/dri-nasem/summary/dri.yaml)", () => {
  const snap = readFileSync(join(__dirname, "..", "..", "data", "raw", "dri-nasem", "summary", "dri.yaml"));
  const rows = runAdapter(driAdapter, [{ path: "data/raw/dri-nasem/summary/dri.yaml", data: snap }, appjTables]);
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

  it("has no recalled values: every part is read from Appendix J (verified, or derived by a unit conversion)", () => {
    for (const r of rows) expect(["verified", "derived"], `${r.record.nutrient} ${r.record.group}`).toContain(r.provenance.status);
    for (const r of rows) expect(r.record.citationIds).toContain("nasem-appj");
    expect(rows.length).toBe(25 * 17); // 22 nutrients before + retinol_ug, folic_acid_ug, iodine_ug
  });

  it("phosphorus, manganese and copper ULs (release blockers) are present and as printed", () => {
    expect(rec("phosphorus_mg", "m51_70")?.ul).toBe(4000);
    expect(rec("phosphorus_mg", "f71p")?.ul).toBe(3000);
    expect(rec("phosphorus_mg", "preg19_30")?.ul).toBe(3500);
    expect(rec("phosphorus_mg", "lact31_50")?.ul).toBe(4000);
    expect(rec("manganese_mg", "f31_50")?.ul).toBe(11);
    expect(rec("copper_mg", "m19_30")).toMatchObject({ min: 0.9, ul: 10 });
    expect(rec("copper_mg", "m14_18")).toMatchObject({ min: 0.89, ul: 8 });
  });

  it("retinol_ug and folic_acid_ug carry the vitamin A and folate ULs as enforced maxima, with no minimum", () => {
    const ra = { c4_8: 900, m9_13: 1700, f9_13: 1700, m14_18: 2800, f14_18: 2800, m19_30: 3000, f71p: 3000, preg19_30: 3000, lact31_50: 3000 };
    for (const [g, ul] of Object.entries(ra)) expect(rec("retinol_ug", g), g).toMatchObject({ ul });
    const fa = { c4_8: 400, m9_13: 600, f9_13: 600, m14_18: 800, f14_18: 800, m19_30: 1000, f51_70: 1000, preg31_50: 1000, lact19_30: 1000 };
    for (const [g, ul] of Object.entries(fa)) expect(rec("folic_acid_ug", g), g).toMatchObject({ ul });
    for (const n of ["retinol_ug", "folic_acid_ug"]) for (const g of DRI_GROUPS) expect(rec(n, g)?.min, `${n} ${g}`).toBeUndefined();
  });

  it("vit_a_ug and folate_ug keep their RDA; their UL is only a note (not applied) pointing at the enforced row", () => {
    expect(rec("vit_a_ug", "f19_30")).toMatchObject({ min: 700 });
    expect(rec("vit_a_ug", "f19_30")?.ul).toBeUndefined();
    expect(rec("vit_a_ug", "f19_30")?.ulNote).toMatch(/^UL 3,000 µg RAE\/day applies to preformed vitamin A.*retinol_ug/);
    expect(rec("folate_ug", "preg19_30")).toMatchObject({ min: 600 });
    expect(rec("folate_ug", "preg19_30")?.ul).toBeUndefined();
    expect(rec("folate_ug", "c4_8")?.ulNote).toMatch(/^UL 400 µg DFE\/day applies to .*folic acid.*folic_acid_ug/);
  });

  it("iodine_ug has the RDA and UL by group", () => {
    expect(rec("iodine_ug", "c4_8")).toMatchObject({ min: 90, ul: 300, basis: "RDA" });
    expect(rec("iodine_ug", "f9_13")).toMatchObject({ min: 120, ul: 600 });
    expect(rec("iodine_ug", "m14_18")).toMatchObject({ min: 150, ul: 900 });
    expect(rec("iodine_ug", "f51_70")).toMatchObject({ min: 150, ul: 1100 });
    expect(rec("iodine_ug", "preg31_50")).toMatchObject({ min: 220, ul: 1100 });
    expect(rec("iodine_ug", "lact19_30")).toMatchObject({ min: 290, ul: 1100 });
  });

  it("supplement/fortificant-only ULs stay notes with the Appendix J scope wording", () => {
    expect(rec("magnesium_mg", "m19_30")?.ul).toBeUndefined();
    expect(rec("magnesium_mg", "m19_30")?.ulNote).toMatch(/pharmacological agents? .*not .*food and water/);
    expect(rec("niacin_mg", "m19_30")?.ulNote).toMatch(/synthetic .*supplements, fortified foods, or a combination/);
    expect(rec("vit_e_mg", "m19_30")?.ulNote).toMatch(/supplemental alpha-tocopherol.*synthetic .*supplements, fortified foods, or a combination/);
    expect(rec("vit_d_ug", "m71p")).toMatchObject({ min: 20, ul: 100 });
    expect(rec("choline_mg", "m19_30")).toMatchObject({ min: 550, ul: 3500 });
    expect(rec("sodium_mg", "c4_8")).toMatchObject({ basis: "CDRR", ul: 1500 });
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
