import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Food } from "../data/schema";
import { labelIsPlannable, lookupProduct, matchFoods, parseNutriments, parseQuantity, similarFoods, sizeLabel, sizeToGrams } from "./lookup";

const foods = (JSON.parse(readFileSync("public/data/foods.v1.json", "utf8")) as { foods: Food[] }).foods;
const food = (id: string) => {
  const f = foods.find((x) => x.id === id);
  if (!f) throw new Error(`no food ${id}`);
  return f;
};

describe("parseQuantity", () => {
  it.each([
    ["28 oz", 28, "oz"],
    ["1 lb", 1, "lb"],
    ["794 g", 794, "g"],
    ["1.5 L", 1.5, "l"],
    ["2.5kg", 2.5, "kg"],
    ["12 ct", 12, "ct"],
    ["12 count", 12, "ct"],
    ["18 Eggs", 18, "ct"],
    ["1 dozen", 12, "ct"],
    ["16 FL OZ (473 mL)", 16, "fl oz"],
    ["16.9 fl. oz. (500 mL)", 16.9, "fl oz"],
    ["28 oz (794 g)", 28, "oz"],
    ["794 g (28 oz)", 28, "oz"],
    ["NET WT 14.75 OZ (418g)", 14.75, "oz"],
    ["1 LB (16 OZ) 454g", 1, "lb"],
    ["2 x 400 g", 800, "g"],
    ["6 x 12 fl oz", 72, "fl oz"],
    ["1 lb 4 oz", 1.25, "lb"],
    ["half gallon", 64, "fl oz"],
    ["1/2 gallon", 64, "fl oz"],
    ["1 gallon", 128, "fl oz"],
    ["33 cl", 330, "ml"],
    ["1,5 l", 1.5, "l"],
    ["1,000 g", 1000, "g"],
    ["12 ct (24 oz)", 24, "oz"],
  ] as const)("%s", (input, amount, unit) => {
    expect(parseQuantity(input)).toEqual({ amount, unit });
  });
  it("returns null when there is no size", () => {
    for (const bad of ["", "abc", "5", "large", "0 oz"]) expect(parseQuantity(bad)).toBeNull();
  });
});

describe("sizeToGrams", () => {
  it("converts weights exactly", () => {
    expect(sizeToGrams({ amount: 28, unit: "oz" })).toBeCloseTo(793.8, 1);
    expect(sizeToGrams({ amount: 1.5, unit: "lb" })).toBeCloseTo(680.4, 1);
    expect(sizeToGrams({ amount: 794, unit: "g" })).toBe(794);
    expect(sizeToGrams({ amount: 2, unit: "kg" })).toBe(2000);
  });
  it("uses 1 g/ml for volumes when the food says nothing", () => {
    expect(sizeToGrams({ amount: 500, unit: "ml" })).toBe(500);
    expect(sizeToGrams({ amount: 1.5, unit: "l" })).toBe(1500);
    expect(sizeToGrams({ amount: 16, unit: "fl oz" })).toBeCloseTo(473.2, 1);
    expect(sizeToGrams({ amount: 16, unit: "fl oz" }, food("peanut-butter"))).toBeCloseTo(473.2, 1);
  });
  it("derives density from the food's own volume units", () => {
    // milk: gallon = 3904 g → a half gallon is 1952 g
    expect(sizeToGrams({ amount: 64, unit: "fl oz" }, food("milk-1pct"))).toBeCloseTo(1952, 0);
    expect(sizeToGrams({ amount: 52, unit: "fl oz" }, food("orange-juice-fortified"))).toBeCloseTo(1617, 0);
    const litreOfSoyMilk = sizeToGrams({ amount: 1, unit: "l" }, food("soy-milk-fortified"))!;
    expect(litreOfSoyMilk).toBeGreaterThan(1000);
    expect(litreOfSoyMilk).toBeLessThan(1050);
  });
  it("reads a bottled oil's package unit as fluid ounces", () => {
    // "16.9-oz bottle" = 458 g → 500 mL weighs about 458 g, not 500 g
    expect(sizeToGrams({ amount: 500, unit: "ml" }, food("olive-oil"))).toBeCloseTo(458, 0);
  });
  it("uses grams per item for counts", () => {
    expect(sizeToGrams({ amount: 12, unit: "ct" }, food("eggs"))).toBe(684);
    expect(sizeToGrams({ amount: 30, unit: "ct" }, food("corn-tortillas"))).toBe(720);
  });
  it("returns null when a count cannot be turned into grams", () => {
    expect(sizeToGrams({ amount: 12, unit: "ct" })).toBeNull();
    expect(sizeToGrams({ amount: 12, unit: "ct" }, food("peanut-butter"))).toBeNull();
    expect(sizeToGrams({ amount: 0, unit: "oz" })).toBeNull();
    expect(sizeToGrams({ amount: Number.NaN, unit: "g" })).toBeNull();
  });
});

