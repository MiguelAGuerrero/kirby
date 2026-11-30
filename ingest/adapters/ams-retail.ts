/**
 * USDA AMS Market News "Weekly Grocery Store … Feature Activity" reports: the prices major supermarkets ADVERTISED each
 * week (store-count-weighted national averages), by product and pack size.
 * https://mymarketnews.ams.usda.gov/ · API https://marsapi.ams.usda.gov/services/v1.2/reports/<id>
 *
 * These are RETAIL prices to consumers (market type "Retail - …"), never wholesale; the refresh refuses any row from a
 * report that is not a grocery store feature report. They are feature (sale) prices, so they sit somewhat below everyday shelf prices, and one week is noisy. Kirby uses
 * the store-weighted mean of the last WEEKS weekly reports and labels the result "advertised".
 *
 * Snapshot: data/raw/ams-retail/latest/
 *   rows.tsv      national, conventional (non-organic) rows of the last WEEKS reports, one line per item, pack and week
 *   source.json   report ids and URLs, retrieval date
 * `npm run prices:refresh` rewrites it. The API needs a free My Market News key, sent as the basic-auth username:
 * set MARS_API_KEY (in GitHub Actions: the MARS_API_KEY secret). Without a key the refresh keeps the old snapshot.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { AmsRetailPriceZ, type AmsRetailPrice } from "../canonical";
import { parseBlsTsv, toTsv, type BlsSource } from "../lib/bls";
import { sha256 } from "../lib/run";
import type { AdapterContext, Canonical, RawFile, SourceAdapter } from "../types";

export const AMS_DIR = "data/raw/ams-retail/latest";
export const AMS_API = "https://marsapi.ams.usda.gov/services/v1.2/reports";
export const WEEKS = 8;
const GRAMS_PER_LB = 453.592;

/** Report id → short name used in item keys, and the section that holds the rows (absent: the default section). */
export const AMS_REPORTS = [
  { id: 2995, name: "dairy", title: "Weekly Grocery Store Dairy Feature Activity" },
  { id: 2756, name: "chicken", title: "Weekly Grocery Store Chicken Feature Activity", section: "Report Details" },
  { id: 2867, name: "turkey", title: "Weekly Grocery Store Turkey Feature Activity", section: "Report Details" },
  { id: 3228, name: "beef", title: "Weekly Grocery Store Beef Feature Activity", section: "Report Details" },
] as const;

const COLUMNS = ["report", "week_end", "item", "pack", "unit", "stores", "price"];
export interface AmsRow {
  report: string;
  /** ISO date the report week ended. */
  week_end: string;
  item: string;
  pack: string;
  /** "lb" when the price is per pound, "pack" when it is for the pack named. */
  unit: string;
  stores: string;
  price: string;
}

type ApiRow = Record<string, string | number | null | undefined>;
const text = (v: unknown) => (v === null || v === undefined || v === "N/A" ? "" : String(v).trim());
const isoDate = (mdy: string) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(mdy);
  if (!m) throw new Error(`AMS retail: unexpected date "${mdy}"`);
  return `${m[3]}-${m[1]}-${m[2]}`;
};

/** One API row → a snapshot row, or undefined for regional, organic or unpriced rows. */
export function toAmsRow(report: string, r: ApiRow): AmsRow | undefined {
  if (text(r.region).toLowerCase() !== "national") return undefined;
  const dairy = "wtd_avg_price" in r;
  const price = Number(dairy ? r.wtd_avg_price : r.price_avg);
  const stores = Number(r.store_count);
  if (!(price > 0) || !(stores > 0)) return undefined;
  if (dairy ? text(r.organic) !== "No" : text(r.environment) !== "Conventional") return undefined;
  const week_end = isoDate(text(r.report_end_date));
  if (dairy) return { report, week_end, item: [text(r.commodity), text(r.type)].filter(Boolean).join(", "), pack: text(r.package), unit: "pack", stores: String(stores), price: String(price) };
  const unit = text(r.price_unit).toLowerCase();
  if (unit !== "per lb") return undefined;
  return { report, week_end, item: [text(r.type), text(r.condition), text(r.quality_grade)].filter(Boolean).join(", "), pack: text(r.package_size), unit: "lb", stores: String(stores), price: String(price) };
}

export interface AmsRaw {
  key: string;
  rows: AmsRow[];
  checksum: string;
  retrievedAt: string;
}

