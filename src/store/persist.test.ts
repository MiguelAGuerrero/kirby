import { describe, expect, it, vi } from "vitest";
import { exportState, importState, isMemoryOnly, isPriceActive, loadKey, parseImport, reviveSaved, saveKey, subscribeStorage } from "./persist";
import { defaultProfile } from "../engine/targets";

const row = (over: Record<string, unknown> = {}) => ({ id: "u", foodId: "oats", storeLabel: "S", amount: 2, unitLabel: "lb", source: "user", observedDate: "2026-11-27", available: true, ...over });
const file = (over: Record<string, unknown> = {}) => JSON.stringify({ app: "kirby", version: 2, exportedAt: "x", profile: defaultProfile(), onboarded: true, userPrices: [row()], ...over });

describe("persistence", () => {
  it("falls back to memory when IndexedDB is unavailable, and says so", async () => {
    const seen = vi.fn();
    const off = subscribeStorage(seen);
    await saveKey("x", { a: 1 });
    expect(await loadKey("x")).toEqual({ a: 1 });
    expect(isMemoryOnly()).toBe(true);
    off();
  });

  it("asks the browser to keep storage once the user is onboarded (best effort)", async () => {
    const persist = vi.fn(() => Promise.resolve(true));
    vi.stubGlobal("navigator", { storage: { persist } });
    await saveKey("state", { onboarded: false });
    expect(persist).not.toHaveBeenCalled();
    await saveKey("state", { onboarded: true });
    await saveKey("state", { onboarded: true });
    expect(persist).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it("round-trips export/import and rejects malformed files", () => {
    const s = { profile: defaultProfile(), userPrices: [row()], onboarded: true };
    expect(importState(exportState(s))).toEqual(s);
    expect(() => importState('{"app":"other"}')).toThrow(/isn't a Kirby backup/);
    expect(() => importState("not json")).toThrow(/isn't a Kirby backup/);
  });

  it("export → import round-trips sale prices with a valid-until date", () => {
    const s = { profile: defaultProfile(), userPrices: [row({ temporary: true, validUntil: "2026-12-05" }), row({ id: "v", available: false })], onboarded: true };
    expect(importState(exportState(s))).toEqual(s);
  });

  it("drops bad price rows instead of failing the whole file, and counts them", () => {
    const r = parseImport(file({ userPrices: [row({ amount: 0.004 }), row({ id: "b", amount: -1 }), row({ id: "c", amount: "x" }), row({ id: "d", amount: 1.239 }), row({ id: "e" })] }));
    expect(r.skippedPrices).toBe(3);
    expect(r.state.userPrices.map((u) => u.id)).toEqual(["d", "e"]);
    expect(r.state.userPrices[0]!.amount).toBe(1.24); // repaired to cents
  });

  it("an export containing a $0.00 price still imports", () => {
    const s = { profile: defaultProfile(), userPrices: [row({ amount: 0.004 }), row({ id: "ok" })], onboarded: true };
    const r = parseImport(exportState(s));
    expect(r.skippedPrices).toBe(1);
    expect(r.state.userPrices.map((u) => u.id)).toEqual(["ok"]);
  });

  it("treats a present but invalid profile as an error", () => {
    expect(() => importState(file({ profile: { foo: 1 } }))).toThrow(/profile/i);
    expect(() => importState(JSON.stringify({ profile: { foo: 1 } }))).toThrow();
    // A file with no profile (exported before onboarding) is fine and isn't onboarded.
    expect(importState(file({ profile: null })).onboarded).toBe(false);
  });

  it("rejects oversized files and too many prices with specific messages", () => {
    expect(() => importState(" ".repeat(1_000_001))).toThrow(/too large/);
    expect(() => importState(file({ userPrices: Array.from({ length: 2001 }, (_, i) => row({ id: `p${i}` })) }))).toThrow(/too many prices/);
  });

  it("revives saved state row by row", () => {
    const s = reviveSaved({ profile: defaultProfile(), onboarded: true, userPrices: [row(), row({ id: "z", amount: 0 })] });
    expect(s?.userPrices.map((u) => u.id)).toEqual(["u"]);
  });

  it("expired sale prices stop counting", () => {
    const today = new Date("2026-11-28T12:00:00");
    expect(isPriceActive(row(), today)).toBe(true);
    expect(isPriceActive(row({ temporary: true, validUntil: "2026-11-28" }), today)).toBe(true);
    expect(isPriceActive(row({ temporary: true, validUntil: "2026-11-27" }), today)).toBe(false);
  });
});
