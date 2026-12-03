/**
 * Writes the committed FNDDS snapshot (data/raw/fdc-fndds/2021-2023) from a downloaded FoodData Central
 * "Survey (FNDDS)" CSV release: only the survey foods data/portions.yaml names, and every survey food their recipes
 * nest (expanded to leaves), so the build can recompute every FNDDS portion offline.
 *
 *   curl -L -o /some/empty/dir/survey.zip https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_survey_food_csv_2024-10-31.zip
 *   unzip it there, then: npx tsx scripts/fndds-snapshot.ts /some/empty/dir/FoodData_Central_survey_food_csv_2024-10-31 sha256:<zip>
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse as parseYaml } from "yaml";
import { parseCsv } from "../ingest/lib/csv";

export const FNDDS_URL = "https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_survey_food_csv_2024-10-31.zip";
const OUT = "data/raw/fdc-fndds/2021-2023";

const csvCell = (v: string) => `"${v.replace(/"/g, '""')}"`;
const toCsv = (rows: Record<string, string>[], header: string[]) => [header.map(csvCell).join(","), ...rows.map((r) => header.map((h) => csvCell(r[h] ?? "")).join(","))].join("\n") + "\n";

function main(dir: string, zipSha: string) {
  const read = (f: string) => parseCsv(readFileSync(join(dir, f), "utf8"));
  const portions = parseYaml(readFileSync("data/portions.yaml", "utf8")) as { dishes: Record<string, { fndds?: number }> };
  const survey = read("survey_fndds_food.csv");
  const byCode = new Map(survey.map((r) => [r.food_code!, r]));
  const inputs = read("input_food.csv");
  const inputsBy = new Map<string, Record<string, string>[]>();
  for (const r of inputs) inputsBy.set(r.fdc_id!, [...(inputsBy.get(r.fdc_id!) ?? []), r]);
  const keep = new Set<string>();
  const visit = (code: string) => {
    const s = byCode.get(code);
    if (!s || keep.has(s.fdc_id!)) return;
    keep.add(s.fdc_id!);
    for (const r of inputsBy.get(s.fdc_id!) ?? []) visit(r.sr_code!);
  };
  for (const d of Object.values(portions.dishes)) if (d.fndds) visit(String(d.fndds));
  mkdirSync(OUT, { recursive: true });
  const files: Array<{ name: string; rows: number; sha256: string }> = [];
  for (const name of ["food.csv", "survey_fndds_food.csv", "input_food.csv", "food_portion.csv"]) {
    const rows = read(name);
    const header = Object.keys(rows[0]!);
    const text = toCsv(rows.filter((r) => keep.has(r.fdc_id!)), header);
    writeFileSync(join(OUT, name), text);
    files.push({ name, rows: text.split("\n").length - 2, sha256: "sha256:" + createHash("sha256").update(text).digest("hex") });
  }
  const source = {
    url: FNDDS_URL,
    zipSha256: zipSha,
    retrievedAt: new Date().toISOString().slice(0, 10),
    edition: "FNDDS 2021-2023 (FoodData Central survey foods, 2024-10-31 release)",
    filter: "survey foods named in data/portions.yaml and every survey food their recipes nest (input_food sr_code = a food_code), with their input_food and food_portion rows",
    files,
  };
  writeFileSync(join(OUT, "source.json"), JSON.stringify(source, null, 2) + "\n");
  console.log(`wrote ${OUT}: ${keep.size} survey foods`);
}

if (process.argv[1]?.endsWith("fndds-snapshot.ts")) main(process.argv[2]!, process.argv[3] ?? "unknown");
