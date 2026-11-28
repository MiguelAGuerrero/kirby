/**
 * NASEM (2019) Dietary Reference Intakes for Sodium and Potassium, Appendix J "Dietary Reference Intakes Summary
 * Tables" — the official Food and Nutrition Board summary tables (EAR, RDA/AI, AMDR, UL) for every life-stage group.
 *
 * Snapshot: data/raw/nasem-appj/2019/appendix-j.html (the NAP "read online" page, which carries the tables as HTML),
 * source.json (url, sha256, retrievedAt) and tables.json (this parser's output, committed for review).
 *
 *   tsx ingest/lib/nasem-appj.ts            # re-parse the committed HTML → tables.json
 *   tsx ingest/lib/nasem-appj.ts --refresh  # re-download the page first, then re-parse (rewrites source.json)
 *
 * A table that runs over several printed pages repeats its rows with the next block of columns; the parser merges
 * them into one table. Cells are kept exactly as printed (footnote letters split out, "*" kept: AI not RDA).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import type { DriGroup } from "../../src/data/schema";
import { sha256 } from "./run";

export const APPJ_URL = "https://nap.nationalacademies.org/read/25353/chapter/28";
export const APPJ_DIR = "data/raw/nasem-appj/2019";
export const APPJ_HTML = "appendix-j.html";
export const APPJ_TABLES = "tables.json";

export interface AppjCell {
  /** As printed, footnote letters removed ("1,300", "75*", "ND"). */
  text: string;
  /** Footnote letters attached to the cell. */
  notes?: string[];
  /** Printed in bold (an RDA in the RDA/AI tables). */
  bold?: boolean;
}
export interface AppjTable {
  title: string;
  /** Printed page(s) the table appears on. */
  pages: number[];
  /** Column headers as printed (footnote letters removed), in order. */
  columns: string[];
  /** Footnote letters on column headers. */
  columnNotes: Record<string, string[]>;
  /** Printed page of each column (a wide table continues its columns on the next page). */
  columnPages: Record<string, number>;
  /** The table's "NOTES:"/"SOURCES:" paragraphs, as printed. */
  notes: string[];
  /** Footnote letter → text, as printed. */
  footnotes: Record<string, string>;
  /** Row label "<section> <age>" (e.g. "Males 19–30 y", "Pregnancy 31–50 y") → column → cell. */
  rows: Record<string, Record<string, AppjCell>>;
}
export interface AppjTables {
  source: { url: string; htmlSha256: string };
  tables: Record<string, AppjTable>;
}

/** Short keys used in data/raw/dri-nasem/summary/dri.yaml → printed table titles. */
export const APPJ_TABLE_KEYS = {
  "rda-vitamins": "Dietary Reference Intakes (DRIs): Recommended Dietary Allowances and Adequate Intakes, Vitamins",
  "rda-elements": "Dietary Reference Intakes (DRIs): Recommended Dietary Allowances and Adequate Intakes, Elements",
  "ul-vitamins": "Dietary Reference Intakes (DRIs): Tolerable Upper Intake Levels, Vitamins",
  "ul-elements": "Dietary Reference Intakes (DRIs): Tolerable Upper Intake Levels, Elements",
  cdrr: "Dietary Reference Intakes (DRIs): Chronic Disease Risk Reduction Intakes",
} as const;
export type AppjTableKey = keyof typeof APPJ_TABLE_KEYS;

/** Kirby DRI group → Appendix J row label. Pregnancy/lactation use the 19–30 and 31–50 rows. */
export const APPJ_ROWS: Record<DriGroup, string> = {
  c4_8: "Children 4–8 y",
  m9_13: "Males 9–13 y",
  f9_13: "Females 9–13 y",
  m14_18: "Males 14–18 y",
  f14_18: "Females 14–18 y",
  m19_30: "Males 19–30 y",
  m31_50: "Males 31–50 y",
  m51_70: "Males 51–70 y",
  m71p: "Males > 70 y",
  f19_30: "Females 19–30 y",
  f31_50: "Females 31–50 y",
  f51_70: "Females 51–70 y",
  f71p: "Females > 70 y",
  preg19_30: "Pregnancy 19–30 y",
  preg31_50: "Pregnancy 31–50 y",
  lact19_30: "Lactation 19–30 y",
  lact31_50: "Lactation 31–50 y",
};

