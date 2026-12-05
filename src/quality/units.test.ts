/**
 * Kitchen units (src/app/units.ts, SPEC §5.19): every amount on the Today screens is shown in a food's first unit, so
 * that unit has to be the one a cook would reach for, and amounts have to read as kitchen numbers ("1¾ cups").
 * F10–F12 in docs/research/quality-findings.md (garlic in heads, leafy greens in cup-equivalents, a banana's peel
 * counted as eaten) are fixed and their rules are below.
 */
import { describe, expect, it } from "vitest";
import { kitchenUnits, stepGrams, unitCount, unitText, type KitchenUnit } from "../app/units";
import { food, foodList } from "./setup";

const first = (id: string): KitchenUnit => kitchenUnits(food(id))[0]!;
const byGroup = (g: string) => foodList.filter((f) => f.group === g).map((f) => f.id);

describe("the first unit is the one a cook would use", () => {
  it("nut butters and tahini in tablespoons, not grams", () => {
    for (const id of ["peanut-butter", "tahini"]) {
      expect(first(id).id, id).toBe("tbsp");
      // 2 tbsp is the FDA reference amount for nut butter (32 g for peanut butter).
      expect(unitText(32, first("peanut-butter"))).toBe("2 tbsp");
    }
  });

  it("eggs in eggs", () => {
    expect(first("eggs").id).toBe("piece");
    expect(unitText(100, first("eggs"))).toMatch(/^2 .*eggs$/);
  });

  it("hard cheese in ounces", () => {
    for (const id of ["cheddar", "mozzarella-part-skim"]) expect(first(id).one, id).toBe("oz");
  });

  it("rice, pasta, oats, quinoa and bulgur in cups cooked", () => {
    for (const id of ["brown-rice", "white-rice-enriched", "pasta-enriched", "whole-wheat-pasta", "oats-rolled", "quinoa", "bulgur"]) {
      expect(first(id).one, id).toBe("cup cooked");
      // USDA: 1 oz-eq of grain = ½ cup cooked = 1 oz dry; so a cup cooked is 2 oz (56.7 g) dry.
      expect(first(id).grams, id).toBeCloseTo(56.7, 0);
    }
  });

  it("dry beans, lentils and split peas in cups cooked", () => {
    for (const id of ["black-beans-dry", "pinto-beans-dry", "chickpeas-dry", "lentils-dry", "split-peas-dry"]) {
      expect(first(id).one, id).toBe("cup cooked");
      // About 70–85 g of dry legumes cook to a cup (USDA cup-equivalents).
      expect(first(id).grams, id).toBeGreaterThan(60);
      expect(first(id).grams, id).toBeLessThan(90);
    }
  });

  it("meat and fish in cooked ounces", () => {
    for (const id of byGroup("protein").filter((x) => x !== "eggs" && x !== "whey-protein")) expect(first(id).id, id).toBe("oz-cooked");
  });

  it("oil and butter in tablespoons", () => {
    for (const id of byGroup("fat-oil")) expect(first(id).id, id).toBe("tbsp");
  });

  it("bread in slices, tortillas in tortillas, cereal in cups", () => {
    for (const id of ["whole-wheat-bread", "white-bread-enriched"]) expect(first(id).one, id).toBe("slice");
    expect(first("corn-tortillas").one).toBe("tortilla");
    expect(first("fortified-cereal").one).toBe("cup");
  });

  it("whole fruit in pieces (a banana, an apple, an orange)", () => {
    expect(first("bananas").one).toBe("banana");
    expect(first("apples").one).toBe("apple");
    expect(first("oranges").one).toBe("orange");
  });

  it("milk, yogurt, juice, canned tomatoes and frozen vegetables in cups", () => {
    for (const id of ["milk-1pct", "soy-milk-fortified", "yogurt-plain-lowfat", "orange-juice-fortified", "tomatoes-canned", "broccoli-frozen", "peas-frozen", "carrots"]) expect(first(id).one, id).toBe("cup");
  });

  it("a cup weighs what a kitchen cup of that food weighs", () => {
    // USDA FoodData Central household measures (SR Legacy), ±20%: 1 cup of the food as it is measured in a kitchen.
    const cup: Record<string, number> = {
      "milk-1pct": 244, "soy-milk-fortified": 243, "yogurt-plain-lowfat": 245, "orange-juice-fortified": 248,
      "tomatoes-canned": 240, carrots: 128, "broccoli-frozen": 156, "peas-frozen": 134, "corn-frozen": 136, cabbage: 89,
      "blueberries-frozen": 155, grapes: 151, "kidney-beans-canned": 177, "chickpeas-canned": 164, "fortified-cereal": 28,
      // Counted by USDA as 2 cups (raw leafy greens, cottage cheese) per cup-equivalent (F11).
      "spinach-fresh": 30, romaine: 47, "cottage-cheese-1pct": 226,
    };
    for (const [id, g] of Object.entries(cup)) {
      expect(first(id).id, id).toBe("cup");
      expect(first(id).grams / g, id).toBeGreaterThan(0.8);
      expect(first(id).grams / g, id).toBeLessThan(1.2);
    }
  });

  it("a slice of bread weighs about 30 g and a corn tortilla about 25 g", () => {
    // USDA household measures: 1 slice whole-wheat bread 32 g, 1 slice white 29 g, 1 corn tortilla (6") 26 g.
    // (Pieces of foods with refuse, such as eggs and bananas, are F12 in docs/research/quality-findings.md.)
    for (const id of ["whole-wheat-bread", "white-bread-enriched"]) {
      expect(first(id).grams, id).toBeGreaterThan(25);
      expect(first(id).grams, id).toBeLessThan(40);
    }
    expect(first("corn-tortillas").grams).toBeGreaterThan(20);
    expect(first("corn-tortillas").grams).toBeLessThan(30);
  });

  it("a piece is what's eaten of it, without peel or shell (F12)", () => {
    // USDA household measures, edible portion: medium banana 118 g, large egg 50 g, medium orange 131 g, avocado 136 g.
    const edible: Record<string, number> = { bananas: 118, eggs: 50, oranges: 131, avocado: 136 };
    for (const [id, g] of Object.entries(edible)) {
      expect(first(id).id, id).toBe("piece");
      expect(first(id).grams / g, id).toBeGreaterThan(0.9);
      expect(first(id).grams / g, id).toBeLessThan(1.1);
    }
  });

  it("raisins by the tablespoon, garlic by the clove, chia and flax by the tablespoon (F10, F11)", () => {
    expect(first("raisins").one).toBe("tbsp");
    expect(first("garlic").one).toBe("clove");
    expect(first("chia-seeds").one).toBe("tbsp");
    expect(first("flaxseed-ground").one).toBe("tbsp");
    expect(first("kale").id).toBe("cup");
  });

  it("a serving of any food reads as more than zero in its first unit (F10)", () => {
    for (const f of foodList) expect(unitText(f.caps.minServingG, kitchenUnits(f)[0]!), f.id).not.toMatch(/^0 /);
  });

  it("a small amount of anything never reads as zero", () => {
    for (const f of foodList) expect(unitText(1, kitchenUnits(f)[0]!), f.id).not.toMatch(/^0 /);
  });

  it("every food can always be set in grams too", () => {
    for (const f of foodList) expect(kitchenUnits(f).at(-1)!.id, f.id).toBe("g");
  });
});

