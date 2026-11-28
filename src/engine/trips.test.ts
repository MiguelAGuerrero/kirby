import { beforeAll, describe, expect, it } from "vitest";
import { FIXTURE_DRI, FIXTURE_FOODS } from "./__fixtures__/foods";
import { packOptions, plan, priceTable } from "./optimize";
import { defaultProfile } from "./targets";
import { loadHighs } from "./highs";
import type { Food } from "../data/schema";
import type { HouseholdMember, Profile } from "./types";

const PERISH: Record<string, Food["perishability"]> = {
  spinach: { shelfDays: 3, storage: "fridge", freezable: false },
  "milk-lowfat": { shelfDays: 7, storage: "fridge", freezable: false },
  "chicken-thigh": { shelfDays: 2, storage: "fridge", freezable: true, freezerDays: 270 },
  bananas: { shelfDays: 5, storage: "pantry", freezable: true, freezerDays: 60 },
  "berries-frozen": { shelfDays: 240, storage: "freezer" },
};
const foods: Food[] = FIXTURE_FOODS.map((f) => (PERISH[f.id] ? { ...f, perishability: PERISH[f.id]! } : { ...f, perishability: { shelfDays: 365, storage: "pantry" } }));
const baseProfile: Profile = defaultProfile({ ageYears: 35, sex: "female", heightCm: 165, weightKg: 62, activity: "light", budget: { amount: 70, period: "weekly" } });
const base = baseProfile;
const opts = { minDistinct: 12, timeLimitSec: 5 };

beforeAll(async () => { await loadHighs(); });

describe("storage and trips in the plan (SPEC §5.9)", () => {
  it("caps a short-lived food by the days it keeps when there's no freezer", async () => {
    const bp = await plan({ profile: { ...base, likedFoods: [{ foodId: "spinach", locked: true }], shopping: { tripsPerWeek: 1, freezer: false } }, foods, dri: FIXTURE_DRI, ...opts });
    const sp = bp.items.find((i) => i.foodId === "spinach")!;
    expect(sp.gramsPerDay).toBeLessThanOrEqual((300 * 3) / 7 + 1e-6);
    expect(sp.useWithinDays).toBe(3);
    const ch = bp.items.find((i) => i.foodId === "chicken-thigh");
    if (ch) expect(ch.gramsPerDay).toBeLessThanOrEqual((400 * 2) / 7 + 1e-6);
  });
  it("pays for whole packages of trip-bound foods and reports spoilage", async () => {
    const bp = await plan({ profile: { ...base, likedFoods: [{ foodId: "spinach", locked: true }], shopping: { tripsPerWeek: 1, freezer: false } }, foods, dri: FIXTURE_DRI, ...opts });
    const sp = bp.items.find((i) => i.foodId === "spinach")!;
    const pkg = priceTable(foods).get("spinach")!.packagePrice;
    const weekly = sp.cost + (sp.spoilageCost ?? 0);
    expect(weekly / pkg).toBeCloseTo(Math.round(weekly / pkg), 3);
    expect(sp.spoilageCost ?? 0).toBeGreaterThanOrEqual(-1e-6);
    expect(bp.totals.spoilageCost).toBeCloseTo(bp.items.reduce((s, i) => s + (i.spoilageCost ?? 0), 0), 6);
    expect(bp.tripsPerWeek).toBe(1);
  });
  it("two trips split short-lived foods across trips", async () => {
    const bp = await plan({ profile: { ...base, likedFoods: [{ foodId: "spinach", locked: true }], shopping: { tripsPerWeek: 2, freezer: true } }, foods, dri: FIXTURE_DRI, ...opts });
    expect(bp.tripsPerWeek).toBe(2);
    expect(bp.items.find((i) => i.foodId === "spinach")!.trips?.map((t) => t.trip)).toEqual([1, 2]);
    const rice = bp.items.find((i) => (PERISH[i.foodId] === undefined));
    if (rice) expect(rice.trips).toBeUndefined();
  });
});

