/**
 * Builds public/data/matrix.v1.json: the active-set cache (SPEC §5.8).
 * Each cell (eating pattern × life stage × kcal × protein band × macro preset) stores the food SET
 * of a lean and a full cost variant, solved for a reference adult; QA scores the reconstructed basket.
 *
 *   npx tsx scripts/build-matrix.ts [--workers 4] [--quick]
 *
 * Resumable: each solved cell is saved under .cache/matrix/<inputs hash>/, and a later run skips cells already there.
 * The hash covers the data files, the engine source and this script, so any change to them starts afresh.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { DishesFileZ, FoodsFileZ, ReferenceFileZ, type DishesFile, type DriRow, type EatingPattern, type Food, type NutrientId } from "../src/data/schema";
import { encodeSet, PROTEIN_BANDS, type CellTuple, type MatrixFile, type Variant, type VariantTuple } from "../src/engine/matrix";
import { plan } from "../src/engine/optimize";
import { hei2020, kirbyMedas } from "../src/engine/quality";
import { defaultProfile } from "../src/engine/targets";
import { templateFor } from "../src/engine/templates";
import type { MacroPresetId, Profile } from "../src/engine/types";

const FOODS_PATH = "public/data/foods.v1.json";
const REF_PATH = "public/data/reference.v1.json";
// Dish data only decides which rare foods count as uncommon (SPEC §5.17), as in the app; reference cells pick no cuisine.
const DISHES_PATH = "public/data/dishes.v1.json";
const OUT = "public/data/matrix.v1.json";
const PRESET_SHARE: Record<MacroPresetId, number> = { higher_carb: 0.75, balanced: 0.6, lower_carb: 0.45, low_carb: 0.3 };
const PATTERNS: EatingPattern[] = ["omnivore", "pescatarian", "vegetarian", "vegan"];
const PRESETS: MacroPresetId[] = ["higher_carb", "balanced", "lower_carb", "low_carb"];

interface CellSpec {
  pattern: EatingPattern;
  stage: "standard" | "preg_lact";
  kcal: number;
  band: number;
  preset: MacroPresetId;
}

/** Where solved cells are kept between runs: one folder per set of inputs (data, engine source, this script). */
function cacheDir(): string {
  const h = createHash("sha256");
  const files = [FOODS_PATH, REF_PATH, DISHES_PATH, "scripts/build-matrix.ts", "src/data/schema.ts"];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (p.endsWith(".ts") && !p.endsWith(".test.ts")) files.push(p);
    }
  };
  walk("src/engine");
  for (const f of files) h.update(f).update(readFileSync(f));
  return join(".cache", "matrix", h.digest("hex").slice(0, 16));
}

const cellKey = (c: CellSpec) => `${c.pattern}-${c.stage}-${c.kcal}-${c.band}-${c.preset}`;

function grid(quick: boolean): CellSpec[] {
  const out: CellSpec[] = [];
  const levels = quick ? [2000, 2800] : [1600, 2000, 2400, 2800, 3200];
  for (const pattern of PATTERNS)
    for (const preset of PRESETS)
      for (let band = 0; band < PROTEIN_BANDS.length; band++) {
        for (const kcal of levels) out.push({ pattern, stage: "standard", kcal, band, preset });
        if (!quick && band >= 2) for (const kcal of [3600, 4000]) out.push({ pattern, stage: "standard", kcal, band, preset });
      }
  if (!quick)
    for (const pattern of PATTERNS)
      for (const kcal of [2000, 2400, 2800])
        for (const band of [0, 1])
          for (const preset of ["higher_carb", "balanced"] as MacroPresetId[]) out.push({ pattern, stage: "preg_lact", kcal, band, preset });
  return out;
}

