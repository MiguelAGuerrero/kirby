import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FoodsFileZ } from "../data/schema";
import { kitchenUnits, stepGrams, unitText } from "./units";

const realFoods = "public/data/foods.v1.json";
describe.runIf(existsSync(realFoods))("kitchen units (real data)", () => {
  const foods = new Map(FoodsFileZ.parse(JSON.parse(readFileSync(realFoods, "utf8"))).foods.map((f) => [f.id, f]));
  const units = (id: string) => kitchenUnits(foods.get(id)!);

  it("offers the natural unit first and grams last", () => {
    expect(units("eggs").map((u) => u.id)).toEqual(["piece", "g"]);
    expect(units("oats-rolled")[0]).toMatchObject({ id: "cup", many: "cups cooked" });
    expect(units("chicken-thigh")[0]).toMatchObject({ id: "oz-cooked" });
    expect(units("peanut-butter")[0]).toMatchObject({ id: "tbsp" });
    expect(units("bananas").map((u) => u.id)).toEqual(["piece", "cup", "g"]);
    expect(units("canola-oil")[0]!.id).toBe("tbsp");
  });

  it("2 cups of oats instead of 1", () => {
    const cup = units("oats-rolled")[0]!;
    // 1 oz-eq of grains = ½ cup cooked (USDA).
    expect(cup.grams).toBeCloseTo(200 / foods.get("oats-rolled")!.equiv.grain_whole!, 5);
    expect(unitText(cup.grams * 2, cup)).toBe("2 cups cooked");
    expect(unitText(stepGrams(cup.grams, cup, 1), cup)).toBe("1¼ cups cooked");
  });

  it("names pieces in the singular and plural", () => {
    const egg = units("eggs")[0]!;
    expect(unitText(egg.grams, egg)).toBe("1 large egg");
    expect(unitText(egg.grams * 3, egg)).toBe("3 large eggs");
    const banana = units("bananas")[0]!;
    expect(unitText(banana.grams * 2, banana)).toBe("2 bananas");
    const tomato = units("tomatoes-fresh")[0]!;
    expect(unitText(tomato.grams * 2, tomato)).toBe("2 tomatoes");
  });

  it("never steps below one step", () => {
    const egg = units("eggs")[0]!;
    expect(stepGrams(egg.grams * 0.5, egg, -1)).toBeCloseTo(egg.grams * 0.5, 0);
  });
});
