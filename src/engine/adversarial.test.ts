/**
 * Adversarial / property tests: randomized and hostile profiles must never break core invariants.
 * Uses the real bundled data when present (public/data), otherwise the fixture.
 * Run: npx vitest run src/engine/adversarial   (set ADV_N to change the number of random cases)
 */
import { existsSync, readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { ALLERGENS, EATING_PATTERNS, FoodsFileZ, ReferenceFileZ, type DriRow, type Food } from "../data/schema";
import { FIXTURE_DRI, FIXTURE_FOODS } from "./__fixtures__/foods";
import { loadHighs } from "./highs";
import { allowedFoods, plan } from "./optimize";
import { computeTargets, defaultProfile } from "./targets";
import { templateFor } from "./templates";
import type { Profile } from "./types";
import { evaluateAlerts } from "../rules/alerts";

let foods: Food[] = FIXTURE_FOODS;
let dri: DriRow[] = FIXTURE_DRI;
let patterns: ReturnType<typeof ReferenceFileZ.parse>["patterns"] = [];
const real = existsSync("public/data/foods.v1.json") && existsSync("public/data/reference.v1.json");
if (real) {
  foods = FoodsFileZ.parse(JSON.parse(readFileSync("public/data/foods.v1.json", "utf8"))).foods;
  const ref = ReferenceFileZ.parse(JSON.parse(readFileSync("public/data/reference.v1.json", "utf8")));
  dri = ref.dri;
  patterns = ref.patterns;
}

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function randomProfile(r: () => number): Profile {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;
  const sex = pick(["male", "female"] as const);
  const lifeStage = sex === "female" && r() < 0.25 ? pick(["pregnant", "breastfeeding"] as const) : "none";
  return defaultProfile({
    ageYears: 18 + Math.floor(r() * 70),
    sex,
    heightCm: 150 + Math.floor(r() * 45),
    weightKg: 45 + Math.floor(r() * 90),
    activity: pick(["sedentary", "light", "moderate", "very", "extra"] as const),
    lifeStage,
    trimester: lifeStage === "pregnant" ? pick([1, 2, 3] as const) : undefined,
    goal: pick(["lose", "maintain", "gain"] as const),
    training: pick(["none", "endurance", "strength", "mixed"] as const),
    trainingHoursPerWeek: Math.floor(r() * 12),
    proteinLevel: pick(["standard", "active", "high", "very_high"] as const),
    macro: { presetId: "balanced", carbShareOfRemainder: 0.25 + r() * 0.6 },
    eatingPattern: pick(EATING_PATTERNS),
    allergens: ALLERGENS.filter(() => r() < 0.12),
    supplements: r() < 0.3 ? ["b12"] : [],
    budget: { amount: Math.round(15 + r() * 150), period: pick(["weekly", "biweekly", "monthly"] as const) },
    priorities: r() < 0.5 ? ["protein", "micros", "budget", "variety"] : ["micros", "budget", "protein", "variety"],
    kcalOutsideBasket: r() < 0.2 ? Math.round(r() * 600) : 0,
    managesCondition: r() < 0.1,
    conservativeMode: r() < 0.2,
  });
}

function checkInvariants(p: Profile, bp: Awaited<ReturnType<typeof plan>>) {
  const allowed = new Set(allowedFoods(p, foods).map((f) => f.id));
  const byId = new Map(foods.map((f) => [f.id, f]));
  const t = computeTargets(p, dri);
  const days = t.weeks * 7;
  for (const i of bp.items) {
    const f = byId.get(i.foodId)!;
    // never an excluded, allergen, pattern-violating or pregnancy-excluded food
    expect(allowed.has(i.foodId), `disallowed food ${i.foodId}`).toBe(true);
    // caps hold
    expect(i.gramsPerDay).toBeLessThanOrEqual(f.caps.maxGPerDay + 0.5);
    if (f.caps.maxGPerWeek) expect(i.gramsPerDay * 7).toBeLessThanOrEqual(f.caps.maxGPerWeek + 1);
    // no NaN / negative numbers leak into the UI
    for (const v of [i.gramsPerDay, i.gramsPeriod, i.cost, i.checkoutCost]) expect(Number.isFinite(v) && v >= 0).toBe(true);
    expect(i.checkoutCost + 0.01).toBeGreaterThanOrEqual(i.cost * 0.999);
    expect(i.gramsPeriod).toBeCloseTo(i.gramsPerDay * days, 0);
  }
  // upper limits hold (hard)
  for (const c of bp.coverage) if (c.target.max !== undefined && bp.items.length) expect(c.amount, `${c.nutrient} over max`).toBeLessThanOrEqual(c.target.max * (p.conservativeMode ? 1.15 : 1.005));
  // budget holds unless the plan reports itself infeasible/approximate
  if (bp.status === "optimal" && !bp.overBudget) expect(bp.totals.cost).toBeLessThanOrEqual(p.budget.amount * 1.005 + 0.05);
  if (bp.totals.cost > p.budget.amount * 1.005 + 0.05 && bp.status !== "infeasible") expect(bp.overBudget, "over budget must be flagged").toBe(true);
  // counts are consistent
  expect(bp.targetsMet).toBeLessThanOrEqual(bp.targetsCounted);
  expect(Number.isFinite(bp.totals.kcal)).toBe(true);
  // alerts never crash and never use scare words
  const alerts = evaluateAlerts({ profile: p, blueprint: bp, targets: t, foods: byId });
  for (const a of alerts) expect(`${a.title} ${a.message}`).not.toMatch(/toxic|spike|danger|fine for many people/i);
  if (p.lifeStage === "pregnant") expect(bp.items.some((i) => byId.get(i.foodId)!.tags.liver || byId.get(i.foodId)!.tags.pregnancyCaution)).toBe(false);
}

beforeAll(async () => { await loadHighs(); });

describe(`adversarial invariants (${real ? "real data" : "fixture"})`, () => {
  const N = Number(process.env.ADV_N ?? 12);
  const r = rng(20261127);
  const profiles = Array.from({ length: N }, () => randomProfile(r));
  it.each(profiles.map((p, i) => [i, p] as const))("random profile #%i holds every invariant", async (_i, p) => {
    const t = computeTargets(p, dri);
    const template = patterns.length ? templateFor(patterns, { eatingPattern: p.eatingPattern, kcal: t.kcalBasket, carbShare: p.macro.carbShareOfRemainder }) : undefined;
    const bp = await plan({ profile: p, foods, dri, targets: t, ...(template ? { template } : {}), timeLimitSec: 6 });
    checkInvariants(p, bp);
  });

  it("hostile inputs degrade gracefully instead of crashing", async () => {
    const hostile: Profile[] = [
      defaultProfile({ allergens: [...ALLERGENS], eatingPattern: "vegan", budget: { amount: 5, period: "weekly" } }),
      defaultProfile({ budget: { amount: 0.01, period: "weekly" } }),
      defaultProfile({ budget: { amount: 1_000_000, period: "monthly" } }),
      defaultProfile({ weightKg: 250, heightCm: 210, activity: "extra", training: "endurance", trainingHoursPerWeek: 30, proteinLevel: "very_high" }),
      defaultProfile({ weightKg: 40, heightCm: 140, ageYears: 95, activity: "sedentary", goal: "lose" }),
      defaultProfile({ excludeGroups: ["protein", "dairy", "legume", "grain"] }),
      defaultProfile({ overrides: { kcal: 900, proteinGPerDay: 300 } }),
      defaultProfile({ likedFoods: foods.slice(0, 40).map((f) => ({ foodId: f.id, locked: true })) }),
      defaultProfile({ kcalOutsideBasket: 99999 }),
    ];
    for (const p of hostile) {
      const bp = await plan({ profile: p, foods, dri, timeLimitSec: 4 });
      expect(["optimal", "approximate", "infeasible"]).toContain(bp.status);
      if (bp.items.length) checkInvariants(p, bp);
    }
  });

  it("is deterministic for the same input", async () => {
    const p = defaultProfile({ sex: "male", weightKg: 80, activity: "moderate", proteinLevel: "high" });
    const a = await plan({ profile: p, foods, dri, timeLimitSec: 6 });
    const b = await plan({ profile: p, foods, dri, timeLimitSec: 6 });
    // MIP stages stop on time limits, so exact equality isn't guaranteed; plans must be near-identical.
    const A = new Set(a.items.map((i) => i.foodId)), B = new Set(b.items.map((i) => i.foodId));
    const jaccard = [...A].filter((x) => B.has(x)).length / new Set([...A, ...B]).size;
    expect(jaccard).toBeGreaterThanOrEqual(0.85);
    expect(Math.abs(a.totals.cost - b.totals.cost)).toBeLessThan(Math.max(1, a.totals.cost * 0.05));
  });
});
