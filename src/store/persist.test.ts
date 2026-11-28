import { describe, expect, it } from "vitest";
import { exportState, importState, loadKey, saveKey } from "./persist";
import { defaultProfile } from "../engine/targets";

describe("persistence", () => {
  it("falls back to memory when IndexedDB is unavailable", async () => {
    await saveKey("x", { a: 1 });
    expect(await loadKey("x")).toEqual({ a: 1 });
  });
  it("round-trips export/import and rejects malformed files", () => {
    const s = { profile: defaultProfile(), userPrices: [{ id: "u", foodId: "oats", storeLabel: "S", amount: 2, unitLabel: "lb", source: "user", observedDate: "2026-11-27", available: true }], onboarded: true };
    expect(importState(exportState(s))).toEqual(s);
    expect(() => importState('{"app":"other"}')).toThrow();
    expect(() => importState(JSON.stringify({ app: "kirby", version: 1, exportedAt: "x", profile: null, onboarded: true, userPrices: [{ id: "u", foodId: "oats", storeLabel: "S", amount: -1, unitLabel: "lb", source: "user", observedDate: "x", available: true }] }))).toThrow();
  });
});
