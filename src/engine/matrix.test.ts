import { beforeAll, describe, expect, it } from "vitest";
import { adaptSet, decodeSet, encodeSet, proteinBandFor, selectCell, type MatrixFile } from "./matrix";
import { firstResult, refine } from "./planner";
import { FIXTURE_DRI, FIXTURE_FOODS } from "./__fixtures__/foods";
import { defaultProfile, computeTargets } from "./targets";
import { loadHighs } from "./highs";

beforeAll(async () => { await loadHighs(); });

describe("set encoding", () => {
  it("round-trips sorted food indexes through gap + varint + base64", () => {
    const s = [0, 3, 4, 17, 130, 131, 400];
    expect(decodeSet(encodeSet(s))).toEqual(s);
    expect(decodeSet(encodeSet([]))).toEqual([]);
  });
});

const ids = FIXTURE_FOODS.map((f) => f.id);
const idx = (names: string[]) => names.map((n) => ids.indexOf(n)).sort((a, b) => a - b);
const omniSet = idx(["chicken-thigh", "eggs", "lentils-dry", "oats", "brown-rice", "potatoes", "broccoli-frozen", "carrots", "cabbage", "bananas", "berries-frozen", "olive-oil", "milk-lowfat", "peanut-butter", "spinach", "sardines-canned"]);
const leanSet = idx(["lentils-dry", "oats", "brown-rice", "potatoes", "cabbage", "carrots", "bananas", "canola-oil", "peanut-butter", "eggs", "milk-lowfat", "chicken-thigh"]);
const matrix: MatrixFile = {
  version: 1,
  manifest: { foodsHash: "x", builtAt: "t", solver: "highs-1.16.0", kcalLevels: [2000, 2800], proteinBands: [0.12, 0.18, 0.22, 0.27] },
  foodIds: ids,
  sets: [encodeSet(omniSet), encodeSet(leanSet)],
  substitutes: ids.map((_, i) => [(i + 1) % ids.length]),
  cells: [
    ["omnivore", "standard", 2800, 2, "balanced", "ok", [["lean", 1, 30, 70, 6, true], ["full", 0, 62, 85, 9, true]]],
    ["omnivore", "standard", 2000, 2, "balanced", "ok", [["lean", 1, 24, 70, 6, true], ["full", 0, 50, 85, 9, true]]],
  ],
};

describe("selectCell", () => {
  it("pregnancy fallback rounds the protein band up and keeps the preset", () => {
    const preg = defaultProfile({ ageYears: 30, sex: "female", heightCm: 165, weightKg: 65, lifeStage: "pregnant", trimester: 2, budget: { amount: 80, period: "weekly" } });
    const t = computeTargets(preg, FIXTURE_DRI);
    const band = proteinBandFor(t);
    const m: MatrixFile = { ...matrix, cells: [
      ["omnivore", "preg_lact", 2400, Math.max(0, band - 1), "balanced", "ok", [["full", 1, 40, 80, 8, true]]],
      ["omnivore", "preg_lact", 2400, Math.min(3, band + 1), "higher_carb", "ok", [["full", 1, 40, 80, 8, true]]],
      ["omnivore", "preg_lact", 2400, Math.min(3, band + 1), "balanced", "ok", [["full", 0, 41, 85, 9, true]]],
    ] };
    const s = selectCell(m, preg, t)!;
    expect(s.cell[3]).toBeGreaterThanOrEqual(band);
    expect(s.cell[4]).toBe("balanced");
  });
  const lifter = defaultProfile({ ageYears: 30, sex: "male", heightCm: 178, weightKg: 80, activity: "moderate", training: "strength", proteinLevel: "high", budget: { amount: 70, period: "weekly" } });
  it("rounds the protein band up and picks the nearest kcal level", () => {
    const t = computeTargets(lifter, FIXTURE_DRI); // 128 g of 2740 kcal ≈ 18.7% → band 2 (22%)
    expect(proteinBandFor(t)).toBe(2);
    const s = selectCell(matrix, lifter, t)!;
    expect(s.cellKcal).toBe(2800);
  });
  it("takes the richest variant the budget affords, else the cheapest", () => {
    const t = computeTargets(lifter, FIXTURE_DRI);
    expect(selectCell(matrix, lifter, t)!.variant).toBe("full");
    expect(selectCell(matrix, { ...lifter, budget: { amount: 40, period: "weekly" } }, t)!.variant).toBe("lean");
    expect(selectCell(matrix, { ...lifter, budget: { amount: 10, period: "weekly" } }, t)!.variant).toBe("lean");
  });
  it("returns null when no cell matches the eating pattern", () => {
    expect(selectCell(matrix, { ...lifter, eatingPattern: "vegan" }, computeTargets(lifter, FIXTURE_DRI))).toBeNull();
  });
});

describe("adaptSet", () => {
  it("removes excluded foods, adds locked foods and same-group substitutes", () => {
    const p = defaultProfile({ allergens: ["fish"], likedFoods: [{ foodId: "tofu-firm", locked: true }] });
    const set = ["sardines-canned", "oats", "eggs"];
    const subs = new Map([["sardines-canned", ["salmon-canned", "chicken-thigh"]]]);
    const out = adaptSet(set, p, FIXTURE_FOODS, subs);
    expect(out).not.toContain("sardines-canned");
    expect(out).not.toContain("salmon-canned"); // also fish
    expect(out).toContain("chicken-thigh");
    expect(out).toContain("tofu-firm");
  });
});

describe("runtime pipeline", () => {
  const lifter = defaultProfile({ ageYears: 30, sex: "male", heightCm: 178, weightKg: 80, activity: "moderate", training: "strength", proteinLevel: "high", budget: { amount: 70, period: "weekly" }, allergens: ["fish"] });
  const req = { profile: lifter, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, minDistinct: 12, timeLimitSec: 4 };
  it("first result comes from the cached set via the fixed-set LP and never lists an excluded food", async () => {
    const r = await firstResult(req, matrix);
    expect(r.source).toBe("matrix");
    expect(r.blueprint.items.some((i) => i.foodId.includes("sardines") || i.foodId.includes("salmon"))).toBe(false);
    expect(r.blueprint.items.length).toBeGreaterThan(8);
  });
  it("refine warm-starts the neighbourhood MIP and stays within budget", async () => {
    const first = await firstResult(req, matrix);
    const r = await refine(req, first, matrix);
    expect(r.blueprint.totals.cost).toBeLessThanOrEqual(70.01);
    expect(r.blueprint.status).not.toBe("infeasible");
  });
  it("falls back to the full solve without a matrix", async () => {
    const r = await firstResult(req, null);
    expect(r.source).toBe("full");
  });
});
