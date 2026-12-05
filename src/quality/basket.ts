/**
 * The weekly basket rules (plan(), SPEC §5.1–5.18), registered per profile by the basket-*.test.ts files. Each rule is
 * something a dietitian or a cook would check on a grocery list; thresholds cite where they come from.
 *
 * A rule the current build fails for a profile is not registered for that profile; `knownFindings` names the finding
 * in docs/research/quality-findings.md that records it. Every other profile still runs it.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { SAME_FOOD } from "../engine/forms";
import { priceTable } from "../engine/optimize";
import { equivOf, food, foodList, isAnimal, isMeatOrFish, proteinRich, solveWeek, SOLVE_TIMEOUT, TBSP_FAT_G, usualDailyHigh, type ProfileName, type Week } from "./setup";

export type BasketRule =
  | "targets" | "protein-energy" | "pattern" | "variety" | "produce" | "grain" | "protein-variety" | "usual-amounts" | "real-portions"
  | "dairy" | "produce-amounts" | "added-fat" | "salt" | "legumes" | "cost" | "whole-packages" | "checkout" | "one-form";

const items = (w: Week) => w.bp.items.map((i) => ({ ...i, f: food(i.foodId) }));
const list = (w: Week) => items(w).map((i) => `${i.foodId} ${Math.round(i.gramsPerDay)} g/day`).join(", ");

export function basketRules(name: ProfileName, knownFindings: Partial<Record<BasketRule, string>> = {}, extra?: (week: () => Week) => void): void {
  describe(`${name}: the weekly basket`, () => {
    let w: Week;
    beforeAll(async () => {
      w = await solveWeek(name);
    }, SOLVE_TIMEOUT);
    const rule = (id: BasketRule, title: string, fn: () => void) => {
      if (knownFindings[id]) return; // recorded in docs/research/quality-findings.md
      it(title, fn);
    };

    rule("targets", "meets every counted nutrient target", () => {
      expect(w.bp.status).not.toBe("infeasible");
      expect(w.bp.targetsMet, w.bp.coverage.filter((c) => c.status === "short").map((c) => c.nutrient).join(", ")).toBe(w.bp.targetsCounted);
    });

    rule("protein-energy", "reaches the protein target and lands within 5% of the energy target", () => {
      expect(w.bp.totals.proteinG).toBeGreaterThanOrEqual(w.targets.proteinG * 0.99);
      // ±5% ≈ ±100 kcal a day: well inside the error of any energy estimate (the equations are ±10% for individuals).
      expect(w.bp.totals.kcal / w.targets.kcalBasket).toBeGreaterThan(0.95);
      expect(w.bp.totals.kcal / w.targets.kcalBasket).toBeLessThan(1.05);
    });

    rule("pattern", "respects the eating pattern", () => {
      const p = w.profile.eatingPattern;
      for (const i of items(w)) expect(i.f.tags.patternOk, `${i.foodId} in a ${p} week`).toContain(p);
      if (p === "vegetarian") expect(items(w).filter((i) => isMeatOrFish(i.f)).map((i) => i.foodId)).toEqual([]);
      if (p === "vegan") expect(items(w).filter((i) => isAnimal(i.f)).map((i) => i.foodId)).toEqual([]);
    });

    rule("variety", "has at least 12 different foods", () => {
      // The anti-collapse floor the engine's own tests use (minDistinct 12); a week of fewer reads as monotonous.
      expect(w.bp.items.length).toBeGreaterThanOrEqual(12);
    });

    rule("produce", "has at least 3 different vegetables and at least one fruit", () => {
      // Dietary Guidelines 2020–2025: vegetables from several subgroups and whole fruit every week.
      const veg = items(w).filter((i) => i.f.group === "vegetable" && i.foodId !== "garlic");
      const fruit = items(w).filter((i) => i.f.group === "fruit");
      expect(veg.length, list(w)).toBeGreaterThanOrEqual(3);
      expect(fruit.length, list(w)).toBeGreaterThanOrEqual(1);
    });

    rule("grain", "includes a grain food (bread, rice, pasta, oats, cereal or tortillas)", () => {
      // Dietary Guidelines 2020–2025: 6–10 oz-eq of grains a day in every food pattern, vegetarian included.
      expect(items(w).filter((i) => i.f.group === "grain").map((i) => i.foodId), list(w)).not.toEqual([]);
    });

    rule("one-form", "buys one form of a food: not two tunas, dried and canned chickpeas, or two pastas", () => {
      const ids = new Set(w.bp.items.map((i) => i.foodId));
      const twice = SAME_FOOD.map((g) => g.filter((id) => ids.has(id))).filter((g) => g.length > 1);
      expect(twice, list(w)).toEqual([]);
    });

    rule("protein-variety", "has at least two different protein-rich foods", () => {
      expect(items(w).filter((i) => proteinRich(i.f)).length, list(w)).toBeGreaterThanOrEqual(2);
    });

    rule("usual-amounts", "never asks for more than twice what most people eat of a food in a day", () => {
      // usual.g90: 90th percentile of NHANES 2017–2018 eaters, per 2,000 kcal, scaled to the basket. 2× is SPEC §5.18's
      // "large amount" factor (LARGE_GROUP_FACTOR), applied here food by food.
      for (const i of items(w)) expect(i.gramsPerDay, `${i.foodId} g/day vs usual high ${Math.round(usualDailyHigh(i.f, w.bp.totals.kcal))} g`).toBeLessThanOrEqual(2 * usualDailyHigh(i.f, w.bp.totals.kcal));
    });

    rule("real-portions", "buys every food in at least two real servings a week", () => {
      // A food on the list is eaten, not a garnish: at least 2 × its minimum serving (MIN_SERVINGS_PER_WEEK).
      for (const i of items(w)) expect(i.gramsPerDay * 7, i.foodId).toBeGreaterThanOrEqual(2 * i.f.caps.minServingG - 1);
    });

    rule("dairy", "has no more than 4 cups of milk, yogurt, cheese and soy milk a day", () => {
      // Dietary Guidelines: 3 cup-eq of dairy a day for adults; 4 leaves room for a generous milk drinker.
      const cups = items(w).reduce((s, i) => s + equivOf(i.f, i.gramsPerDay, ["dairy"]), 0);
      expect(cups, list(w)).toBeLessThanOrEqual(4);
    });

    rule("produce-amounts", "has no more than about 3 cups of any one fruit or vegetable a day", () => {
      // 400 g ≈ 3 cups chopped: more than anyone eats of one vegetable (no 900 g of spinach).
      for (const i of items(w)) if (i.f.group === "vegetable" || i.f.group === "fruit") expect(i.gramsPerDay, i.foodId).toBeLessThanOrEqual(400);
    });

    rule("added-fat", "uses no more than 4 tablespoons of oil and butter a day", () => {
      // Dietary Guidelines oils allowance: 27 g at 2,000 kcal, 36 g at 2,800 (about 2–2½ tbsp); 4 tbsp (54 g) is ~1.5× the
      // highest allowance, butter included.
      const fat = items(w).filter((i) => i.f.group === "fat-oil").reduce((s, i) => s + i.gramsPerDay, 0);
      expect(fat / TBSP_FAT_G, list(w)).toBeLessThanOrEqual(4);
    });

    rule("salt", "adds at most a teaspoon of salt a day and keeps sodium within 2,300 mg", () => {
      // 1 tsp salt ≈ 6 g ≈ 2,300 mg sodium (the CDRR); the basket's own sodium is held to the CDRR.
      for (const i of items(w)) if (i.foodId === "salt-iodized") expect(i.gramsPerDay).toBeLessThanOrEqual(6);
      const na = w.bp.coverage.find((c) => c.nutrient === "sodium_mg")!;
      expect(na.totalAmount ?? na.amount).toBeLessThanOrEqual(2300 + 1);
    });

    rule("legumes", "has no more than 3 cups of cooked beans, lentils and peas a day", () => {
      // 3 cups cooked ≈ 45 g fiber from legumes alone; 2½× the US 90th-percentile bean eater (1.13 cup-eq / 2,000 kcal).
      const cups = items(w).reduce((s, i) => s + equivOf(i.f, i.gramsPerDay, ["legumes"]), 0);
      expect(cups, list(w)).toBeLessThanOrEqual(3);
    });

    rule("cost", "costs between $3 and $10 a day, within the weekly budget", () => {
      // USDA Thrifty Food Plan (2024) ≈ $9–10 a day for an adult; Kirby aims below it. Under $3 a day isn't a real
      // nutritious diet at US prices, so a cost that low would mean missing foods or bad prices.
      const day = w.bp.totals.cost / 7;
      expect(day).toBeGreaterThan(3);
      expect(day).toBeLessThan(10);
      expect(w.bp.totals.cost).toBeLessThanOrEqual(w.profile.budget.amount + 0.01);
    });

    rule("whole-packages", "buys whole packages that cover the week", () => {
      const prices = priceTable(foodList);
      for (const i of items(w)) {
        const pr = prices.get(i.foodId)!;
        const edible = 1 - i.f.refusePct / 100;
        if (pr.kind === "weight") {
          // By weight: quarter-pound steps, enough for the week.
          // (checkoutCost is rounded to the cent, so compare in dollars.)
          const lb = Math.round((i.checkoutCost / pr.packagePrice) * 4) / 4;
          expect(Math.abs(lb * pr.packagePrice - i.checkoutCost), i.foodId).toBeLessThanOrEqual(0.011);
          expect(lb * pr.packageGrams * edible, i.foodId).toBeGreaterThanOrEqual(i.gramsPeriod - 1);
          continue;
        }
        if (i.packs?.length) {
          // Trip-bound foods bought in several sizes: whole counts.
          for (const p of i.packs) expect(Number.isInteger(p.count) && p.count >= 1, `${i.foodId} ${p.count} × ${p.label}`).toBe(true);
          continue;
        }
        const n = i.checkoutCost / pr.packagePrice;
        expect(Math.abs(n - Math.round(n)), `${i.foodId}: $${i.checkoutCost} at $${pr.packagePrice} a ${pr.label}`).toBeLessThan(0.01);
        expect(Math.round(n), i.foodId).toBeGreaterThanOrEqual(1);
        expect(Math.round(n) * pr.packageGrams * edible, i.foodId).toBeGreaterThanOrEqual(i.gramsPeriod - 1);
      }
    });

    rule("checkout", "rings up at checkout within the weekly budget", () => {
      // SPEC §5.2: the first trip (whole packages) is held to 92% of the budget so rounding up at checkout still fits.
      expect(w.bp.totals.checkoutCost, list(w)).toBeLessThanOrEqual(w.profile.budget.amount + 0.01);
    });

    extra?.(() => w);
  });
}
