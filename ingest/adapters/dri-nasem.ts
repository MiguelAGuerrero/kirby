/**
 * National Academies Dietary Reference Intakes for adults 19+, pregnancy and lactation.
 *
 * Raw snapshot: data/raw/dri-nasem/summary/dri.yaml — a transcription where every value names its source:
 *  - "dga-a1": RDA/AI/CDRR values as printed in DGA 2020-2025 Appendix 1 (Tables A1-2/3/4), which reproduce the
 *    National Academies DRIs (opened in this session → verified);
 *  - "recalled": values transcribed from memory of the NASEM DRI summary tables because the primary tables
 *    (NCBI Bookshelf / NIH ODS) could not be opened from the build environment → status "recalled".
 *
 * Group keys in the YAML: an exact DRI group ("m19_30"), a space-separated list ("m71p f71p"),
 * a prefix wildcard ("m*", "f*", "preg*", "lact*") or "all". More specific keys win.
 */
import { basename } from "node:path";
import { parse as parseYaml } from "yaml";
import { DRI_GROUPS, DriRowZ, NutrientIdZ, type DriGroup, type DriRow, type NutrientId } from "../../src/data/schema";
import { sha256 } from "../lib/run";
import { weakestStatus, type Canonical, type Provenance, type RawFile, type SourceAdapter } from "../types";

export const DRI_DIR = "data/raw/dri-nasem/summary";

type Status = Provenance["status"];
interface SourceDef {
  citationIds: string[];
  status: Status;
  retrievedAt: string;
  locator?: string;
  tables?: { adult: string; preg: string; lact: string };
}
interface Part {
  source: string;
  values: Record<string, number>;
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
}

const specificity = (key: string) => (key === "all" ? 0 : key.endsWith("*") ? 1 : 2);

/** Resolve a group-keyed value map for one group: most specific matching key wins. */
export function valueFor(values: Record<string, number>, group: DriGroup): { value: number; key: string } | undefined {
  let best: { value: number; key: string; spec: number } | undefined;
  for (const [key, value] of Object.entries(values)) {
    for (const k of key.split(/\s+/)) {
      const match = k === "all" || k === group || (k.endsWith("*") && group.startsWith(k.slice(0, -1)));
      if (match && (!best || specificity(k) >= best.spec)) best = { value, key, spec: specificity(k) };
    }
  }
  return best && { value: best.value, key: best.key };
}

const tableFor = (src: SourceDef, group: DriGroup) =>
  src.tables ? (group.startsWith("preg") ? src.tables.preg : group.startsWith("lact") ? src.tables.lact : src.tables.adult) : src.locator ?? "";

const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 3 });

function parseDri(files: RawFile[]): DriRaw[] {
  const f = files.find((x) => basename(x.path) === "dri.yaml");
  if (!f) throw new Error("DRI snapshot is missing dri.yaml");
  const doc = parseYaml(f.data.toString("utf8")) as { sources: Record<string, SourceDef>; nutrients: Record<string, NutrientDef> };
  const checksum = sha256(f.data);
  return Object.entries(doc.nutrients).map(([n, def]) => ({ nutrient: NutrientIdZ.parse(n), def, sources: doc.sources, checksum }));
}

function normalizeDri(raw: DriRaw, edition: string): Canonical<DriRow>[] {
  const out: Canonical<DriRow>[] = [];
  const src = (p: Part) => {
    const s = raw.sources[p.source];
    if (!s) throw new Error(`${raw.nutrient}: unknown source "${p.source}"`);
    return s;
  };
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
      locs.push(`${label} [${status}]: ${tableFor(s, group)}${note}${conv}`);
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
  const edition = "IOM 1997-2011 + NASEM 2019 (sodium, potassium)";
  return {
    id: "nasem.dri.summary",
    kind: "dri",
    sourceId: "nasem.dri",
    edition,
    rawFiles: [`${DRI_DIR}/dri.yaml`],
    recordSchema: DriRowZ,
    parse: parseDri,
    normalize: (raw) => normalizeDri(raw, edition),
  };
}
export const driAdapter = makeDriAdapter();
