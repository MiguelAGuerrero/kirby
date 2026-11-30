/**
 * BLS Average Price Data (AP): monthly US city average retail prices of about 70 food items.
 * https://www.bls.gov/cpi/factsheets/average-prices.htm · files under https://download.bls.gov/pub/time.series/ap/
 *
 * Snapshot: data/raw/bls-average-prices/latest/
 *   prices.tsv    rows of ap.data.3.Food for US city average series (APU0000…), last KEEP_YEARS calendar years
 *   items.tsv     the ap.item rows for those series
 *   source.json   upstream URLs, sha256 of each upstream file, retrieval date
 * `npm run prices:refresh` re-downloads and rewrites the snapshot (see ingest/lib/bls.ts).
 *
 * One record per item: its latest published month. An item with nothing published in the last MAX_AGE_MONTHS before the
 * snapshot's newest month (discontinued, suspended or out of season) is marked `stale`; the build then uses the mapped
 * fallback or the curated estimate and says so.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BlsAveragePriceZ, type BlsAveragePrice } from "../canonical";
import { BLS_BASE, blsFetch, monthsBetween, observationsBySeries, parseBlsTsv, toTsv, type BlsSource, type Obs } from "../lib/bls";
import { sha256 } from "../lib/run";
import type { AdapterContext, Canonical, RawFile, SourceAdapter } from "../types";

export const BLS_AP_DIR = "data/raw/bls-average-prices/latest";
export const BLS_AP_PAGE = "https://www.bls.gov/cpi/factsheets/average-prices.htm";
const US_PREFIX = "APU0000";
const KEEP_YEARS = 3;
export const MAX_AGE_MONTHS = 6;
const GRAMS_PER_LB = 453.592;

export interface BlsApRaw {
  itemCode: string;
  itemName: string;
  obs: Obs[];
  newestPeriod: string;
  checksum: string;
  retrievedAt: string;
}

/** "Eggs, Grade A, Large, per doz." → { per: "doz." }; "Bananas, per lb. (453.6 gm)" → { per: "lb. (453.6 gm)", grams: 453.592 }. */
export function quantityOf(itemName: string): { per: string; grams?: number } {
  const m = /\bper\s+(.+)$/i.exec(itemName.trim());
  if (!m) return { per: "" };
  const per = m[1]!.trim();
  if (/^lb\b/i.test(per)) return { per, grams: GRAMS_PER_LB };
  const gm = /\(([\d.]+)\s*gm\)/i.exec(per);
  return gm ? { per, grams: Number(gm[1]) } : { per };
}

function parseAp(files: RawFile[]): BlsApRaw[] {
  const get = (name: string) => files.find((f) => f.path.endsWith(name))!;
  const source = JSON.parse(get("source.json").data.toString("utf8")) as BlsSource;
  const data = get("prices.tsv").data;
  const names = new Map(parseBlsTsv(get("items.tsv").data.toString("utf8")).map((r) => [r.item_code!, r.item_name!]));
  const series = observationsBySeries(parseBlsTsv(data.toString("utf8")));
  const monthly = [...series.values()].flat().filter((o) => !o.annual);
  if (!monthly.length) throw new Error("BLS average prices: the snapshot has no monthly observations");
  const newestPeriod = monthly.map((o) => o.period).sort().at(-1)!;
  const checksum = sha256(data);
  const out: BlsApRaw[] = [];
  for (const [seriesId, obs] of series) {
    if (!seriesId.startsWith(US_PREFIX)) continue;
    const itemCode = seriesId.slice(US_PREFIX.length);
    const itemName = names.get(itemCode);
    if (!itemName) throw new Error(`BLS average prices: series ${seriesId} has no row in items.tsv`);
    out.push({ itemCode, itemName, obs: obs.filter((o) => !o.annual), newestPeriod, checksum, retrievedAt: source.retrievedAt });
  }
  return out.sort((a, b) => a.itemCode.localeCompare(b.itemCode));
}

function normalizeAp(r: BlsApRaw): Canonical<BlsAveragePrice>[] {
  const latest = r.obs.at(-1);
  if (!latest) return [];
  const record: BlsAveragePrice = {
    itemCode: r.itemCode,
    seriesId: US_PREFIX + r.itemCode,
    itemName: r.itemName,
    ...quantityOf(r.itemName),
    price: latest.value,
    period: latest.period,
    stale: monthsBetween(latest.period, r.newestPeriod) > MAX_AGE_MONTHS,
    history: r.obs.slice(-13).map((o) => ({ period: o.period, price: o.value })),
  };
  return [
    {
      record,
      provenance: {
        sourceId: "bls.ap",
        edition: `average-price-data-${latest.period}`,
        locator: `ap.data.3.Food: ${record.seriesId} (${r.itemName}), ${latest.period}`,
        retrievedAt: r.retrievedAt,
        rawChecksum: r.checksum,
        status: "verified",
      },
    },
  ];
}

export const blsAveragePricesAdapter: SourceAdapter<BlsApRaw, BlsAveragePrice> = {
  id: "bls.average-prices",
  kind: "bls-prices",
  sourceId: "bls.ap",
  edition: "average-price-data-latest",
  rawFiles: ["prices.tsv", "items.tsv", "source.json"].map((f) => `${BLS_AP_DIR}/${f}`),
  recordSchema: BlsAveragePriceZ,
  parse: parseAp,
  normalize: normalizeAp,
  async refresh(ctx: AdapterContext) {
    const itemBuf = await blsFetch("ap/ap.item", ctx.root);
    const dataBuf = await blsFetch("ap/ap.data.3.Food", ctx.root);
    const all = parseBlsTsv(dataBuf.toString("utf8")).filter((r) => r.series_id!.startsWith(US_PREFIX));
    const maxYear = Math.max(...all.map((r) => Number(r.year)));
    const rows = all.filter((r) => Number(r.year) > maxYear - KEEP_YEARS).sort((a, b) => `${a.series_id} ${a.year} ${a.period}`.localeCompare(`${b.series_id} ${b.year} ${b.period}`));
    if (!rows.length) throw new Error("BLS average prices: ap.data.3.Food has no US city average rows (layout changed?)");
    const codes = new Set(rows.map((r) => r.series_id!.slice(US_PREFIX.length)));
    const items = parseBlsTsv(itemBuf.toString("utf8")).filter((r) => codes.has(r.item_code!));
    const dir = join(ctx.root, BLS_AP_DIR);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "prices.tsv"), toTsv(["series_id", "year", "period", "value", "footnote_codes"], rows));
    writeFileSync(join(dir, "items.tsv"), toTsv(["item_code", "item_name"], items));
    const source: BlsSource = {
      page: BLS_AP_PAGE,
      retrievedAt: new Date().toISOString().slice(0, 10),
      filter: `US city average series (${US_PREFIX}…), years ${maxYear - KEEP_YEARS + 1}-${maxYear}; cells trimmed`,
      files: [
        { name: "ap.item", url: `${BLS_BASE}/ap/ap.item`, sha256: sha256(itemBuf) },
        { name: "ap.data.3.Food", url: `${BLS_BASE}/ap/ap.data.3.Food`, sha256: sha256(dataBuf) },
      ],
    };
    writeFileSync(join(dir, "source.json"), JSON.stringify(source, null, 2) + "\n");
    return { changedFiles: blsAveragePricesAdapter.rawFiles, notes: [`${codes.size} US city average food items, ${rows.length} rows`] };
  },
};
