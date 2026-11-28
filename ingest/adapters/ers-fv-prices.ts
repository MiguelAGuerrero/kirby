/**
 * USDA ERS Fruit and Vegetable Prices: average US retail prices from 2023 Circana scanner data (updated 2025-12-09).
 * https://www.ers.usda.gov/data-products/fruit-and-vegetable-prices
 *
 * Snapshot: data/raw/ers-fv-prices/2023/
 *   fruit.csv, vegetables.csv   the "all fruits / all vegetables average prices, CSV format" files, as downloaded;
 *   source.json                 download URLs, sha256 of each file, retrieval date.
 * `npm run data:ingest -- --refresh usda.ers.fv-prices.2023` re-downloads both files and rewrites source.json.
 *
 * ERS calls these "very broad averages" across store types, and warns against year-to-year comparisons. Kirby uses them
 * as national defaults labelled with their year; users replace them with their own store prices.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { RetailPriceZ, type RetailPrice } from "../canonical";
import { parseCsv } from "../lib/csv";
import { sha256 } from "../lib/run";
import type { AdapterContext, Canonical, RawFile, SourceAdapter } from "../types";

export const ERS_DIR = "data/raw/ers-fv-prices/2023";
export const ERS_PAGE_URL = "https://www.ers.usda.gov/data-products/fruit-and-vegetable-prices";
export const ERS_DATA_YEAR = 2023;
export const ERS_FILES = [
  { name: "fruit.csv", url: "https://www.ers.usda.gov/media/6210/all-fruits-average-prices-csv-format.csv", itemColumn: "Fruit" },
  { name: "vegetables.csv", url: "https://www.ers.usda.gov/media/6240/all-vegetables-average-prices-csv-format.csv", itemColumn: "Vegetable" },
] as const;
const HEADERS = ["Form", "AverageRetailPrice", "AverageRetailPriceUnitOfMeasure", "PreparationYieldFactor", "SizeOfACupEquivalent", "CupEquivalentUnitOfMeasure", "AveragePricePerCupEquivalent"];

export interface ErsRaw {
  row: Record<string, string>;
  itemColumn: string;
  file: string;
  checksum: string;
}

const num = (s: string | undefined, what: string): number => {
  const t = (s ?? "").trim();
  if (!/^\d+(\.\d+)?$/.test(t)) throw new Error(`ERS prices: ${what} "${t}" is not a number`);
  return Number(t);
};

export function unitOf(printed: string): RetailPrice["unit"] {
  const t = printed.trim().toLowerCase();
  if (t === "per pound") return "lb";
  if (t.startsWith("per pint")) return "pint";
  throw new Error(`ERS prices: unknown unit "${printed}"`);
}

function parseErs(files: RawFile[]): ErsRaw[] {
  const out: ErsRaw[] = [];
  for (const f of files) {
    const spec = ERS_FILES.find((s) => f.path.endsWith(s.name));
    if (!spec) continue; // source.json
    // Headers carry a BOM and, in one case, a trailing space ("SizeOfACupEquivalent ").
    const rows = parseCsv(f.data.toString("utf8").replace(/^﻿/, "")).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k.trim(), v])));
    const header = Object.keys(rows[0] ?? {});
    for (const h of [spec.itemColumn, ...HEADERS]) if (!header.includes(h)) throw new Error(`ERS prices: ${spec.name} has no "${h}" column (layout changed?)`);
    const checksum = sha256(f.data);
    for (const row of rows) out.push({ row, itemColumn: spec.itemColumn, file: spec.name, checksum });
  }
  return out;
}

function normalizeErs(r: ErsRaw): Canonical<RetailPrice>[] {
  const item = r.row[r.itemColumn]!.trim();
  const form = r.row.Form!.trim();
  const record: RetailPrice = {
    key: `${item}|${form}`,
    item,
    form,
    price: num(r.row.AverageRetailPrice, `${item} price`),
    unit: unitOf(r.row.AverageRetailPriceUnitOfMeasure!),
    unitPrinted: r.row.AverageRetailPriceUnitOfMeasure!.trim(),
    yieldFactor: num(r.row.PreparationYieldFactor, `${item} yield`),
    pricePerCupEq: num(r.row.AveragePricePerCupEquivalent, `${item} price per cup-eq`),
    dataYear: ERS_DATA_YEAR,
  };
  return [
    {
      record,
      provenance: {
        sourceId: "usda.ers",
        edition: `fruit-and-vegetable-prices-${ERS_DATA_YEAR}`,
        locator: `${r.file}: ${item}, ${form}`,
        retrievedAt: "2026-11-28",
        rawChecksum: r.checksum,
        status: "verified",
      },
    },
  ];
}

export const ersPricesAdapter: SourceAdapter<ErsRaw, RetailPrice> = {
  id: "usda.ers.fv-prices.2023",
  kind: "prices",
  sourceId: "usda.ers",
  edition: `fruit-and-vegetable-prices-${ERS_DATA_YEAR}`,
  rawFiles: ERS_FILES.map((f) => `${ERS_DIR}/${f.name}`),
  recordSchema: RetailPriceZ,
  parse: parseErs,
  normalize: normalizeErs,
  async refresh(ctx: AdapterContext) {
    const files = [];
    for (const f of ERS_FILES) {
      const res = await fetch(f.url, { headers: { "User-Agent": "kirby-data-build/0.1 (open-source nutrition tool)" } });
      if (!res.ok) throw new Error(`ERS prices: ${f.url} → HTTP ${res.status}`);
      const data = Buffer.from(await res.arrayBuffer());
      writeFileSync(join(ctx.root, ERS_DIR, f.name), data);
      files.push({ name: f.name, url: f.url, sha256: sha256(data) });
    }
    const source = { page: ERS_PAGE_URL, retrievedAt: new Date().toISOString().slice(0, 10), files };
    writeFileSync(join(ctx.root, ERS_DIR, "source.json"), JSON.stringify(source, null, 2) + "\n");
    return { changedFiles: [...ERS_FILES.map((f) => `${ERS_DIR}/${f.name}`), `${ERS_DIR}/source.json`], notes: ["check the data year on the ERS page and update ERS_DATA_YEAR if it moved"] };
  },
};
