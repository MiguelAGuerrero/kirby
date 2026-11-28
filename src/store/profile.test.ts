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
