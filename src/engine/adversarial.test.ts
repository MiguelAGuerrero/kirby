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
import type { HouseholdMember, Profile } from "./types";
import { isTripBound, shoppingOf, tripWindow, usableDays } from "./storage";
import { formOf, formPrefFor } from "./forms";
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
    supplements: r() < 0.3 ? ["b12"] : r() < 0.15 ? ["prenatal", "vit_d"] : r() < 0.1 ? ["iron"] : [],
    budget: { amount: Math.round(15 + r() * 150), period: pick(["weekly", "biweekly", "monthly"] as const) },
    priorities: r() < 0.5 ? ["protein", "micros", "budget", "variety"] : ["micros", "budget", "protein", "variety"],
    kcalOutsideBasket: r() < 0.2 ? Math.round(r() * 600) : 0,
    managesCondition: r() < 0.1,
    conservativeMode: r() < 0.2,
    // Round 2 (SPEC §5.9–5.10): households and shopping cadence
    members: r() < 0.35 ? Array.from({ length: 1 + Math.floor(r() * 3) }, (_, k) => randomMember(r, k)) : [],
    shopping: { tripsPerWeek: r() < 0.4 ? 2 : 1, freezer: r() < 0.7 },
    // SPEC §5.12: random soft form preferences
    ...(r() < 0.35 ? { formPrefs: { vegetables: { canned: "avoid" as const, fresh: "prefer" as const }, beans: { [r() < 0.5 ? "dried" : "canned"]: "avoid" as const } } } : {}),
  });
}

function randomMember(r: () => number, k: number): HouseholdMember {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;
  const child = r() < 0.5;
  const age = child ? 4 + Math.floor(r() * 14) : 18 + Math.floor(r() * 60);
  const sex = pick(["male", "female"] as const);
  const lifeStage = !child && sex === "female" && r() < 0.3 ? pick(["pregnant", "breastfeeding"] as const) : "none";
  return {
    id: `m${k}`, label: `M${k}`, ageYears: age, sex,
    heightCm: child ? 100 + age * 5 : 150 + Math.floor(r() * 40), weightKg: child ? 15 + age * 3 : 50 + Math.floor(r() * 50),
    activity: pick(["sedentary", "light", "moderate", "very"] as const), lifeStage, ...(lifeStage === "pregnant" ? { trimester: 2 as const } : {}),
    goal: "maintain", proteinLevel: "standard", supplements: [],
  };
}

