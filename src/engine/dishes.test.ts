import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DishesFileZ, FoodsFileZ, type Dish, type DishesFile, type Food } from "../data/schema";
import { parseDishes } from "../data/load";
import { cuisineStaples, eligibleDishes, foodToDishes, matchDishes, MAX_DISHES_SHOWN, pantryKit, pantrySodiumReserve, type PlanItemGrams } from "./dishes";
import { defaultProfile } from "./targets";
import type { Profile } from "./types";

const hasData = existsSync("public/data/foods.v1.json") && existsSync("public/data/dishes.v1.json");
const foods: Food[] = hasData ? FoodsFileZ.parse(JSON.parse(readFileSync("public/data/foods.v1.json", "utf8"))).foods : [];
const data: DishesFile = hasData ? DishesFileZ.parse(JSON.parse(readFileSync("public/data/dishes.v1.json", "utf8"))) : ({ dishes: [], pantry: [], cuisines: [] } as unknown as DishesFile);
const { dishes, pantry } = data;
const food = (id: string) => foods.find((f) => f.id === id)!;
const ids = (xs: Array<{ dish: Dish } | { id: string }>) => xs.map((x) => ("dish" in x ? x.dish.id : x.id));
const P = (over: Partial<Profile> = {}) => defaultProfile(over);
/**
 * The food's largest role portion over every dish and swap (SPEC §5.14 "Portions"): a role is filled at 2 servings a
 * week of that role's own portion, so 2 × this fills every role the food is in.
 */
const maxPortion = new Map<string, number>();
for (const d of dishes)
  for (const r of [...d.roles, ...Object.values(d.swaps ?? {}).flatMap((s) => s?.roles ?? [])])
    for (const [id, g] of Object.entries(r.portionG ?? {})) maxPortion.set(id, Math.max(maxPortion.get(id) ?? 0, g));
/** A plan item at `servings` × the food's largest role portion per week (2 = at least every role's minimum). */
const at = (id: string, servings = 2): PlanItemGrams => ({ foodId: id, gramsPerDay: ((maxPortion.get(id) ?? food(id).caps.minServingG) * servings) / 7 });

