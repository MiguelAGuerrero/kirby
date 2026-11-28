import { describe, expect, it } from "vitest";
import { isTripBound, storageOf, tripWindow, usableDays, eatFirst } from "./storage";
import { FIXTURE_FOODS } from "./__fixtures__/foods";
import type { Food } from "../data/schema";

const base = FIXTURE_FOODS.find((f) => f.id === "spinach")!;
const withP = (p: Partial<Food["perishability"]>): Food => ({ ...base, perishability: { shelfDays: 7, ...p } });
const spinach = withP({ shelfDays: 3, storage: "fridge", freezable: false });
const chicken = withP({ shelfDays: 2, storage: "fridge", freezable: true, freezerDays: 270 });
const rice = withP({ shelfDays: 730, storage: "pantry" });
const peas = withP({ shelfDays: 240, storage: "freezer" });
const milk = withP({ shelfDays: 7, storage: "fridge", freezable: false });

describe("storage rules (SPEC §5.9)", () => {
  it("the trip window is 7 days for one trip and 3.5 for two", () => {
    expect(tripWindow({ tripsPerWeek: 1, freezer: true })).toBe(7);
    expect(tripWindow({ tripsPerWeek: 2, freezer: true })).toBe(3.5);
  });
  it("infers storage from shelf life when the data doesn't say", () => {
    expect(storageOf(withP({ shelfDays: 5 }))).toBe("fridge");
    expect(storageOf(withP({ shelfDays: 365 }))).toBe("pantry");
  });
  it("usable days: shelf life, or the whole window when frozen or freezable with a freezer", () => {
    const one = { tripsPerWeek: 1 as const, freezer: false };
    expect(usableDays(spinach, one)).toBe(3);
    expect(usableDays(chicken, one)).toBe(2);
    expect(usableDays(chicken, { ...one, freezer: true })).toBe(7);
    expect(usableDays(peas, one)).toBe(7);
    expect(usableDays(spinach, { tripsPerWeek: 2, freezer: false })).toBe(3);
    expect(usableDays(rice, one)).toBe(7);
  });
  it("trip-bound foods can't last into the next trip's window", () => {
    const one = { tripsPerWeek: 1 as const, freezer: true };
    expect(isTripBound(spinach, one)).toBe(true);
    expect(isTripBound(milk, one)).toBe(true); // 7 < 14
    expect(isTripBound(milk, { tripsPerWeek: 2, freezer: true })).toBe(false); // 7 ≥ 2 × 3.5
    expect(isTripBound(chicken, one)).toBe(false); // freezable + freezer
    expect(isTripBound(chicken, { ...one, freezer: false })).toBe(true);
    expect(isTripBound(rice, one)).toBe(false);
    expect(isTripBound(peas, one)).toBe(false);
  });
  it("eat-first: short-lived foods get a use-within label and a freeze tip when freezing helps", () => {
    expect(eatFirst(spinach, { tripsPerWeek: 1, freezer: true })).toEqual({ useWithinDays: 3, freezeTip: false });
    expect(eatFirst(chicken, { tripsPerWeek: 1, freezer: true })).toEqual({ useWithinDays: 2, freezeTip: true });
    expect(eatFirst(rice, { tripsPerWeek: 1, freezer: true })).toEqual({});
  });
});
