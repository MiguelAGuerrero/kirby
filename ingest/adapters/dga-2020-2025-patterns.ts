/**
 * Dietary Guidelines for Americans 2020–2025, Appendix 3 "USDA Dietary Patterns".
 *   Table A3-2  Healthy U.S.-Style Dietary Pattern, ages 2+        (p. 144)
 *   Table A3-4  Healthy Vegetarian Dietary Pattern, ages 2+         (p. 148)
 *   Table A3-5  Healthy Mediterranean-Style Dietary Pattern, ages 2+ (p. 149)
 *
 * Raw snapshot: data/raw/dga-2020-2025/appendix3.yaml — a hand transcription of the PDF tables,
 * every cell kept exactly as printed ("1½", "2-3", "10 ½"), plus source.json with the PDF sha256.
 * This adapter does all unit / group mapping; the YAML holds no interpretation.
 */
import { basename } from "node:path";
import { parse as parseYaml } from "yaml";
import { PatternTableRowZ, type PatternTableRow, type TemplateGroupId } from "../../src/data/schema";
import type { PatternOtherUses } from "../canonical";
import { sha256 } from "../lib/run";
import type { Canonical, Provenance, RawFile, SourceAdapter } from "../types";

export const DGA_DIR = "data/raw/dga-2020-2025";
export const DGA_PDF_URL = "https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf";

type PatternId = PatternTableRow["patternId"];
type Record_ = Omit<PatternTableRow, "provenance">;

interface RawRow {
  label: string;
  values: string[];
}
interface RawTable {
  patternId: PatternId;
  table: string;
  page: number;
  pdfPage: number;
  rows: Record<string, RawRow>;
}
export interface DgaRaw {
  source: { title: string; url: string; pdfSha256: string; retrievedAt: string };
  kcalLevels: number[];
  tables: RawTable[];
  checksum: string;
}

const FRACTIONS: Record<string, number> = { "½": 0.5, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 0.25, "¾": 0.75, "⅛": 0.125 };

/** Parse a cell exactly as printed in the PDF. A range "2-3" becomes its midpoint, with the range kept. */
export function parseAmount(cell: string): { value: number; range?: [number, number] } {
  const s = cell.replace(/%/g, "").replace(/,/g, "").trim();
  const range = s.match(/^(.+?)\s*[-–]\s*(.+)$/);
  if (range) {
    const lo = parseAmount(range[1]!).value;
    const hi = parseAmount(range[2]!).value;
    return { value: (lo + hi) / 2, range: [lo, hi] };
  }
  let value = 0;
  let rest = s.replace(/\s+/g, "");
  for (const [ch, v] of Object.entries(FRACTIONS)) {
    if (rest.includes(ch)) {
      value += v;
      rest = rest.replace(ch, "");
    }
  }
  if (rest !== "") {
    const n = Number(rest);
    if (!Number.isFinite(n)) throw new Error(`Unparseable DGA cell "${cell}"`);
    value += n;
  }
  return { value };
}

/** Direct (one printed row → one template group) mappings. */
const DIRECT: Record<string, { group: TemplateGroupId; unit: PatternTableRow["unit"]; period: PatternTableRow["period"] }> = {
  dark_green: { group: "veg_dark_green", unit: "cup_eq", period: "week" },
  red_orange: { group: "veg_red_orange", unit: "cup_eq", period: "week" },
  starchy: { group: "veg_starchy", unit: "cup_eq", period: "week" },
  other_veg: { group: "veg_other", unit: "cup_eq", period: "week" },
  fruits: { group: "fruit", unit: "cup_eq", period: "day" },
  whole_grains: { group: "grain_whole", unit: "oz_eq", period: "day" },
  refined_grains: { group: "grain_refined", unit: "oz_eq", period: "day" },
  dairy: { group: "dairy", unit: "cup_eq", period: "day" },
  meats_poultry_eggs: { group: "meat_poultry", unit: "oz_eq", period: "week" },
  meats_poultry: { group: "meat_poultry", unit: "oz_eq", period: "week" },
  eggs: { group: "eggs", unit: "oz_eq", period: "week" },
  seafood: { group: "seafood", unit: "oz_eq", period: "week" },
  soy_products: { group: "soy", unit: "oz_eq", period: "week" },
  nuts_seeds: { group: "nuts_seeds", unit: "oz_eq", period: "week" },
  oils: { group: "oils", unit: "g", period: "day" },
};

function parseDga(files: RawFile[]): DgaRaw[] {
  const f = files.find((x) => basename(x.path) === "appendix3.yaml");
  if (!f) throw new Error("DGA snapshot is missing appendix3.yaml");
  const doc = parseYaml(f.data.toString("utf8")) as Omit<DgaRaw, "checksum">;
  for (const t of doc.tables)
    for (const [k, r] of Object.entries(t.rows))
      if (r.values.length !== doc.kcalLevels.length) throw new Error(`${t.table} row ${k}: ${r.values.length} values for ${doc.kcalLevels.length} kcal levels`);
  return [{ ...doc, checksum: sha256(f.data) }];
}

const kcalLabel = (k: number) => `${k.toLocaleString("en-US")} kcal`;

