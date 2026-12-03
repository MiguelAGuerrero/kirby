import { describe, expect, it } from "vitest";
import type { Food } from "../data/schema";
import { priceTable, unitFor } from "../engine/optimize";
import type { UserPriceSource } from "../engine/types";
import { packFor, packKind, packLabel, packSize } from "./pack";
import { openedDays } from "./Kitchen";

const food = (o: Partial<Food> & { units: Array<[string, number, "weight" | "item" | "package"]> }): Food =>
  ({ id: "x", name: "Peanut butter, smooth", group: "nut-seed", refusePct: 0, perishability: { shelfDays: 270, storage: "pantry" }, purchaseUnits: o.units.map(([label, grams, kind]) => ({ label, grams, kind })), defaultPrice: { amount: 2.72, unitLabel: o.units[0]![0], source: "bls", observedDate: "2026-10" }, ...o }) as unknown as Food;

describe("package icons", () => {
  it("reads the size printed on a purchase unit", () => {
    expect(packSize("14.75-oz can")).toBe("14.75 oz");
    expect(packSize("dozen large")).toBe("12 ct");
    expect(packSize("gallon")).toBe("1 gal");
    expect(packSize("bag (5 lb)")).toBe("5 lb");
    expect(packSize("28 oz")).toBe("28 oz");
    expect(packSize("each")).toBe("");
  });
  it("picks one of six kinds", () => {
    const f = food({ units: [["16-oz jar", 454, "package"]] });
    expect(packKind(f, { label: "lb", kind: "weight" })).toBe("weight");
    expect(packKind(f, { label: "each", kind: "item" })).toBe("whole");
    expect(packKind(f, { label: "15-oz can", kind: "package" })).toBe("can");
    expect(packKind(f, { label: "1-lb bag", kind: "package" })).toBe("bag");
    expect(packKind(f, { label: "16-oz jar", kind: "package" })).toBe("container");
    expect(packKind(food({ name: "Broccoli, frozen", units: [["12-oz bag", 340, "package"]] }), { label: "12-oz bag", kind: "package" })).toBe("frozen");
  });
  it("shows the count and size for a list line, and says it aloud", () => {
    const f = food({ units: [["16-oz jar", 454, "package"]] });
    const p = packFor(f, { packs: [{ label: "16-oz jar", count: 2 }], displayQty: "2 × 16-oz jar" } as never);
    expect(p).toEqual({ kind: "container", count: 2, size: "16 oz" });
    expect(packLabel(p)).toBe("2 × 16 oz container");
    const loose = packFor(food({ name: "Potatoes", units: [["lb", 454, "weight"]] }), { displayQty: "2.25 lb a week" } as never);
    expect(loose).toEqual({ kind: "weight", count: 1, size: "2.25 lb" });
    expect(packLabel(loose)).toBe("2.25 lb by weight");
  });
});

describe("a scanned package's own size", () => {
  const f = food({ units: [["16-oz jar", 454, "package"]] });
  it("is priced by its real weight, not the preset unit's", () => {
    expect(unitFor(f, "16-oz jar")).toMatchObject({ grams: 454 });
    expect(unitFor(f, "28 oz", 793.8)).toEqual({ label: "28 oz", grams: 793.8, kind: "package" });
    const scanned: UserPriceSource = { id: "scan-1", foodId: "x", storeLabel: "Aldi", amount: 3.98, unitLabel: "28 oz", source: "user", observedDate: "2026-12-01", available: true, grams: 793.8 };
    const info = priceTable([f], [scanned]).get("x")!;
    expect(info.source).toBe("user");
    expect(info.label).toBe("28 oz");
    expect(info.packageGrams).toBeCloseTo(793.8);
    expect(info.perGram).toBeCloseTo(3.98 / 793.8, 6);
  });
  it("falls back to the preset unit when no weight came with the price", () => {
    const typed: UserPriceSource = { id: "a", foodId: "x", storeLabel: "Aldi", amount: 2, unitLabel: "16-oz jar", source: "user", observedDate: "2026-12-01", available: true };
    expect(priceTable([f], [typed]).get("x")!.perGram).toBeCloseTo(2 / 454, 6);
  });
});

describe("once opened", () => {
  it("gives canned fruit and tomatoes longer than other cans", () => {
    expect(openedDays(food({ name: "Peaches, canned", group: "fruit", units: [["15-oz can", 425, "package"]] }))).toEqual([5, 7]);
    expect(openedDays(food({ name: "Tomatoes, canned diced", group: "vegetable", units: [["15-oz can", 425, "package"]] }))).toEqual([5, 7]);
    expect(openedDays(food({ name: "Salmon, canned", group: "protein", units: [["15-oz can", 425, "package"]] }))).toEqual([3, 4]);
  });
});
