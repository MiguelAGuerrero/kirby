import { describe, expect, it } from "vitest";
import { sanitizeProfile } from "./profile";
import { defaultProfile } from "../engine/targets";

describe("sanitizeProfile", () => {
  it("keeps a valid profile unchanged", () => {
    const p = defaultProfile({ ageYears: 40, weightKg: 80, eatingPattern: "vegan" });
    expect(sanitizeProfile(p)).toEqual(p);
  });
  it("replaces invalid fields with defaults instead of failing", () => {
    const p = sanitizeProfile({ ...defaultProfile(), ageYears: 35, weightKg: 70, budget: { amount: -5, period: "weekly" }, allergens: ["gluten"], priorities: ["protein"] })!;
    expect(p.budget).toEqual(defaultProfile().budget);
    expect(p.allergens).toEqual([]);
    expect(p.priorities).toHaveLength(4);
  });
  it("rejects non-profiles and under-18 profiles", () => {
    expect(sanitizeProfile(null)).toBeNull();
    expect(sanitizeProfile({})).toBeNull();
    expect(sanitizeProfile({ ...defaultProfile(), ageYears: 16 })).toBeNull();
  });
  it("enforces cross-field rules (no fat-loss deficit in pregnancy, no pregnancy for males)", () => {
    expect(sanitizeProfile({ ...defaultProfile(), sex: "female", lifeStage: "pregnant", goal: "lose" })!.goal).toBe("maintain");
    expect(sanitizeProfile({ ...defaultProfile(), sex: "male", lifeStage: "pregnant" })!.lifeStage).toBe("none");
  });
});

import { importState } from "./persist";
describe("importState limits", () => {
  it("rejects oversized files before validation", () => {
    expect(() => importState("x".repeat(1_000_001))).toThrow(/too large/);
    expect(() => importState(JSON.stringify({ app: "kirby", userPrices: new Array(2001).fill({}) }))).toThrow(/too many/);
  });
});

import { FEATURES } from "../features";

describe("v2 profile fields", () => {
  it("keeps valid form preferences and drops invalid ones (SPEC §5.12)", () => {
    const p = sanitizeProfile({ ...defaultProfile({ ageYears: 40 }), formPrefs: { beans: { canned: "avoid" }, vegetables: { fresh: "prefer" } } })!;
    expect(p.formPrefs).toEqual({ beans: { canned: "avoid" }, vegetables: { fresh: "prefer" } });
    const bad = sanitizeProfile({ ...defaultProfile({ ageYears: 40 }), formPrefs: { beans: { canned: "never" } } })!;
    expect(bad.formPrefs).toBeUndefined();
  });
  it("keeps valid household members and shopping, drops invalid members, and fixes child life stages", () => {
    const p = sanitizeProfile({
      ...defaultProfile({ ageYears: 40 }),
      shopping: { tripsPerWeek: 2, freezer: false },
      members: [
        { id: "a", label: "Kid", ageYears: 9, sex: "female", heightCm: 135, weightKg: 30, activity: "moderate", lifeStage: "pregnant", goal: "lose", proteinLevel: "standard", supplements: [] },
        { id: "b", label: "Toddler", ageYears: 2, sex: "male", heightCm: 88, weightKg: 13, activity: "light", lifeStage: "none", goal: "maintain", proteinLevel: "standard", supplements: [] },
        "junk",
      ],
    })!;
    expect(p.shopping).toEqual({ tripsPerWeek: 2, freezer: false });
    if (!FEATURES.household) return expect(p.members).toEqual([]); // hidden for now: saved members are ignored
    expect(p.members).toHaveLength(1);
    expect(p.members![0]!.lifeStage).toBe("none");
    expect(p.members![0]!.goal).toBe("maintain");
  });
  it("fills v1 saves with the new defaults", () => {
    const v1 = { ...defaultProfile({ ageYears: 40 }) } as Record<string, unknown>;
    delete v1.members;
    delete v1.shopping;
    const p = sanitizeProfile(v1)!;
    expect(p.members).toEqual([]);
    expect(p.shopping).toEqual({ tripsPerWeek: 1, freezer: true });
  });
  it("migrates v0.4 settings to the v0.5 consolidation", () => {
    const old = { ...defaultProfile({ ageYears: 30, weightKg: 70 }), priorities: ["budget", "protein", "micros", "variety"], conservativeMode: true, budget: { amount: 240, period: "monthly" } } as Record<string, unknown>;
    delete old.budgetMode;
    delete old.plantsGoal;
    const p = sanitizeProfile(old)!;
    expect(p.budgetMode).toBe("cheapest"); // budget ranked first meant "cheapest week"
    expect(p.priorities).toEqual(defaultProfile().priorities);
    expect(p.conservativeMode).toBe(false);
    expect(p.budget).toEqual({ amount: 60, period: "weekly" });
    expect(p.plantsGoal).toBe(false);
    const usual = sanitizeProfile({ ...old, priorities: ["protein", "micros", "budget", "variety"] })!;
    expect(usual.budgetMode).toBe("balanced");
    expect(sanitizeProfile({ ...old, budgetMode: "usual" })!.budgetMode).toBe("balanced"); // v0.5 "More usual basket"
  });
});

describe("units", () => {
  it("keeps the units chosen on step 1, and older profiles without them read as lb · ft", () => {
    expect(sanitizeProfile({ ...defaultProfile(), units: "metric" })!.units).toBe("metric");
    expect(sanitizeProfile({ ...defaultProfile(), units: "stone" })!.units).toBeUndefined();
    expect(sanitizeProfile(defaultProfile())!.units).toBeUndefined();
  });
});
