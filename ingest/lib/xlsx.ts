/**
 * Minimal .xlsx reader for snapshot refreshes (no dependency beyond fflate): the first worksheet's cells as printed.
 * Shared and inline strings are supported; rich-text runs with vertAlign="superscript" (footnote markers) are returned
 * separately in `sup`. Numbers are printed at 15 significant digits, so Excel's binary noise ("4.5999999999999996")
 * reads back as typed ("4.6"). Formulas are read from their cached value.
 */
import { unzipSync } from "fflate";

export interface XlsxCell {
  /** Cell text without superscript runs. */
  text: string;
  /** Superscript runs (footnote markers), concatenated. */
  sup?: string;
}
/** rows[r][c], 0-based; missing cells are undefined. */
export type XlsxRows = (XlsxCell | undefined)[][];

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const unescapeXml = (s: string) =>
  s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_, e: string) =>
    e.startsWith("#x") ? String.fromCodePoint(parseInt(e.slice(2), 16)) : e.startsWith("#") ? String.fromCodePoint(Number(e.slice(1))) : ENTITIES[e]!,
  );
const texts = (xml: string) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescapeXml(m[1]!)).join("");

/** A shared or inline string item (<si> / <is>): plain <t>, or <r> runs. */
function stringItem(xml: string): XlsxCell {
  const runs = [...xml.matchAll(/<r>([\s\S]*?)<\/r>/g)];
  if (!runs.length) return { text: texts(xml) };
  let text = "";
  let sup = "";
  for (const r of runs) {
    const body = r[1]!;
    if (/<vertAlign val="superscript"\/>/.test(body)) sup += texts(body);
    else text += texts(body);
  }
  return sup ? { text, sup } : { text };
}

const colIndex = (ref: string) => {
  const letters = /^[A-Z]+/.exec(ref)![0];
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

export function readFirstSheet(xlsx: Uint8Array): XlsxRows {
  const files = unzipSync(xlsx, { filter: (f) => f.name === "xl/sharedStrings.xml" || /^xl\/worksheets\/sheet\d+\.xml$/.test(f.name) });
  const dec = new TextDecoder();
  const shared = files["xl/sharedStrings.xml"] ? [...dec.decode(files["xl/sharedStrings.xml"]).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => stringItem(m[1]!)) : [];
  const sheetName = Object.keys(files).filter((n) => n.startsWith("xl/worksheets/")).sort()[0];
  if (!sheetName) throw new Error("xlsx: no worksheet");
  const sheet = dec.decode(files[sheetName]!);
  const rows: XlsxRows = [];
  for (const row of sheet.matchAll(/<row\b[^>]*\br="(\d+)"[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const r = Number(row[1]) - 1;
    const cells: (XlsxCell | undefined)[] = [];
    for (const c of (row[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = c[1]!;
      const ref = /\br="([A-Z]+\d+)"/.exec(attrs)?.[1];
      if (!ref) continue;
      const type = /\bt="(\w+)"/.exec(attrs)?.[1];
      const body = c[2] ?? "";
      const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1];
      let cell: XlsxCell | undefined;
      if (type === "s") cell = v === undefined ? undefined : shared[Number(v)];
      else if (type === "inlineStr") cell = stringItem(/<is>([\s\S]*?)<\/is>/.exec(body)?.[1] ?? "");
      else if (type === "str" || type === "e") cell = v === undefined ? undefined : { text: unescapeXml(v) };
      else if (type === "b") cell = v === undefined ? undefined : { text: v === "1" ? "TRUE" : "FALSE" };
      else if (v !== undefined) cell = { text: String(Number(Number(v).toPrecision(15))) };
      if (cell) cells[colIndex(ref)] = cell;
    }
    rows[r] = cells;
  }
  for (let i = 0; i < rows.length; i++) rows[i] ??= [];
  return rows;
}
