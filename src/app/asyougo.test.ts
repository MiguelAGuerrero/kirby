/** Eat as you go (SPEC §5.19): the week check, build a meal, round out today and the top-up shop. */
import { existsSync, readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { DishesFileZ, FoodsFileZ, ReferenceFileZ } from "../data/schema";
import { plan } from "../engine/optimize";
import { computeTargets, defaultProfile } from "../engine/targets";
import { templateFor } from "../engine/templates";
import type { Blueprint, Targets } from "../engine/types";
import { compilePairings, PairingsFileZ } from "./pairings";
import { buildMeal, minPortion, PAIR_VETO, customToFood, fairShare, newPantry, pantryDay, roundOutToday, stockLeft, today, topUp, weekCheck, type PantryState } from "./asyougo";

describe("pantry days", () => {
  it("counts the shopping day as day 1 and the days left including today", () => {
    const p = newPantry([{ foodId: "eggs", gramsPerDay: 100 }], 1, "2026-12-01");
    expect(p.stock).toEqual({ eggs: 700 });
    expect(pantryDay(p, "2026-12-01")).toEqual({ day: 1, daysLeft: 7 });
    expect(pantryDay(p, "2026-12-07")).toEqual({ day: 7, daysLeft: 1 });
    expect(pantryDay(p, "2026-12-20").daysLeft).toBe(1);
  });
  it("draws stock down with the logs, never below zero", () => {
    const p: PantryState = { ...newPantry([{ foodId: "eggs", gramsPerDay: 100 }], 1, "2026-12-01"), logs: [{ id: "a", day: "2026-12-01", meal: 1, foodId: "eggs", grams: 900 }] };
    expect(stockLeft(p).get("eggs")).toBe(0);
  });
});

const realFoods = "public/data/foods.v1.json";
describe.runIf(existsSync(realFoods))("eat as you go (real data)", () => {
  const foodList = FoodsFileZ.parse(JSON.parse(readFileSync(realFoods, "utf8"))).foods;
  const foods = new Map(foodList.map((f) => [f.id, f]));
  const ref = ReferenceFileZ.parse(JSON.parse(readFileSync("public/data/reference.v1.json", "utf8")));
  const dishes = DishesFileZ.parse(JSON.parse(readFileSync("public/data/dishes.v1.json", "utf8")));
  const profile = defaultProfile({ weightKg: 80, overrides: { proteinGPerDay: 150 } });
  const DAY = "2026-12-01";
  let bp: Blueprint;
  let t: Targets;
  let pantry: PantryState;
  // A pair some library dish uses together (pasta and beans: pasta e fagioli; chicken and eggs: fried rice) is a tradition, not a clash.
  const inADish = (a: string, b: string) => dishes.dishes.some((d) => { const all = d.roles.flatMap((r) => r.slots.flat()); return all.includes(a) && all.includes(b); });
  const ctx = () => ({ pantry, day: DAY, foods, targets: t, profile, dishes: { dishes: dishes.dishes, pantry: dishes.pantry } });

  beforeAll(async () => {
    t = computeTargets(profile, ref.dri);
    const template = templateFor(ref.patterns, { eatingPattern: profile.eatingPattern, kcal: t.kcalBasket, carbShare: profile.macro.carbShareOfRemainder });
    bp = await plan({ profile, foods: foodList, dri: ref.dri, template, targets: t, dishes, workLimit: { nodes: 2, backstopSec: 60 } });
    pantry = newPantry(bp.items, 1, DAY);
  }, 300_000);

  it("trusts the process on a fresh pantry and after a bigger portion", async () => {
    expect((await weekCheck(pantry, DAY, foods, t)).verdict).toBe("trust");
    // Twice the daily amount of the biggest food today: the week still holds.
    const big = [...bp.items].sort((a, b) => b.gramsPerDay - a.gramsPerDay)[0]!;
    const p = { ...pantry, logs: [{ id: "1", day: DAY, meal: 1, foodId: big.foodId, grams: big.gramsPerDay * 2 }] };
    expect((await weekCheck(p, DAY, foods, t)).verdict).toBe("trust");
  });

  it("recalculates when the protein is gone, and the top-up shop puts it back", async () => {
    const dense = bp.items.filter((i) => foods.get(i.foodId)!.per100g.protein_g >= 10);
    // Half of every protein-dense food spoiled or given away on day 1 (logged without eating it into today's numbers
    // would be wrong, so take it off the stock instead).
    const stock = { ...pantry.stock };
    for (const i of dense) stock[i.foodId] = stock[i.foodId]! * 0.4;
    const p = { ...pantry, stock };
    const wc = await weekCheck(p, DAY, foods, t);
    expect(wc.verdict).toBe("recalculate");
    expect(wc.short.map((s) => s.nutrient)).toContain("protein_g");
    const up = await topUp(p, DAY, foods, t, bp.items.map((i) => i.foodId));
    expect(up.items.length).toBeGreaterThan(0);
    expect(up.cost).toBeGreaterThan(0);
    expect(up.stillShort).toEqual([]);
    const after = { ...p, stock: { ...stock } };
    for (const i of up.items) after.stock[i.foodId] = (after.stock[i.foodId] ?? 0) + i.grams;
    expect((await weekCheck(after, DAY, foods, t)).verdict).toBe("trust");
  });

  it("knows how much of today is left and how many meals", () => {
    expect(today(pantry, DAY, foods, t)).toMatchObject({ mealsLogged: 0, mealsLeft: 3, short: true });
    const p = { ...pantry, logs: [{ id: "1", day: DAY, meal: 1, foodId: bp.items[0]!.foodId, grams: 50 }] };
    const td = today(p, DAY, foods, t);
    expect(td.mealsLeft).toBe(2);
    expect(td.left.kcal).toBeLessThan(t.kcalBasket);
  });

  it("builds a meal from one food, from the pantry, within each food's fair share", async () => {
    const start = [...bp.items].filter((i) => foods.get(i.foodId)!.group === "grain").sort((a, b) => b.gramsPerDay - a.gramsPerDay)[0] ?? bp.items[0]!;
    const opts = await buildMeal({ foodId: start.foodId, grams: start.gramsPerDay / 2 }, ctx());
    expect(opts.length).toBeGreaterThan(0);
    expect(opts.length).toBeLessThanOrEqual(3);
    const td = today(pantry, DAY, foods, t);
    for (const o of opts) {
      expect(o.items.find((i) => i.foodId === start.foodId)?.grams).toBe(Math.round(start.gramsPerDay / 2));
      expect(o.items.length).toBeGreaterThan(1);
      for (const i of o.items) {
        expect(pantry.stock[i.foodId]).toBeDefined();
        if (i.foodId !== start.foodId) expect(i.grams).toBeLessThanOrEqual(fairShare(pantry.stock[i.foodId]!, 7, foods.get(i.foodId)!) + 1);
        // A real portion, never a token amount (an ounce of tuna).
        if (i.foodId !== start.foodId) expect(i.grams, i.foodId).toBeGreaterThanOrEqual(minPortion(foods.get(i.foodId)!) - 1);
      }
      expect(o.macros.proteinG).toBeGreaterThan(0.6 * (td.left.proteinG / 3));
    }
  });

  it("pairs foods that go together and never two that clash (pairing weights)", async () => {
    const pairings = compilePairings(PairingsFileZ.parse(JSON.parse(readFileSync("public/data/pairings.v1.json", "utf8"))));
    expect(pairings.weight("chicken-thigh", "peanut-butter")).toBeLessThanOrEqual(PAIR_VETO);
    expect(pairings.weight("white-rice-enriched", "black-beans-dry")).toBeGreaterThan(0.5);
    // One kind of beans per meal.
    expect(pairings.oneOf("pinto-beans-dry", "black-beans-dry")).toBe(true);
    expect(pairings.oneOf("pinto-beans-dry", "chickpeas-dry")).toBe(true);
    expect(pairings.oneOf("tuna-light-canned", "salmon-canned")).toBe(true);
    expect(pairings.oneOf("chicken-thigh", "pork-loin-chops")).toBe(true);
    expect(pairings.oneOf("pinto-beans-dry", "chicken-thigh")).toBe(false);
    expect(pairings.oneOf("pinto-beans-dry", "white-rice-enriched")).toBe(false);
    for (const start of bp.items.slice(0, 8)) {
      for (const o of await buildMeal({ foodId: start.foodId, grams: start.gramsPerDay / 2 }, { ...ctx(), pairings })) {
        if (o.dish) continue;
        const ids = o.items.map((i) => i.foodId);
        for (const i of o.items) if (i.foodId !== start.foodId) expect(i.grams, i.foodId).toBeGreaterThanOrEqual(minPortion(foods.get(i.foodId)!) - 1);
        for (const a of ids) for (const b of ids) if (a < b) expect((pairings.weight(a, b, (pairings.breakfastShare(start.foodId) ?? 0) >= 0.6 ? "breakfast" : "main") > PAIR_VETO || inADish(a, b)) && !pairings.oneOf(a, b), `${a} + ${b}`).toBe(true);
      }
    }
  });

  it("rounds out a short day with at most 3 pantry foods", async () => {
    const half = bp.items.map((i, k) => ({ id: String(k), day: DAY, meal: null, foodId: i.foodId, grams: i.gramsPerDay / 2 }));
    pantry = { ...pantry, logs: half };
    const r = await roundOutToday(ctx());
    expect(r).not.toBeNull();
    expect(r!.items.length).toBeLessThanOrEqual(3);
    for (const i of r!.items) expect(pantry.stock[i.foodId]).toBeDefined();
    expect(r!.macros.proteinG).toBeGreaterThan(0);
    pantry = { ...pantry, logs: [] };
  });

  it("rounds out with foods that go together, never two that clash (pairing weights)", async () => {
    const pairings = compilePairings(PairingsFileZ.parse(JSON.parse(readFileSync("public/data/pairings.v1.json", "utf8"))));
    // Three different short days: a third, half and two thirds of the day eaten.
    for (const share of [1 / 3, 1 / 2, 2 / 3]) {
      const logs = bp.items.map((i, k) => ({ id: String(k), day: DAY, meal: null, foodId: i.foodId, grams: i.gramsPerDay * share }));
      // The baseline keeps the hard rules (one food per role, no clashes) and drops only the taste reward, so the
      // comparison is the tie-break alone.
      const rulesOnly = { ...pairings, weight: (a: string, b: string, st?: "breakfast" | "main") => { const w = pairings.weight(a, b, st); return w <= PAIR_VETO ? w : 0; } };
      const plain = await roundOutToday({ ...ctx(), pantry: { ...pantry, logs }, pairings: rulesOnly });
      const r = await roundOutToday({ ...ctx(), pantry: { ...pantry, logs }, pairings });
      expect(r).not.toBeNull();
      expect(r!.items.length).toBeLessThanOrEqual(3);
      const ids = r!.items.map((i) => i.foodId);
      for (const i of r!.items) expect(i.grams, i.foodId).toBeGreaterThanOrEqual(minPortion(foods.get(i.foodId)!) - 1);
      for (const a of ids) for (const b of ids) if (a < b) expect((pairings.weight(a, b, "main") > PAIR_VETO || inADish(a, b)) && !pairings.oneOf(a, b), `${a} + ${b}`).toBe(true);
      // Taste breaks ties; it doesn't cost the targets: protein within 5% of the plain round-out.
      expect(r!.macros.proteinG).toBeGreaterThanOrEqual(0.95 * plain!.macros.proteinG);
    }
  });

  it("counts a label entry once it's in the pantry", () => {
    const f = customToFood({ id: "custom-bar", name: "Protein bar", servingG: 60, perServing: { kcal: 220, proteinG: 20, carbG: 22, fatG: 7, fiberG: 3, sodiumMg: 150 } }, foodList[0]!);
    expect(f.per100g.protein_g).toBeCloseTo(33.33, 1);
    expect(f.per100g.vit_c_mg).toBe(0);
  });
});
