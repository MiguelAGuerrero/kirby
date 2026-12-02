import { beforeAll, describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { FoodsFileZ, ReferenceFileZ } from "../data/schema";
import { loadHighs } from "./highs";
import { FINISH_DAYS, packOptions, pantryCredit, plan } from "./optimize";
import { chooseSizes } from "./packs";
import { DEFAULT_SHOPPING, keepDays } from "./storage";
import { computeTargets, defaultProfile } from "./targets";
import { templateFor } from "./templates";

const real = existsSync("public/data/foods.v1.json") ? FoodsFileZ.parse(JSON.parse(readFileSync("public/data/foods.v1.json", "utf8"))).foods : [];
const ref = existsSync("public/data/reference.v1.json") ? ReferenceFileZ.parse(JSON.parse(readFileSync("public/data/reference.v1.json", "utf8"))) : null;
const byId = (id: string) => real.find((f) => f.id === id)!;

beforeAll(async () => { await loadHighs(); });

const dozen = { label: "dozen", packageGrams: 680, packagePrice: 2.32 };
const eighteen = { label: "18", packageGrams: 1021, packagePrice: 3.29 };
const flat = { label: "60-count flat", packageGrams: 3402, packagePrice: 9.51 };

describe("chooseSizes (SPEC §5.15)", () => {
  it("buys 18 eggs rather than two dozen when 15 eggs are needed", () => {
    const c = chooseSizes([dozen, eighteen], 15 * 57, 45 * 57, 0.25);
    expect(c.packs.map((p) => `${p.n} ${p.opt.label}`)).toEqual(["1 18"]);
    expect(c.spend).toBeCloseTo(3.29);
  });

  it("buys one dozen for 6 eggs, not a bigger size", () => {
    const c = chooseSizes([dozen, eighteen, flat], 6 * 57, 18 * 57, 0.25);
    expect(c.packs.map((p) => p.opt.label)).toEqual(["dozen"]);
  });

  it("never buys more than can be eaten before it goes off", () => {
    // 10 eggs a week, keeps 3 weeks: a 60-count flat would mostly spoil, even though it's cheapest per egg.
    const c = chooseSizes([dozen, eighteen, flat], 10 * 57, 30 * 57, 0.25);
    expect(c.packs.some((p) => p.opt.label === "60-count flat")).toBe(false);
  });

  it("takes the bulk size when the week uses most of it", () => {
    const c = chooseSizes([dozen, eighteen, flat], 55 * 57, 165 * 57, 0.25);
    expect(c.packs.map((p) => p.opt.label)).toEqual(["60-count flat"]);
  });
});

describe("package sizes and pantry credit on real data", () => {
  it.runIf(real.length > 0)("warehouse sizes only with Buy in bulk; loose foods stay loose", () => {
    const eggs = byId("eggs");
    expect(packOptions(eggs).map((o) => o.label)).toEqual(["dozen large", "18 large"]);
    expect(packOptions(eggs, [], { bulk: true }).map((o) => o.label)).toContain("60-count flat");
    expect(packOptions(byId("chicken-breast"))).toEqual([]);
    for (const f of real)
      for (const s of f.sizes ?? []) {
        const def = packOptions(f, [], { bulk: true }).find((o) => o.label === f.defaultPrice.unitLabel)!;
        // Bigger sizes never cost more per gram than the default size.
        if (s.grams > def.packageGrams) expect(s.price / s.grams, `${f.id} ${s.label}`).toBeLessThanOrEqual(def.packagePrice / def.packageGrams + 1e-9);
      }
  });

  it.runIf(real.length > 0)("credits half for pantry foods, a quarter for eggs, nothing for short-lived food", () => {
    expect(pantryCredit(byId("white-rice-enriched"), DEFAULT_SHOPPING)).toBe(0.5);
    expect(pantryCredit(byId("eggs"), DEFAULT_SHOPPING)).toBe(0.25);
    expect(pantryCredit(byId("spinach-fresh"), { tripsPerWeek: 1, freezer: false })).toBe(0);
  });

  it.runIf(real.length > 0 && ref !== null)("a week's checkout pays for whole packages, fits the budget, and non-staples get finished within a month", async () => {
    const p = defaultProfile();
    const t = computeTargets(p, ref!.dri);
    const template = templateFor(ref!.patterns, { eatingPattern: p.eatingPattern, kcal: t.kcalBasket, carbShare: p.macro.carbShareOfRemainder });
    const bp = await plan({ profile: p, foods: real, dri: ref!.dri, template, targets: t, workLimit: { nodes: 2, backstopSec: 60 } });
    expect(bp.totals.checkoutCost).toBeLessThanOrEqual(p.budget.amount + 0.05);
    for (const i of bp.items) {
      const f = byId(i.foodId);
      expect(i.checkoutCost + 0.01, f.id).toBeGreaterThanOrEqual(i.cost);
      if (i.carryover !== undefined) expect(i.checkoutCost - i.cost - i.carryover, f.id).toBeCloseTo(0, 1);
      const pantryStaple = f.kitchen?.roles[0] === "pantry";
      if (i.carryover !== undefined && !pantryStaple) {
        // Weekly use × the finishing horizon covers at least one package of the default size.
        const days = Math.min(keepDays(f, DEFAULT_SHOPPING), FINISH_DAYS);
        const unit = packOptions(f)[0]!;
        expect((i.gramsPerDay / (1 - f.refusePct / 100)) * days, f.id).toBeGreaterThanOrEqual(unit.packageGrams * 0.98);
      }
    }
    expect(bp.totals.carryover).toBeGreaterThanOrEqual(0);
  }, 120_000);
});
