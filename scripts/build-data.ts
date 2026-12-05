/**
 * Build step: canonical adapter outputs + curated YAML → public/data/foods.v1.json and public/data/reference.v1.json,
 * then data/{cuisines,dishes,pantry}.yaml → public/data/dishes.v1.json (scripts/lib/dishes.ts, SPEC §5.14).
 *
 * Inputs:  data/canonical/{nutrients,pattern-table,dri,storage,iodine}.json (scripts/ingest.ts), data/foods.curated.yaml,
 *          data/canonical/usual.json (scripts/usual/nhanes.py, SPEC §5.17),
 *          data/foodkeeper-map.yaml (perishability), data/iodine-map.yaml (iodine_ug), data/citations.yaml, data/sources.yaml.
 * Checks:  every output validates against src/data/schema.ts (FoodsFileZ, ReferenceFileZ) or the build fails.
 *          KIRBY_STRICT=1 additionally fails on any provenance status "recalled" and on any referenced citation
 *          (citationIds, or a provenance sourceId mapped in data/sources.yaml) with verified: false.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import {
  CitationZ,
  DishesFileZ,
  FoodsFileZ,
  NUTRIENTS,
  ReferenceFileZ,
  type Citation,
  type DriRow,
  type Food,
  type FoodsFile,
  type DishesFile,
  type PatternTableRow,
  type Provenance,
  type ReferenceFile,
  type TemplateGroupId,
} from "../src/data/schema";
import type { Canonical } from "../ingest/types";
import type { NutrientProfile } from "../ingest/canonical";
import { sha256 } from "../ingest/lib/run";
import { parseCurated, patternsFor, type CuratedFood } from "./lib/curated";
import { checkFoodkeeperMap, parseFoodkeeperMap, perishabilityFor, type PerishabilityResult } from "./lib/foodkeeper-map";
import type { IodineFood, StorageLife } from "../ingest/canonical";
import { checkIodineMap, iodineFor, parseIodineMap, type IodineResult } from "./lib/iodine-map";
import type { AmsRetailPrice, BlsAveragePrice, CpiSeries, RetailPrice } from "../ingest/canonical";
import { buildDishes, strictDishProblems } from "./lib/dishes";
import { buildPortions, type FnddsSnapshot, type RaccSnapshot } from "./lib/portions";
import { checkPriceMap, ESTIMATE_OBSERVED, estimateFor, mergePriceHistory, parsePriceMap, priceFor, staleWithoutFallback, type PriceHistoryRow, type PriceResult, type PriceSources } from "./lib/price-map";

export const DATA_VERSION = 1;
export const PRICE_OBSERVED = ESTIMATE_OBSERVED;
export const CURATED_RETRIEVED = "2026-11-27";

/** 3 significant figures, which is finer than the analytical uncertainty of any SR Legacy value. */
export function round(x: number, sig = 3): number {
  if (!Number.isFinite(x) || x === 0) return 0;
  return Number(x.toPrecision(sig));
}

export interface BuildOptions {
  curatedChecksum?: string;
  /** From data/foodkeeper-map.yaml + data/canonical/storage.json (perishabilityFor). Absent → curated shelf value. */
  perishability?: PerishabilityResult;
  /** From data/iodine-map.yaml + data/canonical/iodine.json (iodineFor). Absent → the nutrients source's iodine_ug (0 from SR Legacy). */
  iodine?: IodineResult;
  /** From data/price-map.yaml + data/canonical/{bls-prices,prices,cpi}.json (priceFor). Absent → the curated price estimate. */
  price?: PriceResult;
  /** The curated estimate indexed to its CPI category (estimateFor). Used when `price` is absent; absent → the estimate as curated. */
  estimate?: { quote: NonNullable<Food["defaultPrice"]>; locator: string };
}

