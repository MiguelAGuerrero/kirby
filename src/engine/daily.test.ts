/**
 * Daily protein (SPEC §5.18): the protein target is reached by foods eaten every day, so foods eaten a few times a
 * week (fish twice a week) are extra on those days and never needed to reach it.
 */
import { describe, expect, it } from "vitest";
import { FIXTURE_DRI, FIXTURE_FOODS } from "./__fixtures__/foods";
import { DAILY_PROTEIN_DENSE, plan } from "./optimize";
import { computeTargets, defaultProfile } from "./targets";

const byId = new Map(FIXTURE_FOODS.map((f) => [f.id, f]));

describe("daily protein", () => {
  it("reaches the protein target with foods eaten at least a serving a day", async () => {
    const profile = defaultProfile({ ageYears: 30, sex: "male", heightCm: 180, weightKg: 90, activity: "very", overrides: { proteinGPerDay: 160 }, budget: { amount: 110, period: "weekly" } });
    const t = computeTargets(profile, FIXTURE_DRI);
    const bp = await plan({ profile, foods: FIXTURE_FOODS, dri: FIXTURE_DRI, targets: t, minDistinct: 12, workLimit: { nodes: 2, backstopSec: 60 } });
    let daily = 0;
    for (const i of bp.items) {
      const f = byId.get(i.foodId)!;
      const perGram = f.per100g.protein_g / 100;
      // Protein-dense foods count only when eaten every day; others always count (a few grams at most).
      if (perGram < DAILY_PROTEIN_DENSE || i.gramsPerDay >= f.caps.minServingG - 1e-6) daily += perGram * i.gramsPerDay;
    }
    // The protein stage keeps 1% of slack.
    expect(daily).toBeGreaterThanOrEqual(0.985 * t.proteinG);
  }, 120_000);
});