describe.runIf(hasData)("eligibleDishes", () => {
  it("covers every cuisine for Anything and only the picked ones otherwise", () => {
    const all = eligibleDishes(dishes, P(), foods);
    expect(new Set(all.map((e) => e.dish.cuisine)).size).toBe(11);
    expect(all.every((e) => !e.selected)).toBe(true);
    const it2 = eligibleDishes(dishes, P({ cuisines: ["italian", "chinese"] }), foods);
    expect(new Set(it2.map((e) => e.dish.cuisine))).toEqual(new Set(["italian", "chinese"]));
    expect(it2.every((e) => e.selected)).toBe(true);
    // allCuisines keeps the rest, flagged as not selected
    const wide = eligibleDishes(dishes, P({ cuisines: ["italian"] }), foods, { allCuisines: true });
    expect(wide.length).toBe(all.length);
    expect(wide.filter((e) => e.selected).every((e) => e.dish.cuisine === "italian")).toBe(true);
  });

  it("leaves out hidden dishes", () => {
    expect(ids(eligibleDishes(dishes, P({ hiddenDishIds: ["mx-tacos"] }), foods))).not.toContain("mx-tacos");
  });

  it("applies the eating pattern through the roles and swaps", () => {
    const vegan = eligibleDishes(dishes, P({ eatingPattern: "vegan" }), foods);
    const v = ids(vegan);
    expect(v).not.toContain("am-mac-cheese-broccoli");
    expect(v).not.toContain("mx-huevos-rancheros");
    expect(v).not.toContain("so-jambalaya");
    expect(v).toContain("mx-chilaquiles"); // its egg and cheese roles are optional
    const eggs = vegan.find((e) => e.dish.id === "am-eggs-toast")!;
    expect(eggs.swap).toBe("vegan");
    expect(eggs.roles.find((r) => r.role === "eggs")!.slots).toEqual([["tofu-firm"]]);
    expect(eggs.pantry.map((p) => p.id)).toContain("turmeric-ground");
    const fried = vegan.find((e) => e.dish.id === "cn-fried-rice")!;
    expect(fried.roles.map((r) => r.role)).not.toContain("egg");
    expect(fried.roles.find((r) => r.role === "protein")).toMatchObject({ optional: false, slots: [["tofu-firm"]] });
    // Every role food left is vegan.
    for (const e of vegan) for (const r of e.roles) for (const id of r.slots.flat()) expect(food(id).tags.patternOk).toContain("vegan");
  });

  it("uses a stricter pattern's swap as a fallback (vegetarian lentil picadillo; egg allergy → tofu scramble)", () => {
    const veg = eligibleDishes(dishes, P({ eatingPattern: "vegetarian" }), foods);
    expect(veg.find((e) => e.dish.id === "mx-picadillo")!.roles.find((r) => r.role === "meat")!.slots).toEqual([["lentils-dry"]]);
    expect(veg.find((e) => e.dish.id === "cn-fried-rice")!.swap).toBeNull(); // eggs are fine for vegetarians
    const eggAllergy = eligibleDishes(dishes, P({ allergens: ["egg"] }), foods);
    expect(eggAllergy.find((e) => e.dish.id === "am-eggs-toast")!.swap).toBe("vegan");
    expect(ids(eggAllergy)).not.toContain("mx-huevos-rancheros");
  });

  it("applies allergens, exclusions, bans and the pregnancy filters", () => {
    expect(ids(eligibleDishes(dishes, P({ allergens: ["peanut"] }), foods))).not.toContain("af-groundnut-stew");
    expect(ids(eligibleDishes(dishes, P({ bannedFoodIds: ["tofu-firm"] }), foods))).not.toContain("jk-dubu-jorim");
    expect(ids(eligibleDishes(dishes, P({ excludeFoodIds: ["corn-tortillas"] }), foods)).filter((d) => d.startsWith("mx-"))).not.toContain("mx-tacos");
    expect(ids(eligibleDishes(dishes, P({ excludeGroups: ["dairy"] }), foods))).not.toContain("it-baked-ziti");
    expect(ids(eligibleDishes(dishes, P({ lifeStage: "pregnant", trimester: 2 }), foods))).not.toContain("so-liver-onions");
    expect(ids(eligibleDishes(dishes, P(), foods))).toContain("so-liver-onions");
  });

  it("swaps or drops pantry items that don't fit (fish sauce → soy sauce, no dashi, soy allergy)", () => {
    const veg = eligibleDishes(dishes, P({ eatingPattern: "vegetarian" }), foods, { pantry });
    const khao = veg.find((e) => e.dish.id === "sea-khao-pad")!;
    expect(khao.pantry.map((p) => p.id)).toEqual(["soy-sauce", "lime-juice"]); // fish-sauce → soy-sauce, deduped
    expect(khao.pantry[0]!.from).toBe("fish-sauce");
    const miso = eligibleDishes(dishes, P({ eatingPattern: "vegan" }), foods, { pantry }).find((e) => e.dish.id === "jk-miso-soup")!;
    expect(miso.pantryDropped).toEqual([{ id: "dashi-granules", reason: "pattern" }]);
    const soy = eligibleDishes(dishes, P({ allergens: ["wheat"] }), foods, { pantry }).find((e) => e.dish.id === "sea-chicken-adobo")!;
    expect(soy.pantryDropped).toContainEqual({ id: "soy-sauce", reason: "allergen" });
  });
});

