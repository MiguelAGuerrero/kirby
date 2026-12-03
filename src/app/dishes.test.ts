import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DishesFileZ, FoodsFileZ, type DishesFile, type Food } from "../data/schema";
import type { NearMiss } from "../engine/dishes";
import { defaultProfile } from "../engine/targets";
import { addCostLabel, dishesForFood, dishNamesSummary, dishPantryLines, dishRoleLines, foodShortName, kitFor, kitShareText, MAX_NEAR_MISS_GROUPS, nearMissGroups, pantryNameFor, pantryReserveFor, priceRange, roleLabel, weekDishes } from "./dishes";

const hasData = existsSync("public/data/foods.v1.json") && existsSync("public/data/dishes.v1.json");
const foods: Food[] = hasData ? FoodsFileZ.parse(JSON.parse(readFileSync("public/data/foods.v1.json", "utf8"))).foods : [];
const data: DishesFile | null = hasData ? DishesFileZ.parse(JSON.parse(readFileSync("public/data/dishes.v1.json", "utf8"))) : null;
const food = (id: string) => foods.find((f) => f.id === id)!;
/** A plan item at 2 servings a week of the food's largest role portion: fills every role it's in (SPEC §5.14 "Portions"). */
const maxPortion = (id: string) =>
  Math.max(0, ...(data?.dishes ?? []).flatMap((d) => [...d.roles, ...Object.values(d.swaps ?? {}).flatMap((s) => s?.roles ?? [])]).map((r) => r.portionG?.[id] ?? 0)) || food(id).caps.minServingG;
const at = (id: string) => ({ foodId: id, gramsPerDay: (maxPortion(id) * 2) / 7 });

describe("pure formatting", () => {
  it("summarises dish names", () => {
    expect(dishNamesSummary([])).toBe("");
    expect(dishNamesSummary(["Chili"])).toBe("Chili");
    expect(dishNamesSummary(["Chili", "Dal"])).toBe("Chili and Dal");
    expect(dishNamesSummary(["Chili", "Dal", "Tacos"])).toBe("Chili, Dal and Tacos");
    expect(dishNamesSummary(["A", "B", "C", "D", "E"])).toBe("A, B, C and 2 more");
  });

  it("labels roles, costs and price ranges", () => {
    expect(roleLabel("aromatics")).toBe("Aromatics");
    expect(roleLabel("main-veg")).toBe("Main veg");
    expect(addCostLabel(0)).toBe("no extra cost");
    expect(addCostLabel(0.4)).toBe("~$0.40/week");
    expect(priceRange({ lo: 2, hi: 4 })).toBe("$2–$4");
    expect(priceRange({ lo: 1.5, hi: 4 })).toBe("$1.50–$4");
    expect(priceRange({ lo: 3, hi: 3 })).toBe("$3");
  });

  it("groups near misses by the food that completes them, most dishes first", () => {
    const nm = (id: string, name: string, foodId: string, cost: number) => ({ id, displayName: name, fillWith: { foodId, costPerWeek: cost, unlocks: 1 } }) as unknown as NearMiss;
    const groups = nearMissGroups([nm("a", "Chili", "onions", 0.4), nm("b", "Dal", "onions", 0.4), nm("c", "Pasta", "garlic", 0.1), nm("d", "Soup", "carrots", 0.2), nm("e", "Stew", "potatoes", 0.3)]);
    expect(groups.length).toBe(MAX_NEAR_MISS_GROUPS);
    expect(groups[0]).toMatchObject({ foodId: "onions", dishes: ["Chili", "Dal"] });
    expect(groups.slice(1).map((g) => g.foodId)).toEqual(["garlic", "carrots"]); // then cheapest first
  });
});

describe("without dish data", () => {
  it("every helper returns nothing", () => {
    const p = defaultProfile({ cuisines: ["italian"] });
    expect(weekDishes({ dishes: null, foods, profile: p, items: [] })).toBeNull();
    expect(kitFor(null, p)).toBeNull();
    expect(kitShareText(null)).toBe("");
    expect(pantryReserveFor(null, p, foods)).toBeNull();
    expect(dishesForFood("onions", { dishes: null, foods, profile: p }, null)).toEqual([]);
  });
});

