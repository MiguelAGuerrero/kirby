/**
 * National Academies Dietary Reference Intakes for children 4-18, adults 19+, pregnancy and lactation (19-50).
 *
 * Raw snapshot: data/raw/dri-nasem/summary/dri.yaml — a transcription where every value names its source:
 *  - "nasem-appj": the official DRI summary tables, NASEM (2019) DRI for Sodium and Potassium, Appendix J, snapshotted
 *    in data/raw/nasem-appj/2019/ (HTML + parsed tables.json). A source with `appendixJ: true` makes each part name its
 *    `table` and `column`; every value (in the printed unit) is checked against the printed cell for every group, a
 *    group that Appendix J gives a number for may not be left out, and the RDA/AI basis must match the printed "*".
 *    Any disagreement fails the ingest.
 *  - "dga-a1" (DGA 2020-2025 Appendix 1) and "recalled" (from memory → blocks strict builds) remain supported.
 *
 * Group keys in the YAML: an exact DRI group ("m19_30"), a space-separated list ("m71p f71p"),
 * a prefix wildcard ("m*", "f*", "preg*", "lact*") or "all". More specific keys win.
 * "all" and the wildcards cover adult groups (19+, pregnancy, lactation) only: child groups (CHILD_GROUPS) must be
 * named explicitly, and a part with adult values but no value for some child group is an error, so adult values
 * never leak into children's targets.
 */
import { basename } from "node:path";
import { parse as parseYaml } from "yaml";
import { DRI_GROUPS, DriRowZ, NutrientIdZ, type DriGroup, type DriRow, type NutrientId } from "../../src/data/schema";
import { appjRow, cellNumber, getCell, APPJ_DIR, APPJ_TABLE_KEYS, APPJ_TABLES, type AppjTableKey, type AppjTables } from "../lib/nasem-appj";
import { sha256 } from "../lib/run";
import { weakestStatus, type Canonical, type Provenance, type RawFile, type SourceAdapter } from "../types";

export const DRI_DIR = "data/raw/dri-nasem/summary";

/** DRI groups under 19. Never matched by "all" or a prefix wildcard. */
export const CHILD_GROUPS = ["c4_8", "m9_13", "f9_13", "m14_18", "f14_18"] as const satisfies readonly DriGroup[];
const isChild = (g: DriGroup) => (CHILD_GROUPS as readonly DriGroup[]).includes(g);

type Status = Provenance["status"];
interface SourceDef {
  citationIds: string[];
  status: Status;
  retrievedAt: string;
  locator?: string;
  /** Parts from this source name an Appendix J `table` and `column` and are checked against tables.json. */
  appendixJ?: boolean;
  /** child: may contain "{page}", filled from the part's `page`. */
  tables?: { adult: string; preg: string; lact: string; child?: string };
}
interface Part {
  source: string;
  values: Record<string, number>;
  /** Appendix J sources: table key (ingest/lib/nasem-appj.ts APPJ_TABLE_KEYS) and column header as printed. */
  table?: AppjTableKey;
  column?: string;
  /** PDF page of this row, for a source table locator with "{page}" (child columns of DGA Table A1-2). */
  page?: number;
  sourceUnit?: string;
  factor?: number;
  notes?: Record<string, string>;
  /** UL only: set when the UL applies to supplements / fortified foods, not to food (→ ulNote, no applied ul). */
  appliesTo?: string;
}
interface NutrientDef {
  basis: DriRow["basis"];
  unit?: string;
  min?: Part;
  ul?: Part;
  ulNote?: string;
}
export interface DriRaw {
  nutrient: NutrientId;
  def: NutrientDef;
  sources: Record<string, SourceDef>;
  checksum: string;
  /** Parsed Appendix J tables, when the snapshot includes tables.json. */
  appj?: AppjTables;
}

const specificity = (key: string) => (key === "all" ? 0 : key.endsWith("*") ? 1 : 2);