describe.runIf(hasData)("matchDishes", () => {
  const tacoBasket = [at("corn-tortillas"), at("black-beans-canned"), at("cabbage"), at("avocado")];

  it("finds complete dishes, only at or above each role's minimum", () => {
    const m = matchDishes(tacoBasket, dishes, { profile: P(), foods, pantry });
    expect(ids(m.complete)).toContain("mx-tacos");
    const tacos = m.complete.find((d) => d.id === "mx-tacos")!;
    expect(tacos.roles.find((r) => r.role === "filling")!.filledBy).toEqual(["black-beans-canned"]);
    expect(tacos.optionalFilled).toBe(1);
    // A token amount doesn't fill a role.
    const token = matchDishes([at("corn-tortillas"), at("black-beans-canned", 0.5), at("cabbage")], dishes, { profile: P(), foods });
    expect(ids(token.complete)).not.toContain("mx-tacos");
    // A per-role minimum can be scaled by servings per week (well past the amounts above).
    expect(ids(matchDishes(tacoBasket, dishes, { profile: P(), foods, servingsPerWeek: 40 }).complete)).not.toContain("mx-tacos");
  });

  it("reports near misses with the cheapest food that completes them and how many dishes it unlocks", () => {
    const m = matchDishes([at("corn-tortillas"), at("black-beans-canned")], dishes, { profile: P(), foods });
    const tacos = m.nearMisses.find((d) => d.id === "mx-tacos")!;
    expect(tacos.missingRole).toBe("crunch");
    expect(tacos.options.map((o) => o.foodId).sort()).toEqual(["cabbage", "romaine"]);
    const cheapest = [...tacos.options].sort((a, b) => a.costPerWeek - b.costPerWeek)[0]!;
    expect(tacos.fillWith.foodId).toBe(cheapest.foodId);
    expect(tacos.fillWith.unlocks).toBeGreaterThanOrEqual(1);
    // Every near miss has exactly one required role unfilled.
    for (const n of m.nearMisses) expect(n.roles.filter((r) => !r.optional && !r.filled)).toHaveLength(1);
    // Prices passed in are used.
    const pricey = matchDishes([at("corn-tortillas"), at("black-beans-canned")], dishes, { profile: P(), foods, prices: new Map([["cabbage", { perGram: 1 }], ["romaine", { perGram: 0.001 }]]) });
    expect(pricey.nearMisses.find((d) => d.id === "mx-tacos")!.fillWith.foodId).toBe("romaine");
  });

  it("never counts sides or snacks as complete dishes", () => {
    const m = matchDishes([at("greek-yogurt-nonfat"), at("cucumber"), at("edamame-frozen"), at("salt-iodized")], dishes, { profile: P(), foods });
    expect(ids(m.complete)).not.toContain("sa-raita");
    expect(ids(m.sides)).toEqual(expect.arrayContaining(["sa-raita", "jk-edamame"]));
    expect(m.nearMisses.every((n) => n.kind === "dish")).toBe(true);
  });

  it('names stand-ins "-style" (§8.3)', () => {
    const noodles = matchDishes([at("pasta-enriched"), at("chicken-thigh"), at("cabbage"), at("carrots")], dishes, { profile: P(), foods });
    expect(noodles.complete.find((d) => d.id === "cn-lo-mein")!.displayName).toBe("Lo mein-style noodles (with spaghetti)");
    const soup = matchDishes([at("chickpeas-canned"), at("pasta-enriched"), at("carrots"), at("onions")], dishes, { profile: P(), foods });
    expect(soup.complete.find((d) => d.id === "am-chicken-noodle-soup")!.displayName).toBe("Chickpea noodle soup");
    const both = matchDishes([at("chickpeas-canned"), at("chicken-breast"), at("pasta-enriched"), at("carrots"), at("onions")], dishes, { profile: P(), foods });
    expect(both.complete.find((d) => d.id === "am-chicken-noodle-soup")!).toMatchObject({ displayName: "Chicken noodle soup", styled: false });
    const larb = matchDishes([at("ground-turkey-93"), at("romaine"), at("onions"), at("white-rice-enriched")], dishes, { profile: P(), foods });
    expect(larb.complete.find((d) => d.id === "sea-larb")!.styled).toBe(true); // herbs are missing whatever the basket
  });

  it("sorts selected cuisines first, then fewer unowned pantry items, with variety across cuisines", () => {
    const basket = ["white-rice-enriched", "brown-rice", "chicken-thigh", "tofu-firm", "eggs", "onions", "garlic", "tomatoes-canned", "tomatoes-fresh", "bell-pepper-red", "bell-pepper-green", "black-beans-canned", "kidney-beans-canned", "chickpeas-canned", "lentils-dry", "pasta-enriched", "carrots", "cabbage", "potatoes", "corn-tortillas", "olive-oil", "canola-oil", "peas-frozen", "broccoli-frozen", "spinach-frozen", "cucumber"].map((id) => at(id));
    const anything = matchDishes(basket, dishes, { profile: P(), foods, pantry });
    expect(anything.complete.length).toBeGreaterThan(MAX_DISHES_SHOWN);
    const top = anything.complete.slice(0, MAX_DISHES_SHOWN);
    expect(new Set(top.map((d) => d.cuisine)).size).toBeGreaterThanOrEqual(4); // variety
    for (let i = 1; i < anything.complete.length; i++) expect(anything.complete[i]!.pantryUnowned).toBeGreaterThanOrEqual(anything.complete[i - 1]!.pantryUnowned);
    const sa = matchDishes(basket, dishes, { profile: P({ cuisines: ["south-asian"] }), foods, pantry });
    expect(sa.complete[0]!.cuisine).toBe("south-asian");
    expect(sa.complete.findIndex((d) => !d.selected)).toBeGreaterThan(sa.complete.filter((d) => d.selected).length - 1);
    // Owning a dish's pantry items moves it up.
    const before = anything.complete.findIndex((d) => d.id === "sa-chana-masala");
    const owned = matchDishes(basket, dishes, { profile: P({ pantryOwned: ["garam-masala", "cumin-ground", "coriander-ground", "ginger-ground"] }), foods, pantry });
    expect(owned.complete.findIndex((d) => d.id === "sa-chana-masala")).toBeLessThan(before);
    expect(owned.complete.find((d) => d.id === "sa-chana-masala")!.pantryUnowned).toBe(0);
  });

  it("is a pure name list: no days, no recipe text", () => {
    const m = matchDishes(tacoBasket, dishes, { profile: P(), foods });
    const keys = new Set(m.complete.flatMap((d) => Object.keys(d)));
    for (const k of ["day", "days", "steps", "recipe", "schedule"]) expect(keys.has(k)).toBe(false);
  });
});