function parseAms(files: RawFile[]): AmsRaw[] {
  const get = (name: string) => files.find((f) => f.path.endsWith(name))!;
  const source = JSON.parse(get("source.json").data.toString("utf8")) as BlsSource;
  const data = get("rows.tsv").data;
  const checksum = sha256(data);
  const groups = new Map<string, AmsRow[]>();
  for (const r of parseBlsTsv(data.toString("utf8")) as unknown as AmsRow[]) {
    const key = `${r.report}|${r.item}|${r.pack}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  return [...groups].map(([key, rows]) => ({ key, rows, checksum, retrievedAt: source.retrievedAt })).sort((a, b) => a.key.localeCompare(b.key));
}

function normalizeAms(r: AmsRaw): Canonical<AmsRetailPrice>[] {
  // One figure per week (store-weighted when a week has several rows), then the store-weighted mean over the weeks.
  const byWeek = new Map<string, { stores: number; sum: number }>();
  for (const row of r.rows) {
    const w = byWeek.get(row.week_end) ?? { stores: 0, sum: 0 };
    w.stores += Number(row.stores);
    w.sum += Number(row.stores) * Number(row.price);
    byWeek.set(row.week_end, w);
  }
  const weekly = [...byWeek].sort(([a], [b]) => a.localeCompare(b)).map(([week, w]) => ({ week, price: Math.round((w.sum / w.stores) * 100) / 100, stores: w.stores }));
  const stores = weekly.reduce((s, w) => s + w.stores, 0);
  const first = r.rows[0]!;
  const latest = weekly.at(-1)!.week;
  const record: AmsRetailPrice = {
    key: r.key,
    report: first.report,
    item: first.item,
    pack: first.pack,
    per: first.unit === "lb" ? "lb" : "pack",
    ...(first.unit === "lb" ? { grams: GRAMS_PER_LB } : {}),
    price: Math.round((weekly.reduce((s, w) => s + w.price * w.stores, 0) / stores) * 1000) / 1000,
    weeks: weekly.length,
    stores,
    period: latest.slice(0, 7),
    latestWeek: latest,
    weekly,
  };
  return [
    {
      record,
      provenance: {
        sourceId: "usda.ams",
        edition: `retail-feature-activity-${latest}`,
        locator: `${first.report} report: ${first.item}${first.pack ? `, ${first.pack}` : ""}, national conventional, store-weighted mean of ${weekly.length} weekly advertised averages (${weekly[0]!.week} to ${latest})`,
        retrievedAt: r.retrievedAt,
        rawChecksum: r.checksum,
        status: "derived",
      },
    },
  ];
}

/**
 * Refuses a row that is not from a retail grocery feature report. Market News also publishes wholesale, terminal-market
 * and shipping-point reports through the same API; a wrong report id must never turn into a consumer price.
 */
export function assertRetail(expectedTitle: string, r: ApiRow): void {
  const title = text(r.report_title);
  const market = text(r.market_type);
  if (title && title !== expectedTitle) throw new Error(`AMS retail: expected "${expectedTitle}", got a row from "${title}"`);
  if (!/Grocery Store .*Feature/.test(title || expectedTitle)) throw new Error(`AMS retail: "${title || expectedTitle}" is not a grocery store feature report`);
  if (market && !/^Retail\b/.test(market)) throw new Error(`AMS retail: "${title}" has market type "${market}", not retail`);
}

/** Authorization header for the MARS API, or none (a proxy may add it). */
export function marsAuth(env: Record<string, string | undefined> = process.env): Record<string, string> {
  const key = env.MARS_API_KEY?.trim();
  return key ? { Authorization: "Basic " + Buffer.from(`${key}:`).toString("base64") } : {};
}

export const amsRetailAdapter: SourceAdapter<AmsRaw, AmsRetailPrice> = {
  id: "usda.ams.retail-features",
  kind: "ams-retail",
  sourceId: "usda.ams",
  edition: "retail-feature-activity-latest",
  rawFiles: ["rows.tsv", "source.json"].map((f) => `${AMS_DIR}/${f}`),
  recordSchema: AmsRetailPriceZ,
  parse: parseAms,
  normalize: normalizeAms,
  async refresh(ctx: AdapterContext) {
    const rows = new Map<string, AmsRow>();
    const files = [];
    for (const rep of AMS_REPORTS) {
      const url = `${AMS_API}/${rep.id}${"section" in rep ? `/${encodeURIComponent(rep.section)}` : ""}?lastReports=${WEEKS}`;
      const res = await fetch(url, { headers: { "User-Agent": "kirby-price-pipeline/0.1", ...marsAuth() } });
      if (!res.ok) throw new Error(`AMS retail: ${rep.title} → HTTP ${res.status}${res.status === 401 || res.status === 403 ? " (set MARS_API_KEY to a My Market News API key)" : ""}`);
      const buf = Buffer.from(await res.arrayBuffer());
      const results = (JSON.parse(buf.toString("utf8")) as { results?: ApiRow[] }).results ?? [];
      let kept = 0;
      for (const r of results) {
        assertRetail(rep.title, r);
        const row = toAmsRow(rep.name, r);
        if (!row) continue;
        // The API repeats rows; identical ones collapse, differing ones for the same item and week are all kept.
        rows.set(COLUMNS.map((c) => row[c as keyof AmsRow]).join("\t"), row);
        kept++;
      }
      if (!kept) throw new Error(`AMS retail: ${rep.title} returned no national conventional rows (layout changed?)`);
      files.push({ name: rep.title, url, sha256: sha256(buf) });
    }
    const sorted = [...rows.values()].sort((a, b) => COLUMNS.map((c) => a[c as keyof AmsRow]).join("\t").localeCompare(COLUMNS.map((c) => b[c as keyof AmsRow]).join("\t")));
    const dir = join(ctx.root, AMS_DIR);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "rows.tsv"), toTsv(COLUMNS, sorted as unknown as Record<string, string>[]));
    const source: BlsSource = {
      page: "https://mymarketnews.ams.usda.gov/",
      retrievedAt: new Date().toISOString().slice(0, 10),
      filter: `region National; conventional (not organic); last ${WEEKS} weekly reports; meat rows priced per lb only`,
      files,
    };
    writeFileSync(join(dir, "source.json"), JSON.stringify(source, null, 2) + "\n");
    return { changedFiles: amsRetailAdapter.rawFiles, notes: [`${sorted.length} rows from ${AMS_REPORTS.length} reports`] };
  },
};