/** Row label for a group in a table (the CDRR table is by population group, not sex). */
export function appjRow(key: AppjTableKey, group: DriGroup, nutrient = "Sodium"): string {
  if (key !== "cdrr") return APPJ_ROWS[group];
  const pop = group === "c4_8" ? "Children, 4–8 y" : group.endsWith("9_13") ? "Adolescents, 9–13 y" : group.endsWith("14_18") ? "Adolescents, 14–18 y" : "Adults, ≥ 19 y";
  return `${nutrient} ${pop}`;
}

/** Collapse whitespace; print every range dash as an en dash (one label uses U+2212 "31−50 y"). */
const clean = (s: string) => s.replace(/\s+/g, " ").replace(/(\d)\s*[-\u2212\u2013]\s*(\d)/g, "$1–$2").trim();

/** Text of an element without <sup> footnote markers, plus the footnote letters. */
function textAndNotes(el: Element): { text: string; notes: string[] } {
  const notes: string[] = [];
  const clone = el.cloneNode(true) as Element;
  // Footnote markers: <sup>…</sup>, or a bare italic letter (<i>j</i>) on a few cells.
  for (const el of [...clone.querySelectorAll("sup, i")]) {
    if (!clone.contains(el)) continue; // already removed with an enclosing marker
    const t = clean(el.textContent ?? "");
    if (el.tagName === "I" && !/^[a-z](,\s*[a-z])*$/.test(t)) continue;
    if (t) notes.push(...t.split(/[,\s]+/).filter(Boolean));
    el.remove();
  }
  return { text: clean(clone.textContent ?? ""), notes };
}

