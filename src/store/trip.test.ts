import { describe, expect, it } from "vitest";
import { EMPTY_TRIP, kitchenDay, reviveTrip, tripActive, type Trip } from "./trip";

describe("trip", () => {
  it("counts the shopping day as day 1", () => {
    expect(kitchenDay("2026-12-01", "2026-12-01")).toBe(1);
    expect(kitchenDay("2026-12-01", "2026-12-04")).toBe(4);
    expect(kitchenDay("2026-12-05", "2026-12-01")).toBe(1); // clock moved back: never below 1
    expect(kitchenDay("nonsense", "2026-12-01")).toBe(1);
    expect(kitchenDay("2026-03-07", "2026-03-09")).toBe(3); // across a daylight-saving change
  });
  it("is active once something is in the cart, until the shopping is done", () => {
    expect(tripActive(EMPTY_TRIP)).toBe(false);
    expect(tripActive({ ...EMPTY_TRIP, checked: ["eggs"] })).toBe(true);
    expect(tripActive({ ...EMPTY_TRIP, checked: ["eggs"], done: true })).toBe(false);
  });
  it("revives what was saved and drops anything that doesn't validate", () => {
    const saved: Trip = {
      ...EMPTY_TRIP,
      checked: ["eggs"],
      shoppedAt: "2026-12-01",
      scans: [{ id: "s1", code: "012345678905", foodId: null, name: "Hot sauce", sizeLabel: "5 oz", grams: 141.7, count: 1, price: 2.5, store: "Aldi", date: "2026-12-01" }],
      barcodes: { "012345678905": { foodId: null, name: "Hot sauce" } },
      lastStore: "Aldi",
    };
    expect(reviveTrip(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
    expect(reviveTrip(undefined)).toEqual(EMPTY_TRIP);
    expect(reviveTrip({ ...saved, checked: "eggs" })).toEqual(EMPTY_TRIP);
    expect(reviveTrip({ ...saved, scans: [{ ...saved.scans[0], price: -1 }] })).toEqual(EMPTY_TRIP);
  });
});