/** Resolve a group-keyed value map for one group: most specific matching key wins. */
export function valueFor(values: Record<string, number>, group: DriGroup): { value: number; key: string } | undefined {
  let best: { value: number; key: string; spec: number } | undefined;
  for (const [key, value] of Object.entries(values)) {
    for (const k of key.split(/\s+/)) {
      const wild = !isChild(group) && (k === "all" || (k.endsWith("*") && group.startsWith(k.slice(0, -1))));
      const match = wild || k === group;
      if (match && (!best || specificity(k) >= best.spec)) best = { value, key, spec: specificity(k) };
    }
  }
  return best && { value: best.value, key: best.key };
}

const SHORT_TITLE = (key: AppjTableKey) => APPJ_TABLE_KEYS[key].replace(/^Dietary Reference Intakes \(DRIs\): /, "");

function appjLocator(appj: AppjTables, part: Part, group: DriGroup): string {
  const key = part.table!;
  const page = appj.tables[APPJ_TABLE_KEYS[key]]?.columnPages[part.column!];
  return `NASEM 2019 Appendix J, Table "${SHORT_TITLE(key)}", column "${part.column}", row "${appjRow(key, group).replace(/^Sodium /, "")}"${page ? `, p. ${page}` : ""}`;
}

/**
 * Appendix J parts: every group's value must equal the printed cell (in the printed unit), a group with a printed
 * number may not be missing, and a min part's basis must match the printed AI asterisk. Throws on any mismatch.
 */
function checkAppendixJ(raw: DriRaw, label: string, part: Part | undefined) {
  if (!part || !raw.sources[part.source]?.appendixJ) return;
  const where = `${raw.nutrient} ${label}`;
  if (!raw.appj) throw new Error(`${where}: source "${part.source}" needs ${APPJ_DIR}/${APPJ_TABLES} in the snapshot`);
  if (!part.table || !part.column) throw new Error(`${where}: an Appendix J part needs table and column`);
  if (!(part.table in APPJ_TABLE_KEYS)) throw new Error(`${where}: unknown Appendix J table "${part.table}"`);
  for (const group of DRI_GROUPS) {
    const cell = getCell(raw.appj, part.table, part.column, appjRow(part.table, group));
    const printed = cellNumber(cell);
    const mine = valueFor(part.values, group)?.value;
    if (mine === undefined && printed === undefined) continue;
    if (mine === undefined) throw new Error(`${where} ${group}: Appendix J prints "${cell!.text}" but dri.yaml has no value`);
    if (printed !== mine) throw new Error(`${where} ${group}: dri.yaml ${mine} but Appendix J prints "${cell?.text ?? ""}" (${part.table}, ${part.column})`);
    if (label === "min" && part.table.startsWith("rda-")) {
      const ai = cell!.text.includes("*");
      if (ai !== (raw.def.basis === "AI")) throw new Error(`${where} ${group}: basis ${raw.def.basis} but Appendix J prints "${cell!.text}" (${ai ? "AI" : "RDA"})`);
    }
    if (part.table === "cdrr" && raw.def.basis !== "CDRR") throw new Error(`${where}: a CDRR part needs basis CDRR`);
  }
}

function tableFor(src: SourceDef, part: Part, group: DriGroup, where: string, appj?: AppjTables): string {
  if (src.appendixJ && appj) return appjLocator(appj, part, group);
  if (!src.tables) return src.locator ?? "";
  if (group.startsWith("preg")) return src.tables.preg;
  if (group.startsWith("lact")) return src.tables.lact;
  if (!isChild(group)) return src.tables.adult;
  const t = src.tables.child;
  if (!t) throw new Error(`${where}: source "${part.source}" has no child table locator`);
  if (!t.includes("{page}")) return t;
  if (part.page === undefined) throw new Error(`${where}: source "${part.source}" needs a page for child groups`);
  return t.replace("{page}", String(part.page));
}

/** A part that has adult values must name a value for every child group (wildcards don't reach them). */
function checkChildCoverage(nutrient: string, label: string, part: Part | undefined) {
  if (!part) return;
  const hasAdult = DRI_GROUPS.some((g) => !isChild(g) && valueFor(part.values, g));
  const missing = CHILD_GROUPS.filter((g) => !valueFor(part.values, g));
  if (hasAdult && missing.length) throw new Error(`${nutrient} ${label}: no value for child group(s) ${missing.join(", ")}`);
}

const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 3 });