describe.runIf(hasData)("with the shipped dish data", () => {
  const chili = ["kidney-beans-canned", "tomatoes-canned", "onions", "bell-pepper-red"].map(at);

  it("names the dishes a basket makes, with roles mapped to its foods", () => {
    const m = weekDishes({ dishes: data, foods, profile: defaultProfile(), items: chili })!;
    const row = m.complete.find((d) => d.id === "am-chili")!;
    expect(row).toBeTruthy();
    const names = foodShortName(new Map(foods.map((f) => [f.id, f])));
    const roles = dishRoleLines(row, names);
    expect(roles.map((r) => r.role)).toEqual(expect.arrayContaining(["Beans", "Tomato", "Aromatics"]));
    expect(roles.find((r) => r.role === "Aromatics")!.foods.length).toBe(2);
    expect(roles.some((r) => r.optional)).toBe(false); // the optional meat role isn't filled, so it isn't listed
    const pantry = dishPantryLines(row, pantryNameFor(data, defaultProfile()));
    expect(pantry.map((x) => x.id)).toEqual(["chili-powder", "cumin-ground"]);
    expect(pantry.every((x) => !x.owned)).toBe(true);
    const owned = weekDishes({ dishes: data, foods, profile: defaultProfile({ pantryOwned: ["cumin-ground"] }), items: chili })!;
    expect(dishPantryLines(owned.complete.find((d) => d.id === "am-chili")!, pantryNameFor(data, defaultProfile())).find((x) => x.id === "cumin-ground")!.owned).toBe(true);
  });

  it("offers near misses and drops hidden dishes", () => {
    const noOnion = chili.filter((i) => i.foodId !== "onions");
    const m = weekDishes({ dishes: data, foods, profile: defaultProfile(), items: noOnion })!;
    expect(m.complete.some((d) => d.id === "am-chili")).toBe(false);
    const g = nearMissGroups(m.nearMisses, 50).find((x) => x.dishIds.includes("am-chili"));
    expect(g?.foodId).toBe("onions");
    const hidden = weekDishes({ dishes: data, foods, profile: defaultProfile({ hiddenDishIds: ["am-chili"] }), items: chili })!;
    expect(hidden.complete.some((d) => d.id === "am-chili")).toBe(false);
  });

  it("lists dishes a food goes into, the week's own first", () => {
    const m = weekDishes({ dishes: data, foods, profile: defaultProfile(), items: chili })!;
    const names = dishesForFood("kidney-beans-canned", { dishes: data, foods, profile: defaultProfile() }, m, 3);
    expect(names[0]).toBe(m.complete.find((d) => d.id === "am-chili")!.displayName);
    expect(names.length).toBeLessThanOrEqual(3);
    expect(new Set(names).size).toBe(names.length);
  });

  it("builds the kit and its share text, without owned items", () => {
    const p = defaultProfile({ cuisines: ["chinese"], pantryOwned: ["soy-sauce"] });
    const kit = kitFor(data, p)!;
    expect(kit.items.find((i) => i.id === "soy-sauce")!.owned).toBe(true);
    const text = kitShareText(kit);
    expect(text).toMatch(/^PANTRY KIT \(ONE-TIME/);
    expect(text).not.toMatch(/Soy sauce/);
    expect(text).toMatch(/Estimated \$/);
    const allOwned = kitFor(data, defaultProfile({ pantryOwned: kitFor(data, defaultProfile())!.items.map((i) => i.id) }))!;
    expect(kitShareText(allOwned)).toBe("");
  });

  it("shows a pantry sodium reserve only when cuisines are picked", () => {
    expect(pantryReserveFor(data, defaultProfile(), foods)).toBeNull();
    const r = pantryReserveFor(data, defaultProfile({ cuisines: ["chinese"] }), foods)!;
    expect(r.sodiumMgPerDay).toBeGreaterThan(0);
    expect(r.sodiumMgPerWeek).toBeLessThanOrEqual(2300 * 7 * 0.5);
    // A tighter limit caps it lower.
    const tight = pantryReserveFor(data, defaultProfile({ cuisines: ["chinese"] }), foods, 1000)!;
    expect(tight.sodiumMgPerWeek).toBeLessThanOrEqual(1000 * 7 * 0.5);
  });
});