describe("amounts read as kitchen numbers", () => {
  const amounts = [5, 14, 30, 57, 85, 120, 150, 200, 250, 333, 480];

  it("shows whole numbers, halves, quarters and three-quarters, never decimals", () => {
    for (const f of foodList) for (const g of amounts) {
      const t = unitText(g, kitchenUnits(f)[0]!);
      expect(t, `${f.id} ${g} g`).toMatch(/^(\d+|\d*[¼½¾]) \S/);
      expect(t, `${f.id} ${g} g`).not.toMatch(/\d\.\d/);
    }
  });

  it("rounds to the unit's step, within half a step of the real amount", () => {
    for (const f of foodList) for (const u of kitchenUnits(f)) for (const g of amounts) {
      const v = unitCount(g, u);
      expect(Math.abs(v / u.step - Math.round(v / u.step)), `${f.id} ${u.id}`).toBeLessThan(1e-9);
      expect(Math.abs(v * u.grams - g), `${f.id} ${u.id} ${g} g`).toBeLessThanOrEqual((u.step * u.grams) / 2 + 1e-6);
    }
  });

  it("the − and + buttons move one step and never below one step", () => {
    for (const f of foodList) for (const u of kitchenUnits(f)) {
      const start = u.id === "g" ? 100 : 3 * u.step * u.grams;
      const up = stepGrams(start, u, 1), down = stepGrams(start, u, -1);
      expect(unitCount(up, u) - unitCount(start, u), `${f.id} ${u.id}`).toBeCloseTo(u.step, 5);
      expect(unitCount(start, u) - unitCount(down, u), `${f.id} ${u.id}`).toBeCloseTo(u.step, 5);
      expect(unitCount(stepGrams(0, u, -1), u), `${f.id} ${u.id}`).toBeCloseTo(u.step, 5);
    }
  });

  it("uses the plural from 1½ up and the singular for 1 or less", () => {
    // Edible weights (F12): a large egg is 50 g without its shell, a medium banana 118 g without its peel.
    expect(unitText(2 * 50, first("eggs"))).toBe("2 large eggs");
    expect(unitText(50, first("eggs"))).toBe("1 large egg");
    expect(unitText(1.5 * 244, first("milk-1pct"))).toBe("1½ cups");
    expect(unitText(0.5 * 244, first("milk-1pct"))).toBe("½ cup");
    expect(unitText(3 * 118, first("bananas"))).toBe("3 bananas");
  });

  it("a usual day's amount of meat, grain and fruit reads as a familiar portion", () => {
    expect(unitText(113, first("chicken-breast"))).toBe("3 oz cooked"); // 4 oz raw ≈ 3 oz cooked (USDA yield 0.75)
    expect(unitText(56.7, first("white-rice-enriched"))).toBe("1 cup cooked");
    expect(unitText(40, first("oats-rolled"))).toBe("¾ cup cooked");
  });
});