export function parseAppendixJ(html: string | Buffer): AppjTables {
  const text = typeof html === "string" ? html : html.toString("utf8");
  const doc = new JSDOM(text).window.document;
  const tables: Record<string, AppjTable> = {};
  let lastTitle: string | undefined;
  const rowOrder: Record<string, (string | null)[]> = {};
  for (const page of doc.querySelectorAll("div.page[data-page]")) {
    const pageNo = Number(page.getAttribute("data-page"));
    // Walk the page in document order: a table title paragraph (p.tab0 or p.tab with a bold DRI title) starts a new table;
    // a table with no title on its page continues the previous one.
    for (const el of page.querySelectorAll("p.tab0, p.tab, p.fn, p.fn1, p.tfn, p.tfn1, table")) {
      if (el.tagName === "P" && /^t?fn1?$/.test(el.className)) {
        const table = lastTitle ? tables[lastTitle] : undefined;
        if (!table) continue;
        const { text: t, notes } = textAndNotes(el);
        if (el.className.startsWith("t")) table.notes.push(t);
        else if (notes.length === 1) table.footnotes[notes[0]!] = t;
        else table.notes.push(t);
        continue;
      }
      if (el.tagName === "P") {
        const b = el.querySelector("b");
        const t = b ? clean(b.textContent ?? "") : "";
        if (t.startsWith("Dietary Reference Intakes (DRIs):")) lastTitle = t;
        continue;
      }
      const headerCells = [...el.querySelectorAll("thead th")];
      if (!lastTitle || headerCells.length < 2) continue;
      const headers = headerCells.map(textAndNotes);
      // Chronic Disease Risk Reduction Intakes (p. 573): Nutrient | Population Group | Recommendation, the nutrient
      // cell spanning its rows. Rows are keyed "<nutrient> <population group>" ("Sodium Children, 4–8 y").
      if (headers[0]!.text === "Nutrient" && headers[1]?.text === "Population Group") {
        const table = (tables[lastTitle] ??= { title: lastTitle, pages: [], columns: [], columnNotes: {}, columnPages: {}, notes: [], footnotes: {}, rows: {} });
        if (!table.pages.includes(pageNo)) table.pages.push(pageNo);
        const col = headers[2]!.text;
        if (!table.columns.includes(col)) table.columns.push(col);
        table.columnPages[col] = pageNo;
        let nutrient = "";
        for (const tr of el.querySelectorAll("tbody tr")) {
          const tds = [...tr.querySelectorAll("td")];
          if (tds.length === 3) nutrient = textAndNotes(tds.shift()!).text;
          if (tds.length !== 2) continue;
          const { text: t, notes } = textAndNotes(tds[1]!);
          table.rows[`${nutrient} ${textAndNotes(tds[0]!).text}`] = { [col]: notes.length ? { text: t, notes } : { text: t } };
        }
        continue;
      }
      // The first block of a table has a "Life-Stage Group" label column; a continuation block on the next page
      // has only value columns, in the same row order. Tables not by life stage (AMDR) are not kept.
      const labelled = /life-stage/i.test(headers[0]!.text);
      if (!labelled && !rowOrder[lastTitle]) continue;
      const table = (tables[lastTitle] ??= { title: lastTitle, pages: [], columns: [], columnNotes: {}, columnPages: {}, notes: [], footnotes: {}, rows: {} });
      if (!table.pages.includes(pageNo)) table.pages.push(pageNo);
      const valueHeaders = labelled ? headers.slice(1) : headers;
      for (const h of valueHeaders) {
        if (!table.columns.includes(h.text)) table.columns.push(h.text);
        if (h.notes.length) table.columnNotes[h.text] = h.notes;
        table.columnPages[h.text] = pageNo;
      }
      // Continuation blocks align with the first block by <tr> index (they don't always repeat the full-width
      // section rows: p. 567 prints one as a row of blank cells).
      const trs = [...el.querySelectorAll("tbody tr")];
      const order = labelled ? (rowOrder[lastTitle] = []) : rowOrder[lastTitle];
      if (!order) continue;
      if (!labelled && trs.length !== order.length) throw new Error(`Appendix J "${lastTitle}" p. ${pageNo}: continuation has ${trs.length} rows, first block ${order.length}`);
      let section = "";
      trs.forEach((tr, ri) => {
        const tds = [...tr.querySelectorAll("td")];
        const isSection = tds.length === 1 && tds[0]!.hasAttribute("colspan");
        if (labelled) {
          if (isSection) section = textAndNotes(tds[0]!).text;
          order.push(isSection || tds.length < 2 ? null : `${section} ${textAndNotes(tds[0]!).text}`.trim());
        }
        const label = order[ri];
        if (!label) {
          if (!isSection && tds.some((td) => clean(td.textContent ?? "") !== "")) throw new Error(`Appendix J "${lastTitle}" p. ${pageNo}: row ${ri + 1} has values but no life-stage label`);
          return;
        }
        const row = (table.rows[label] ??= {});
        (labelled ? tds.slice(1) : tds).forEach((td, i) => {
          const col = valueHeaders[i]?.text;
          if (!col) return;
          const { text: t, notes } = textAndNotes(td);
          const cell: AppjCell = { text: t };
          if (notes.length) cell.notes = notes;
          if (td.querySelector("b, strong")) cell.bold = true;
          row[col] = cell;
        });
      });
    }
  }
  return { source: { url: APPJ_URL, htmlSha256: sha256(text) }, tables };
}

/**
 * Numeric value of a printed cell: "1,300" → 1300, "8 000" → 8000, "75*" → 75,
 * "Reduce intakes if above 2,300 mg/day" → 2300; "ND" or blank → undefined.
 */
