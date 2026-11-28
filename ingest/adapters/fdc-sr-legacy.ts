/**
 * USDA FoodData Central — SR Legacy (April 2018 release, CSV bulk download).
 *
 * Snapshot: data/raw/fdc-sr-legacy/2018-04/{food,nutrient,food_nutrient,food_portion,measure_unit,sr_legacy_food}.csv
 * filtered to the curated foods (and, for food_nutrient, to the nutrients Kirby tracks), plus
 * source.json binding the snapshot to the sha256 of the upstream zip.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { unzipSync } from "fflate";
import { NUTRIENTS, type NutrientId } from "../../src/data/schema";
import { NutrientProfileZ, type NutrientProfile, type Portion } from "../canonical";
import { parseCsv, toCsv } from "../lib/csv";
import { sha256 } from "../lib/run";
import type { AdapterContext, Canonical, RawFile, SourceAdapter } from "../types";

export const FDC_SR_URL = "https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip";
export const FDC_SR_DIR = "data/raw/fdc-sr-legacy/2018-04";
export const FDC_SNAPSHOT_FILES = ["food.csv", "nutrient.csv", "food_nutrient.csv", "food_portion.csv", "measure_unit.csv", "sr_legacy_food.csv"] as const;

/** Kirby nutrient → FDC nutrient number(s). Values in FDC units; `scale` converts to Kirby units. */
export const NUTRIENT_MAP: Partial<Record<NutrientId, { nbrs: string[]; scale?: number }>> = {
  energy_kcal: { nbrs: ["208"] },
  protein_g: { nbrs: ["203"] },
  fat_g: { nbrs: ["204"] },
  satfat_g: { nbrs: ["606"] },
  carb_g: { nbrs: ["205"] },
  fiber_g: { nbrs: ["291"] },
  calcium_mg: { nbrs: ["301"] },
  iron_mg: { nbrs: ["303"] },
  magnesium_mg: { nbrs: ["304"] },
  phosphorus_mg: { nbrs: ["305"] },
  potassium_mg: { nbrs: ["306"] },
  sodium_mg: { nbrs: ["307"] },
  zinc_mg: { nbrs: ["309"] },
  copper_mg: { nbrs: ["312"] },
  manganese_mg: { nbrs: ["315"] },
  selenium_ug: { nbrs: ["317"] },
  vit_a_ug: { nbrs: ["320"] }, // RAE
  retinol_ug: { nbrs: ["319"] }, // preformed vitamin A; the vitamin A UL applies to it
  vit_c_mg: { nbrs: ["401"] },
  thiamin_mg: { nbrs: ["404"] },
  riboflavin_mg: { nbrs: ["405"] },
  niacin_mg: { nbrs: ["406"] },
  vit_b6_mg: { nbrs: ["415"] },
  folate_ug: { nbrs: ["435"] }, // DFE
  folic_acid_ug: { nbrs: ["431"] }, // synthetic folic acid (fortified foods); the folate UL applies to it
  vit_b12_ug: { nbrs: ["418"] },
  vit_d_ug: { nbrs: ["328"] }, // D2 + D3
  vit_e_mg: { nbrs: ["323"] }, // alpha-tocopherol
  vit_k_ug: { nbrs: ["430"] }, // phylloquinone
  choline_mg: { nbrs: ["421"] },
  epa_dha_mg: { nbrs: ["629", "621"], scale: 1000 }, // EPA 20:5 n-3 + DHA 22:6 n-3, g → mg
};
/** Not in SR Legacy; curated in data/foods.curated.yaml. Never reported as "missing". */
export const CURATED_NUTRIENTS: NutrientId[] = ["added_sugar_g"];
/**
 * Not in SR Legacy and not curated: 0 in every food, never reported as "missing" (the engine treats a nutrient no food
 * supplies as having no source). iodine_ug waits for an iodine database adapter (see data/sources.yaml).
 */
export const NOT_IN_SR_LEGACY: NutrientId[] = ["iodine_ug"];
export const TRACKED_NBRS = new Set(Object.values(NUTRIENT_MAP).flatMap((m) => m!.nbrs));

export interface FdcRaw {
  fdcId: number;
  description: string;
  dataType: string;
  /** nutrient_nbr → amount (FDC units, per 100 g). */
  amounts: Record<string, number>;
  portions: Portion[];
  /** SR NDB number (sr_legacy_food.csv), zero-padded to 5 digits as other USDA tables print it. */
  ndbNumber?: string;
  checksum: string;
  /** From source.json when present in the snapshot. */
  retrievedAt?: string;
}

function file(files: RawFile[], name: string): string {
  const f = files.find((x) => basename(x.path) === name);
  if (!f) throw new Error(`FDC snapshot is missing ${name}`);
  return f.data.toString("utf8");
}