describe("sizeLabel", () => {
  it("is short", () => {
    expect(sizeLabel({ amount: 28, unit: "oz" })).toBe("28 oz");
    expect(sizeLabel({ amount: 1.5, unit: "lb" })).toBe("1.5 lb");
    expect(sizeLabel({ amount: 12, unit: "ct" })).toBe("12 ct");
    expect(sizeLabel({ amount: 16.9, unit: "fl oz" })).toBe("16.9 fl oz");
    expect(sizeLabel({ amount: 1.3333, unit: "l" })).toBe("1.33 L");
  });
});

describe("lookupProduct", () => {
  afterEach(() => vi.useRealTimers());
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

  it("returns the product, and sends only the barcode", async () => {
    const fetchImpl = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) =>
      json({
        code: "0737628064502",
        status: 1,
        product: {
          product_name: " Thai peanut noodle kit ",
          brands: "Simply Asia, Thai Kitchen",
          quantity: "5.5 oz (155 g)",
          categories_tags: ["en:plant-based-foods", "en:noodles", 7],
        },
      }),
    );
    const p = await lookupProduct("737628064502", fetchImpl as unknown as typeof fetch);
    expect(p).toEqual({
      code: "737628064502",
      name: "Thai peanut noodle kit",
      brand: "Simply Asia",
      quantityText: "5.5 oz (155 g)",
      size: { amount: 5.5, unit: "oz" },
      categories: ["en:plant-based-foods", "en:noodles"],
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe("https://world.openfoodfacts.org/api/v2/product/737628064502.json?fields=product_name,brands,quantity,categories_tags,nutriments,serving_size,serving_quantity,serving_quantity_unit,allergens_tags,traces_tags,ingredients_analysis_tags");
    expect(init?.credentials).toBe("omit");
    expect(init?.referrerPolicy).toBe("no-referrer");
    expect(init?.headers).toBeUndefined();
    expect(init?.body).toBeUndefined();
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("leaves out what the record does not have", async () => {
    const p = await lookupProduct("96385074", (async () => json({ status: 1, product: { quantity: "a few" } })) as typeof fetch);
    expect(p).toEqual({ code: "96385074", name: "", quantityText: "a few", categories: [] });
  });

  it("resolves null when the product is not found (status 0, with or without HTTP 404)", async () => {
    const notFound = { code: "737628064502", status: 0, status_verbose: "product not found" };
    expect(await lookupProduct("737628064502", (async () => json(notFound)) as typeof fetch)).toBeNull();
    expect(await lookupProduct("737628064502", (async () => json(notFound, 404)) as typeof fetch)).toBeNull();
    expect(await lookupProduct("737628064502", (async () => new Response("Not found", { status: 404 })) as typeof fetch)).toBeNull();
  });

  it("throws on a network failure", async () => {
    const offline = (async () => {
      throw new TypeError("Failed to fetch");
    }) as typeof fetch;
    await expect(lookupProduct("737628064502", offline)).rejects.toThrow(/could not reach/);
  });

  it("throws on other HTTP errors, with the status", async () => {
    await expect(lookupProduct("737628064502", (async () => new Response("slow down", { status: 429 })) as typeof fetch)).rejects.toMatchObject({ name: "LookupError", status: 429 });
    await expect(lookupProduct("737628064502", (async () => new Response("", { status: 503 })) as typeof fetch)).rejects.toMatchObject({ status: 503 });
  });

  it("throws on malformed JSON or an unexpected shape", async () => {
    await expect(lookupProduct("737628064502", (async () => new Response("<html>oops", { status: 200 })) as typeof fetch)).rejects.toThrow(/unreadable/);
    await expect(lookupProduct("737628064502", (async () => json(null)) as typeof fetch)).rejects.toThrow(/unreadable/);
    await expect(lookupProduct("737628064502", (async () => json({ status: 1 })) as typeof fetch)).rejects.toThrow(/unreadable/);
  });

  it("refuses anything but digits without making a request", async () => {
    const fetchImpl = vi.fn();
    for (const bad of ["", "12345", "7376280645o2", "737628064502?x=1", "../737628064502"])
      await expect(lookupProduct(bad, fetchImpl as unknown as typeof fetch)).rejects.toThrow();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("gives up after 8 seconds", async () => {
    vi.useFakeTimers();
    const hanging = ((_url: RequestInfo | URL, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
      })) as typeof fetch;
    const pending = lookupProduct("737628064502", hanging);
    const outcome = expect(pending).rejects.toThrow(/timed out/);
    await vi.advanceTimersByTimeAsync(7900);
    await vi.advanceTimersByTimeAsync(200);
    await outcome;
  });
});

describe("matchFoods (real foods file)", () => {
  const ids = (name: string, categories: string[] = []) => matchFoods({ name, categories }, foods).map((f) => f.id);

  it.each([
    ["Creamy Peanut Butter", "peanut-butter"],
    ["Whole milk", "milk-1pct"],
    ["1% milk", "milk-1pct"],
    ["2% Reduced Fat Milk", "milk-1pct"],
    ["Soymilk, unsweetened", "soy-milk-fortified"],
    ["Whole Wheat Bread", "whole-wheat-bread"],
    ["White bread", "white-bread-enriched"],
    ["Sweet potatoes", "sweet-potatoes"],
    ["Russet potatoes", "potatoes"],
    ["Chunk light tuna in water", "tuna-light-canned"],
    ["Solid white albacore tuna in water", "tuna-albacore-canned"],
    ["Plain nonfat greek yogurt", "greek-yogurt-nonfat"],
    ["Plain yoghurt", "yogurt-plain-lowfat"],
    ["Sharp cheddar cheese", "cheddar"],
    ["Cheerios", "fortified-cereal"],
    ["Old fashioned oats", "oats-rolled"],
    ["Long grain white rice", "white-rice-enriched"],
    ["Brown rice", "brown-rice"],
    ["Spaghetti", "pasta-enriched"],
    ["Whole wheat spaghetti", "whole-wheat-pasta"],
    ["Extra virgin olive oil", "olive-oil"],
    ["Sardines in olive oil", "sardines-canned"],
    ["Orange juice with calcium", "orange-juice-fortified"],
    ["Navel oranges", "oranges"],
    ["Salted butter", "butter"],
    ["Large eggs", "eggs"],
    ["Frozen chopped spinach", "spinach-frozen"],
    ["Split peas", "split-peas-dry"],
    ["Green peas", "peas-frozen"],
    ["Garbanzo beans", "chickpeas-dry"],
    ["Boneless skinless chicken breasts", "chicken-breast"],
    ["Ground beef 90% lean", "ground-beef-90"],
    ["Pumpkin seeds", "pumpkin-seeds"],
    ["100% pure pumpkin", "pumpkin-canned"],
    ["Diced tomatoes in tomato juice", "tomatoes-canned"],
    ["Corn tortillas", "corn-tortillas"],
    ["Red bell pepper", "bell-pepper-red"],
    ["Baby bella mushrooms", "mushrooms-crimini-uv"],
    ["Whey protein powder", "whey-protein"],
  ])("%s → %s first", (name, id) => {
    expect(ids(name)[0]).toBe(id);
  });

  it("peanut butter is not peanuts or butter", () => {
    expect(ids("Creamy Peanut Butter")).toEqual(["peanut-butter"]);
  });

  it("canned pink salmon, from the name or from the categories", () => {
    const categories = ["en:seafood", "en:fishes", "en:canned-foods", "en:canned-fishes", "en:salmons", "en:canned-salmons"];
    expect(ids("Pink Salmon", categories)).toEqual(["salmon-canned"]);
    expect(ids("Wild Alaska", categories)[0]).toBe("salmon-canned");
  });

  it("falls back to a category when the name says too little", () => {
    expect(ids("Creamy", ["en:spreads", "en:nut-butters", "en:peanut-butters"])).toEqual(["peanut-butter"]);
    // broad categories that merely contain a food word do not match
    expect(ids("Vanilla", ["en:dairies", "en:fermented-milk-products", "en:desserts"])).toEqual([]);
  });

  it("tells whole milk from 1% milk from plant milks", () => {
    expect(ids("Whole milk")).toEqual(["milk-1pct"]);
    expect(ids("1% Lowfat Milk")).toEqual(["milk-1pct"]);
    expect(ids("Soy milk")).toEqual(["soy-milk-fortified"]);
    for (const other of ["Almond milk", "Oat milk", "Coconut milk", "Chocolate milk"]) expect(ids(other)).toEqual([]);
  });

  it("uses the form (canned, frozen, dry) to order look-alikes", () => {
    expect(ids("Black beans", ["en:canned-foods", "en:canned-legumes"])).toEqual(["black-beans-canned", "black-beans-dry"]);
    expect(ids("Dry black beans")).toEqual(["black-beans-dry", "black-beans-canned"]);
    expect(ids("Baby spinach")).toEqual(["spinach-fresh", "spinach-frozen"]);
  });

  it("returns [] for things that are not Kirby foods", () => {
    for (const other of ["Cola", "Chicken noodle soup", "Potato chips", "Tomato sauce", "Rice cakes", "Flour tortillas", "Almond butter", "Apple sauce", "Garlic powder", "Strawberry yogurt", "Sea salt", "Peanut butter cups", "Black-eyed peas", ""])
      expect(ids(other), other).toEqual([]);
    expect(matchFoods({ name: "Creamy Peanut Butter", categories: [] }, [])).toEqual([]);
  });

  it("returns at most 5 foods, each once", () => {
    for (const name of ["Mushrooms", "Frozen canned dry beans peas rice bread pasta milk tuna", "Beans"]) {
      const got = ids(name);
      expect(got.length).toBeLessThanOrEqual(5);
      expect(new Set(got).size).toBe(got.length);
    }
  });
});

describe("parseNutriments", () => {
  // Trimmed from a real Open Food Facts record (Great Value Light Greek Vanilla Yogurt).
  const yogurt = { "energy-kcal_100g": 53.3333, proteins_100g: 8, fat_100g: 0, "saturated-fat_100g": 0, carbohydrates_100g: 6.67, fiber_100g: 0, "added-sugars_100g": 11.25, calcium_100g: 0.067, iron_100g: 0, potassium_100g: 0.12, sodium_100g: 0.027, "vitamin-d_100g": 1e-6, "nova-group_100g": 4 };
  it("turns grams per 100 g into Kirby's units", () => {
    const n = parseNutriments(yogurt, { quantity: 150, unit: "g", text: "1 CONTAINER (150 g)" })!;
    expect(n.per100g).toMatchObject({ energy_kcal: 53.33, protein_g: 8, carb_g: 6.67, added_sugar_g: 6.67, calcium_mg: 67, potassium_mg: 120, sodium_mg: 27, vit_d_ug: 1, iron_mg: 0 });
    expect(n.servingG).toBe(150);
    expect(n.servingText).toBe("1 CONTAINER (150 g)");
    expect(labelIsPlannable(n)).toBe(true);
  });
  it("leaves out what the label doesn't list, rather than calling it zero", () => {
    const n = parseNutriments(yogurt)!;
    expect("vit_b12_ug" in n.per100g).toBe(false);
    expect("iodine_ug" in n.per100g).toBe(false);
    expect(n.per100g.iron_mg).toBe(0); // listed as 0 is known
  });
  it("uses per-serving values when that is all there is, and kJ or salt as fallbacks", () => {
    const n = parseNutriments({ proteins_serving: 12, "energy-kj_100g": 418.4, salt_100g: 0.25, "vitamin-b12_serving": "1.5e-6" }, { quantity: "150", unit: "g" })!;
    expect(n.per100g).toEqual({ protein_g: 8, energy_kcal: 100, sodium_mg: 100, vit_b12_ug: 1 });
    expect(labelIsPlannable(n)).toBe(false);
  });
  it("never counts more added sugar than the label's sugars or carbohydrate", () => {
    expect(parseNutriments({ ...yogurt, sugars_100g: 5.33 })!.per100g.added_sugar_g).toBe(5.33);
    expect(parseNutriments(yogurt)!.per100g.added_sugar_g).toBe(6.67);
  });
  it("drops impossible values and empty records", () => {
    expect(parseNutriments({ proteins_100g: 250, fat_100g: -1, carbohydrates_100g: "abc", "energy-kcal_100g": 5000 })).toBeUndefined();
    expect(parseNutriments({})).toBeUndefined();
    expect(parseNutriments(null)).toBeUndefined();
  });
});

describe("similarFoods", () => {
  it("finds the food a flavoured product is most like, where matchFoods rightly finds none", () => {
    const product = { name: "Light Vanilla Non Fat Yogurt", categories: ["en:dairies", "en:yogurts"] };
    expect(matchFoods(product, foods)).toEqual([]);
    expect(similarFoods(product, foods)[0]?.id).toBe("yogurt-plain-lowfat");
  });
  it("still refuses a different kind of food", () => {
    expect(similarFoods({ name: "Tomato Ketchup", categories: [] }, foods).map((f) => f.id)).not.toContain("tomatoes-canned");
  });
});

describe("lookupProduct nutrition", () => {
  it("reads the label, allergens and ingredient analysis", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ status: 1, product: { product_name: "Strawberry Yogurt", nutriments: { "energy-kcal_100g": 76, proteins_100g: 2.9, fat_100g: 0.9, carbohydrates_100g: 15 }, serving_quantity: 170, serving_quantity_unit: "g", allergens_tags: ["en:milk", "en:gelatin"], traces_tags: ["en:nuts", "en:milk"], ingredients_analysis_tags: ["en:non-vegan", "en:non-vegetarian"] } }))) as unknown as typeof fetch;
    const p = await lookupProduct("078742143385", fetchImpl);
    expect(p?.nutrition?.per100g.protein_g).toBe(2.9);
    expect(p?.allergens).toEqual(["milk"]);
    expect(p?.traces).toEqual(["tree_nut"]);
    expect(p?.diet).toBe("non-vegetarian");
  });
});