export function buildFood(c: CuratedFood, nutrients: Canonical<NutrientProfile>, opts: BuildOptions = {}): Food {
  if (nutrients.record.fdcId !== c.fdcId) throw new Error(`${c.id}: nutrient profile fdcId ${nutrients.record.fdcId} != curated fdcId ${c.fdcId}`);
  const checksum = opts.curatedChecksum ?? "sha256:" + "0".repeat(64);
  const per100g = {} as Food["per100g"];
  for (const n of NUTRIENTS) per100g[n] = round(n === "added_sugar_g" ? c.sugar : nutrients.record.per100g[n] ?? 0);
  if (opts.iodine) per100g.iodine_ug = round(opts.iodine.value);

  const equiv: Food["equiv"] = {};
  for (const [g, gramsPerEq] of Object.entries(c.eq) as [TemplateGroupId, number][]) {
    equiv[g] = round(100 / gramsPerEq, 4); // oils: grams of oil per 100 g
  }

  const caps: Food["caps"] = { minServingG: c.caps[0], maxGPerDay: c.caps[1] };
  if (c.capsExtra?.week) caps.maxGPerWeek = c.capsExtra.week;
  if (c.capsExtra?.serving) caps.maxGPerServing = c.capsExtra.serving;

  const tags: Food["tags"] = { allergens: c.allergens, patternOk: patternsFor(c.pat) };
  if (c.cross?.length) tags.crossContactCommon = c.cross;
  if (c.plantKey) tags.plantKey = c.plantKey;
  if (c.pregnancyCaution) tags.pregnancyCaution = true;
  if (c.fortified?.length) tags.fortified = c.fortified;
  if (c.fishMercury) tags.fishMercury = c.fishMercury;
  if (c.redMeat) tags.redMeat = true;
  if (c.processedMeat) tags.processedMeat = true;
  if (c.liver) tags.liver = true;

  let perishability: Food["perishability"] = { shelfDays: c.shelf };
  if (c.frozenAlt) perishability.frozenAltId = c.frozenAlt;
  if (c.cannedAlt) perishability.cannedAltId = c.cannedAlt;
  const fromFoodkeeper = opts.perishability?.mapped === true;
  if (opts.perishability) perishability = opts.perishability.perishability;

  const curatedProv = (sourceId: string, status: Provenance["status"], locator: string): Provenance => ({
    sourceId,
    edition: "kirby-curated-v1",
    locator,
    retrievedAt: CURATED_RETRIEVED,
    rawChecksum: checksum,
    status,
  });
  const eqGroups = Object.keys(c.eq);
  const provenance: Provenance[] = [nutrients.provenance];
  if (opts.iodine) provenance.push(opts.iodine.provenance);
  if (eqGroups.length)
    provenance.push(
      curatedProv("kirby.equivalents", c.eqStatus, `equiv ${eqGroups.join(", ")} from DGA 2020-2025 Table A3-2 footnote c quantity equivalents; ${c.eqNote}`),
    );
  if (opts.perishability) provenance.push(...opts.perishability.provenance);
  provenance.push(curatedProv("kirby.curation", "estimate", `data/foods.curated.yaml ${c.id}: refusePct, caps, purchase units${c.sugar ? ", added_sugar_g" : ""}${fromFoodkeeper ? "" : ", shelfDays"}`));
  const knowHow = [c.absorb && `absorb ${Object.entries(c.absorb).map(([n, k]) => `${n} ×${k}`).join(", ")}`, c.iAs !== undefined && `iAsUgPerG ${c.iAs}`].filter(Boolean);
  if (knowHow.length) provenance.push(curatedProv("kirby.know-how", "estimate", `${knowHow.join("; ")}: reports/Conventional food wisdom catalogue.md`));
  if (opts.price) provenance.push(opts.price.provenance);
  else provenance.push(curatedProv("kirby.price-estimate", "estimate", opts.estimate?.locator ?? `curated US national price estimate, ${PRICE_OBSERVED}, per ${c.price[1]}`));

  const food: Food = {
    id: c.id,
    name: c.name,
    group: c.group,
    fdcId: c.fdcId,
    per100g,
    equiv,
    purchaseUnits: c.units.map(([label, grams, kind]) => ({ label, grams, kind })),
    refusePct: c.refuse,
    caps,
    perishability,
    tags,
    defaultPrice: opts.price?.quote ?? opts.estimate?.quote ?? { amount: c.price[0], unitLabel: c.price[1], source: "estimate", observedDate: PRICE_OBSERVED, region: "US national" },
    provenance,
  };
  if (c.pq) food.proteinQuality = c.pq;
  if (c.absorb) food.absorb = c.absorb;
  if (c.iAs !== undefined) food.iAsUgPerG = c.iAs;
  return food;
}

export function buildReference(dri: Canonical<DriRow>[], patterns: Canonical<Omit<PatternTableRow, "provenance">>[], citations: Citation[], generatedAt = new Date().toISOString()): ReferenceFile {
  return {
    version: DATA_VERSION,
    generatedAt,
    dri: dri.map((c) => ({ ...c.record, provenance: c.provenance })),
    patterns: patterns.map((c) => ({ ...c.record, amount: round(c.record.amount, 4), provenance: c.provenance })),
    citations,
  };
}