function parseFdc(files: RawFile[]): FdcRaw[] {
  const foods = parseCsv(file(files, "food.csv"));
  const nutrients = parseCsv(file(files, "nutrient.csv"));
  const fnText = file(files, "food_nutrient.csv");
  const portions = parseCsv(file(files, "food_portion.csv"));
  const units = new Map(parseCsv(file(files, "measure_unit.csv")).map((u) => [u.id!, u.name!]));
  const nbrById = new Map(nutrients.map((n) => [n.id!, String(n.nutrient_nbr).replace(/\.0+$/, "")]));
  const checksum = sha256(fnText);
  const src = files.find((x) => basename(x.path) === "source.json");
  const retrievedAt = src ? (JSON.parse(src.data.toString("utf8")) as { retrievedAt?: string }).retrievedAt : undefined;

  const byId = new Map<string, FdcRaw>();
  for (const f of foods) {
    byId.set(f.fdc_id!, { fdcId: Number(f.fdc_id), description: f.description!, dataType: f.data_type!, amounts: {}, portions: [], checksum, retrievedAt });
  }
  for (const r of parseCsv(fnText)) {
    const food = byId.get(r.fdc_id!);
    const nbr = nbrById.get(r.nutrient_id!);
    if (!food || !nbr || r.amount === "" || r.amount === undefined) continue;
    food.amounts[nbr] = Number(r.amount);
  }
  const srFile = files.find((x) => basename(x.path) === "sr_legacy_food.csv");
  for (const r of srFile ? parseCsv(srFile.data.toString("utf8")) : []) {
    const food = byId.get(r.fdc_id!);
    if (food && r.NDB_number) food.ndbNumber = r.NDB_number.trim().padStart(5, "0");
  }
  for (const p of portions) {
    const food = byId.get(p.fdc_id!);
    if (!food) continue;
    const unit = units.get(p.measure_unit_id!);
    const label = [unit && unit !== "undetermined" ? unit : "", p.portion_description, p.modifier]
      .map((s) => (s ?? "").trim())
      .filter(Boolean)
      .join(" ");
    const gramWeight = Number(p.gram_weight);
    const amount = Number(p.amount) || 1;
    if (gramWeight > 0) food.portions.push({ amount, label, gramWeight });
  }
  return [...byId.values()];
}

function normalizeFdc(raw: FdcRaw, edition: string, retrievedAt: string): Canonical<NutrientProfile>[] {
  const per100g = {} as Record<NutrientId, number>;
  const missing: NutrientId[] = [];
  const partial: string[] = [];
  for (const n of NUTRIENTS) {
    const m = NUTRIENT_MAP[n];
    if (!m) {
      per100g[n] = 0; // curated
      continue;
    }
    const present = m.nbrs.filter((nbr) => raw.amounts[nbr] !== undefined);
    if (present.length === 0) missing.push(n);
    else if (present.length < m.nbrs.length) partial.push(`${n} (only ${present.join("+")})`);
    const sum = present.reduce((s, nbr) => s + raw.amounts[nbr]!, 0);
    per100g[n] = Math.max(0, sum * (m.scale ?? 1));
  }
  const notes = [missing.length ? `missing: ${missing.join(", ")}` : "", partial.length ? `partial: ${partial.join(", ")}` : ""].filter(Boolean);
  return [
    {
      record: { fdcId: raw.fdcId, description: raw.description, dataType: raw.dataType, per100g, missing, portions: raw.portions, ...(raw.ndbNumber ? { ndbNumber: raw.ndbNumber } : {}) },
      provenance: {
        sourceId: "usda.fdc.sr-legacy",
        edition,
        locator: `FDC SR Legacy fdcId ${raw.fdcId} "${raw.description}"` + (notes.length ? `; ${notes.join("; ")}` : ""),
        retrievedAt: raw.retrievedAt ?? retrievedAt,
        rawChecksum: raw.checksum,
        status: "verified",
      },
    },
  ];
}

function readSourceJson(root: string): { retrievedAt?: string; zipSha256?: string } {
  const p = join(root, FDC_SR_DIR, "source.json");
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : {};
}

export function makeFdcSrLegacyAdapter(retrievedAt = "unknown"): SourceAdapter<FdcRaw, NutrientProfile> {
  const edition = "2018-04";
  return {
    id: "usda.fdc.sr-legacy.2018-04",
    kind: "nutrients",
    sourceId: "usda.fdc.sr-legacy",
    edition,
    rawFiles: [...FDC_SNAPSHOT_FILES, "source.json"].map((f) => `${FDC_SR_DIR}/${f}`),
    recordSchema: NutrientProfileZ,
    parse: parseFdc,
    normalize: (raw) => normalizeFdc(raw, edition, retrievedAt),
    refresh: refreshFdc,
  };
}

