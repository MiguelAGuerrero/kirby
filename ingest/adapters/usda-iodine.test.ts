import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { IodineFoodZ } from "../canonical";
import { runAdapter } from "../lib/run";
import { iodineAdapter, IODINE_FILES, IODINE_HEADERS, parseIdentifiers, sheetToSnapshot } from "./usda-iodine";

const fx = join(__dirname, "..", "__fixtures__", "usda-iodine");
const files = IODINE_FILES.map((name) => ({ path: `fixture/${name}`, data: readFileSync(join(fx, name)) }));

describe("USDA/FDA/ODS-NIH iodine database adapter", () => {
  const out = runAdapter(iodineAdapter, files);
  const byId = (id: number) => out.find((c) => c.record.dbId === id)!;

  it("emits one valid record per database food, µg per 100 g as printed", () => {
    expect(out).toHaveLength(7);
    for (const c of out) expect(IodineFoodZ.safeParse(c.record).success).toBe(true);
    expect(byId(91).record).toMatchObject({ description: "Butter, salted", category: "Dairy and Eggs", ndb: ["01001"], n: 11, iodineUgPer100g: 4.6, sd: 0.6, min: 3.7, max: 5.9 });
    expect(byId(227).record.iodineUgPer100g).toBe(0); // below LOD/RL is printed as 0
    expect(byId(219).record.sd).toBeUndefined();
  });

  it("reads SR NDB numbers, Foundation ids and the iodate-dough-conditioner asterisk", () => {
    expect(byId(24).record).toMatchObject({ ndb: ["01253"], foundation: ["100297"] });
    expect(byId(498).record).toMatchObject({ ndb: [], foundation: ["100328"] });
    expect(byId(219).record.ndb).toEqual(["16123", "16124"]);
    expect(byId(46).record.iodateDoughConditioner).toBe(false);
    expect(byId(440).record).toMatchObject({ ndb: ["18069"], iodateDoughConditioner: true, iodineUgPer100g: 592 });
    expect(() => parseIdentifiers("1806")).toThrow(/unreadable identifier/);
  });

  it("resolves footnote markers to their printed text", () => {
    expect(byId(46).record.notes).toEqual([expect.stringMatching(/^7: Omitted 11 samples/)]);
    expect(byId(24).record.notes).toEqual([expect.stringMatching(/^C: Dataset includes samples analyzed by the FDA/)]);
    expect(byId(440).record.notes).toEqual([expect.stringMatching(/^\*: TDS and\/or NDB identifiers with asterisks/)]);
  });

  it("stamps verified provenance with the database release and DB_ID", () => {
    expect(byId(91).provenance).toMatchObject({ sourceId: "usda.iodine", edition: "Release 4.0 (October 2024)", status: "verified" });
    expect(byId(91).provenance.locator).toBe('USDA/FDA/ODS-NIH Iodine Database Release 4.0 (October 2024), per 100 g, DB_ID 91 "Butter, salted"');
  });

  it("fails on a non-numeric value or an unknown footnote", () => {
    const bad = (csv: string) => [{ path: "f/iodine_per_100g.csv", data: Buffer.from(csv) }, files[1]!];
    const text = readFileSync(join(fx, "iodine_per_100g.csv"), "utf8");
    expect(() => runAdapter(iodineAdapter, bad(text.replace('"4.6"', '"trace"')))).toThrow(/is not a number/);
    expect(() => runAdapter(iodineAdapter, bad(text.replace('"FDA/USDA","C"', '"FDA/USDA","Q"')))).toThrow(/footnote "Q"/);
    // a lower-case letter marker resolves to the upper-case footnote (the sheet prints "c" once, for DB_ID 213)
    const lc = runAdapter(iodineAdapter, bad(text.replace('"FDA/USDA","C"', '"FDA/USDA","c"')));
    expect(lc.find((c) => c.record.dbId === 24)!.record.notes[0]).toMatch(/^C \(printed "c"\): Dataset includes/);
  });

  it("sheetToSnapshot: categories between foods, footnotes after the last food, header layout checked", () => {
    const c = (text: string, sup?: string) => (sup ? { text, sup } : { text });
    const rows = [
      [c("USDA, FDA and ODS-NIH Database … mcg per 100 grams")],
      IODINE_HEADERS.map((h) => c(h)),
      [c("Grains", "3")],
      [c("40"), c("20051"), c("29"), c("Rice, white, enriched, cooked"), c("34"), c("0.2"), c("0.4"), c("0"), c("1.9"), c("FDA"), c("2016-2020")],
      [c("Seafood")],
      [c("186"), c("15192"), c("76"), c("Fish, cod, baked"), c("28"), c("172.1"), c("63.1"), c("49.4"), c("314"), c("FDA", "C"), c("2016-2020")],
      [c("AA six-digit code is used for Foundation Foods")],
      [c("Measurements below the LOD or RL are displayed as zero (0)", "B")],
      [c("3Grain products prepared without salt unless otherwise noted")],
      [c("9Omitted sample with 92.4 mcg", " ")],
      [c("*TDS and/or NDB identifiers with asterisks …")],
    ];
    const s = sheetToSnapshot(rows);
    expect(s.foods.map((f) => [f.db_id, f.category, f.category_sup, f.sources_sup])).toEqual([["40", "Grains", "3", ""], ["186", "Seafood", "", "C"]]);
    expect(s.footnotes).toEqual([
      { marker: "A", text: "A six-digit code is used for Foundation Foods" },
      { marker: "B", text: "Measurements below the LOD or RL are displayed as zero (0)" },
      { marker: "3", text: "Grain products prepared without salt unless otherwise noted" },
      { marker: "9", text: "Omitted sample with 92.4 mcg" },
      { marker: "*", text: "TDS and/or NDB identifiers with asterisks …" },
    ]);
    expect(() => sheetToSnapshot([rows[0]!, [c("DB_ID"), c("Description")]])).toThrow(/layout changed/);
  });
});
