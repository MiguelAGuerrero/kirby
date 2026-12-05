/**
 * data/pairings.yaml → public/data/pairings.v1.json (SPEC §5.19, Build a meal). Fails on a food id missing from the
 * categories or in two of them, an unknown category or source in a pair, or a weight outside -1..1.
 *
 *   npx tsx scripts/build-pairings.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { PairingsFileZ, type PairingsFile } from "../src/app/pairings";

interface YamlPair { a: string; b: string; weight: number; breakfast?: number; main?: number; source: string; note?: string }
interface YamlFile { sources: Array<{ id: string }>; categories: Record<string, string[]>; pairs: YamlPair[]; mealStyle?: { breakfastShare?: Record<string, number> }; onePerMeal?: Record<string, string[]> }

export function buildPairings(root: string): PairingsFile {
  const y = parse(readFileSync(join(root, "data/pairings.yaml"), "utf8")) as YamlFile;
  const foodIds = new Set((JSON.parse(readFileSync(join(root, "public/data/foods.v1.json"), "utf8")) as { foods: Array<{ id: string }> }).foods.map((f) => f.id));
  const errors: string[] = [];
  const seen = new Map<string, string>();
  for (const [c, ids] of Object.entries(y.categories)) for (const id of ids) {
    if (!foodIds.has(id)) errors.push(`category ${c}: unknown food ${id}`);
    if (seen.has(id)) errors.push(`food ${id} in ${seen.get(id)} and ${c}`);
    seen.set(id, c);
  }
  for (const id of foodIds) if (!seen.has(id)) errors.push(`food ${id} is in no category`);
  const sources = new Set(y.sources.map((s) => s.id));
  for (const p of y.pairs) {
    if (!(p.a in y.categories) || !(p.b in y.categories)) errors.push(`pair ${p.a}+${p.b}: unknown category`);
    for (const s of p.source.split("+")) if (!sources.has(s)) errors.push(`pair ${p.a}+${p.b}: unknown source ${s}`);
  }
  for (const [g, cs] of Object.entries(y.onePerMeal ?? {})) for (const c of cs) if (!(c in y.categories)) errors.push(`onePerMeal ${g}: unknown category ${c}`);
  if (errors.length) throw new Error(`data/pairings.yaml:\n  ${errors.join("\n  ")}`);
  return PairingsFileZ.parse({
    version: 1,
    categories: y.categories,
    pairs: y.pairs.map((p) => [p.a, p.b, p.weight, p.breakfast ?? null, p.main ?? null, /^same role/.test(p.note ?? "")]),
    breakfastShare: y.mealStyle?.breakfastShare ?? {},
    onePerMeal: y.onePerMeal ?? {},
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = buildPairings(process.cwd());
  writeFileSync("public/data/pairings.v1.json", JSON.stringify(out));
  console.log(`Wrote public/data/pairings.v1.json: ${out.pairs.length} pairs over ${Object.keys(out.categories).length} categories`);
}