describe("household plans (SPEC §5.10)", () => {
  it("plans a basket for an adult and a child within the child's seafood share", async () => {
    const kid: HouseholdMember = { id: "k1", label: "Kid", ageYears: 7, sex: "female", heightCm: 122, weightKg: 23, activity: "moderate", lifeStage: "none", goal: "maintain", proteinLevel: "standard", supplements: [] };
    const solo = await plan({ profile: base, foods, dri: FIXTURE_DRI, ...opts });
    const bp = await plan({ profile: { ...base, budget: { amount: 110, period: "weekly" }, members: [kid] }, foods, dri: FIXTURE_DRI, ...opts });
    expect(bp.status).not.toBe("infeasible");
    expect(bp.totals.kcal).toBeGreaterThan(solo.totals.kcal * 1.5);
    const fishG = bp.items.filter((i) => foods.find((f) => f.id === i.foodId)!.tags.allergens.includes("fish")).reduce((s, i) => s + i.gramsPerDay, 0);
    expect(fishG * 7).toBeLessThanOrEqual(3 * 2 * 28.35 * (bp.totals.kcal / 1500) + 1);
  });
});

describe("Change it up (SPEC §5.11)", () => {
  it("avoids last plan's foods while keeping targets and the budget", async () => {
    // The 32-food fixture leaves little room under the first-trip limit at $70, so give it room to swap packages.
    const base = { ...baseProfile, budget: { amount: 120, period: "weekly" as const } };
    const first = await plan({ profile: base, foods, dri: FIXTURE_DRI, ...opts });
    const avoid = first.items.map((i) => ({ foodId: i.foodId, weight: 1 + i.gramsPerDay / first.items.reduce((s, x) => s + x.gramsPerDay, 0) }));
    const next = await plan({ profile: base, foods, dri: FIXTURE_DRI, ...opts, vary: { avoid } });
    const before = new Set(first.items.map((i) => i.foodId));
    const kept = next.items.filter((i) => before.has(i.foodId)).length;
    expect(next.items.length - kept).toBeGreaterThanOrEqual(1); // the 32-food fixture leaves few unused foods; real data is checked in adversarial.test.ts
    expect(kept).toBeLessThan(first.items.length);
    expect(next.targetsMet).toBeGreaterThanOrEqual(first.targetsMet - 1);
    expect(next.totals.cost).toBeLessThanOrEqual(base.budget.amount + 0.01);
    expect(next.variation?.avoided.length).toBe(avoid.length);
  });
  it("never avoids a locked food", async () => {
    const p = { ...base, likedFoods: [{ foodId: "oats", locked: true }] };
    const first = await plan({ profile: p, foods, dri: FIXTURE_DRI, ...opts });
    const next = await plan({ profile: p, foods, dri: FIXTURE_DRI, ...opts, vary: { avoid: first.items.map((i) => ({ foodId: i.foodId, weight: 1 })) } });
    expect(next.items.map((i) => i.foodId)).toContain("oats");
  });
});

describe("Change it up stage order (round 2 audit P1)", () => {
  it("runs after protein and micros even when budget is ranked first", async () => {
    const p = { ...base, priorities: ["budget", "protein", "micros", "variety"] as Profile["priorities"], plantsGoal: true };
    const first = await plan({ profile: p, foods, dri: FIXTURE_DRI, ...opts });
    const next = await plan({ profile: p, foods, dri: FIXTURE_DRI, ...opts, vary: { avoid: first.items.map((i) => ({ foodId: i.foodId, weight: 1 })) } });
    const names = next.stages.map((s) => s.name);
    expect(names.indexOf("variation")).toBeGreaterThan(names.indexOf("micros"));
    expect(names.indexOf("variation")).toBeGreaterThan(names.indexOf("cost"));
    expect(names.indexOf("variation")).toBeLessThan(names.indexOf("variety"));
  });
});

