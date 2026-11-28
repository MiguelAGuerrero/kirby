/**
 * USDA, FDA and ODS-NIH Database for the Iodine Content of Common Foods, Release 4.0 (October 2024), per 100 g.
 *
 * Published by USDA ARS (Methods and Application of Food Composition Laboratory) at
 * https://www.ars.usda.gov/northeast-area/beltsville-md-bhnrc/beltsville-human-nutrition-research-center/methods-and-application-of-food-composition-laboratory/mafcl-site-pages/iodine/
 * as IODINE_RELEASE_4.zip (two .xlsx files: per serving and per 100 g).
 *
 * Snapshot: data/raw/usda-iodine/release-4/
 *   iodine_per_100g.csv  every food row of "Iodine Database_Release 4_Per 100g.xlsx", cells as printed (superscript
 *                        footnote markers split into *_sup columns), with the category heading each row sits under;
 *   footnotes.csv        the sheet's footnotes (marker, text);
 *   source.json          zip URL and sha256, xlsx name and sha256, retrieval date, the printed title and headers.
 * `npm run data:ingest -- --refresh usda.iodine` re-downloads the zip (cached in data/.download/) and rewrites these.
 *
 * Interpretation (all here): the identifier column "Standard Reference (Foundation Foods) FDC NDB No." holds SR NDB
 * numbers (5 digits, "/"-separated when several) and Foundation Foods ids in parentheses (6 digits); a trailing "*" marks
 * a product with iodate dough conditioners (sheet footnote "*"). Values below the LOD/RL are printed as 0 (footnote B).
 * One canonical record per database food; curated foods are mapped to them by data/iodine-map.yaml in the build step.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { unzipSync } from "fflate";
import { IodineFoodZ, type IodineFood } from "../canonical";
import { parseCsv, toCsv } from "../lib/csv";
import { sha256 } from "../lib/run";
import { readFirstSheet, type XlsxCell } from "../lib/xlsx";
import type { AdapterContext, Canonical, RawFile, SourceAdapter } from "../types";

export const IODINE_DIR = "data/raw/usda-iodine/release-4";
export const IODINE_PAGE_URL =
  "https://www.ars.usda.gov/northeast-area/beltsville-md-bhnrc/beltsville-human-nutrition-research-center/methods-and-application-of-food-composition-laboratory/mafcl-site-pages/iodine/";
export const IODINE_ZIP_URL = "https://www.ars.usda.gov/ARSUserFiles/80400535/Data/Iodine/IODINE_RELEASE_4.zip";
export const IODINE_EDITION = "Release 4.0 (October 2024)";
export const IODINE_FILES = ["iodine_per_100g.csv", "footnotes.csv"] as const;

/** Printed headers of the per-100 g sheet (row 2), in order; a refresh fails if the layout changes. */
export const IODINE_HEADERS = [
  "DB_ID",
  "Standard Reference (Foundation Foods) FDC NDB No.",
  "TDS No.",
  "Description",
  "n",
  "Iodine mcg/100g",
  "SD",
  "Min",
  "Max",
  "Source(s)",
  "Year(s) Analyzed",
] as const;
export const IODINE_CSV_HEADER = [
  "db_id", "category", "category_sup", "fdc_ndb", "tds_no", "description", "description_sup", "n",
  "iodine_mcg_per_100g", "sd", "min", "max", "sources", "sources_sup", "years",
];

export interface IodineRaw {
  row: Record<string, string>;
  footnotes: Map<string, string>;
  checksum: string;
  retrievedAt: string;
}

const num = (s: string | undefined, what: string): number | undefined => {
  const t = (s ?? "").trim();
  if (t === "") return undefined;
  if (!/^\d+(\.\d+)?$/.test(t)) throw new Error(`iodine database: ${what} "${t}" is not a number`);
  return Number(t);
};

/** "01253 (100297)", "16123/16124", "(100328)", "18069*" → ids. */
export function parseIdentifiers(printed: string): { ndb: string[]; foundation: string[]; iodate: boolean } {
  const t = printed.trim();
  const iodate = t.includes("*");
  const foundation = [...t.matchAll(/\((\d{6})\)/g)].map((m) => m[1]!);
  const rest = t.replace(/\(\d{6}\)/g, "").replace(/\*/g, "").trim();
  const ndb = rest ? rest.split("/").map((s) => s.trim()) : [];
  for (const n of ndb) if (!/^\d{5}$/.test(n)) throw new Error(`iodine database: unreadable identifier "${printed}"`);
  return { ndb, foundation, iodate };
}