function checkInvariants(p: Profile, bp: Awaited<ReturnType<typeof plan>>) {
  const allowed = new Set(allowedFoods(p, foods).map((f) => f.id));
  const byId = new Map(foods.map((f) => [f.id, f]));
  const t = computeTargets(p, dri);
  const days = t.weeks * 7;
  const scale = t.household?.scale ?? 1;
  const shop = shoppingOf(p);
  for (const i of bp.items) {
    const f = byId.get(i.foodId)!;
    // shelf-life cap: only the days the food keeps in each trip window (SPEC §5.9)
    expect(i.gramsPerDay, `${i.foodId} over its shelf-life cap`).toBeLessThanOrEqual(f.caps.maxGPerDay * scale * (usableDays(f, shop) / tripWindow(shop)) + 0.5);
    expect(Number.isFinite(i.spoilageCost ?? 0) && (i.spoilageCost ?? 0) >= -1e-6).toBe(true);
    // never an excluded, allergen, pattern-violating or pregnancy-excluded food
    expect(allowed.has(i.foodId), `disallowed food ${i.foodId}`).toBe(true);
    // caps hold
    expect(i.gramsPerDay).toBeLessThanOrEqual(f.caps.maxGPerDay * scale + 0.5);
    if (f.caps.maxGPerWeek) expect(i.gramsPerDay * 7).toBeLessThanOrEqual(f.caps.maxGPerWeek * scale + 1);
    if (shop.tripsPerWeek === 1) expect(i.trips).toBeUndefined();
    if (i.spoilageCost !== undefined) expect(isTripBound(f, shop)).toBe(true);
    // an avoided form that stays is always labelled (SPEC §5.12)
    if (formPrefFor(f, p.formPrefs) === "avoid") expect(i.avoidedForm, `${i.foodId} avoided form not labelled`).toBe(formOf(f));
    // no NaN / negative numbers leak into the UI
    for (const v of [i.gramsPerDay, i.gramsPeriod, i.cost, i.checkoutCost]) expect(Number.isFinite(v) && v >= 0).toBe(true);
    expect(i.checkoutCost + 0.01).toBeGreaterThanOrEqual(i.cost * 0.999);
    expect(i.gramsPeriod).toBeCloseTo(i.gramsPerDay * days, 0);
  }
  // upper limits hold (hard)
  for (const c of bp.coverage) if (c.target.max !== undefined && !c.target.supplementOverUl && bp.items.length) expect(c.amount, `${c.nutrient} over max`).toBeLessThanOrEqual(c.target.max * (p.conservativeMode ? 1.15 : 1.005));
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
  // household-wide exclusions and seafood share (SPEC §5.10)
  const members = p.members ?? [];
  if (members.some((m) => m.ageYears >= 18 && m.lifeStage === "pregnant")) expect(bp.items.some((i) => byId.get(i.foodId)!.tags.liver || byId.get(i.foodId)!.tags.pregnancyCaution)).toBe(false);
  if (members.some((m) => m.ageYears < 18)) expect(bp.items.some((i) => byId.get(i.foodId)!.tags.fishMercury === "avoid")).toBe(false);
  if (t.household?.seafoodMaxGPerDay !== undefined) {
    const fishG = bp.items.filter((i) => { const f = byId.get(i.foodId)!; return f.tags.allergens.includes("fish") || f.tags.allergens.includes("shellfish"); }).reduce((a, i) => a + i.gramsPerDay, 0);
    expect(fishG, "household seafood cap").toBeLessThanOrEqual(t.household.seafoodMaxGPerDay + 0.5);
  }
  // spoilage counts against the budget
  expect(bp.totals.spoilageCost).toBeCloseTo(bp.items.reduce((a, i) => a + (i.spoilageCost ?? 0), 0), 4);
  if (bp.totals.cost + bp.totals.spoilageCost > p.budget.amount * 1.005 + 0.05 && bp.status !== "infeasible") expect(bp.overBudget, "share + spoilage over budget must be flagged").toBe(true);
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

  it("Change it up brings in several new foods on real data, within budget (SPEC §5.11)", async () => {
    const p = defaultProfile({ sex: "male", weightKg: 80, activity: "moderate", budget: { amount: 80, period: "weekly" } });
    const first = await plan({ profile: p, foods, dri, timeLimitSec: 6 });
    const total = first.items.reduce((a, i) => a + i.gramsPerDay, 0);
    const next = await plan({ profile: p, foods, dri, timeLimitSec: 6, vary: { avoid: first.items.map((i) => ({ foodId: i.foodId, weight: 1 + i.gramsPerDay / total })) } });
    const before = new Set(first.items.map((i) => i.foodId));
    const fresh = next.items.filter((i) => !before.has(i.foodId)).length;
    if (real) expect(fresh).toBeGreaterThanOrEqual(5);
    expect(next.targetsMet).toBeGreaterThanOrEqual(first.targetsMet - 1);
    if (!next.overBudget) expect(next.totals.cost + next.totals.spoilageCost).toBeLessThanOrEqual(p.budget.amount + 0.05);
    checkInvariants(p, next);
  });

  it("interactive (time-limited) solves are near-identical for the same input", async () => {
    const p = defaultProfile({ sex: "male", weightKg: 80, activity: "moderate", proteinLevel: "high" });
    const a = await plan({ profile: p, foods, dri, timeLimitSec: 6 });
    const b = await plan({ profile: p, foods, dri, timeLimitSec: 6 });
    // Time limits make this load-sensitive (see the work-limited test below); the app shows a cached plan for
    // unchanged inputs, so users never see this drift. Keep a loose sanity bound here.
    const A = new Set(a.items.map((i) => i.foodId)), B = new Set(b.items.map((i) => i.foodId));
    const jaccard = [...A].filter((x) => B.has(x)).length / new Set([...A, ...B]).size;
    expect(jaccard).toBeGreaterThanOrEqual(0.6);
    expect(a.targetsMet).toBe(b.targetsMet);
  });

  it("work-limited solves are exactly reproducible (same input, same plan on any machine)", async () => {
    const p = defaultProfile({ sex: "male", weightKg: 80, activity: "moderate", proteinLevel: "high" });
    const a = await plan({ profile: p, foods, dri, workLimit: { nodes: 2 } });
    const b = await plan({ profile: p, foods, dri, workLimit: { nodes: 2 } });
    expect(b.items.map((i) => [i.foodId, Math.round(i.gramsPerDay * 10)])).toEqual(a.items.map((i) => [i.foodId, Math.round(i.gramsPerDay * 10)]));
    expect(b.totals.cost).toBeCloseTo(a.totals.cost, 6);
  }, 180_000);
});