describe("package sizes and the first trip (SPEC §5.9)", () => {
  const milkFood = foods.find((f) => f.id === "milk-lowfat")!;
  const milk: Food = { ...milkFood, purchaseUnits: [{ label: "gallon", grams: 3900, kind: "volume" }, { label: "half gallon", grams: 1950, kind: "volume" }] };
  const withMilk = foods.map((f) => (f.id === "milk-lowfat" ? milk : f));
  const halfGallon = { id: "u1", foodId: "milk-lowfat", storeLabel: "Corner", amount: 2.4, unitLabel: "half gallon", source: "user", observedDate: "2026-11-28", available: true };
  it("lists every package size the user can buy, cheapest price per size", () => {
    expect(packOptions(milk, [halfGallon]).map((o) => o.label)).toEqual(["half gallon", "gallon"]);
    expect(packOptions(milk, []).map((o) => o.label)).toEqual(["gallon"]);
  });
  it("buys a half gallon per trip instead of a gallon that would spoil, when the user has that price", async () => {
    const p = { ...base, likedFoods: [{ foodId: "milk-lowfat", locked: true }], shopping: { tripsPerWeek: 1 as const, freezer: false } };
    const gallonOnly = await plan({ profile: p, foods: withMilk, dri: FIXTURE_DRI, ...opts });
    const withHalf = await plan({ profile: p, foods: withMilk, dri: FIXTURE_DRI, userPrices: [halfGallon], ...opts });
    const m = (bp: typeof gallonOnly) => bp.items.find((i) => i.foodId === "milk-lowfat")!;
    expect(m(withHalf).cost + (m(withHalf).spoilageCost ?? 0)).toBeLessThanOrEqual(m(gallonOnly).cost + (m(gallonOnly).spoilageCost ?? 0) + 1e-6);
    for (const k of m(withHalf).packs ?? []) expect(Number.isInteger(k.count)).toBe(true);
  });
  it("first-trip cost counts only trip-1 packages when shopping twice a week", async () => {
    const p = { ...base, likedFoods: [{ foodId: "spinach", locked: true }], shopping: { tripsPerWeek: 2 as const, freezer: false } };
    const bp = await plan({ profile: p, foods, dri: FIXTURE_DRI, ...opts });
    const sp = bp.items.find((i) => i.foodId === "spinach")!;
    expect(sp.firstTripCost).toBeDefined();
    expect(bp.totals.firstTripCost!).toBeLessThan(bp.totals.checkoutCost + 1e-6);
  });
  it("the quick first result buys whole packages too (no fractional packs)", async () => {
    const p = { ...base, shopping: { tripsPerWeek: 1 as const, freezer: false } };
    const bp = await plan({ profile: p, foods, dri: FIXTURE_DRI, fixedSet: ["spinach", "oats", "lentils-dry", "milk-lowfat", "bananas", "eggs", "peanut-butter", "brown-rice", "carrots", "chicken-thigh"], ...opts });
    for (const i of bp.items) for (const k of i.packs ?? []) expect(Number.isInteger(k.count)).toBe(true);
  });
});

import { priceIsActive } from "./optimize";
describe("sale prices expire (journey audit D5)", () => {
  it("a sale price stops counting after its last day", () => {
    const u = { id: "u", foodId: "oats", storeLabel: "S", amount: 1, unitLabel: "lb", source: "user", observedDate: "2026-11-01", available: true };
    expect(priceIsActive({ ...u, validUntil: "2026-11-27" }, "2026-11-28")).toBe(false);
    expect(priceIsActive({ ...u, validUntil: "2026-11-28" }, "2026-11-28")).toBe(true);
    expect(priceIsActive(u, "2026-11-28")).toBe(true);
    expect(priceIsActive({ ...u, available: false }, "2026-11-28")).toBe(false);
  });
});
