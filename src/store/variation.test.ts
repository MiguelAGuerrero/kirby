import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../engine/client", () => ({ requestPlan: vi.fn(() => 1), subscribe: vi.fn(), requestWhyNot: vi.fn() }));
import { requestPlan } from "../engine/client";
import { planKey, useKirby } from "./store";
import { defaultProfile } from "../engine/targets";
import type { Blueprint } from "../engine/types";

const bp = (ids: string[]): Blueprint => ({
  status: "optimal", overBudget: false, period: "weekly", weeks: 1, budget: 60, tripsPerWeek: 1,
  items: ids.map((foodId) => ({ foodId, gramsPerDay: 100, gramsPeriod: 700, displayQty: "1 lb", cost: 2, checkoutCost: 2, priceSource: "default" })),
  totals: { cost: 40, checkoutCost: 45, kcal: 2000, proteinG: 100, carbG: 250, fatG: 70, satFatG: 15, spoilageCost: 0 },
  coverage: [], targetsMet: 20, targetsCounted: 24, plantsCount: 10, plants: [], templateDrift: {}, solveMs: 1, stages: [],
});

describe("Change it up state (SPEC §5.11)", () => {
  beforeEach(() => {
    useKirby.setState({ profile: defaultProfile(), userPrices: [], onboarded: true, variation: null, history: [], blueprint: bp(["a", "b"]) });
    vi.mocked(requestPlan).mockClear();
  });
  it("avoids the current plan and passes it to the solver", () => {
    useKirby.getState().changeItUp();
    const v = useKirby.getState().variation!;
    expect(v.avoid.map((a) => a.foodId).sort()).toEqual(["a", "b"]);
    expect(vi.mocked(requestPlan).mock.calls[0]![2]).toEqual(v);
  });
  it("avoids at most the last two plans", () => {
    useKirby.getState().changeItUp();
    useKirby.setState({ blueprint: bp(["c", "d"]) });
    useKirby.getState().changeItUp();
    useKirby.setState({ blueprint: bp(["e"]) });
    useKirby.getState().changeItUp();
    expect(useKirby.getState().variation!.avoid.map((a) => a.foodId).sort()).toEqual(["c", "d", "e"]);
  });
  it("never avoids a food the user likes", () => {
    useKirby.setState({ profile: { ...defaultProfile(), likedFoods: [{ foodId: "a", locked: false }] } });
    useKirby.getState().changeItUp();
    expect(useKirby.getState().variation!.avoid.map((a) => a.foodId)).toEqual(["b"]);
  });
  it("back to usual clears it, and undo restores it", () => {
    useKirby.getState().changeItUp();
    useKirby.getState().backToUsual();
    expect(useKirby.getState().variation).toBeNull();
    useKirby.getState().undo();
    expect(useKirby.getState().variation?.avoid.length).toBe(2);
  });
});

describe("plan cache key", () => {
  it("is stable for the same inputs and changes when any input changes", () => {
    const p = defaultProfile();
    expect(planKey(p, [], null, "h1")).toBe(planKey(defaultProfile(), [], null, "h1"));
    expect(planKey(p, [], null, "h1")).not.toBe(planKey({ ...p, budget: { amount: 61, period: "weekly" } }, [], null, "h1"));
    expect(planKey(p, [], null, "h1")).not.toBe(planKey(p, [], null, "h2"));
    expect(planKey(p, [], null, "h1")).not.toBe(planKey(p, [], { avoid: [{ foodId: "a", weight: 1 }] }, "h1"));
  });
});

describe("plan cache key and the dish layer (SPEC §5.14)", () => {
  const legacy = () => {
    // A profile saved before the dish layer existed: none of its four fields.
    const p = defaultProfile() as unknown as Record<string, unknown>;
    for (const k of ["cuisines", "cuisineLean", "hiddenDishIds", "pantryOwned"]) delete p[k];
    return p as unknown as ReturnType<typeof defaultProfile>;
  };
  it("keeps older saves' keys: default dish fields add nothing", () => {
    expect(planKey(defaultProfile(), [], null, "h1", 7, "d1")).toBe(planKey(legacy(), [], null, "h1", 7, "d1"));
    expect(planKey(defaultProfile({ cuisineLean: "strong" }), [], null, "h1")).toBe(planKey(defaultProfile(), [], null, "h1")); // no lean for Anything
  });
  it("ignores pantry ownership, which never changes the solve", () => {
    expect(planKey(defaultProfile({ pantryOwned: ["soy-sauce"] }), [], null, "h1")).toBe(planKey(defaultProfile(), [], null, "h1"));
    const it2 = defaultProfile({ cuisines: ["italian"] });
    expect(planKey({ ...it2, pantryOwned: ["bouillon"] }, [], null, "h1", null, "d1")).toBe(planKey(it2, [], null, "h1", null, "d1"));
  });
  it("changes with cuisines, hidden dishes and the dish data they use, not the retired lean setting", () => {
    const base = planKey(defaultProfile(), [], null, "h1", null, "d1");
    const it2 = defaultProfile({ cuisines: ["italian", "chinese"] });
    expect(planKey(it2, [], null, "h1", null, "d1")).not.toBe(base);
    expect(planKey({ ...it2, cuisines: ["chinese", "italian"] }, [], null, "h1", null, "d1")).toBe(planKey(it2, [], null, "h1", null, "d1")); // order doesn't matter
    expect(planKey({ ...it2, cuisineLean: "strong" }, [], null, "h1", null, "d1")).toBe(planKey(it2, [], null, "h1", null, "d1")); // not read by the solve
    expect(planKey(it2, [], null, "h1", null, "d2")).not.toBe(planKey(it2, [], null, "h1", null, "d1"));
    expect(planKey(defaultProfile({ hiddenDishIds: ["mx-tacos"] }), [], null, "h1", null, "d1")).not.toBe(base);
    // Anything uses the dish data too: whole-portion shaping takes its real-world portions (SPEC §5.14 "Portions").
    expect(planKey(defaultProfile(), [], null, "h1", null, "d2")).not.toBe(base);
  });
});
