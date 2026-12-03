/**
 * Measures whole-portion shaping and the light "Anything" completion term (SPEC §5.14 "Portions") on the golden-style
 * profiles, with the app's pipeline (matrix first result → neighbourhood refine). Reproducible (work-limited) solves for
 * the before/after table; `--timed` runs interactive time-limited solves instead, for solve-time numbers.
 *
 *   npx tsx scripts/portion-eval.ts [--timed]
 *
 * Decision rule (owner): shaping or completion applies to "Anything" profiles only if every profile still meets every
 * target it met before and the median weekly cost changes by less than $1; otherwise only with cuisines picked.
 */
import { readFileSync } from "node:fs";
import { DishesFileZ, FoodsFileZ, ReferenceFileZ } from "../src/data/schema";
import { loadHighs } from "../src/engine/highs";
import { MatrixFileZ, type MatrixFile } from "../src/engine/matrix";
import type { PlanRequest } from "../src/engine/optimize";
import { firstResult, refine } from "../src/engine/planner";
import { computeTargets, defaultProfile } from "../src/engine/targets";
import { templateFor } from "../src/engine/templates";
import type { Blueprint, Profile } from "../src/engine/types";

const read = (f: string) => JSON.parse(readFileSync(`public/data/${f}.v1.json`, "utf8"));
const foods = FoodsFileZ.parse(read("foods")).foods;
const ref = ReferenceFileZ.parse(read("reference"));
const data = DishesFileZ.parse(read("dishes"));
const matrix = MatrixFileZ.parse(read("matrix")) as MatrixFile;

export const PROFILES: Array<[string, Profile]> = [
  ["Default (Anything)", defaultProfile()],
  ["Lifter, $60", defaultProfile({ ageYears: 30, sex: "male", heightCm: 178, weightKg: 80, activity: "moderate", training: "strength", proteinLevel: "high", budget: { amount: 60, period: "weekly" } })],
  ["Vegan, $35", defaultProfile({ ageYears: 26, weightKg: 60, eatingPattern: "vegan", budget: { amount: 35, period: "weekly" } })],
  ["Pregnant pescatarian, $70", defaultProfile({ ageYears: 32, lifeStage: "pregnant", eatingPattern: "pescatarian", budget: { amount: 70, period: "weekly" } } as Partial<Profile>)],
  ["Allergy-heavy", defaultProfile({ allergens: ["peanut", "tree_nut", "milk", "egg"] })],
  ["Cutting, 400 kcal outside", defaultProfile({ ageYears: 28, sex: "male", heightCm: 180, weightKg: 85, goal: "lose", kcalOutsideBasket: 400 })],
  ["Italian (moderate)", defaultProfile({ cuisines: ["italian"] })],
  ["South Asian vegetarian (strong)", defaultProfile({ eatingPattern: "vegetarian", cuisines: ["south-asian"], cuisineLean: "strong" })],
];

async function solve(profile: Profile, extra: Partial<PlanRequest>, timed: boolean): Promise<Blueprint> {
  const targets = computeTargets(profile, ref.dri);
  const template = templateFor(ref.patterns, { eatingPattern: profile.eatingPattern, kcal: targets.kcalBasket, carbShare: profile.macro.carbShareOfRemainder });
  const req: PlanRequest = { profile, foods, dri: ref.dri, template, targets, dishes: data, ...(timed ? { timeLimitSec: 6 } : { workLimit: { nodes: 2, backstopSec: 60 } }), ...extra };
  return (await refine(req, await firstResult(req, matrix), matrix)).blueprint;
}

/** Mean distance from a whole number of portions, and the share of foods within 0.1 of one. */
function shape(bp: Blueprint) {
  const fr = bp.items.filter((i) => i.portionG).map((i) => { const n = (i.gramsPerDay * 7) / i.portionG!; return Math.abs(n - Math.round(n)); });
  return { mean: fr.reduce((a, b) => a + b, 0) / Math.max(1, fr.length), whole: fr.filter((f) => f <= 0.1).length / Math.max(1, fr.length) };
}
const met = (bp: Blueprint) => new Set(bp.coverage.filter((c) => c.target.counted && (c.status === "met" || c.status === "covered_by_supplement")).map((c) => c.nutrient));
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2; };

await loadHighs();
const timed = process.argv.includes("--timed");
const rows: string[] = [];
const shapeCost: number[] = [];
const complCost: number[] = [];
let shapeLost = 0;
let complLost = 0;
if (timed) {
  // Interactive (time-limited) solves only: refine time without shaping, with it, and with the Anything completion term.
  for (const [name, p] of PROFILES) {
    const t0 = await solve(p, { portionShaping: false }, true);
    const t1 = await solve(p, { portionShaping: true }, true);
    const t2 = (p.cuisines ?? []).length ? null : await solve(p, { portionShaping: true, anythingCompletion: true }, true);
    console.log(`${name}: refine ${t0.solveMs} ms → ${t1.solveMs} ms with shaping (portions stage ${t1.stages.find((s) => s.name === "portions")?.ms ?? 0} ms)${t2 ? `; + completion ${t2.solveMs} ms` : ""}`);
  }
  process.exit(0);
}
for (const [name, p] of PROFILES) {
  const before = await solve(p, { portionShaping: false }, false);
  const after = await solve(p, { portionShaping: true }, false);
  const lost = [...met(before)].filter((n) => !met(after).has(n));
  shapeLost += lost.length;
  shapeCost.push(after.totals.cost - before.totals.cost);
  const sb = shape(before);
  const sa = shape(after);
  const ex = after.items.filter((i) => i.portionG && i.portionsPerWeek && i.portionsPerWeek >= 1).slice(0, 3).map((i) => {
    const b = before.items.find((x) => x.foodId === i.foodId);
    return `${i.foodId} ${b ? ((b.gramsPerDay * 7) / i.portionG!).toFixed(1) : "–"}→${((i.gramsPerDay * 7) / i.portionG!).toFixed(1)}×${i.portionG}g`;
  });
  let compl = "";
  if (!(p.cuisines ?? []).length) {
    const c = await solve(p, { portionShaping: false, anythingCompletion: true }, false);
    const cl = [...met(before)].filter((n) => !met(c).has(n));
    complLost += cl.length;
    complCost.push(c.totals.cost - before.totals.cost);
    compl = ` | completion: $${c.totals.cost.toFixed(2)}, targets ${c.targetsMet}/${c.targetsCounted}${cl.length ? ` lost ${cl.join(",")}` : ""}`;
  }
  rows.push(`${name}: $${before.totals.cost.toFixed(2)} → $${after.totals.cost.toFixed(2)}; targets ${before.targetsMet}/${before.targetsCounted} → ${after.targetsMet}/${after.targetsCounted}${lost.length ? ` LOST ${lost.join(",")}` : ""}; off-whole ${sb.mean.toFixed(2)} → ${sa.mean.toFixed(2)} portions, whole ${(sb.whole * 100).toFixed(0)}% → ${(sa.whole * 100).toFixed(0)}%; ${ex.join(", ")}${compl}`);
  console.log(rows[rows.length - 1]);
}
console.log(`\nshaping: targets lost ${shapeLost}, median cost change $${median(shapeCost).toFixed(2)} (max $${Math.max(...shapeCost).toFixed(2)})`);
console.log(`anything completion: targets lost ${complLost}, median cost change $${median(complCost).toFixed(2)} (max $${Math.max(...complCost).toFixed(2)})`);
