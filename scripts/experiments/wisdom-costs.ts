/**
 * Prices the proposed "conventional food wisdom" rules (reports/Conventional food wisdom catalogue.md).
 * For each test profile: the cheapest week as Kirby builds it today, then with each rule alone, then all rules.
 * Rules are applied by adjusting inputs (food data, caps, targets); no engine code changes.
 *
 * Solves the way the app does (precomputed basket, then refine) with the app's reproducible work limit,
 * so the same inputs give the same plan.
 *
 *   npx tsx scripts/experiments/wisdom-costs.ts [--nodes 2] [--only <profile index>] [--json out.json]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { FoodsFileZ, ReferenceFileZ, type Food, type NutrientId } from "../../src/data/schema";
import { type PlanRequest } from "../../src/engine/optimize";
import { firstResult, refine } from "../../src/engine/planner";
import type { MatrixFile } from "../../src/engine/matrix";
import { computeTargets, defaultProfile } from "../../src/engine/targets";
import { templateFor } from "../../src/engine/templates";
import type { Profile, Targets } from "../../src/engine/types";

const args = process.argv.slice(2);
const NODES = Number(args[args.indexOf("--nodes") + 1]) || 2; // the app's reproducible setting (src/engine/worker.ts)
const ONLY_RULE = args.includes("--rule") ? args[args.indexOf("--rule") + 1] : undefined;
const ONLY = args.includes("--only") ? Number(args[args.indexOf("--only") + 1]) : undefined;
const JSON_OUT = args.includes("--json") ? args[args.indexOf("--json") + 1] : undefined;

const foods0 = FoodsFileZ.parse(JSON.parse(readFileSync("public/data/foods.v1.json", "utf8"))).foods;
const matrix = JSON.parse(readFileSync("public/data/matrix.v1.json", "utf8")) as MatrixFile;
const ref = ReferenceFileZ.parse(JSON.parse(readFileSync("public/data/reference.v1.json", "utf8")));

// ---- test profiles (golden profiles from SPEC §11 where they exist, plus two the rules target) ----
const BUDGET = { amount: 200, period: "weekly" as const }; // generous: the cheapest week is what's measured
const base = (p: Partial<Profile>) => defaultProfile({ budget: BUDGET, budgetMode: "cheapest", ...p });
const PROFILES: Record<string, Profile> = {
  "Omnivore woman 30 (could become pregnant)": base({ ageYears: 30, couldBecomePregnant: true }),
  "Lifter man 30, 1.8 g/kg": base({ ageYears: 30, sex: "male", weightKg: 80, heightCm: 180, training: "strength", activity: "moderate", overrides: { proteinGPerKg: 1.8 } }),
  "Vegan woman 26": base({ ageYears: 26, weightKg: 60, heightCm: 163, eatingPattern: "vegan" }),
  "Vegetarian man 40": base({ ageYears: 40, sex: "male", weightKg: 75, heightCm: 178, activity: "moderate", eatingPattern: "vegetarian" }),
  "Pregnant pescatarian 32 (T2)": base({ ageYears: 32, lifeStage: "pregnant", trimester: 2, eatingPattern: "pescatarian" }),
  "Retiree woman 68": base({ ageYears: 68, weightKg: 65, heightCm: 160 }),
};

// ---- rules ----
type Ctx = { foods: Food[]; targets: Targets; profile: Profile };
type Rule = { id: string; label: string; applies: (p: Profile) => boolean; apply: (c: Ctx) => void };

let ironRampFactor = 1.8; // set per profile from its baseline basket
const scaleNutrient =(f: Food, n: NutrientId, k: number) => {
  f.per100g[n] = (f.per100g[n] ?? 0) * k;
  const b = f.bands?.[n];
  if (b) f.bands![n] = { ...b, p10: b.p10 * k, p50: b.p50 * k, p90: b.p90 * k };
};
const capWeek = (c: Ctx, id: string, g: number) => {
  const f = c.foods.find((x) => x.id === id);
  if (f) f.caps = { ...f.caps, maxGPerWeek: Math.min(f.caps.maxGPerWeek ?? Infinity, g) };
};
const target = (c: Ctx, n: NutrientId) => c.targets.nutrients.find((t) => t.nutrient === n);
const plantBased = (p: Profile) => p.eatingPattern === "vegan" || p.eatingPattern === "vegetarian";

// Calcium absorbed relative to milk (catalogue: Heaney/Weaver). Everything not listed stays 1.0.
const CA_FACTOR: Record<string, number> = {
  "spinach-fresh": 0.18, "spinach-frozen": 0.18,
  "lentils-dry": 0.75, "black-beans-dry": 0.75, "black-beans-canned": 0.75, "chickpeas-dry": 0.75, "chickpeas-canned": 0.75,
  "kidney-beans-canned": 0.75, "pinto-beans-dry": 0.75, "split-peas-dry": 0.75, "edamame-frozen": 0.75,
  "soy-milk-fortified": 0.8,
  almonds: 0.7, tahini: 0.7, // ~21% vs ~30% for milk; unverified in the catalogue
};

const RULES: Rule[] = [
  {
    id: "calcium", label: "Calcium counted as absorbed", applies: () => true,
    apply: (c) => c.foods.forEach((f) => CA_FACTOR[f.id] !== undefined && scaleNutrient(f, "calcium_mg", CA_FACTOR[f.id]!)),
  },
  {
    // Upper bound of the proposed ramp: the full 1.8x as if the basket had no meat, fish or poultry.
    id: "iron", label: "Iron 1.8x for low-meat baskets (upper bound)", applies: (p) => !plantBased(p),
    apply: (c) => {
      const t = target(c, "iron_mg");
      if (t?.min) t.min = Math.min(t.min * 1.8, t.max ?? Infinity);
    },
  },
  {
    // The proposed ramp at today's basket: factor 1 + 0.8 × (1 − cooked MFP / 50 g), cooked = raw × 0.75.
    // An upper bound for the ramp itself, which could also earn credit by buying a little more meat or fish.
    id: "ironramp", get label() { return `Iron ramp at today's meat/fish (×${ironRampFactor.toFixed(2)})`; }, applies: (p) => !plantBased(p),
    apply: (c) => {
      const t = target(c, "iron_mg");
      if (t?.min) t.min = Math.min(t.min * ironRampFactor, t.max ?? Infinity);
    },
  },
  {
    id: "zinc", label: "Zinc +50% for plant-based (phytate)", applies: plantBased,
    apply: (c) => {
      const t = target(c, "zinc_mg");
      if (t?.min) t.min = Math.min(t.min * 1.5, t.max ?? Infinity);
    },
  },
  {
    // Upper bound: only fortified B12 counts for 51+.
    id: "b12", label: "B12 from fortified foods only (51+)", applies: (p) => p.ageYears >= 51,
    apply: (c) => c.foods.forEach((f) => !f.tags.fortified?.includes("vit_b12_ug") && scaleNutrient(f, "vit_b12_ug", 0)),
  },
  {
    id: "folic", label: "400 µg folic acid (could become pregnant)", applies: (p) => !!p.couldBecomePregnant || p.lifeStage === "pregnant",
    apply: (c) => {
      const t = target(c, "folic_acid_ug");
      if (t) { t.min = 400; t.counted = true; t.bucket = "micros"; }
      else c.targets.nutrients.push({ nutrient: "folic_acid_ug", min: 400, basis: "rda" as never, counted: true, bucket: "micros", ruleIds: [] });
    },
  },
  {
    // Per-food approximation of the shared 14 µg/week arsenic budget.
    id: "rice", label: "Rice arsenic cap (white 135 g, brown 90 g dry/wk)", applies: () => true,
    apply: (c) => { capWeek(c, "white-rice-enriched", 135); capWeek(c, "brown-rice", 90); },
  },
  {
    id: "cadmium", label: "Cadmium caps (sunflower 150 g, fresh spinach 350 g/wk)", applies: () => true,
    apply: (c) => { capWeek(c, "sunflower-seeds", 150); capWeek(c, "spinach-fresh", 350); },
  },
  {
    id: "tuna", label: "Light tuna ≤ 340 g/wk", applies: () => true,
    apply: (c) => capWeek(c, "tuna-light-canned", 340),
  },
  {
    id: "ham", label: "Deli ham off by default", applies: () => true,
    apply: (c) => { c.foods = c.foods.filter((f) => f.id !== "ham-deli"); },
  },
];

// ---- solve ----
async function solve(profile: Profile, rules: Rule[]) {
  const ctx: Ctx = { foods: structuredClone(foods0), targets: computeTargets(profile, ref.dri), profile };
  for (const r of rules) r.apply(ctx);
  const template = templateFor(ref.patterns, { eatingPattern: profile.eatingPattern, kcal: ctx.targets.kcalBasket, carbShare: profile.macro.carbShareOfRemainder });
  const req: PlanRequest = { profile, foods: ctx.foods, dri: ref.dri, template, targets: ctx.targets, workLimit: { nodes: NODES, backstopSec: 120 } };
  // The app's path: seed from the precomputed basket, then refine over its neighbourhood (src/engine/worker.ts).
  const bp = (await refine(req, await firstResult(req, matrix), matrix)).blueprint;
  const short = bp.coverage.filter((r) => r.target.counted && (r.status === "short" || r.status === "below_ai")).map((r) => r.nutrient);
  return {
    weekly: Math.round(bp.totals.cost * 100) / 100, // totals are per budget period (weekly here)
    met: `${bp.targetsMet}/${bp.targetsCounted}`,
    short,
    foods: bp.items.map((i) => i.foodId).sort(),
    // Meat, fish and poultry as bought (raw), g/day: what the proposed iron ramp would read (eggs and whey don't count).
    mfpGPerDay: Math.round(bp.items.filter((i) => ctx.foods.find((f) => f.id === i.foodId)?.group === "protein" && i.foodId !== "eggs" && i.foodId !== "whey-protein").reduce((s, i) => s + i.gramsPerDay, 0)),
  };
}

const money = (n: number) => `$${n.toFixed(2)}`;
const out: Array<Record<string, unknown>> = [];
for (const [i, [name, profile]] of Object.entries(PROFILES).entries()) {
  if (ONLY !== undefined && i !== ONLY) continue;
  const applicable = RULES.filter((r) => r.applies(profile) && (!ONLY_RULE || r.id === ONLY_RULE));
  const today = await solve(profile, []);
  ironRampFactor = 1 + 0.8 * Math.max(0, 1 - (today.mfpGPerDay * 0.75) / 50);
  console.log(`\n## ${name}\nToday: ${money(today.weekly)}/wk, meat/fish/poultry ${today.mfpGPerDay} g/day raw, targets ${today.met}${today.short.length ? `, short: ${today.short.join(", ")}` : ""}`);
  const row: Record<string, unknown> = { profile: name, today };
  for (const r of applicable) {
    const s = await solve(profile, [r]);
    const added = s.foods.filter((f) => !today.foods.includes(f));
    const dropped = today.foods.filter((f) => !s.foods.includes(f));
    console.log(`  ${r.label}: ${money(s.weekly)} (${s.weekly - today.weekly >= 0 ? "+" : ""}${money(s.weekly - today.weekly)}), ${s.met}${s.short.length ? ` short ${s.short.join(",")}` : ""}${added.length ? ` | +${added.join(" +")}` : ""}${dropped.length ? ` | -${dropped.join(" -")}` : ""}`);
    row[r.id] = s;
  }
  // All rules, with the realistic iron ramp in place of its 1.8x upper bound.
  const all = await solve(profile, applicable.filter((r) => r.id !== "iron"));
  console.log(`  ALL RULES: ${money(all.weekly)} (+${money(all.weekly - today.weekly)}), ${all.met}${all.short.length ? ` short ${all.short.join(",")}` : ""}`);
  row.all = all;
  out.push(row);
}
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(out, null, 2));
