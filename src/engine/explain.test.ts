import { beforeAll, describe, expect, it } from "vitest";
import { FIXTURE_DRI, FIXTURE_FOODS } from "./__fixtures__/foods";
import { budgetBound, compromises, diagnoseShortfalls, spendOf, targetCosts, whyIncluded, whyNot } from "./explain";
import { plan } from "./optimize";
import { defaultProfile } from "./targets";
import { loadHighs } from "./highs";

const lifter = defaultProfile({ ageYears: 30, sex: "male", heightCm: 178, weightKg: 80, activity: "moderate", training: "strength", proteinLevel: "high", budget: { amount: 26, period: "weekly" } });
const base = { foods: FIXTURE_FOODS, dri: FIXTURE_DRI, minDistinct: 12, timeLimitSec: 4 };

beforeAll(async () => { await loadHighs(); });

describe("whyIncluded", () => {
  it("returns the top nutrient shares a food supplies", async () => {
    const bp = await plan({ profile: { ...lifter, budget: { amount: 70, period: "weekly" } }, ...base });
    const item = bp.items[0]!;
    const r = whyIncluded(item.foodId, bp, FIXTURE_FOODS);
    expect(r.length).toBeGreaterThan(0);
    expect(r.length).toBeLessThanOrEqual(3);
    for (const x of r) expect(x.share).toBeGreaterThan(0);
  });
});

describe("whyNot", () => {
  it("names the eating-pattern filter for excluded foods", async () => {
    const vegan = { ...lifter, eatingPattern: "vegan" as const };
    const r = await whyNot("eggs", { profile: vegan, ...base }, await plan({ profile: vegan, ...base }));
    expect(r.reason).toBe("pattern");
  });
  it("names allergies and bans", async () => {
    const p = { ...lifter, allergens: ["peanut" as const], bannedFoodIds: ["oats"] };
    const bp = await plan({ profile: p, ...base });
    expect((await whyNot("peanut-butter", { profile: p, ...base }, bp)).reason).toBe("allergen");
    expect((await whyNot("oats", { profile: p, ...base }, bp)).reason).toBe("banned");
  });
  it("reports the cost of forcing an allowed food in", async () => {
    const p = { ...lifter, budget: { amount: 90, period: "weekly" as const } };
    const bp = await plan({ profile: p, ...base });
    const missing = FIXTURE_FOODS.find((f) => !bp.items.some((i) => i.foodId === f.id) && f.tags.patternOk.includes("omnivore"))!;
    const r = await whyNot(missing.id, { profile: p, ...base }, bp);
    expect(["cheaper_alternatives", "cap", "fits"]).toContain(r.reason);
    expect(typeof r.costDelta).toBe("number");
  });
});

describe("compromises and causes", () => {
  it("offers protect / balanced / stretch options when the budget is short", async () => {
    const bp = await plan({ profile: lifter, ...base });
    const opts = await compromises({ profile: lifter, ...base }, bp);
    expect(opts.map((o) => o.mode)).toEqual(["default", "balanced", "stretch"]);
    const stretch = opts.find((o) => o.mode === "stretch")!;
    expect(stretch.cost).toBeGreaterThan(lifter.budget.amount);
    expect(stretch.targetsMet).toBeGreaterThanOrEqual(opts[0]!.targetsMet);
  });
  it("attributes shortfalls the stretch plan fixes to the budget", async () => {
    const bp = await plan({ profile: lifter, ...base });
    const stretch = await plan({ profile: lifter, ...base, mode: "stretch" });
    const causes = diagnoseShortfalls({ profile: lifter, ...base }, bp, stretch);
    const fixedByMoney = bp.coverage.filter((c) => (c.status === "short" || c.status === "below_ai") && stretch.coverage.find((s) => s.nutrient === c.nutrient)!.status === "met");
    // Budget is named only when the plan already spends (nearly) all of it and the fix costs more than the budget
    // (audit round 3); otherwise the cause says the fix fits within the budget.
    const budgetIsLimit = budgetBound(bp) && spendOf(stretch) > bp.budget + 0.005;
    for (const c of fixedByMoney) {
      expect(causes[c.nutrient]!.kind).toBe(budgetIsLimit ? "budget" : "conflict");
      expect(causes[c.nutrient]!.message).toMatch(budgetIsLimit ? /budget is the limit/ : /fits your budget/);
    }
  });
});

describe("targetCosts", () => {
  it("prices each binding target as the weekly saving without it, largest first", async () => {
    const p = { ...lifter, budget: { amount: 90, period: "weekly" as const } };
    const req = { profile: p, ...base };
    const bp = await plan(req);
    const costs = await targetCosts(req, bp);
    expect(costs.length).toBeGreaterThan(0);
    for (const c of costs) expect(c.perWeek).toBeGreaterThanOrEqual(0.1);
    for (let i = 1; i < costs.length; i++) expect(costs[i - 1]!.perWeek).toBeGreaterThanOrEqual(costs[i]!.perWeek);
    // A high-protein lifter's protein target is a real cost driver.
    expect(costs.some((c) => c.nutrient === "protein_g")).toBe(true);
    expect(costs.find((c) => c.nutrient === "protein_g")?.vsRda).toBe(true);
  });
});
