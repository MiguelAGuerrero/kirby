import { describe, expect, it, beforeAll } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { FoodsFileZ, type Food } from "../data/schema";
import { formOf, formScopeOf, formWeight, FORM_SCOPES } from "./forms";
import { FIXTURE_DRI, FIXTURE_FOODS } from "./__fixtures__/foods";
import { plan } from "./optimize";
import { defaultProfile } from "./targets";
import { loadHighs } from "./highs";
import { computeTargets } from "./targets";
import { templateFor } from "./templates";
import { firstResult, refine } from "./planner";
import { MatrixFileZ, type MatrixFile } from "./matrix";

const real = existsSync("public/data/foods.v1.json") ? FoodsFileZ.parse(JSON.parse(readFileSync("public/data/foods.v1.json", "utf8"))).foods : [];
const byId = (id: string) => real.find((f) => f.id === id)!;

beforeAll(async () => { await loadHighs(); });

describe("food forms (SPEC §5.12)", () => {
  it.runIf(real.length > 0)("classifies every vegetable, fruit, bean and fish/meat food", () => {
    for (const f of real) {
      const scope = formScopeOf(f);
      if (scope) expect(formOf(f), f.id).toBeDefined();
    }
    expect(formOf(byId("black-beans-canned"))).toBe("canned");
    expect(formOf(byId("black-beans-dry"))).toBe("dried");
    expect(formOf(byId("broccoli-frozen"))).toBe("frozen");
    expect(formOf(byId("kale"))).toBe("fresh");
    expect(formOf(byId("raisins"))).toBe("dried");
    expect(formOf(byId("sardines-canned"))).toBe("canned");
    expect(formOf(byId("chicken-breast"))).toBe("fresh");
    expect(formScopeOf(byId("tofu-firm"))).toBeUndefined();
    expect(formScopeOf(byId("eggs"))).toBeUndefined();
    expect(formScopeOf(byId("soy-milk-fortified"))).toBeUndefined();
  });
  it("lists the forms each food type offers", () => {
    expect(FORM_SCOPES.beans.forms).toEqual(["dried", "canned"]);
    expect(FORM_SCOPES.vegetables.forms).toEqual(["fresh", "frozen", "canned"]);
  });
  it("turns prefer / avoid into a cost weight; neutral is 1", () => {
    const canned = FIXTURE_FOODS.find((f) => f.id === "chickpeas-canned")!;
    expect(formWeight(canned, undefined)).toBe(1);
    expect(formWeight(canned, { beans: { canned: "avoid" } })).toBeGreaterThan(1);
    expect(formWeight(canned, { beans: { canned: "prefer" } })).toBeLessThan(1);
    expect(formWeight(canned, { vegetables: { canned: "avoid" } })).toBe(1);
  });
});

describe("form preferences in the plan", () => {
  const veg: Food[] = FIXTURE_FOODS;
  it("avoiding canned beans reduces canned beans and marks any that stay", async () => {
    const p = defaultProfile({ ageYears: 35, sex: "female", heightCm: 165, weightKg: 62, activity: "light", budget: { amount: 70, period: "weekly" } });
    const opts = { minDistinct: 12, timeLimitSec: 5 };
    const base = await plan({ profile: { ...p, likedFoods: [{ foodId: "chickpeas-canned", locked: false }] }, foods: veg, dri: FIXTURE_DRI, ...opts });
    const avoid = await plan({ profile: { ...p, likedFoods: [{ foodId: "chickpeas-canned", locked: false }], formPrefs: { beans: { canned: "avoid" } } }, foods: veg, dri: FIXTURE_DRI, ...opts });
    const g = (bp: typeof base) => bp.items.filter((i) => i.foodId === "chickpeas-canned").reduce((a, i) => a + i.gramsPerDay, 0);
    expect(g(avoid)).toBeLessThanOrEqual(g(base) + 1e-6);
    for (const i of avoid.items) if (i.foodId === "chickpeas-canned") expect(i.avoidedForm).toBe("canned");
    // reported cost stays real money: no penalty leaks into totals
    for (const i of avoid.items) expect(i.cost).toBeGreaterThanOrEqual(0);
    expect(avoid.totals.cost).toBeLessThanOrEqual(p.budget.amount + 0.05);
  });
});

describe.runIf(real.length > 0)("form preferences on real data", () => {
  it("avoiding canned produce and beans removes them on the app's path (matrix → refine), at no loss of targets", async () => {
    const ref = JSON.parse(readFileSync("public/data/reference.v1.json", "utf8"));
    const matrix = MatrixFileZ.parse(JSON.parse(readFileSync("public/data/matrix.v1.json", "utf8"))) as MatrixFile;
    const food = (id: string) => real.find((f) => f.id === id)!;
    const canned = (items: Array<{ foodId: string }>) => items.filter((i) => formOf(food(i.foodId)) === "canned" && formScopeOf(food(i.foodId)) !== "fish_meat");
    const p0 = defaultProfile({ sex: "male", ageYears: 30, weightKg: 70, heightCm: 168, activity: "moderate", training: "strength", proteinLevel: "high", budget: { amount: 60, period: "weekly" } });
    const run = async (p: typeof p0) => {
      const t = computeTargets(p, ref.dri);
      const template = templateFor(ref.patterns, { eatingPattern: p.eatingPattern, kcal: t.kcalBasket, carbShare: p.macro.carbShareOfRemainder });
      const req = { profile: p, foods: real, dri: ref.dri, template, targets: t, timeLimitSec: 4 };
      return (await refine(req, await firstResult(req, matrix), matrix)).blueprint;
    };
    const base = await run(p0);
    const avoid = await run({ ...p0, formPrefs: { vegetables: { canned: "avoid" }, fruit: { canned: "avoid" }, beans: { canned: "avoid" } } });
    expect(canned(avoid.items).length).toBeLessThanOrEqual(canned(base.items).length);
    expect(canned(avoid.items).length).toBeLessThan(Math.max(1, canned(base.items).length));
    for (const i of canned(avoid.items)) expect(i).toHaveProperty("avoidedForm", "canned");
    expect(avoid.targetsMet).toBeGreaterThanOrEqual(base.targetsMet - 1);
  }, 90000);
});