function normalizeDga(raw: DgaRaw, edition: string): Canonical<Record_>[] {
  const out: Canonical<Record_>[] = [];
  const prov = (status: Provenance["status"], locator: string): Provenance => ({
    sourceId: "usda.dga",
    edition,
    locator,
    retrievedAt: raw.source.retrievedAt,
    rawChecksum: raw.checksum,
    status,
  });
  const where = (t: RawTable, label: string, k: number) => `DGA 2020-2025 Appendix 3, ${t.table}, p. ${t.page} (PDF p. ${t.pdfPage}), "${label}", ${kcalLabel(k)}`;
  const veg = raw.tables.find((t) => t.patternId === "vegetarian");

  for (const t of raw.tables) {
    raw.kcalLevels.forEach((kcal, i) => {
      const cell = (key: string) => {
        const r = t.rows[key];
        return r ? { ...parseAmount(r.values[i]!), label: r.label } : undefined;
      };
      const push = (rec: Omit<Record_, "patternId" | "kcalLevel">, p: Provenance) => out.push({ record: { patternId: t.patternId, kcalLevel: kcal, ...rec }, provenance: p });

      for (const [key, m] of Object.entries(DIRECT)) {
        const c = cell(key);
        if (!c) continue;
        let loc = where(t, c.label, kcal);
        if (c.range) loc += `; printed as range ${c.range[0]}-${c.range[1]}, midpoint used`;
        if (key === "meats_poultry_eggs") loc += "; includes eggs (table does not list eggs separately)";
        push({ group: m.group, amount: c.value, unit: m.unit, period: m.period }, prov("verified", loc));
      }

      // Refined grains, if only the total and whole rows are printed.
      const grains = cell("grains");
      const whole = cell("whole_grains");
      if (!t.rows.refined_grains && grains && whole) {
        push(
          { group: "grain_refined", amount: grains.value - whole.value, unit: "oz_eq", period: "day" },
          prov("derived", `${where(t, grains.label, kcal)} minus "${whole.label}"`),
        );
      }

      // Beans, peas, lentils → legumes (vegetable subgroup, cup-eq/week). Never double counted:
      // the vegetarian table lists a second, protein-foods share, which Table A3-4 footnote d says is in
      // ounce-eq and is converted to cup-eq by dividing by four. (Its row header prints "(cup eq/wk)", but
      // the protein subgroups only sum to the protein total when it is read as ounce-eq.)
      const bplVeg = cell("beans_peas_lentils");
      const bplProt = cell("beans_peas_lentils_protein");
      if (bplVeg && bplProt) {
        push(
          { group: "legumes", amount: bplVeg.value + bplProt.value / 4, unit: "cup_eq", period: "week" },
          prov("derived", `${where(t, bplVeg.label, kcal)} + "${bplProt.label}" (ounce-eq) / 4, per ${t.table} footnote d`),
        );
      } else if (bplVeg) {
        push({ group: "legumes", amount: bplVeg.value, unit: "cup_eq", period: "week" }, prov("verified", where(t, bplVeg.label, kcal)));
      }

      // Combined "Nuts, Seeds, Soy Products" → split with the vegetarian table's soy : nuts ratio at this kcal level.
      const nss = cell("nuts_seeds_soy");
      if (nss) {
        const vSoy = veg?.rows.soy_products ? parseAmount(veg.rows.soy_products.values[i]!).value : undefined;
        const vNuts = veg?.rows.nuts_seeds ? parseAmount(veg.rows.nuts_seeds.values[i]!).value : undefined;
        if (vSoy === undefined || vNuts === undefined || vSoy + vNuts === 0) throw new Error(`Cannot split ${t.table} nuts/seeds/soy at ${kcal}: vegetarian soy/nuts rows missing`);
        const soyShare = vSoy / (vSoy + vNuts);
        const basis = `${where(t, nss.label, kcal)}, split by Table A3-4 soy:nuts ratio ${vSoy}:${vNuts} at ${kcalLabel(kcal)}`;
        push({ group: "nuts_seeds", amount: nss.value * (1 - soyShare), unit: "oz_eq", period: "week" }, prov("derived", basis));
        push({ group: "soy", amount: nss.value * soyShare, unit: "oz_eq", period: "week" }, prov("derived", basis));
      }
    });
  }
  return out;
}

export function makeDgaPatternsAdapter(): SourceAdapter<DgaRaw, Record_> {
  const edition = "2020-2025";
  return {
    id: "usda.dga.2020-2025.food-patterns",
    kind: "pattern-table",
    sourceId: "usda.dga",
    edition,
    rawFiles: [`${DGA_DIR}/appendix3.yaml`],
    recordSchema: PatternTableRowZ.omit({ provenance: true }) as unknown as SourceAdapter<DgaRaw, Record_>["recordSchema"],
    parse: parseDga,
    normalize: (raw) => normalizeDga(raw, edition),
  };
}
export const dgaPatternsAdapter = makeDgaPatternsAdapter();

/** "Limit on Calories for Other Uses" rows (no slot in PatternTableRowZ; written to data/canonical/pattern-other-uses.json). */
export function otherUsesFrom(files: RawFile[]): Canonical<PatternOtherUses>[] {
  const raw = parseDga(files)[0]!;
  const out: Canonical<PatternOtherUses>[] = [];
  for (const t of raw.tables) {
    const kc = t.rows.other_uses_kcal;
    const pc = t.rows.other_uses_pct;
    if (!kc || !pc) continue;
    raw.kcalLevels.forEach((kcal, i) =>
      out.push({
        record: { patternId: t.patternId, kcalLevel: kcal, kcalPerDay: parseAmount(kc.values[i]!).value, pctOfKcal: parseAmount(pc.values[i]!).value },
        provenance: {
          sourceId: "usda.dga",
          edition: "2020-2025",
          locator: `DGA 2020-2025 Appendix 3, ${t.table}, p. ${t.page} (PDF p. ${t.pdfPage}), "${kc.label}", ${kcalLabel(kcal)}`,
          retrievedAt: raw.source.retrievedAt,
          rawChecksum: raw.checksum,
          status: "verified",
        },
      }),
    );
  }
  return out;
}
