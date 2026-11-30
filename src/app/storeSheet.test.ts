import { describe, expect, it } from "vitest";
import type { Food } from "../data/schema";
import type { UserPriceSource } from "../engine/types";
import { applySheet, entriesFor, groupFoods, knownStores, priceAtStore } from "./storeSheet";

const food = (id: string, source: string, units: string[] = ["lb"]): Food =>
  ({ id, name: id, purchaseUnits: units.map((label) => ({ label, grams: 454, kind: "weight" })), defaultPrice: { amount: 2, unitLabel: units[0], source, observedDate: "2026-10" } }) as unknown as Food;
const price = (o: Partial<UserPriceSource> & { id: string; foodId: string }): UserPriceSource => ({ storeLabel: "Aldi", amount: 1, unitLabel: "lb", source: "user", observedDate: "2026-11-01", available: true, ...o });
const id = (f: string) => `new-${f}`;

describe("store sheet", () => {
  it("lists the week first, then estimate-only foods, then the rest", () => {
    const g = groupFoods([food("oats", "estimate"), food("eggs", "bls"), food("almonds", "estimate"), food("kale", "ers"), food("tofu", "estimate")], ["tofu", "eggs", "tofu", "banned"]);
    expect(g.plan.map((f) => f.id)).toEqual(["tofu", "eggs"]);
    expect(g.estimated.map((f) => f.id)).toEqual(["almonds", "oats"]);
    expect(g.rest.map((f) => f.id)).toEqual(["kale"]);
  });
  it("starts from what is saved at that store, matching the name loosely and ignoring sale prices", () => {
    const saved = [price({ id: "a", foodId: "eggs", amount: 2.5, unitLabel: "dozen" }), price({ id: "b", foodId: "eggs", amount: 1.5, temporary: true }), price({ id: "c", foodId: "oats", storeLabel: "Kroger", amount: 4 })];
    const e = entriesFor([food("eggs", "bls", ["lb", "dozen"]), food("oats", "estimate")], saved, " aldi ");
    expect(e).toEqual({ eggs: { text: "2.50", unitLabel: "dozen" }, oats: { text: "", unitLabel: "lb" } });
    expect(entriesFor([food("oats", "estimate")], saved, "")).toEqual({ oats: { text: "", unitLabel: "lb" } });
    expect(priceAtStore(saved, "eggs", "ALDI")!.id).toBe("a");
  });
  it("adds, updates, leaves alone and removes prices for one store only", () => {
    const saved = [
      price({ id: "a", foodId: "eggs", amount: 2.5 }),
      price({ id: "b", foodId: "oats", amount: 4 }),
      price({ id: "c", foodId: "kale", amount: 2 }),
      price({ id: "d", foodId: "kale", storeLabel: "Kroger", amount: 3 }),
      price({ id: "e", foodId: "tofu", amount: 1, temporary: true, validUntil: "2026-12-05" }),
    ];
    const res = applySheet(saved, "Aldi", { eggs: { text: "2.50", unitLabel: "lb" }, oats: { text: "$3,79", unitLabel: "lb" }, kale: { text: " ", unitLabel: "lb" }, tofu: { text: "1.99", unitLabel: "lb" }, almonds: { text: "", unitLabel: "lb" } }, "2026-11-30", id);
    expect(res).toMatchObject({ added: 1, updated: 1, removed: 1, errors: {} });
    const by = (x: string) => res.prices.find((u) => u.id === x);
    expect(by("a")).toEqual(saved[0]); // unchanged amount keeps its date
    expect(by("b")).toMatchObject({ amount: 3.79, observedDate: "2026-11-30" });
    expect(by("c")).toBeUndefined();
    expect(by("d")).toEqual(saved[3]); // another store's price
    expect(by("e")).toEqual(saved[4]); // the sale price stays beside the new regular one
    expect(by("new-tofu")).toEqual({ id: "new-tofu", foodId: "tofu", storeLabel: "Aldi", amount: 1.99, unitLabel: "lb", source: "user", observedDate: "2026-11-30", available: true });
  });
  it("changes nothing when any entry is not a price", () => {
    const saved = [price({ id: "a", foodId: "eggs" })];
    const res = applySheet(saved, "Aldi", { eggs: { text: "3.999", unitLabel: "lb" }, oats: { text: "0", unitLabel: "lb" }, kale: { text: "2", unitLabel: "lb" } }, "2026-11-30", id);
    expect(res.prices).toBe(saved);
    expect(res.errors).toEqual({ eggs: "Enter dollars and cents, like 3.49.", oats: "Enter a price between $0.01 and $1,000." });
  });
  it("offers stores already used, most recent first", () => {
    expect(knownStores([price({ id: "a", foodId: "x", storeLabel: "Aldi", observedDate: "2026-10-01" }), price({ id: "b", foodId: "y", storeLabel: "Kroger", observedDate: "2026-11-01" }), price({ id: "c", foodId: "z", storeLabel: "aldi " }), price({ id: "d", foodId: "w", storeLabel: "" })])).toEqual(["Kroger", "aldi"]);
  });
});
