import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FoodsFileZ } from "../data/schema";
import type { Targets } from "../engine/types";
import { dailyGuide, kitchenAmount, quarters } from "./daily";

describe("quarters", () => {
  it("rounds to quarter steps", () => {
    expect(quarters(1.74)).toBe("1¾");
    expect(quarters(0.5)).toBe("½");
    expect(quarters(2)).toBe("2");
    expect(quarters(0.01)).toBe("¼");
  });
});

const realFoods = "public/data/foods.v1.json";
describe.runIf(existsSync(realFoods))("each day (real data)", () => {
  const foods = new Map(FoodsFileZ.parse(JSON.parse(readFileSync(realFoods, "utf8"))).foods.map((f) => [f.id, f]));
  const f = (id: string) => foods.get(id)!;

  it("says daily amounts in kitchen units", () => {
    expect(kitchenAmount(f("eggs"), 143)).toBe("3 large eggs"); // 50 g edible each (SPEC §5.19 units)
    expect(kitchenAmount(f("pinto-beans-dry"), 189)).toBe("2¾ cups cooked");
    expect(kitchenAmount(f("chicken-thigh"), 150)).toMatch(/^\d+ oz cooked$/);
    expect(kitchenAmount(f("milk-1pct"), 452)).toBe("1¾ cups");
    expect(kitchenAmount(f("canola-oil"), 27)).toBe("2 tbsp");
    expect(kitchenAmount(f("cheddar"), 41)).toBe("1½ oz");
    expect(kitchenAmount(f("pasta-enriched"), 100)).toBe("100 g dry");
  });

  it("splits daily foods from a-few-times-a-week foods and adds up the macros", () => {
    const t = { kcalBasket: 2000, proteinG: 60, carbPct: 0.5, fatPct: 0.3 } as Targets;
    const g = dailyGuide([{ foodId: "eggs", gramsPerDay: 100 }, { foodId: "cod-frozen", gramsPerDay: 30 }, { foodId: "salt-iodized", gramsPerDay: 2 }], foods, t);
    expect(g.daily.map((r) => r.food.id)).toEqual(["eggs", "salt-iodized"]);
    expect(g.occasional).toEqual([expect.objectContaining({ servingsPerWeek: 2.5, servingG: f("cod-frozen").caps.minServingG })]);
    expect(g.dailyTotals.proteinG).toBeCloseTo(f("eggs").per100g.protein_g, 5);
    expect(g.averageTotals.proteinG).toBeGreaterThan(g.dailyTotals.proteinG);
    expect(g.targets.carbG).toEqual([225, 275]);
  });
});