/**
 * Production checks (SPEC §3.4, §7.3). Returns problems; the caller fails in strict mode or warns otherwise.
 * Throws immediately on dangling citation ids (a broken reference is never acceptable).
 */
export function strictCheck(foods: Food[], ref: ReferenceFile, sourceCitations: Record<string, string | null>, extra: Array<{ where: string; provenance: Provenance }> = []): { errors: string[]; counts: Record<string, number> } {
  const byId = new Map(ref.citations.map((c) => [c.id, c]));
  const errors: string[] = [];
  const counts: Record<string, number> = {};
  const seenUnverified = new Set<string>();
  const needCitation = (id: string, where: string) => {
    const c = byId.get(id);
    if (!c) throw new Error(`${where}: unknown citation "${id}"`);
    if (!c.verified && !seenUnverified.has(id)) {
      seenUnverified.add(id);
      errors.push(`${where}: references unverified citation "${id}"`);
    }
  };
  const checkProv = (p: Provenance, where: string) => {
    counts[p.status] = (counts[p.status] ?? 0) + 1;
    if (p.status === "recalled") errors.push(`${where}: provenance status recalled (${p.locator.slice(0, 120)})`);
    if (!(p.sourceId in sourceCitations)) errors.push(`${where}: sourceId "${p.sourceId}" has no entry in data/sources.yaml sourceCitations`);
    const cid = sourceCitations[p.sourceId];
    if (cid) needCitation(cid, `source ${p.sourceId}`);
  };
  for (const f of foods) f.provenance.forEach((p) => checkProv(p, `food ${f.id}`));
  for (const r of ref.dri) {
    checkProv(r.provenance, `dri ${r.nutrient} ${r.group}`);
    r.citationIds.forEach((id) => needCitation(id, `dri ${r.nutrient} ${r.group}`));
  }
  for (const r of ref.patterns) checkProv(r.provenance, `pattern ${r.patternId} ${r.kcalLevel} ${r.group}`);
  for (const e of extra) checkProv(e.provenance, e.where);
  return { errors, counts };
}

/** data/portions.yaml with the committed FNDDS and RACC snapshots (SPEC §5.14 "Portions"). */
export function loadPortions(root: string, dishes: DishesFile["dishes"], foods: Food[], generatedAt: string) {
  const fdir = join(root, "data/raw/fdc-fndds/2021-2023");
  const rdir = join(root, "data/raw/fda-racc/2026-12");
  const snap: FnddsSnapshot = {
    food: readFileSync(join(fdir, "food.csv"), "utf8"),
    survey: readFileSync(join(fdir, "survey_fndds_food.csv"), "utf8"),
    input: readFileSync(join(fdir, "input_food.csv"), "utf8"),
    portion: readFileSync(join(fdir, "food_portion.csv"), "utf8"),
    source: readJson(join(fdir, "source.json")),
  };
  const rsrc = readJson<{ edition: string; retrievedAt: string; files: Array<{ name: string; sha256: string }> }>(join(rdir, "source.json"));
  const sum = (name: string) => rsrc.files.find((f) => f.name === name)?.sha256 ?? "sha256:" + "0".repeat(64);
  const racc: RaccSnapshot = { edition: rsrc.edition, retrievedAt: rsrc.retrievedAt, checksums: { fda: sum("section-101.12.xml"), fsisMeat: sum("9cfr-317.312.xml"), fsisPoultry: sum("9cfr-381.412.xml") } };
  const text = readFileSync(join(root, "data/portions.yaml"), "utf8");
  return buildPortions(text, snap, racc, dishes, foods, generatedAt.slice(0, 10), sha256(text));
}

// ---------------------------------------------------------------- CLI

const CitationsFileZ = z.object({ citations: z.array(CitationZ) });
const SourcesFileZ = z.object({ sourceCitations: z.record(z.string(), z.string().nullable()) }).passthrough();

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

