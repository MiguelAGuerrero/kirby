/**
 * BLS Consumer Price Index, food and beverage series (CPI-U, US city average, not seasonally adjusted).
 * https://www.bls.gov/cpi/ · files under https://download.bls.gov/pub/time.series/cu/
 *
 * Kirby uses the ratio (latest month ÷ annual average of a price's data year) of a category index to bring an older
 * average price (USDA ERS, 2023) to current dollars. That moves a price by its category's inflation, not the item's own.
 *
 * Snapshot: data/raw/bls-cpi/latest/
 *   cpi.tsv       rows of cu.data.11.USFoodBeverage for CUUR0000… series, from FROM_YEAR on
 *   items.tsv     the cu.item rows for those series
 *   source.json   upstream URLs, sha256 of each upstream file, retrieval date
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CpiSeriesZ, type CpiSeries } from "../canonical";
import { BLS_BASE, blsFetch, observationsBySeries, parseBlsTsv, toTsv, type BlsSource, type Obs } from "../lib/bls";
import { sha256 } from "../lib/run";
import type { AdapterContext, Canonical, RawFile, SourceAdapter } from "../types";

export const BLS_CPI_DIR = "data/raw/bls-cpi/latest";
export const BLS_CPI_PAGE = "https://www.bls.gov/cpi/data.htm";
const US_PREFIX = "CUUR0000";
/** Oldest data year of a price Kirby adjusts (ERS 2023). */
const FROM_YEAR = 2023;

export interface CpiRaw {
  itemCode: string;
  itemName: string;
  obs: Obs[];
  checksum: string;
  retrievedAt: string;
}

function parseCpi(files: RawFile[]): CpiRaw[] {
  const get = (name: string) => files.find((f) => f.path.endsWith(name))!;
  const source = JSON.parse(get("source.json").data.toString("utf8")) as BlsSource;
  const data = get("cpi.tsv").data;
  const names = new Map(parseBlsTsv(get("items.tsv").data.toString("utf8")).map((r) => [r.item_code!, r.item_name!]));
  const checksum = sha256(data);
  const out: CpiRaw[] = [];
  for (const [seriesId, obs] of observationsBySeries(parseBlsTsv(data.toString("utf8")))) {
    if (!seriesId.startsWith(US_PREFIX)) continue;
    const itemCode = seriesId.slice(US_PREFIX.length);
    const itemName = names.get(itemCode);
    if (!itemName) throw new Error(`BLS CPI: series ${seriesId} has no row in items.tsv`);
    out.push({ itemCode, itemName, obs, checksum, retrievedAt: source.retrievedAt });
  }
  return out.sort((a, b) => a.itemCode.localeCompare(b.itemCode));
}

function normalizeCpi(r: CpiRaw): Canonical<CpiSeries>[] {
  const latest = r.obs.filter((o) => !o.annual).at(-1);
  if (!latest) return [];
  const record: CpiSeries = {
    seriesId: US_PREFIX + r.itemCode,
    itemCode: r.itemCode,
    itemName: r.itemName,
    period: latest.period,
    value: latest.value,
    monthly: Object.fromEntries(r.obs.filter((o) => !o.annual).map((o) => [o.period, o.value])),
    annual: Object.fromEntries(r.obs.filter((o) => o.annual).map((o) => [o.period, o.value])),
  };
  return [
    {
      record,
      provenance: {
        sourceId: "bls.cpi",
        edition: `cpi-u-${latest.period}`,
        locator: `cu.data.11.USFoodBeverage: ${record.seriesId} (${r.itemName}), ${latest.period}`,
        retrievedAt: r.retrievedAt,
        rawChecksum: r.checksum,
        status: "verified",
      },
    },
  ];
}

export const blsCpiAdapter: SourceAdapter<CpiRaw, CpiSeries> = {
  id: "bls.cpi.food",
  kind: "cpi",
  sourceId: "bls.cpi",
  edition: "cpi-u-latest",
  rawFiles: ["cpi.tsv", "items.tsv", "source.json"].map((f) => `${BLS_CPI_DIR}/${f}`),
  recordSchema: CpiSeriesZ,
  parse: parseCpi,
  normalize: normalizeCpi,
  async refresh(ctx: AdapterContext) {
    const itemBuf = await blsFetch("cu/cu.item", ctx.root);
    const dataBuf = await blsFetch("cu/cu.data.11.USFoodBeverage", ctx.root);
    const rows = parseBlsTsv(dataBuf.toString("utf8"))
      .filter((r) => r.series_id!.startsWith(US_PREFIX) && Number(r.year) >= FROM_YEAR)
      .sort((a, b) => `${a.series_id} ${a.year} ${a.period}`.localeCompare(`${b.series_id} ${b.year} ${b.period}`));
    if (!rows.length) throw new Error("BLS CPI: cu.data.11.USFoodBeverage has no CUUR0000 rows (layout changed?)");
    const codes = new Set(rows.map((r) => r.series_id!.slice(US_PREFIX.length)));
    const items = parseBlsTsv(itemBuf.toString("utf8")).filter((r) => codes.has(r.item_code!));
    const dir = join(ctx.root, BLS_CPI_DIR);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "cpi.tsv"), toTsv(["series_id", "year", "period", "value", "footnote_codes"], rows));
    writeFileSync(join(dir, "items.tsv"), toTsv(["item_code", "item_name"], items));
    const source: BlsSource = {
      page: BLS_CPI_PAGE,
      retrievedAt: new Date().toISOString().slice(0, 10),
      filter: `CPI-U, US city average, not seasonally adjusted (${US_PREFIX}…), from ${FROM_YEAR}; cells trimmed`,
      files: [
        { name: "cu.item", url: `${BLS_BASE}/cu/cu.item`, sha256: sha256(itemBuf) },
        { name: "cu.data.11.USFoodBeverage", url: `${BLS_BASE}/cu/cu.data.11.USFoodBeverage`, sha256: sha256(dataBuf) },
      ],
    };
    writeFileSync(join(dir, "source.json"), JSON.stringify(source, null, 2) + "\n");
    return { changedFiles: blsCpiAdapter.rawFiles, notes: [`${codes.size} CPI series, ${rows.length} rows`] };
  },
};
