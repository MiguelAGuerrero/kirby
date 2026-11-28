import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { readFirstSheet } from "./xlsx";

const sup = (t: string) => `<r><rPr><vertAlign val="superscript"/><sz val="10"/></rPr><t>${t}</t></r>`;
const workbook = () =>
  zipSync({
    "xl/sharedStrings.xml": strToU8(
      `<?xml version="1.0"?><sst><si><t>DB_ID</t></si><si><t>01001</t></si><si><r><t>Bread, white</t></r>${sup("7")}</si>` +
        `<si><t xml:space="preserve">Fish &amp; chips </t></si><si>${sup("A")}<r><t>A six-digit code</t></r></si></sst>`,
    ),
    "xl/worksheets/sheet1.xml": strToU8(
      `<worksheet><sheetData>` +
        `<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" s="3"/></row>` +
        `<row r="3"><c r="A3"><v>91</v></c><c r="B3" t="s"><v>1</v></c><c r="D3" t="s"><v>2</v></c><c r="F3"><v>4.5999999999999996</v></c><c r="G3" t="str"><v>x</v></c></row>` +
        `<row r="4"><c r="AA4" t="s"><v>3</v></c><c r="B4" t="inlineStr"><is><t>inline</t></is></c></row>` +
        `<row r="5"><c r="A5" t="s"><v>4</v></c></row>` +
        `</sheetData></worksheet>`,
    ),
  });

describe("readFirstSheet", () => {
  const rows = readFirstSheet(workbook());

  it("reads shared strings, keeping leading zeros, and numbers at 15 significant digits", () => {
    expect(rows[0]![0]).toEqual({ text: "DB_ID" });
    expect(rows[0]![1]).toBeUndefined(); // styled empty cell
    expect(rows[1]).toEqual([]); // missing row
    expect(rows[2]![0]).toEqual({ text: "91" });
    expect(rows[2]![1]).toEqual({ text: "01001" });
    expect(rows[2]![5]).toEqual({ text: "4.6" });
    expect(rows[2]![6]).toEqual({ text: "x" });
  });

  it("splits superscript runs (footnote markers) from the text", () => {
    expect(rows[2]![3]).toEqual({ text: "Bread, white", sup: "7" });
    expect(rows[4]![0]).toEqual({ text: "A six-digit code", sup: "A" });
  });

  it("unescapes entities, keeps preserved spaces, and places multi-letter columns", () => {
    expect(rows[3]![26]).toEqual({ text: "Fish & chips " });
    expect(rows[3]![1]).toEqual({ text: "inline" });
  });
});
