/**
 * Eat as you go (SPEC §5.19): Build a meal, Round out today, the week check and the top-up shop, judged as a cook or
 * dietitian would judge the suggestions. Pantries: three real weeks (man 30, vegetarian man 40, vegan woman 26) and one
 * hand-stocked kitchen with breakfast and dinner foods side by side.
 *
 * docs/research/quality-findings.md lists what the suite found (F1–F14); the rules for the fixed ones are here.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { defaultProfile, computeTargets } from "../engine/targets";
import type { Profile, Targets } from "../engine/types";
import {
  buildMeal, fairShare, mealSize, minPortion, newPantry, PAIR_VETO, roundOutToday, stockLeft, today, topUp, weekCheck,
  type MealContext, type MealOption, type PantryState,
} from "./../app/asyougo";
import { eligibleDishes } from "../engine/dishes";
import { DAY, dishes, food, foodList, foods, pairings, proteinRich, ref, solveWeek, SOLVE_TIMEOUT, type ProfileName, type Week } from "./setup";

interface Kitchen { name: string; profile: Profile; targets: Targets; pantry: PantryState; items: Array<{ foodId: string; gramsPerDay: number }>; weekCost?: number }

const ctxOf = (k: Kitchen, pantry = k.pantry): MealContext => ({ pantry, day: DAY, foods, targets: k.targets, profile: k.profile, dishes: { dishes: dishes.dishes, pantry: dishes.pantry }, pairings });
const show = (o: MealOption) => `${o.dish ?? "pairing"}: ${o.items.map((i) => `${i.foodId} ${i.grams} g`).join(" + ")}`;
/** Breakfast when most of the starting food's meals are (Build a meal's own rule, SPEC §5.19). */
const styleOf = (id: string) => ((pairings.breakfastShare(id) ?? 0) >= 0.6 ? "breakfast" : "main");
/** Not salt or seasonings (Build a meal's own cut). */
const startable = (id: string) => food(id).per100g.energy_kcal >= 5;
/** A pair some library dish uses together (pasta and beans: pasta e fagioli) is a tradition, never a clash (SPEC §5.19). */
const inADish = (a: string, b: string) => dishes.dishes.some((d) => { const ids = d.roles.flatMap((r) => r.slots.flat()); return ids.includes(a) && ids.includes(b); });

/** A hand-stocked kitchen: breakfast foods (oats, cereal, milk, yogurt, berries) beside dinner foods (chicken, beans, rice). */
const STOCKED: Record<string, number> = {
  "oats-rolled": 60, "fortified-cereal": 30, "milk-1pct": 360, "greek-yogurt-nonfat": 150, "blueberries-frozen": 75, bananas: 120, apples: 150,
  eggs: 100, "whole-wheat-bread": 96, "peanut-butter": 32, cheddar: 30, "chicken-thigh": 150, "tuna-light-canned": 40, "salmon-canned": 30,
  "black-beans-dry": 50, "pinto-beans-dry": 30, "white-rice-enriched": 75, "broccoli-frozen": 100, carrots: 80, "olive-oil": 20,
};