describe.runIf(hasData)("foodToDishes", () => {
  it("lists the eligible dishes that use a food, picked cuisines first and required roles before optional", () => {
    const r = foodToDishes("corn-tortillas", dishes, { profile: P({ cuisines: ["mexican-tex-mex"] }), foods });
    expect(r.length).toBeGreaterThan(5);
    expect(r.every((x) => x.dish.dish.cuisine === "mexican-tex-mex")).toBe(true);
    const avocado = foodToDishes("avocado", dishes, { profile: P(), foods });
    expect(avocado.every((x) => x.optionalOnly)).toBe(true);
    const chickpeas = foodToDishes("chickpeas-canned", dishes, { profile: P({ cuisines: ["italian"] }), foods });
    expect(chickpeas[0]!.dish.dish.cuisine).toBe("italian");
    expect(chickpeas.some((x) => x.dish.dish.cuisine !== "italian")).toBe(true);
    expect(foodToDishes("whey-protein", dishes, { profile: P(), foods })).toEqual([]); // foods outside dishes (§6.1)
  });
});

describe.runIf(hasData)("pantryKit", () => {
  it("offers the Basics kit for Anything", () => {
    const k = pantryKit(P(), data);
    expect(k.basis).toBe("anything");
    expect(k.items.map((i) => i.id)).toEqual(["black-pepper", "garlic-powder", "onion-powder", "paprika", "italian-seasoning"]);
    expect(k.cost.lo).toBeGreaterThan(0);
  });

  it("dedupes across cuisines and keeps an item required if any cuisine requires it", () => {
    const k = pantryKit(P({ cuisines: ["mexican-tex-mex", "italian"] }), data);
    const counts = new Map<string, number>();
    for (const i of k.items) counts.set(i.id, (counts.get(i.id) ?? 0) + 1);
    expect([...counts.values()].every((n) => n === 1)).toBe(true);
    expect(k.items.find((i) => i.id === "oregano-dried")!.cuisines).toEqual(["mexican-tex-mex", "italian"]);
    expect(k.items.find((i) => i.id === "taco-seasoning")!.optional).toBe(true);
  });

  it("applies pattern alternatives and drops what has none", () => {
    const sea = pantryKit(P({ cuisines: ["southeast-asian"], eatingPattern: "vegetarian" }), data);
    expect(sea.items.map((i) => i.id)).not.toContain("fish-sauce");
    expect(sea.items.find((i) => i.id === "soy-sauce")!.replaces).toEqual(expect.arrayContaining(["fish-sauce", "oyster-sauce"]));
    const jk = pantryKit(P({ cuisines: ["japanese-korean"], eatingPattern: "vegan" }), data);
    expect(jk.dropped).toContainEqual({ id: "dashi-granules", reason: "pattern" });
    expect(jk.items.find((i) => i.id === "curry-powder")).toMatchObject({ optional: true, replaces: ["japanese-curry-roux"] });
    const am = pantryKit(P({ cuisines: ["american-classics"], eatingPattern: "vegetarian" }), data);
    expect(am.items.find((i) => i.id === "bouillon")!.name).toBe("Vegetable bouillon base");
  });

  it("never offers an item with the user's allergen, and flags label checks", () => {
    const k = pantryKit(P({ cuisines: ["chinese", "italian"], allergens: ["wheat", "sesame"] }), data);
    expect(k.items.map((i) => i.id)).not.toContain("soy-sauce");
    expect(k.items.map((i) => i.id)).not.toContain("sesame-oil");
    expect(k.items.find((i) => i.id === "bouillon")!.checkLabel).toEqual(["wheat"]);
  });

  it("marks owned items and leaves them, and optional items, out of the one-time cost", () => {
    const all = pantryKit(P({ cuisines: ["italian"] }), data);
    const owned = pantryKit(P({ cuisines: ["italian"], pantryOwned: ["black-pepper", "garlic-powder"] }), data);
    expect(owned.items.find((i) => i.id === "black-pepper")!.owned).toBe(true);
    expect(owned.cost.lo).toBeCloseTo(all.cost.lo - 2 - 1.25, 5);
    expect(all.costWithOptional.lo).toBeCloseTo(all.cost.lo + 1.5, 5); // breadcrumbs (opt)
  });
});

