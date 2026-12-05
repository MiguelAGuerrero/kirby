/** Weekly baskets for the woman of 68 and the man of 30 who cooks Italian. Rules: ./basket.ts, plus a few of their own. */
import { expect, it } from "vitest";
import { matchDishes } from "../engine/dishes";
import { basketRules } from "./basket";
import { dishes, food, foodList } from "./setup";

basketRules("woman 68", {}, (week) => {
  it("gives an older adult at least 1.0 g of protein per kg", () => {
    // PROT-AGE (Bauer et al. 2013) and ESPEN: 1.0–1.2 g/kg a day for adults over 65, above the 0.8 g/kg RDA.
    const w = week();
    expect(w.bp.totals.proteinG / w.profile.weightKg).toBeGreaterThanOrEqual(1.0);
  });
  it("covers the older woman's calcium and vitamin D (1,200 mg and 20 µg from 51/71)", () => {
    const w = week();
    for (const n of ["calcium_mg", "vit_d_ug"] as const) expect(w.bp.coverage.find((c) => c.nutrient === n)!.status).toBe("met");
  });
});

basketRules("man 30, Italian", {}, (week) => {
  it("an Italian week has pasta on the list", () => {
    expect(week().bp.items.filter((i) => food(i.foodId).id.includes("pasta")).length).toBeGreaterThan(0);
  });
  it("an Italian week has tomatoes and garlic or onions, the base of most Italian sauces", () => {
    // Italian everyday dishes in data/dishes.yaml: canned tomatoes in 8, garlic and onions in 4 each.
    const ids = week().bp.items.map((i) => i.foodId);
    expect(ids.some((id) => id.startsWith("tomatoes")), ids.join(", ")).toBe(true);
    expect(ids.some((id) => id === "garlic" || id === "onions"), ids.join(", ")).toBe(true);
  });
  it("an Italian week can make at least one complete Italian dish", () => {
    const w = week();
    const m = matchDishes(w.bp.items, dishes.dishes, { profile: w.profile, foods: foodList, pantry: dishes.pantry });
    expect(m.complete.filter((d) => d.cuisine === "italian").map((d) => d.id)).not.toEqual([]);
  });
});