/** Stricter of male and female values across 19–50 (or pregnancy + lactation), written under one group key. */
function referenceDri(dri: DriRow[], stage: CellSpec["stage"]): DriRow[] {
  const groups = stage === "standard" ? ["m19_30", "f19_30", "m31_50", "f31_50"] : ["preg19_30", "preg31_50", "lact19_30", "lact31_50"];
  const target = stage === "standard" ? "f19_30" : "preg19_30";
  const byN = new Map<NutrientId, DriRow>();
  for (const r of dri.filter((x) => groups.includes(x.group))) {
    const cur = byN.get(r.nutrient);
    if (!cur) {
      byN.set(r.nutrient, { ...r, group: target as DriRow["group"] });
      continue;
    }
    const min = Math.max(cur.min ?? 0, r.min ?? 0) || undefined;
    const ul = cur.ul !== undefined && r.ul !== undefined ? Math.min(cur.ul, r.ul) : cur.ul ?? r.ul;
    byN.set(r.nutrient, { ...cur, ...(min !== undefined ? { min } : {}), ...(ul !== undefined ? { ul } : {}) });
  }
  return [...byN.values()];
}

function referenceProfile(c: CellSpec): Profile {
  const proteinG = Math.round((PROTEIN_BANDS[c.band]! * c.kcal) / 4);
  return defaultProfile({
    ageYears: 30,
    sex: "female",
    weightKg: 70,
    lifeStage: c.stage === "preg_lact" ? "pregnant" : "none",
    trimester: c.stage === "preg_lact" ? 2 : undefined,
    eatingPattern: c.pattern,
    macro: { presetId: c.preset, carbShareOfRemainder: PRESET_SHARE[c.preset] },
    overrides: { kcal: c.kcal, proteinGPerDay: proteinG },
    budget: { amount: 10_000, period: "weekly" },
  });
}

async function solveCell(c: CellSpec, foods: Food[], dri: DriRow[], patterns: ReturnType<typeof ReferenceFileZ.parse>["patterns"], dishes: DishesFile) {
  const profile = referenceProfile(c);
  const rdri = referenceDri(dri, c.stage);
  const template = templateFor(patterns, { eatingPattern: c.pattern, kcal: c.kcal, carbShare: PRESET_SHARE[c.preset] });
  // Work-limited (node caps, time only as a backstop): the same data gives the same matrix on any machine.
  const base = { profile, foods, dri: rdri, dishes, workLimit: { nodes: 2, backstopSec: 60 } };
  const variants: Array<{ variant: Variant; ids: string[]; cost: number; hei: number; medas: number; driMet: boolean }> = [];
  const byId = new Map(foods.map((f) => [f.id, f]));
  for (const variant of ["lean", "full"] as Variant[]) {
    const bp = await plan({ ...base, mode: "stretch", template, budgetTolerance: variant === "full" ? 1.0 : 0.05, stretchSlack: variant === "full" ? 0.002 : 0.3 });
    if (bp.status === "infeasible" || !bp.items.length) continue;
    const ids = bp.items.map((i) => i.foodId);
    // QA on the reconstructed basket (what users get): fixed-set LP over the stored set
    const rec = await plan({ ...base, mode: "stretch", fixedSet: ids, template, budgetTolerance: variant === "full" ? 1.0 : 0.05, stretchSlack: variant === "full" ? 0.002 : 0.3 });
    const grams = new Map(rec.items.map((i) => [i.foodId, i.gramsPerDay]));
    variants.push({
      variant,
      ids,
      cost: Math.round(rec.totals.cost * 100) / 100,
      hei: hei2020(grams, byId).total,
      medas: kirbyMedas(grams, byId, c.pattern).met,
      driMet: rec.targetsMet === rec.targetsCounted,
    });
  }
  return { cell: c, variants };
}

