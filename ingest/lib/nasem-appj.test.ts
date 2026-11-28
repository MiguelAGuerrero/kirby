import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { APPJ_ROWS, appjRow, cellNumber, getCell, parseAppendixJ, tablesToJson, type AppjTables } from "./nasem-appj";
import { sha256 } from "./run";

const dir = join(__dirname, "..", "..", "data", "raw", "nasem-appj", "2019");
const html = readFileSync(join(dir, "appendix-j.html"));
const committed = readFileSync(join(dir, "tables.json"), "utf8");
const source = JSON.parse(readFileSync(join(dir, "source.json"), "utf8")) as { url: string; sha256: string; retrievedAt: string };

describe("NASEM Appendix J snapshot and parser", () => {
  const parsed = parseAppendixJ(html);
  const t = JSON.parse(committed) as AppjTables;

  it("source.json binds the committed HTML by sha256, and tables.json is exactly the parse of that HTML", () => {
    expect(source.url).toBe("https://nap.nationalacademies.org/read/25353/chapter/28");
    expect(sha256(html)).toBe(source.sha256);
    expect(parsed.source.htmlSha256).toBe(source.sha256);
    expect(tablesToJson(parsed)).toBe(committed);
  });

  it("finds the RDA/AI, UL and CDRR tables with every Kirby life-stage row", () => {
    for (const key of ["rda-vitamins", "rda-elements", "ul-vitamins", "ul-elements"] as const)
      for (const row of Object.values(APPJ_ROWS)) expect(getCell(t, key, key.endsWith("vitamins") ? "Vitamin C (mg/d)" : "Iron (mg/d)", row), `${key} ${row}`).toBeDefined();
    expect(cellNumber(getCell(t, "cdrr", "Recommendation", appjRow("cdrr", "c4_8")))).toBe(1500);
    expect(cellNumber(getCell(t, "cdrr", "Recommendation", appjRow("cdrr", "f71p")))).toBe(2300);
  });

  it("aligns continuation blocks (no label column) with the first block's rows", () => {
    // p. 569 continues the vitamins RDA table with riboflavin..choline; p. 577 continues the elements UL table.
    expect(getCell(t, "rda-vitamins", "Riboﬂavin (mg/d)", "Lactation 31–50 y")?.text).toBe("1.6");
    expect(getCell(t, "rda-vitamins", "Choline (mg/d)", "Females 14–18 y")?.text).toBe("400*");
    expect(getCell(t, "rda-elements", "Manganese (mg/d)", "Children 4–8 y")?.text).toBe("1.5*");
    expect(getCell(t, "ul-elements", "Selenium (μg/d)", "Females 9–13 y")?.text).toBe("280");
    expect(getCell(t, "ul-vitamins", "Niacin (mg/d)", "Males 14–18 y")?.text).toBe("30");
  });

  it("keeps cells as printed with footnote letters split out", () => {
    expect(getCell(t, "rda-vitamins", "Folate (μg/d)", "Pregnancy 19–30 y")).toEqual({ text: "600", notes: ["k"] });
    expect(getCell(t, "rda-vitamins", "Vitamin B12 (μg/d)", "Males > 70 y")).toEqual({ text: "2.4", notes: ["i"] });
    expect(getCell(t, "ul-elements", "Copper (μg/d)", "Males 14–18 y")?.text).toBe("8 000");
    expect(getCell(t, "ul-elements", "Phosphorus (g/d)", "Pregnancy 31–50 y")?.text).toBe("3.5");
    expect(t.tables["Dietary Reference Intakes (DRIs): Tolerable Upper Intake Levels, Vitamins"]!.footnotes.a).toBe("As preformed vitamin A only.");
    expect(t.tables["Dietary Reference Intakes (DRIs): Tolerable Upper Intake Levels, Elements"]!.footnotes.b).toMatch(/pharmacological agent only/);
  });

  it("cellNumber reads printed numbers and refuses ND / blanks", () => {
    expect(cellNumber({ text: "1,300" })).toBe(1300);
    expect(cellNumber({ text: "8 000" })).toBe(8000);
    expect(cellNumber({ text: "75*" })).toBe(75);
    expect(cellNumber({ text: "Reduce intakes if above 1,800 mg/day" })).toBe(1800);
    expect(cellNumber({ text: "ND" })).toBeUndefined();
    expect(cellNumber({ text: "" })).toBeUndefined();
    expect(cellNumber(undefined)).toBeUndefined();
  });

  it("refuses an unknown column or row instead of guessing", () => {
    expect(() => getCell(t, "ul-elements", "Copper (mg/d)", "Males 19–30 y")).toThrow(/no column "Copper \(mg\/d\)"/);
    expect(() => getCell(t, "ul-elements", "Copper (μg/d)", "Males 19-30 y")).toThrow(/no row/);
  });
});