describe("eat as you go", () => {
  const kitchens: Kitchen[] = [];
  beforeAll(async () => {
    for (const name of ["man 30", "vegetarian man 40", "vegan woman 26"] as ProfileName[]) {
      const w: Week = await solveWeek(name);
      kitchens.push({ name, profile: w.profile, targets: w.targets, pantry: newPantry(w.bp.items, 1, DAY), items: w.bp.items, weekCost: w.bp.totals.cost });
    }
    const profile = defaultProfile({ ageYears: 30, sex: "male", weightKg: 80, heightCm: 178, activity: "moderate" });
    const items = Object.entries(STOCKED).map(([foodId, gramsPerDay]) => ({ foodId, gramsPerDay }));
    kitchens.push({ name: "stocked kitchen", profile, targets: computeTargets(profile, ref.dri), pantry: newPantry(items, 1, DAY), items });
  }, SOLVE_TIMEOUT * 2);

  /** Every Build a meal suggestion from every pantry food, at its usual amount (a third of the day's, at least a serving). */
  const allMeals = async () => {
    const out: Array<{ k: Kitchen; start: { foodId: string; grams: number }; options: MealOption[] }> = [];
    for (const k of kitchens) for (const i of k.items) {
      if (!startable(i.foodId)) continue;
      const start = { foodId: i.foodId, grams: Math.round(Math.max(minPortion(food(i.foodId)), i.gramsPerDay / 3)) };
      out.push({ k, start, options: await buildMeal(start, ctxOf(k)) });
    }
    return out;
  };
  let meals: Awaited<ReturnType<typeof allMeals>>;
  beforeAll(async () => {
    meals = await allMeals();
  }, 60_000);

  describe("Build a meal", () => {
    it("offers one to three options from any pantry food, keeping the amount the person chose", () => {
      for (const m of meals) {
        expect(m.options.length, `${m.k.name}: ${m.start.foodId}`).toBeGreaterThanOrEqual(1);
        expect(m.options.length).toBeLessThanOrEqual(3);
        for (const o of m.options) expect(o.items.find((i) => i.foodId === m.start.foodId)?.grams, show(o)).toBe(m.start.grams);
      }
    });

    it("suggests only foods in the pantry, each a real portion within its fair share", () => {
      for (const m of meals) for (const o of m.options) for (const i of o.items) {
        expect(m.k.pantry.stock[i.foodId], `${m.k.name}: ${show(o)}`).toBeDefined();
        if (i.foodId === m.start.foodId) continue;
        // A serving at least (2 oz of canned fish, an egg, ½ cup of carrots): never an ounce of tuna as a partner.
        expect(i.grams, `${m.k.name}: ${show(o)}`).toBeGreaterThanOrEqual(minPortion(food(i.foodId)) - 1);
        // At most 1.5 days' worth of what's left (FAIR_SHARE), so one meal can't empty what the week needs.
        expect(i.grams, `${m.k.name}: ${show(o)}`).toBeLessThanOrEqual(fairShare(m.k.pantry.stock[i.foodId]!, 7, food(i.foodId)) + 1);
      }
    });

    it("a pairing meal has 2 to 6 foods, including a protein food", () => {
      for (const m of meals) for (const o of m.options) {
        if (o.dish) continue;
        expect(o.items.length, show(o)).toBeGreaterThanOrEqual(2);
        expect(o.items.length, show(o)).toBeLessThanOrEqual(6);
        expect(o.items.some((i) => proteinRich(food(i.foodId))), `${m.k.name}: ${show(o)}`).toBe(true);
      }
    });

    it("a pairing meal never has two foods for one role (two kinds of beans, two fish, chicken and pork)", () => {
      for (const m of meals) for (const o of m.options) {
        if (o.dish) continue;
        const ids = o.items.map((i) => i.foodId);
        for (const a of ids) for (const b of ids) if (a < b) expect(pairings.oneOf(a, b), `${m.k.name}: ${a} + ${b} in ${show(o)}`).toBe(false);
      }
    });

    it("a pairing meal never pairs foods that clash (chicken and peanut butter), unless a library dish uses them together", () => {
      for (const m of meals) for (const o of m.options) {
        if (o.dish) continue;
        const ids = o.items.map((i) => i.foodId);
        const style = styleOf(m.start.foodId);
        for (const a of ids) for (const b of ids) if (a < b && !inADish(a, b)) expect(pairings.weight(a, b, style), `${m.k.name}: ${a} + ${b} (${style}) in ${show(o)}`).toBeGreaterThan(PAIR_VETO);
      }
    });

    it("never suggests salt or a seasoning as a partner", () => {
      for (const m of meals) for (const o of m.options) for (const i of o.items) if (i.foodId !== m.start.foodId) expect(startable(i.foodId), show(o)).toBe(true);
    });

    it("never makes a meal more than 25% bigger than the meal's share of the day", () => {
      // Meal size = what's left of today ÷ meals left (SPEC §5.19); the LP's own calorie band is ±5%.
      for (const m of meals) {
        const size = mealSize(today(m.k.pantry, DAY, foods, m.k.targets));
        for (const o of m.options) {
          // The starting food's amount is the person's; only what Kirby adds is judged.
          const own = (food(m.start.foodId).per100g.energy_kcal * m.start.grams) / 100;
          expect(o.macros.kcal, `${m.k.name}: ${show(o)}`).toBeLessThanOrEqual(Math.max(1.25 * size.kcal, own + 0.05 * size.kcal));
        }
      }
    });

    it("oats and cereal get breakfast partners: no meat, fish, beans or cooking oil", () => {
      let checked = 0;
      for (const m of meals) {
        if (!["oats-rolled", "fortified-cereal"].includes(m.start.foodId)) continue;
        for (const o of m.options) for (const i of o.items) {
          const f = food(i.foodId);
          checked++;
          expect(f.group === "protein" && f.id !== "eggs", `${m.k.name}: ${show(o)}`).toBe(false);
          expect(f.group === "legume" && f.id !== "soy-milk-fortified" && f.id !== "tofu-firm", `${m.k.name}: ${show(o)}`).toBe(false);
          expect(["olive-oil", "canola-oil"].includes(f.id), `${m.k.name}: ${show(o)}`).toBe(false);
        }
      }
      expect(checked).toBeGreaterThan(0);
    });

    it("any breakfast food gets breakfast partners: no meat, fish, beans, chickpeas or cooking oil (F7)", () => {
      let checked = 0;
      for (const m of meals) {
        if (styleOf(m.start.foodId) !== "breakfast") continue;
        for (const o of m.options) {
          if (o.dish) continue;
          for (const i of o.items) {
            if (i.foodId === m.start.foodId) continue;
            const f = food(i.foodId);
            checked++;
            expect(f.group === "protein" && f.id !== "eggs" && f.id !== "whey-protein", `${m.k.name}: ${show(o)}`).toBe(false);
            expect(f.group === "legume" && f.id !== "soy-milk-fortified" && f.id !== "tofu-firm", `${m.k.name}: ${show(o)}`).toBe(false);
            expect(["olive-oil", "canola-oil"].includes(f.id), `${m.k.name}: ${show(o)}`).toBe(false);
          }
        }
      }
      expect(checked).toBeGreaterThan(0);
    });

    it("cereal comes with milk when the pantry has milk (F8)", () => {
      let checked = 0;
      for (const m of meals) {
        if (m.start.foodId !== "fortified-cereal") continue;
        const milk = ["milk-1pct", "soy-milk-fortified"].filter((id) => (stockLeft(m.k.pantry).get(id) ?? 0) >= minPortion(food(id)));
        if (!milk.length) continue;
        checked++;
        const best = m.options.find((o) => !o.dish) ?? m.options[0]!;
        expect(best.items.some((i) => milk.includes(i.foodId)), `${m.k.name}: ${show(best)}`).toBe(true);
      }
      expect(checked).toBeGreaterThan(0);
    });

    it("a main-meal pairing never gets oats or breakfast cereal as a partner (F13)", () => {
      // Dishes are exempt: they come from the dish library (oatmeal with fruit, started from the fruit).
      for (const m of meals) {
        if (styleOf(m.start.foodId) !== "main") continue;
        for (const o of m.options.filter((x) => !x.dish)) for (const i of o.items) {
          if (i.foodId === m.start.foodId) continue;
          expect(["oats-rolled", "fortified-cereal"].includes(i.foodId), `${m.k.name}: ${show(o)}`).toBe(false);
        }
      }
    });

    it("oatmeal from a stocked kitchen comes with milk, fruit or yogurt", async () => {
      const k = kitchens.find((x) => x.name === "stocked kitchen")!;
      const [best] = await buildMeal({ foodId: "oats-rolled", grams: 80 }, ctxOf(k));
      const partners = best!.items.map((i) => i.foodId);
      expect(partners.some((id) => ["milk-1pct", "greek-yogurt-nonfat", "blueberries-frozen", "bananas", "apples"].includes(id)), show(best!)).toBe(true);
    });

    it("rice from a stocked kitchen goes with a protein (beans, chicken or eggs), not a second starch", async () => {
      const k = kitchens.find((x) => x.name === "stocked kitchen")!;
      for (const o of await buildMeal({ foodId: "white-rice-enriched", grams: 70 }, ctxOf(k))) {
        expect(o.items.some((i) => ["black-beans-dry", "pinto-beans-dry", "chicken-thigh", "eggs"].includes(i.foodId)), show(o)).toBe(true);
        expect(o.items.filter((i) => food(i.foodId).group === "grain").length, show(o)).toBe(1);
      }
    });

    it("a dish option is a dish the person can eat, made only of that dish's foods", () => {
      for (const m of meals) {
        const eligible = new Map(eligibleDishes(dishes.dishes, m.k.profile, foodList, { pantry: dishes.pantry, allCuisines: true }).flatMap((e) => [[e.dish.name, e], [e.dish.styleName ?? `${e.dish.name}-style`, e]] as const));
        for (const o of m.options) {
          if (!o.dish) continue;
          const e = eligible.get(o.dish);
          expect(e, `${m.k.name}: ${o.dish}`).toBeDefined();
          expect(e!.dish.kind).toBe("dish");
          const inDish = new Set(e!.roles.flatMap((r) => r.slots.flat()));
          for (const i of o.items) expect(inDish.has(i.foodId), `${i.foodId} in ${show(o)}`).toBe(true);
          expect(inDish.has(m.start.foodId)).toBe(true);
        }
      }
    });
  });

  describe("portions and dishes (F1, F5, F6, F14)", () => {
    /** A big day's amount of the food for this person: the US 90th percentile among people who eat it (NHANES). */
    const bigDay = (id: string, kcal: number) => Math.max(minPortion(food(id)), (food(id).usual?.g90 ?? food(id).caps.maxGPerDay) * Math.max(0.75, kcal / 2000));

    it("no partner in one meal is more than a big day's worth of that food, and oil or butter at most 2 tbsp", () => {
      for (const m of meals) for (const o of m.options) for (const i of o.items) {
        if (i.foodId === m.start.foodId) continue;
        expect(i.grams, `${m.k.name}: ${show(o)}`).toBeLessThanOrEqual(bigDay(i.foodId, m.k.targets.kcalBasket) + 1);
        if (food(i.foodId).group === "fat-oil") expect(i.grams, `${m.k.name}: ${show(o)}`).toBeLessThanOrEqual(27); // FDA RACC for oil: 1 tbsp
      }
    });

    it("a dish option has every food its name promises (no scrambled eggs without eggs)", () => {
      for (const m of meals) {
        const all = eligibleDishes(dishes.dishes, m.k.profile, foodList, { pantry: dishes.pantry, allCuisines: true });
        for (const o of m.options) {
          if (!o.dish) continue;
          const e = all.find((x) => x.dish.name === o.dish || (x.dish.styleName ?? `${x.dish.name}-style`) === o.dish)!;
          const ids = o.items.map((i) => i.foodId);
          for (const r of e.roles) {
            const named = new RegExp(`\\b${r.role.replace(/s$/, "")}s?\\b`, "i").test(e.dish.name);
            if (r.optional && !named) continue;
            for (const slot of r.slots) expect(slot.some((id) => ids.includes(id)), `${m.k.name}: role ${r.role} in ${show(o)}`).toBe(true);
          }
        }
      }
    });

    it("a dish option is a meal: two foods or more, a protein-rich food, and at least half the meal's calories", () => {
      for (const m of meals) {
        const size = mealSize(today(m.k.pantry, DAY, foods, m.k.targets));
        for (const o of m.options) {
          if (!o.dish) continue;
          expect(o.items.length, show(o)).toBeGreaterThanOrEqual(2);
          expect(o.items.some((i) => proteinRich(food(i.foodId))), show(o)).toBe(true);
          expect(o.macros.kcal, show(o)).toBeGreaterThanOrEqual(0.5 * size.kcal);
        }
      }
    });

    it("a dish made with a stand-in is called by the stand-in's name (sheet-pan chickpeas, not chicken)", () => {
      for (const m of meals) {
        const all = eligibleDishes(dishes.dishes, m.k.profile, foodList, { pantry: dishes.pantry, allCuisines: true });
        for (const o of m.options) {
          const e = o.dish ? all.find((x) => x.dish.name === o.dish) : undefined;
          if (!e) continue; // a styled name, or a pairing
          const ids = new Set(o.items.map((i) => i.foodId));
          for (const r of e.roles) {
            if (!r.standIn.length) continue;
            const used = r.slots.flat().filter((id) => ids.has(id));
            if (used.length) expect(used.every((id) => r.standIn.includes(id)), `${o.dish}: ${show(o)}`).toBe(false);
          }
        }
      }
    });
  });

  describe("Round out today", () => {
    /** Three short days: a third, half and two thirds of the day's list eaten at breakfast and lunch. */
    const shortDays = (k: Kitchen) => [1 / 3, 1 / 2, 2 / 3].map((share) => ({
      share,
      pantry: { ...k.pantry, logs: k.items.flatMap((i, n) => [1, 2].map((meal) => ({ id: `${n}-${meal}`, day: DAY, meal, foodId: i.foodId, grams: (i.gramsPerDay * share) / 2 }))) },
    }));

    it("isn't offered after a small breakfast: two meals are still to come", () => {
      // The Today screen offers it only when today is short and at most one meal is left (SPEC §5.19 tier 2).
      const k = kitchens.find((x) => x.name === "stocked kitchen")!;
      const p = { ...k.pantry, logs: [{ id: "a", day: DAY, meal: 1, foodId: "oats-rolled", grams: 40 }, { id: "b", day: DAY, meal: 1, foodId: "milk-1pct", grams: 120 }] };
      const td = today(p, DAY, foods, k.targets);
      expect(td.short).toBe(true);
      expect(td.mealsLeft).toBe(2);
      const after2 = { ...p, logs: [...p.logs, { id: "c", day: DAY, meal: 2, foodId: "tuna-light-canned", grams: 56 }] };
      expect(today(after2, DAY, foods, k.targets).mealsLeft).toBe(1);
    });

    it("suggests at most 3 foods, each a real portion within its fair share, never salt", async () => {
      for (const k of kitchens) for (const d of shortDays(k)) {
        const r = await roundOutToday(ctxOf(k, d.pantry));
        expect(r, `${k.name} at ${d.share}`).not.toBeNull();
        expect(r!.items.length).toBeLessThanOrEqual(3);
        const left = stockLeft(d.pantry);
        for (const i of r!.items) {
          expect(i.grams, `${k.name}: ${show(r!)}`).toBeGreaterThanOrEqual(minPortion(food(i.foodId)) - 1);
          expect(i.grams, `${k.name}: ${show(r!)}`).toBeLessThanOrEqual(fairShare(left.get(i.foodId)!, 7, food(i.foodId)) + 1);
          expect(startable(i.foodId), show(r!)).toBe(true);
        }
      }
    });

    it("never pairs foods that clash or two foods for one role", async () => {
      for (const k of kitchens) for (const d of shortDays(k)) {
        const r = (await roundOutToday(ctxOf(k, d.pantry)))!;
        const ids = r.items.map((i) => i.foodId);
        for (const a of ids) for (const b of ids) if (a < b) {
          expect(pairings.oneOf(a, b), `${k.name}: ${show(r)}`).toBe(false);
          if (!inADish(a, b)) expect(pairings.weight(a, b, "main"), `${k.name}: ${show(r)}`).toBeGreaterThan(PAIR_VETO);
        }
      }
    });

    it("closes at least 90% of the day's protein gap without overshooting the calories by more than 10%", async () => {
      for (const k of kitchens) for (const d of shortDays(k)) {
        const td = today(d.pantry, DAY, foods, k.targets);
        const r = (await roundOutToday(ctxOf(k, d.pantry)))!;
        expect(r.macros.proteinG, `${k.name} at ${d.share}: ${show(r)}`).toBeGreaterThanOrEqual(0.9 * td.left.proteinG);
        // +50 kcal: one partner's rounding to a whole portion.
        expect(r.macros.kcal, `${k.name} at ${d.share}: ${show(r)}`).toBeLessThanOrEqual(1.1 * td.left.kcal + 50);
      }
    });

    it("has nothing to round out on a day that met its targets", async () => {
      for (const k of kitchens.filter((x) => x.weekCost !== undefined)) {
        const full = { ...k.pantry, logs: k.items.map((i, n) => ({ id: String(n), day: DAY, meal: null, foodId: i.foodId, grams: i.gramsPerDay })) };
        expect(await roundOutToday(ctxOf(k, full)), k.name).toBeNull();
      }
    });
  });

  describe("the week check and the top-up shop", () => {
    const real = () => kitchens.filter((x) => x.weekCost !== undefined);
    const verdict = async (k: Kitchen, p: PantryState, day = DAY) => (await weekCheck(p, day, foods, k.targets)).verdict;
    const allDay = (k: Kitchen, day: string, factor: number) => k.items.map((i, n) => ({ id: `${day}-${n}`, day, meal: null, foodId: i.foodId, grams: i.gramsPerDay * factor }));

    it("trusts the process on a fresh pantry", async () => {
      for (const k of real()) expect(await verdict(k, k.pantry), k.name).toBe("trust");
    });

    it("trusts the process after a day of double portions: the week's food still averages out", async () => {
      for (const k of real()) expect(await verdict(k, { ...k.pantry, logs: allDay(k, DAY, 2) }), k.name).toBe("trust");
    });

    it("trusts the process after a skipped day (more food, fewer days)", async () => {
      for (const k of real()) expect(await verdict(k, k.pantry, "2026-12-02"), k.name).toBe("trust");
    });

    it("trusts the process after three light days", async () => {
      for (const k of real()) {
        const logs = ["2026-12-01", "2026-12-02", "2026-12-03"].flatMap((d) => allDay(k, d, 0.5));
        expect(await verdict(k, { ...k.pantry, logs }, "2026-12-04"), k.name).toBe("trust");
      }
    });

    it("doesn't count food eaten off the list", async () => {
      for (const k of real()) expect(await verdict(k, { ...k.pantry, offList: [{ id: "x", day: DAY, name: "Pizza at work" }] }), k.name).toBe("trust");
    });

    it("recalculates when the fruit and vegetables are gone, naming vitamin C", async () => {
      for (const k of real()) {
        const stock = { ...k.pantry.stock };
        for (const id of Object.keys(stock)) if (["vegetable", "fruit"].includes(food(id).group)) stock[id] = 0;
        const wc = await weekCheck({ ...k.pantry, stock }, DAY, foods, k.targets);
        expect(wc.verdict, k.name).toBe("recalculate");
        expect(wc.short.map((s) => s.nutrient), k.name).toContain("vit_c_mg");
      }
    });

    it("recalculates after four days of eating 1½ times the list, and a top-up of this week's foods restores it", async () => {
      for (const k of real()) {
        const logs = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"].flatMap((d) => allDay(k, d, 1.5));
        const p = { ...k.pantry, logs };
        expect(await verdict(k, p, "2026-12-05"), k.name).toBe("recalculate");
        const up = await topUp(p, "2026-12-05", foods, k.targets, k.items.map((i) => i.foodId));
        expect(up.stillShort, k.name).toEqual([]);
        // Three days of food at most: well under the week's cost.
        expect(up.cost, k.name).toBeLessThan(k.weekCost!);
        const after = { ...p, stock: { ...p.stock } };
        for (const i of up.items) after.stock[i.foodId] = (after.stock[i.foodId] ?? 0) + i.grams;
        expect(await verdict(k, after, "2026-12-05"), k.name).toBe("trust");
      }
    });

    it("after half the protein foods are lost, the top-up is whole packages of this week's foods, cheap next to the week, and restores trust", async () => {
      for (const k of real()) {
        const stock = { ...k.pantry.stock };
        for (const id of Object.keys(stock)) if (proteinRich(food(id))) stock[id] = stock[id]! * 0.5;
        const p = { ...k.pantry, stock };
        expect(await verdict(k, p), k.name).toBe("recalculate");
        const up = await topUp(p, DAY, foods, k.targets, k.items.map((i) => i.foodId));
        expect(up.items.length, k.name).toBeGreaterThan(0);
        for (const i of up.items) {
          expect(k.items.map((x) => x.foodId), `${k.name}: ${i.foodId}`).toContain(i.foodId);
          expect(Number.isInteger(i.packages) && i.packages >= 1, `${i.foodId} × ${i.packages}`).toBe(true);
          expect(i.grams, i.foodId).toBeLessThanOrEqual(i.packages * food(i.foodId).purchaseUnits.reduce((m, u) => Math.max(m, u.grams), 0) + 1);
        }
        // Replacing half the protein foods costs a fraction of the week: under a third of it.
        expect(up.cost, k.name).toBeLessThan(k.weekCost! / 3);
        expect(up.stillShort, k.name).toEqual([]);
        const after = { ...p, stock: { ...stock } };
        for (const i of up.items) after.stock[i.foodId] = (after.stock[i.foodId] ?? 0) + i.grams;
        expect(await verdict(k, after), k.name).toBe("trust");
      }
    });

    it("buys nothing when nothing went wrong", async () => {
      for (const k of real()) {
        const up = await topUp(k.pantry, DAY, foods, k.targets, k.items.map((i) => i.foodId));
        expect(up.items, k.name).toEqual([]);
        expect(up.cost).toBe(0);
      }
    });
  });
});