describe.runIf(hasData)("pantrySodiumReserve", () => {
  const dish = (id: string, uses: Array<{ id: string; optional?: boolean }>) => ({ id, pantry: uses.map((u) => ({ optional: false, ...u })) });

  it("estimates Σ dishes × 2 servings × half a use × mg per use, required items only", () => {
    const r = pantrySodiumReserve([dish("a", [{ id: "soy-sauce" }, { id: "cornstarch" }, { id: "mayonnaise", optional: true }])], pantry, P());
    expect(r.sodiumMgPerWeek).toBe(880); // 2 servings × ½ Tbsp × 880 mg
    expect(r.byItem).toEqual([{ id: "soy-sauce", mgPerWeek: 880 }]);
    expect(r.capped).toBe(false);
    expect(r.limitMgPerWeek).toBe(2300 * 7);
    // A dish's own amount per serving.
    const own = pantrySodiumReserve([{ id: "b", pantry: [{ id: "soy-sauce", optional: false, perServing: { amount: 1, unit: "tsp" } }] }], pantry, P());
    expect(own.sodiumMgPerWeek).toBe(Math.round((2 * 880) / 3));
  });

  it("caps the reserve at 50% of the weekly limit, using a tighter user limit", () => {
    const many = Array.from({ length: 6 }, (_, i) => dish(`d${i}`, [{ id: "fish-sauce" }, { id: "soy-sauce" }, { id: "miso" }, { id: "bouillon" }]));
    const r = pantrySodiumReserve(many, pantry, P({ overrides: { nutrients: { sodium_mg: { max: 1500 } } } }));
    expect(r.limitMgPerWeek).toBe(1500 * 7);
    expect(r.capped).toBe(true);
    expect(r.sodiumMgPerWeek).toBe(1500 * 7 * 0.5);
    expect(r.estimatedSodiumMgPerWeek).toBeGreaterThan(r.sodiumMgPerWeek);
    expect(pantrySodiumReserve(many, pantry, P(), { sodiumMaxMgPerDay: 2000 }).limitMgPerWeek).toBe(14000);
  });

  it("counts the saltiest dishes, whatever their order", () => {
    const list = [dish("low", [{ id: "black-pepper" }]), dish("hi", [{ id: "fish-sauce" }]), dish("mid", [{ id: "hot-sauce" }])];
    const a = pantrySodiumReserve(list, pantry, P(), { maxDishes: 2 });
    const b = pantrySodiumReserve([...list].reverse(), pantry, P(), { maxDishes: 2 });
    expect(a.sodiumMgPerWeek).toBe(b.sodiumMgPerWeek);
    expect(new Set(a.dishIds)).toEqual(new Set(["hi", "mid"]));
  });

  it("lists added-sugar items (no gram figures in the research doc yet)", () => {
    const r = pantrySodiumReserve([dish("y", [{ id: "ketchup" }, { id: "worcestershire" }])], pantry, P());
    expect(r.addedSugarItems).toEqual(["ketchup"]);
    expect(r.addedSugarGPerWeek).toBe(0);
  });

  it("works on matched dishes", () => {
    const m = matchDishes([at("pasta-enriched"), at("chicken-thigh"), at("cabbage"), at("carrots")], dishes, { profile: P(), foods, pantry });
    const r = pantrySodiumReserve(m.complete, pantry, P());
    expect(r.sodiumMgPerWeek).toBeGreaterThan(0);
    expect(r.dishIds.length).toBeLessThanOrEqual(MAX_DISHES_SHOWN);
  });
});