/** Top-3 same-group substitutes per food by cosine similarity on target-normalized nutrients, price-adjusted. */
function substitutes(foods: Food[]): number[][] {
  const keys: NutrientId[] = ["protein_g", "fiber_g", "calcium_mg", "iron_mg", "potassium_mg", "magnesium_mg", "vit_c_mg", "vit_a_ug", "vit_d_ug", "vit_b12_ug", "folate_ug", "epa_dha_mg", "energy_kcal"];
  const norm: Record<string, number> = { protein_g: 50, fiber_g: 30, calcium_mg: 1000, iron_mg: 18, potassium_mg: 3400, magnesium_mg: 400, vit_c_mg: 90, vit_a_ug: 900, vit_d_ug: 15, vit_b12_ug: 2.4, folate_ug: 400, epa_dha_mg: 250, energy_kcal: 2000 };
  const vec = (f: Food) => keys.map((k) => f.per100g[k] / norm[k]!);
  const cos = (a: number[], b: number[]) => {
    let d = 0, na = 0, nb = 0;
    for (let i = 0; i < a.length; i++) { d += a[i]! * b[i]!; na += a[i]! ** 2; nb += b[i]! ** 2; }
    return na && nb ? d / Math.sqrt(na * nb) : 0;
  };
  return foods.map((f) => {
    const vf = vec(f);
    return foods
      .map((g, j) => ({ j, g }))
      .filter(({ g }) => g.id !== f.id && g.group === f.group)
      .map(({ j, g }) => ({ j, s: cos(vf, vec(g)) }))
      .sort((a, b) => b.s - a.s)
      .slice(0, 3)
      .map((x) => x.j);
  });
}