/** Adapter instance for tests / fixtures. scripts/ingest.ts builds one with the snapshot's retrievedAt. */
export const fdcSrLegacyAdapter = makeFdcSrLegacyAdapter("fixture");

export function fdcSrLegacyAdapterFor(_root: string) {
  return makeFdcSrLegacyAdapter("unknown"); // retrievedAt comes from the snapshot's source.json
}

/**
 * Download the bulk zip (cached in data/.download/), then write a filtered snapshot containing only
 * the curated fdcIds (ctx.options.fdcIds) and Kirby's tracked nutrients.
 */
async function refreshFdc(ctx: AdapterContext): Promise<{ changedFiles: string[]; notes: string[] }> {
  const fdcIds = new Set(((ctx.options?.fdcIds as number[]) ?? []).map(String));
  if (!fdcIds.size) throw new Error("refresh needs options.fdcIds (curated foods)");
  const dl = join(ctx.root, "data/.download");
  mkdirSync(dl, { recursive: true });
  const zipPath = join(dl, basename(FDC_SR_URL));
  if (!existsSync(zipPath)) {
    const res = await fetch(FDC_SR_URL);
    if (!res.ok) throw new Error(`download failed: ${res.status} ${FDC_SR_URL}`);
    writeFileSync(zipPath, Buffer.from(await res.arrayBuffer()));
  }
  const zip = readFileSync(zipPath);
  const zipSha = sha256(zip);
  const entries = unzipSync(new Uint8Array(zip), { filter: (f) => (FDC_SNAPSHOT_FILES as readonly string[]).includes(basename(f.name)) });
  const get = (name: string) => {
    const k = Object.keys(entries).find((e) => basename(e) === name);
    if (!k) throw new Error(`${name} not in zip`);
    return Buffer.from(entries[k]!).toString("utf8");
  };
  const header = (text: string) => text.slice(0, text.indexOf("\n")).replace(/\r$/, "").split(",").map((h) => h.replace(/^"|"$/g, ""));

  const nutrientText = get("nutrient.csv");
  const nutrients = parseCsv(nutrientText);
  const trackedIds = new Set(nutrients.filter((n) => TRACKED_NBRS.has(String(n.nutrient_nbr).replace(/\.0+$/, ""))).map((n) => n.id!));

  const outDir = join(ctx.root, FDC_SR_DIR);
  mkdirSync(outDir, { recursive: true });
  const write = (name: string, text: string, keep: (r: Record<string, string>) => boolean) => {
    const rows = parseCsv(text).filter(keep);
    const csv = toCsv(header(text), rows);
    writeFileSync(join(outDir, name), csv);
    return { name, rows: rows.length, sha256: sha256(csv) };
  };
  const files = [
    write("food.csv", get("food.csv"), (r) => fdcIds.has(r.fdc_id!)),
    write("nutrient.csv", nutrientText, (r) => trackedIds.has(r.id!)),
    write("food_nutrient.csv", get("food_nutrient.csv"), (r) => fdcIds.has(r.fdc_id!) && trackedIds.has(r.nutrient_id!)),
    write("food_portion.csv", get("food_portion.csv"), (r) => fdcIds.has(r.fdc_id!)),
    write("measure_unit.csv", get("measure_unit.csv"), () => true),
    write("sr_legacy_food.csv", get("sr_legacy_food.csv"), (r) => fdcIds.has(r.fdc_id!)),
  ];
  const foundIds = new Set(parseCsv(readFileSync(join(outDir, "food.csv"), "utf8")).map((r) => r.fdc_id!));
  const notFound = [...fdcIds].filter((id) => !foundIds.has(id));
  const prev = readSourceJson(ctx.root);
  const source = {
    url: FDC_SR_URL,
    zipSha256: zipSha,
    retrievedAt: new Date().toISOString().slice(0, 10),
    filter: "food rows for fdcIds in data/foods.curated.yaml; food_nutrient rows for Kirby-tracked nutrients only",
    files,
  };
  writeFileSync(join(outDir, "source.json"), JSON.stringify(source, null, 2) + "\n");
  const notes = [`zip ${zipSha}${prev.zipSha256 && prev.zipSha256 !== zipSha ? ` (CHANGED from ${prev.zipSha256})` : ""}`];
  if (notFound.length) notes.push(`fdcIds not found in SR Legacy: ${notFound.join(", ")}`);
  return { changedFiles: [...files.map((f) => `${FDC_SR_DIR}/${f.name}`), `${FDC_SR_DIR}/source.json`], notes };
}
