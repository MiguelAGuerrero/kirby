import { beforeAll, describe, expect, it } from "vitest";
import { FIXTURE_DRI, FIXTURE_FOODS } from "./__fixtures__/foods";
import { plan, seededUnit } from "./optimize";
import { defaultProfile } from "./targets";
import { loadHighs } from "./highs";

const profile = defaultProfile({ ageYears: 35, sex: "female", heightCm: 165, weightKg: 62, activity: "light", budget: { amount: 70, period: "weekly" } });
const opts = { profile, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, minDistinct: 12, timeLimitSec: 5 };
const basket = (bp: Awaited<ReturnType<typeof plan>>) => bp.items.map((i) => i.foodId).sort().join(",");

beforeAll(async () => { await loadHighs(); });

describe("seeded variety", () => {
  it("draws stable per-food values that depend on the seed", () => {
    expect(seededUnit(1, "oats")).toBe(seededUnit(1, "oats"));
    expect(seededUnit(1, "oats")).not.toBe(seededUnit(2, "oats"));
    const u = seededUnit(7, "kale");
    expect(u).toBeGreaterThanOrEqual(0);
    expect(u).toBeLessThan(1);
  });

  it("gives the same plan for the same seed", async () => {
    const a = await plan({ ...opts, seed: 11 });
    const b = await plan({ ...opts, seed: 11 });
    expect(basket(a)).toBe(basket(b));
  });

  it("varies the basket across seeds while keeping targets and budget", async () => {
    const plans = [];
    for (const seed of [1, 2, 3, 4, 5, 6]) plans.push(await plan({ ...opts, seed }));
    const unseeded = await plan(opts);
    expect(new Set(plans.map(basket)).size).toBeGreaterThan(1);
    for (const bp of plans) {
      expect(bp.targetsMet).toBeGreaterThanOrEqual(unseeded.targetsMet);
      expect(bp.totals.cost).toBeLessThanOrEqual(bp.budget + 0.01);
    }
  });

  it("keeps locked foods in whatever the seed", async () => {
    const p = { ...profile, likedFoods: [{ foodId: "spinach", locked: true }] };
    for (const seed of [1, 2, 3]) {
      const bp = await plan({ ...opts, profile: p, seed });
      expect(bp.items.some((i) => i.foodId === "spinach")).toBe(true);
    }
  });
});