async function main() {
  const args = process.argv.slice(2);
  const quick = args.includes("--quick");
  const nWorkers = Number(args[args.indexOf("--workers") + 1]) || Math.max(1, cpus().length);
  const foodsRaw = readFileSync(FOODS_PATH, "utf8");
  const foods = FoodsFileZ.parse(JSON.parse(foodsRaw)).foods;
  const refParsed = ReferenceFileZ.parse(JSON.parse(readFileSync(REF_PATH, "utf8")));
  const cells = grid(quick);
  const cache = cacheDir();
  const done = existsSync(cache) ? readdirSync(cache).length : 0;
  console.log(`Building ${cells.length} cells with ${nWorkers} workers (${done} already solved in ${cache})…`);
  const t0 = Date.now();
  const shardFiles = Array.from({ length: nWorkers }, (_, i) => join(tmpdir(), `kirby-matrix-shard-${process.pid}-${i}.json`));
  await Promise.all(
    shardFiles.map(
      (file, i) =>
        new Promise<void>((resolve, reject) => {
          const child = spawn(process.execPath, ["--import", "tsx", "scripts/build-matrix.ts", "--shard", String(i), "--of", String(nWorkers), "--out", file, ...(quick ? ["--quick"] : [])], { stdio: ["ignore", "inherit", "inherit"] });
          child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`shard ${i} exited with ${code}`))));
        }),
    ),
  );
  const results = shardFiles.flatMap((f) => JSON.parse(readFileSync(f, "utf8")) as Awaited<ReturnType<typeof solveCell>>[]);
  // De-duplicate sets
  const idIndex = new Map(foods.map((f, i) => [f.id, i]));
  const setIndex = new Map<string, number>();
  const sets: string[] = [];
  const cellsOut: CellTuple[] = [];
  let failed = 0;
  for (const r of results) {
    const vs: VariantTuple[] = [];
    for (const v of r.variants) {
      const enc = encodeSet(v.ids.map((id) => idIndex.get(id)!).sort((a, b) => a - b));
      if (!setIndex.has(enc)) { setIndex.set(enc, sets.length); sets.push(enc); }
      vs.push([v.variant, setIndex.get(enc)!, v.cost, Math.round(v.hei), v.medas, v.driMet]);
    }
    if (!vs.length) failed++;
    cellsOut.push([r.cell.pattern, r.cell.stage, r.cell.kcal, r.cell.band, r.cell.preset, vs.length ? "ok" : "infeasible", vs]);
  }
  // Quality gate (backend audit P0): structural failures fail the build; quality is summarized in the manifest.
  const allVariants = results.flatMap((r) => r.variants.map((v) => ({ ...v, pattern: r.cell.pattern })));
  const structural = allVariants.filter((v) => v.ids.length < 8 || v.hei < 60);
  const qaSummary = {
    variants: allVariants.length,
    tombstones: failed,
    heiBelow80: allVariants.filter((v) => v.hei < 80).length,
    fullMissingDri: allVariants.filter((v) => v.variant === "full" && !v.driMet).map((v) => v.pattern).reduce<Record<string, number>>((acc, k) => ((acc[k] = (acc[k] ?? 0) + 1), acc), {}),
  };
  if (structural.length) {
    console.error(`Quality gate failed: ${structural.length} variants have < 8 foods or HEI < 60`);
    process.exit(1);
  }
  const matrix: MatrixFile = {
    version: 1,
    manifest: {
      // Content hashes of the parsed data (not the raw file, whose generatedAt changes every build).
      foodsHash: createHash("sha256").update(JSON.stringify(foods)).digest("hex").slice(0, 16),
      referenceHash: createHash("sha256").update(JSON.stringify({ dri: refParsed.dri, patterns: refParsed.patterns })).digest("hex").slice(0, 16),
      qa: qaSummary,
      builtAt: new Date().toISOString(),
      solver: "highs-1.16.0",
      kcalLevels: [...new Set(cells.map((c) => c.kcal))].sort((a, b) => a - b),
      proteinBands: PROTEIN_BANDS,
    },
    foodIds: foods.map((f) => f.id),
    sets,
    substitutes: substitutes(foods),
    cells: cellsOut,
  };
  const json = JSON.stringify(matrix);
  writeFileSync(OUT, json);
  const gz = gzipSync(json).length;
  const heis = results.flatMap((r) => r.variants.map((v) => v.hei));
  const lowHei = heis.filter((h) => h < 80).length;
  console.log(`Wrote ${OUT}: ${(json.length / 1024).toFixed(1)} KB raw, ${(gz / 1024).toFixed(1)} KB gzip; ${sets.length} unique sets for ${heis.length} variants; ${failed} tombstones; HEI<80: ${lowHei}; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (gz > 50 * 1024) {
    console.error("Matrix exceeds the 50 KB compressed bundle budget");
    process.exit(1);
  }
}

const argv = process.argv.slice(2);
if (argv.includes("--shard")) {
  (async () => {
    const shard = Number(argv[argv.indexOf("--shard") + 1]);
    const of = Number(argv[argv.indexOf("--of") + 1]);
    const out = argv[argv.indexOf("--out") + 1]!;
    const foods = FoodsFileZ.parse(JSON.parse(readFileSync(FOODS_PATH, "utf8"))).foods;
    const ref = ReferenceFileZ.parse(JSON.parse(readFileSync(REF_PATH, "utf8")));
    const dishes = DishesFileZ.parse(JSON.parse(readFileSync(DISHES_PATH, "utf8")));
    const mine = grid(argv.includes("--quick")).filter((_, i) => i % of === shard);
    const cache = cacheDir();
    mkdirSync(cache, { recursive: true });
    const res = [];
    for (const [k, c] of mine.entries()) {
      const file = join(cache, `${cellKey(c)}.json`);
      if (existsSync(file)) { res.push(JSON.parse(readFileSync(file, "utf8")) as Awaited<ReturnType<typeof solveCell>>); continue; }
      const r = await solveCell(c, foods, ref.dri, ref.patterns, dishes);
      // Write then rename, so a run stopped mid-write never leaves a half-written cell behind.
      writeFileSync(`${file}.tmp`, JSON.stringify(r));
      renameSync(`${file}.tmp`, file);
      res.push(r);
      if (k % 10 === 0) console.log(`[shard ${shard}] ${k + 1}/${mine.length}`);
    }
    writeFileSync(out, JSON.stringify(res));
  })().catch((e) => {
    console.error(e);
    process.exit(1);
  });
} else {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