function parseIodine(files: RawFile[]): IodineRaw[] {
  const get = (name: string) => {
    const f = files.find((x) => basename(x.path) === name);
    if (!f) throw new Error(`iodine snapshot is missing ${name}`);
    return f.data.toString("utf8");
  };
  const text = get("iodine_per_100g.csv");
  const footnotes = new Map(parseCsv(get("footnotes.csv")).map((r) => [r.marker!, r.text!]));
  const src = files.find((x) => basename(x.path) === "source.json");
  const retrievedAt = src ? ((JSON.parse(src.data.toString("utf8")) as { retrievedAt?: string }).retrievedAt ?? "unknown") : "fixture";
  const checksum = sha256(text);
  return parseCsv(text).map((row) => ({ row, footnotes, checksum, retrievedAt }));
}

function normalizeIodine(raw: IodineRaw): Canonical<IodineFood>[] {
  const r = raw.row;
  const dbId = num(r.db_id, "DB_ID");
  const value = num(r.iodine_mcg_per_100g, `iodine for DB_ID ${r.db_id}`);
  if (dbId === undefined || value === undefined) throw new Error(`iodine database: row without DB_ID or value: ${JSON.stringify(r)}`);
  const ids = parseIdentifiers(r.fdc_ndb ?? "");
  const markers = [r.category_sup, r.description_sup, r.sources_sup].flatMap((s) => (s ? [s] : []));
  if (ids.iodate) markers.push("*");
  // DB_ID 213 prints its marker as "c"; the sheet defines only "C" (letters are upper case everywhere else).
  const notes = markers.map((m) => {
    const key = raw.footnotes.has(m) ? m : /^[a-z]$/.test(m) && raw.footnotes.has(m.toUpperCase()) ? m.toUpperCase() : undefined;
    if (!key) throw new Error(`iodine database DB_ID ${dbId}: footnote "${m}" not in footnotes.csv`);
    return `${key}${key !== m ? ` (printed "${m}")` : ""}: ${raw.footnotes.get(key)}`;
  });
  const rec: IodineFood = {
    dbId,
    description: r.description!.trim(),
    category: r.category!.trim(),
    ndb: ids.ndb,
    foundation: ids.foundation,
    iodateDoughConditioner: ids.iodate,
    tdsNo: (r.tds_no ?? "").trim(),
    n: num(r.n, "n") ?? 0,
    iodineUgPer100g: value,
    sources: (r.sources ?? "").trim(),
    years: (r.years ?? "").trim(),
    notes,
  };
  const sd = num(r.sd, "SD");
  const min = num(r.min, "Min");
  const max = num(r.max, "Max");
  if (sd !== undefined) rec.sd = sd;
  if (min !== undefined) rec.min = min;
  if (max !== undefined) rec.max = max;
  return [
    {
      record: rec,
      provenance: {
        sourceId: "usda.iodine",
        edition: IODINE_EDITION,
        locator: `USDA/FDA/ODS-NIH Iodine Database ${IODINE_EDITION}, per 100 g, DB_ID ${dbId} "${rec.description}"`,
        retrievedAt: raw.retrievedAt,
        rawChecksum: raw.checksum,
        status: "verified",
      },
    },
  ];
}