export function cellNumber(cell: AppjCell | undefined): number | undefined {
  if (!cell) return undefined;
  const cdrr = /^Reduce intakes if above ([\d,]+) mg\/day$/.exec(cell.text);
  const t = (cdrr ? cdrr[1]! : cell.text).replace(/[*,\s]/g, "");
  if (!/^\d+(\.\d+)?$/.test(t)) return undefined;
  return Number(t);
}

export function getCell(t: AppjTables, key: AppjTableKey, column: string, row: string): AppjCell | undefined {
  const table = t.tables[APPJ_TABLE_KEYS[key]];
  if (!table) throw new Error(`Appendix J: no table "${APPJ_TABLE_KEYS[key]}"`);
  if (!table.columns.includes(column)) throw new Error(`Appendix J ${key}: no column "${column}" (have: ${table.columns.join(" | ")})`);
  if (!table.rows[row]) throw new Error(`Appendix J ${key}: no row "${row}"`);
  return table.rows[row]![column];
}

/** Stable JSON: one row per line, so a re-parse diffs cleanly. */
export function tablesToJson(t: AppjTables): string {
  const lines: string[] = ["{", `  "source": ${JSON.stringify(t.source)},`, '  "tables": {'];
  const entries = Object.values(t.tables);
  entries.forEach((tb, ti) => {
    lines.push(`    ${JSON.stringify(tb.title)}: {`);
    lines.push(`      "title": ${JSON.stringify(tb.title)},`);
    lines.push(`      "pages": ${JSON.stringify(tb.pages)},`);
    lines.push(`      "columns": ${JSON.stringify(tb.columns)},`);
    lines.push(`      "columnNotes": ${JSON.stringify(tb.columnNotes)},`);
    lines.push(`      "columnPages": ${JSON.stringify(tb.columnPages)},`);
    lines.push(`      "notes": ${JSON.stringify(tb.notes)},`);
    lines.push(`      "footnotes": ${JSON.stringify(tb.footnotes)},`);
    lines.push('      "rows": {');
    const rows = Object.entries(tb.rows);
    rows.forEach(([k, v], ri) => lines.push(`        ${JSON.stringify(k)}: ${JSON.stringify(v)}${ri < rows.length - 1 ? "," : ""}`));
    lines.push("      }");
    lines.push(`    }${ti < entries.length - 1 ? "," : ""}`);
  });
  lines.push("  }", "}");
  return lines.join("\n") + "\n";
}

async function main(root: string, refresh: boolean) {
  const dir = join(root, APPJ_DIR);
  if (refresh) {
    const res = await fetch(APPJ_URL);
    if (!res.ok) throw new Error(`download failed: ${res.status} ${APPJ_URL}`);
    const buf = Buffer.from(await res.arrayBuffer());
    writeFileSync(join(dir, APPJ_HTML), buf);
    const source = {
      url: APPJ_URL,
      title: "Appendix J: Dietary Reference Intakes Summary Tables. In: NASEM (2019) Dietary Reference Intakes for Sodium and Potassium. doi:10.17226/25353",
      sha256: sha256(buf),
      retrievedAt: new Date().toISOString().slice(0, 10),
      files: [APPJ_HTML, APPJ_TABLES],
    };
    writeFileSync(join(dir, "source.json"), JSON.stringify(source, null, 2) + "\n");
  }
  const parsed = parseAppendixJ(readFileSync(join(dir, APPJ_HTML)));
  writeFileSync(join(dir, APPJ_TABLES), tablesToJson(parsed));
  for (const tb of Object.values(parsed.tables)) console.log(`${tb.title}: pages ${tb.pages.join(",")}, ${tb.columns.length} columns, ${Object.keys(tb.rows).length} rows`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main(process.cwd(), process.argv.includes("--refresh")).catch((e) => {
    console.error((e as Error).message);
    process.exit(1);
  });
}