export function buildAll(root: string, { strict = process.env.KIRBY_STRICT === "1", log = console.log } = {}): { foods: FoodsFile; reference: ReferenceFile; dishes: DishesFile } {
  const curatedText = readFileSync(join(root, "data/foods.curated.yaml"), "utf8");
  const curated = parseCurated(curatedText);
  const nutrients = readJson<{ records: Canonical<NutrientProfile>[] }>(join(root, "data/canonical/nutrients.json")).records;
  const patterns = readJson<{ records: Canonical<Omit<PatternTableRow, "provenance">>[] }>(join(root, "data/canonical/pattern-table.json")).records;
  const dri = readJson<{ records: Canonical<DriRow>[] }>(join(root, "data/canonical/dri.json")).records;
  const citations = CitationsFileZ.parse(parseYaml(readFileSync(join(root, "data/citations.yaml"), "utf8"))).citations;
  const sources = SourcesFileZ.parse(parseYaml(readFileSync(join(root, "data/sources.yaml"), "utf8")));
  const generatedAt = new Date().toISOString();
  const storage = readJson<{ records: Canonical<StorageLife>[] }>(join(root, "data/canonical/storage.json")).records;
  const storageById = new Map(storage.map((s) => [s.record.productId, s]));
  const mapText = readFileSync(join(root, "data/foodkeeper-map.yaml"), "utf8");
  const fkMap = parseFoodkeeperMap(mapText);
  const mapErrors = checkFoodkeeperMap(curated, fkMap, storageById);
  if (mapErrors.length) throw new Error(`data/foodkeeper-map.yaml: ${mapErrors.length} problem(s):\n  ` + mapErrors.join("\n  "));
  const mapChecksum = sha256(mapText);
  const iodineRecords = readJson<{ records: Canonical<IodineFood>[] }>(join(root, "data/canonical/iodine.json")).records;
  const iodineById = new Map(iodineRecords.map((r) => [r.record.dbId, r]));
  const iodineMap = parseIodineMap(readFileSync(join(root, "data/iodine-map.yaml"), "utf8"));

  const records = <T>(kind: string) => readJson<{ records: Canonical<T>[] }>(join(root, `data/canonical/${kind}.json`)).records;
  const priceSources: PriceSources = {
    ers: new Map(records<RetailPrice>("prices").map((r) => [r.record.key, r])),
    bls: new Map(records<BlsAveragePrice>("bls-prices").map((r) => [r.record.itemCode, r])),
    ams: new Map(records<AmsRetailPrice>("ams-retail").map((r) => [r.record.key, r])),
    cpi: new Map(records<CpiSeries>("cpi").map((r) => [r.record.itemCode, r])),
  };
  const priceMap = parsePriceMap(readFileSync(join(root, "data/price-map.yaml"), "utf8"));
  const priceErrors = checkPriceMap(curated, priceMap, priceSources);
  if (priceErrors.length) throw new Error(`data/price-map.yaml: ${priceErrors.length} problem(s):\n  ` + priceErrors.join("\n  "));

  const byFdc = new Map(nutrients.map((n) => [n.record.fdcId, n]));
  const iodineErrors = checkIodineMap(curated, iodineMap, iodineById, byFdc);
  if (iodineErrors.length) throw new Error(`data/iodine-map.yaml: ${iodineErrors.length} problem(s):\n  ` + iodineErrors.join("\n  "));
  const curatedChecksum = sha256(curatedText);
  const foods = curated.map((c) => {
    const n = byFdc.get(c.fdcId);
    if (!n) throw new Error(`${c.id}: fdcId ${c.fdcId} not in data/canonical/nutrients.json — run \`npm run data:ingest -- --refresh usda.fdc.sr-legacy.2018-04\``);
    return buildFood(c, n, {
      curatedChecksum,
      perishability: perishabilityFor(c, fkMap[c.id]!, storageById, { mapChecksum, retrievedAt: CURATED_RETRIEVED }),
      iodine: iodineFor(c, iodineMap[c.id]!, iodineById, n.record.ndbNumber),
      price: priceFor(c, priceMap[c.id], priceSources),
      estimate: estimateFor(c, priceMap[c.id], priceSources),
    });
  });
  const usualFile = readJson<UsualFile>(join(root, "data/canonical/usual.json"));
  const usual = attachUsual(foods, usualFile);
  log(`usual: ${usual.survey} foods with survey amounts (NHANES 2017-2018), ${usual.serving} on servings (too few survey eaters: ${usual.servingIds.join(", ")})`);
  const iodineMapped = curated.filter((c) => !("unmapped" in iodineMap[c.id]!));
  const iodineByNdb = iodineMapped.filter((c) => (iodineMap[c.id] as { match: string }).match === "ndb").length;
  log(`iodine: ${iodineMapped.length} foods from the USDA/FDA/ODS-NIH Iodine Database (${iodineByNdb} by SR NDB, ${iodineMapped.length - iodineByNdb} by description), ${curated.length - iodineMapped.length} unmapped (iodine_ug 0)`);
  const priced = curated.map((c) => ({ c, r: priceFor(c, priceMap[c.id], priceSources) })).filter((x) => x.r);
  const from = (src: string) => priced.filter((x) => x.r!.quote.source === src);
  log(`prices: ${from("bls").length} foods from BLS average prices (${[...new Set(from("bls").map((x) => x.r!.quote.observedDate))].sort().join(", ")}), ` +
    `${from("ams").length} from USDA AMS advertised prices (${from("ams")[0]?.r?.quote.observedDate ?? "?"}), ${from("ers").length} from USDA ERS 2023 in ${from("ers")[0]?.r?.quote.observedDate ?? "?"} dollars (BLS CPI), ${curated.length - priced.length} on the curated estimate indexed to BLS CPI; biggest changes vs estimate: ` +
    priced.map(({ c, r }) => ({ id: c.id, d: r!.quote.amount / r!.estimate })).sort((a, b) => Math.abs(Math.log(b.d)) - Math.abs(Math.log(a.d))).slice(0, 6).map((x) => `${x.id} ×${x.d.toFixed(2)}`).join(", "));
  for (const w of [...priced.flatMap((x) => (x.r!.warning ? [x.r!.warning] : [])), ...staleWithoutFallback(curated, priceMap, priceSources)]) log(`WARNING: price ${w}`);
  const unmapped = curated.filter((c) => "unmapped" in fkMap[c.id]!).map((c) => c.id);
  const overrides = curated.filter((c) => { const e = fkMap[c.id]!; return !("unmapped" in e) && e.shelfDays !== undefined; }).length;
  log(`perishability: ${curated.length - unmapped.length} foods from FSIS FoodKeeper (${overrides} with a mapped shelfDays override), ${unmapped.length} unmapped (curated shelf kept: ${unmapped.join(", ") || "none"})`);

  const foodsFile = FoodsFileZ.parse({ version: DATA_VERSION, generatedAt, foods });
  const reference = ReferenceFileZ.parse({ ...buildReference(dri, patterns, citations, generatedAt), usualGroups: usualGroups(usualFile) });
  const dupIds = citations.map((c) => c.id).filter((id, i, a) => a.indexOf(id) !== i);
  if (dupIds.length) throw new Error(`duplicate citation ids: ${dupIds.join(", ")}`);

  // Dishes, cuisines and pantry kits: fails on unknown food, pantry or cuisine ids, duplicates and dishes under 2 roles.
  const pantryYaml = readFileSync(join(root, "data/pantry.yaml"), "utf8");
  const dishes = buildDishes(
    { cuisinesYaml: readFileSync(join(root, "data/cuisines.yaml"), "utf8"), dishesYaml: readFileSync(join(root, "data/dishes.yaml"), "utf8"), pantryYaml, pantryChecksum: sha256(pantryYaml) },
    foodsFile.foods,
    generatedAt,
  );
  for (const w of dishes.warnings) log(`WARNING: ${w}`);
  // Real-world portions on every dish role (data/portions.yaml, FNDDS and RACC snapshots): fails on a missing figure
  // for any food in a dish role, unknown ids, and figures outside the food group's plausible range.
  const portions = loadPortions(root, dishes.file.dishes, foodsFile.foods, generatedAt);
  for (const w of portions.warnings) log(`WARNING: ${w}`);
  dishes.file = DishesFileZ.parse({ ...dishes.file, dishes: portions.dishes, portions: portions.portions });
  const cov = portions.coverage;
  const pct = (n: number, all: Record<string, number>) => `${n} (${Math.round((100 * n) / Object.values(all).reduce((a, b) => a + b, 0))}%)`;
  log(`portions: required (role, food) figures ${pct(cov.requiredFigures.fndds, cov.requiredFigures)} FNDDS, ${pct(cov.requiredFigures.racc, cov.requiredFigures)} RACC, ${pct(cov.requiredFigures.estimate, cov.requiredFigures)} estimate; ${cov.rolesWithFndds} of ${cov.roles} required roles and ${cov.dishesWithFndds} dishes use an FNDDS recipe`);

  const { errors, counts } = strictCheck(foodsFile.foods, reference, sources.sourceCitations, Object.entries(dishes.file.portions?.refs ?? {}).map(([id, r]) => ({ where: `portion ref ${id}`, provenance: r.provenance })));
  errors.push(...strictDishProblems(dishes.file));
  const unverifiedCitations = citations.filter((c) => !c.verified).length;
  log(`provenance: ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(", ")}; citations: ${citations.length - unverifiedCitations} verified, ${unverifiedCitations} unverified`);
  if (errors.length) {
    if (strict) throw new Error(`KIRBY_STRICT=1: ${errors.length} problem(s):\n  ` + errors.slice(0, 40).join("\n  ") + (errors.length > 40 ? `\n  … and ${errors.length - 40} more` : ""));
    log(`WARNING: ${errors.length} strict-mode problem(s) (recalled values or unverified citations). A KIRBY_STRICT=1 build would fail. First few:\n  ` + errors.slice(0, 5).join("\n  "));
  }

  const out = join(root, "public/data");
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, `foods.v${DATA_VERSION}.json`), JSON.stringify(foodsFile));
  writeFileSync(join(out, `reference.v${DATA_VERSION}.json`), JSON.stringify(reference));
  writeFileSync(join(out, `dishes.v${DATA_VERSION}.json`), JSON.stringify(dishes.file));
  const historyPath = join(root, "data/canonical/price-history.json");
  const prevHistory = existsSync(historyPath) ? readJson<{ records: PriceHistoryRow[] }>(historyPath).records : [];
  const history = mergePriceHistory(prevHistory, curated, priceMap, priceSources, new Map(foodsFile.foods.flatMap((f) => (f.defaultPrice ? [[f.id, f.defaultPrice] as const] : []))));
  writeFileSync(historyPath, `{"kind":"price-history","records":[\n${history.map((r) => JSON.stringify(r)).join(",\n")}\n]}\n`);
  log(`wrote public/data/foods.v${DATA_VERSION}.json (${foodsFile.foods.length} foods) and reference.v${DATA_VERSION}.json (${reference.dri.length} DRI rows, ${reference.patterns.length} pattern rows, ${reference.citations.length} citations)`);
  const kinds = (k: string) => dishes.file.dishes.filter((d) => d.kind === k).length;
  log(`wrote public/data/dishes.v${DATA_VERSION}.json (${dishes.file.cuisines.length} cuisines, ${kinds("dish")} dishes + ${kinds("side") + kinds("snack")} sides/snacks, ${dishes.file.pantry.length} pantry items; pantry prices are estimates)`);
  return { foods: foodsFile, reference, dishes: dishes.file };
}