describe.runIf(hasData)("cuisineStaples", () => {
  it("returns the most-used foods of the picked cuisines, none for Anything", () => {
    expect(cuisineStaples([], dishes, 10)).toEqual([]);
    const it = cuisineStaples(["italian"], dishes, 5);
    expect(it).toHaveLength(5);
    expect(it.slice(0, 2)).toEqual(expect.arrayContaining(["pasta-enriched", "tomatoes-canned"]));
    const mx = cuisineStaples(["mexican-tex-mex"], dishes, 3);
    expect(mx).toContain("corn-tortillas");
    expect(cuisineStaples(["italian", "mexican-tex-mex"], dishes, 40).length).toBe(40);
  });
});

describe.runIf(hasData)("dishes.v1.json at load", () => {
  it("is optional and drops dishes that name unknown foods", () => {
    const ids = new Set(foods.map((f) => f.id));
    expect(parseDishes("", ids)).toBeNull();
    expect(parseDishes("{not json", ids)).toBeNull();
    expect(parseDishes(JSON.stringify({ version: 1 }), ids)).toBeNull();
    const text = readFileSync("public/data/dishes.v1.json", "utf8");
    expect(parseDishes(text, ids)!.dishes).toHaveLength(dishes.length);
    ids.delete("corn-tortillas");
    const fewer = parseDishes(text, ids)!;
    expect(fewer.dishes.some((d) => d.id === "mx-tacos")).toBe(false);
    expect(fewer.dishes.length).toBeLessThan(dishes.length);
  });
});