/** Sheet rows → snapshot CSV rows + footnotes. Exported for tests. */
export function sheetToSnapshot(rows: (XlsxCell | undefined)[][]): { title: string; foods: Record<string, string>[]; footnotes: { marker: string; text: string }[] } {
  const clean = (s: string | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
  const header = (rows[1] ?? []).map((c) => clean(c?.text));
  if (header.slice(0, IODINE_HEADERS.length).join("|") !== IODINE_HEADERS.join("|"))
    throw new Error(`iodine sheet layout changed: header row is ${JSON.stringify(header)}`);
  const foods: Record<string, string>[] = [];
  const footnotes: { marker: string; text: string }[] = [];
  const body = rows.slice(2);
  const isFood = (row: (XlsxCell | undefined)[]) => /^\d+$/.test(row[0]?.text.trim() ?? "");
  const lastFood = body.map(isFood).lastIndexOf(true);
  let category = { text: "", sup: "" };
  body.forEach((row, i) => {
    const a = row[0];
    if (!a || a.text.trim() === "") return;
    const t = (c: number) => row[c]?.text ?? "";
    if (isFood(row)) {
      foods.push({
        db_id: a.text.trim(), category: category.text, category_sup: category.sup, fdc_ndb: t(1), tds_no: t(2),
        description: t(3), description_sup: row[3]?.sup ?? "", n: t(4), iodine_mcg_per_100g: t(5), sd: t(6), min: t(7), max: t(8),
        sources: t(9), sources_sup: row[9]?.sup ?? "", years: t(10),
      });
      return;
    }
    if (row.filter((c) => c && c.text.trim() !== "").length !== 1) throw new Error(`iodine sheet row ${i + 3}: not a food, category or footnote: ${JSON.stringify(row)}`);
    if (i < lastFood) {
      category = { text: clean(a.text), sup: a.sup ?? "" }; // a category heading between food rows
      return;
    }
    // Below the table: a footnote whose marker is a superscript run, or is typed into the text: *, digits, or a capital
    // letter run into the text ("CDataset", "AA six-digit").
    if (a.sup?.trim()) {
      footnotes.push({ marker: a.sup.trim(), text: clean(a.text) });
      return;
    }
    const m = /^(\*|\d+|[A-Z](?=[A-Z]))(.+)$/s.exec(a.text.trim());
    if (!m) throw new Error(`iodine sheet row ${i + 3}: unreadable footnote "${a.text}"`);
    footnotes.push({ marker: m[1]!, text: clean(m[2]) });
  });
  return { title: clean(rows[0]?.[0]?.text), foods, footnotes };
}

async function refreshIodine(ctx: AdapterContext): Promise<{ changedFiles: string[]; notes: string[] }> {
  const dl = join(ctx.root, "data/.download");
  mkdirSync(dl, { recursive: true });
  const zipPath = join(dl, basename(IODINE_ZIP_URL));
  if (!existsSync(zipPath)) {
    const res = await fetch(IODINE_ZIP_URL);
    if (!res.ok) throw new Error(`download failed: ${res.status} ${IODINE_ZIP_URL}`);
    writeFileSync(zipPath, Buffer.from(await res.arrayBuffer()));
  }
  const zip = readFileSync(zipPath);
  const entries = unzipSync(new Uint8Array(zip), { filter: (f) => /Per 100g\.xlsx$/i.test(f.name) });
  const name = Object.keys(entries)[0];
  if (!name) throw new Error(`${basename(IODINE_ZIP_URL)}: no "Per 100g.xlsx" inside`);
  const xlsx = entries[name]!;
  const { title, foods, footnotes } = sheetToSnapshot(readFirstSheet(xlsx));
  const outDir = join(ctx.root, IODINE_DIR);
  mkdirSync(outDir, { recursive: true });
  const foodsCsv = toCsv(IODINE_CSV_HEADER, foods);
  const notesCsv = toCsv(["marker", "text"], footnotes);
  writeFileSync(join(outDir, "iodine_per_100g.csv"), foodsCsv);
  writeFileSync(join(outDir, "footnotes.csv"), notesCsv);
  const source = {
    url: IODINE_ZIP_URL,
    page: IODINE_PAGE_URL,
    zipSha256: sha256(zip),
    xlsx: { name, sha256: sha256(Buffer.from(xlsx)) },
    retrievedAt: new Date().toISOString().slice(0, 10),
    title,
    headers: IODINE_HEADERS,
    files: [
      { name: "iodine_per_100g.csv", rows: foods.length, sha256: sha256(foodsCsv) },
      { name: "footnotes.csv", rows: footnotes.length, sha256: sha256(notesCsv) },
    ],
  };
  writeFileSync(join(outDir, "source.json"), JSON.stringify(source, null, 2) + "\n");
  return {
    changedFiles: [...IODINE_FILES, "source.json"].map((f) => `${IODINE_DIR}/${f}`),
    notes: [`zip ${source.zipSha256}`, `${foods.length} foods, ${footnotes.length} footnotes`],
  };
}

export function makeIodineAdapter(): SourceAdapter<IodineRaw, IodineFood> {
  return {
    id: "usda.iodine",
    kind: "iodine",
    sourceId: "usda.iodine",
    edition: IODINE_EDITION,
    rawFiles: [...IODINE_FILES, "source.json"].map((f) => `${IODINE_DIR}/${f}`),
    recordSchema: IodineFoodZ,
    parse: parseIodine,
    normalize: normalizeIodine,
    refresh: refreshIodine,
  };
}
export const iodineAdapter = makeIodineAdapter();