function parseDri(files: RawFile[]): DriRaw[] {
  const f = files.find((x) => basename(x.path) === "dri.yaml");
  if (!f) throw new Error("DRI snapshot is missing dri.yaml");
  const doc = parseYaml(f.data.toString("utf8")) as { sources: Record<string, SourceDef>; nutrients: Record<string, NutrientDef> };
  const checksum = sha256(f.data);
  const t = files.find((x) => basename(x.path) === APPJ_TABLES);
  const appj = t ? (JSON.parse(t.data.toString("utf8")) as AppjTables) : undefined;
  return Object.entries(doc.nutrients).map(([n, def]) => ({ nutrient: NutrientIdZ.parse(n), def, sources: doc.sources, checksum, appj }));
}

function normalizeDri(raw: DriRaw, edition: string): Canonical<DriRow>[] {
  const out: Canonical<DriRow>[] = [];
  const src = (p: Part) => {
    const s = raw.sources[p.source];
    if (!s) throw new Error(`${raw.nutrient}: unknown source "${p.source}"`);
    return s;
  };
  checkChildCoverage(raw.nutrient, "min", raw.def.min);
  checkChildCoverage(raw.nutrient, "UL", raw.def.ul);
  checkAppendixJ(raw, "min", raw.def.min);
  checkAppendixJ(raw, "UL", raw.def.ul);
  for (const group of DRI_GROUPS) {
    const statuses: Status[] = [];
    const locs: string[] = [];
    const cites = new Set<string>();
    const retrieved: string[] = [];
    const resolve = (part: Part | undefined, label: string) => {
      if (!part) return undefined;
      const v = valueFor(part.values, group);
      if (!v) return undefined;
      const s = src(part);
      const converted = part.factor ? Math.round(v.value * part.factor * 1000) / 1000 : v.value;
      const status: Status = part.factor && s.status === "verified" ? "derived" : s.status;
      statuses.push(status);
      s.citationIds.forEach((c) => cites.add(c));
      retrieved.push(s.retrievedAt);
      const note = part.notes?.[group] ? ` (${part.notes[group]})` : "";
      const conv = part.factor ? ` [${fmt(v.value)} ${part.sourceUnit} × ${part.factor}]` : "";
      locs.push(`${label} [${status}]: ${tableFor(s, part, group, `${raw.nutrient} ${label} ${group}`, raw.appj)}${note}${conv}`);
      return converted;
    };
    const min = resolve(raw.def.min, "min");
    const ulValue = resolve(raw.def.ul, "UL");
    if (min === undefined && ulValue === undefined) continue;

    const row: DriRow = {
      nutrient: raw.nutrient,
      group,
      basis: raw.def.basis,
      citationIds: [...cites],
      provenance: {
        sourceId: "nasem.dri",
        edition,
        locator: `${raw.nutrient} ${group}; ` + locs.join("; "),
        retrievedAt: retrieved.sort()[0] ?? "unknown",
        rawChecksum: raw.checksum,
        status: weakestStatus(statuses),
      },
    };
    if (min !== undefined) row.min = min;
    if (ulValue !== undefined) {
      if (raw.def.ul?.appliesTo) row.ulNote = `UL ${fmt(ulValue)}${raw.def.unit ? " " + raw.def.unit : ""}/day applies to ${raw.def.ul.appliesTo} only; not applied to food totals`;
      else row.ul = ulValue;
    }
    if (raw.def.ulNote) row.ulNote = row.ulNote ? `${row.ulNote}. ${raw.def.ulNote}` : raw.def.ulNote;
    out.push({ record: row, provenance: row.provenance });
  }
  return out;
}

export function makeDriAdapter(): SourceAdapter<DriRaw, DriRow> {
  const edition = "NASEM 2019 Appendix J summary tables (IOM 1997-2011 + NASEM 2019)";
  return {
    id: "nasem.dri.summary",
    kind: "dri",
    sourceId: "nasem.dri",
    edition,
    rawFiles: [`${DRI_DIR}/dri.yaml`, `${APPJ_DIR}/${APPJ_TABLES}`],
    recordSchema: DriRowZ,
    parse: parseDri,
    normalize: (raw) => normalizeDri(raw, edition),
  };
}
export const driAdapter = makeDriAdapter();