interface UsualRecord { reach: number; g50: number | null; g90: number | null; meals: Record<"breakfast" | "lunch" | "dinner" | "snack", number>; n: number }
type UsualFile = { foods: Record<string, UsualRecord>; groups?: Record<string, { g50: number | null; g90: number | null; n: number; reachDay: number }> };
/** Fewer survey eaters than this and the amounts come from servings instead (SPEC §5.17). */
export const USUAL_MIN_EATERS = 30;

/** Adds `usual` to each food from data/canonical/usual.json; every food must have a survey family (data/survey-map.yaml). */
export function attachUsual(foods: Array<{ id: string; caps: { minServingG: number }; usual?: unknown }>, file: UsualFile) {
  const servingIds: string[] = [];
  const missing = foods.filter((f) => !file.foods[f.id]).map((f) => f.id);
  if (missing.length) throw new Error(`data/canonical/usual.json has no record for ${missing.join(", ")}: add them to data/survey-map.yaml and run \`python3 scripts/usual/nhanes.py\``);
  for (const f of foods) {
    const r = file.foods[f.id]!;
    const survey = r.n >= USUAL_MIN_EATERS && r.g50 && r.g90;
    if (!survey) servingIds.push(f.id);
    f.usual = {
      reach: r.reach,
      g50: survey ? r.g50! : f.caps.minServingG,
      g90: survey ? Math.max(r.g90!, r.g50!) : 2 * f.caps.minServingG,
      amounts: survey ? "survey" : "serving",
      ...(r.n >= 10 ? { meals: r.meals } : {}),
    };
  }
  return { survey: foods.length - servingIds.length, serving: servingIds.length, servingIds };
}

/** Group usual amounts (SPEC §5.18) with enough survey eaters; groups with fewer are left out (no note, no cap). */
export function usualGroups(file: UsualFile) {
  const out: Record<string, { g50: number; g90: number; n: number; reachDay: number }> = {};
  for (const [g, r] of Object.entries(file.groups ?? {})) {
    if (r.n >= USUAL_MIN_EATERS && r.g50 !== null && r.g90 !== null) out[g] = { g50: r.g50, g90: Math.max(r.g90, r.g50), n: r.n, reachDay: r.reachDay };
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    buildAll(process.cwd());
  } catch (e) {
    console.error((e as Error).message);
    process.exit(1);
  }
}
