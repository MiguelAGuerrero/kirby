import { beforeAll, describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { FoodsFileZ, ReferenceFileZ } from "../data/schema";
import { checkKitchenMap, parseKitchenMap } from "../../scripts/lib/kitchen-map";
import { parseCurated } from "../../scripts/lib/curated";
import { formOf } from "./forms";
import { loadHighs } from "./highs";
import { DEFAULT_MEALS, hasRole, mealCoverage, mealNeeds, mealRows, sectionOf } from "./meals";
import { plan } from "./optimize";
import { computeTargets, defaultProfile } from "./targets";
import { templateFor } from "./templates";
import type { Profile } from "./types";

const real = existsSync("public/data/foods.v1.json") ? FoodsFileZ.parse(JSON.parse(readFileSync("public/data/foods.v1.json", "utf8"))).foods : [];
const ref = existsSync("public/data/reference.v1.json") ? ReferenceFileZ.parse(JSON.parse(readFileSync("public/data/reference.v1.json", "utf8"))) : null;
const byId = (id: string) => real.find((f) => f.id === id)!;

beforeAll(async () => { await loadHighs(); });

describe("kitchen data (data/food-kitchen.yaml)", () => {
  it("has exactly one entry per curated food", () => {
    const curated = parseCurated(readFileSync("data/foods.curated.yaml", "utf8"));
    const map = parseKitchenMap(readFileSync("data/food-kitchen.yaml", "utf8"));
    expect(checkKitchenMap(curated.map((c) => c.id), map)).toEqual([]);
  });

  it.runIf(real.length > 0)("pack tags agree with the food's form, and labels are short", () => {
    for (const f of real) {
      expect(f.kitchen, f.id).toBeDefined();
      expect(f.kitchen!.label.length, f.id).toBeLessThanOrEqual(40);
      const form = formOf(f);
      if (form === "canned") expect(f.kitchen!.pack, f.id).toBe("canned");
      if (form === "frozen") expect(f.kitchen!.pack, f.id).toBe("frozen");
    }
    expect(byId("milk-1pct").kitchen!.label).toBe("Milk, 1%");
    expect(byId("tuna-light-canned").kitchen).toMatchObject({ label: "Tuna, light in water", pack: "canned" });
  });

  it.runIf(real.length > 0)("every eating pattern has foods for each meal role", () => {
    for (const pattern of ["omnivore", "pescatarian", "vegetarian", "vegan"] as const)
      for (const role of ["breakfast", "starch", "main", "veg", "snack"] as const)
        expect(real.filter((f) => f.tags.patternOk.includes(pattern) && hasRole(f, role)).length, `${pattern} ${role}`).toBeGreaterThanOrEqual(2);
  });
});

describe("meal needs", () => {
  const needs = (meals: Profile["meals"]) => mealNeeds(defaultProfile({ meals })).map((n) => `${n.id}:${n.perWeek}`);

  it("defaults to three meals and a snack", () => {
    expect(mealNeeds(defaultProfile()).map((n) => n.id)).toEqual(["breakfast", "starch", "main", "veg", "snack"]);
    expect(DEFAULT_MEALS).toEqual(["breakfast", "lunch", "dinner", "snacks"]);
  });

  it("scales lunch-and-dinner needs with the number of main meals", () => {
    expect(needs(["lunch", "dinner"])).toEqual(["starch:10", "main:10", "veg:10"]);
    expect(needs(["dinner"])).toEqual(["starch:5", "main:5", "veg:5"]);
  });

  it("brunch stands in for breakfast; no meals means no needs", () => {
    expect(needs(["brunch", "dinner"])).toEqual(["breakfast:5", "starch:5", "main:5", "veg:5"]);
    expect(needs([])).toEqual([]);
  });

  it.runIf(real.length > 0)("combines needs that share foods, so bread isn't counted twice", () => {
    const rows = mealRows(defaultProfile(), real);
    const both = rows.find((r) => r.name === "meal_breakfast_starch")!;
    expect(both.perDay).toBeCloseTo((5 + 10) / 7);
    expect(both.foods.some((x) => x.food.id === "whole-wheat-bread")).toBe(true);
  });
});

describe("list sections", () => {
  it.runIf(real.length > 0)("places foods by their first role that fits the person's meals", () => {
    expect(sectionOf(byId("oats-rolled"), DEFAULT_MEALS)).toBe("breakfast");
    expect(sectionOf(byId("white-rice-enriched"), DEFAULT_MEALS)).toBe("meals");
    expect(sectionOf(byId("eggs"), DEFAULT_MEALS)).toBe("breakfast");
    expect(sectionOf(byId("eggs"), ["lunch", "dinner"])).toBe("meals");
    expect(sectionOf(byId("almonds"), DEFAULT_MEALS)).toBe("snacks");
    expect(sectionOf(byId("olive-oil"), DEFAULT_MEALS)).toBe("pantry");
  });
});

describe("meal coverage in the plan (real data)", () => {
  const solve = async (p: Profile) => {
    const t = computeTargets(p, ref!.dri);
    const template = templateFor(ref!.patterns, { eatingPattern: p.eatingPattern, kcal: t.kcalBasket, carbShare: p.macro.carbShareOfRemainder });
    const bp = await plan({ profile: p, foods: real, dri: ref!.dri, template, targets: t, workLimit: { nodes: 2, backstopSec: 60 } });
    return { bp, cov: mealCoverage(p, new Map(real.map((f) => [f.id, f])), new Map(bp.items.map((i) => [i.foodId, i.gramsPerDay]))) };
  };

  it.runIf(real.length > 0 && ref !== null)("a default week holds a breakfast base and at least two starches", async () => {
    const { bp, cov } = await solve(defaultProfile());
    for (const c of cov) expect(c.portions, c.id).toBeGreaterThanOrEqual(c.perWeek * 0.95);
    const starches = bp.items.filter((i) => hasRole(byId(i.foodId), "starch"));
    expect(starches.length).toBeGreaterThanOrEqual(2);
  }, 120_000);

  it.runIf(real.length > 0 && ref !== null)("a vegan who skips lunch still gets breakfast and dinner building blocks", async () => {
    const { cov } = await solve(defaultProfile({ eatingPattern: "vegan", meals: ["breakfast", "dinner"], budget: { amount: 50, period: "weekly" } }));
    expect(cov.map((c) => c.id)).toEqual(["breakfast", "starch", "main", "veg"]);
    for (const c of cov) expect(c.portions, c.id).toBeGreaterThanOrEqual(c.perWeek * 0.95);
  }, 120_000);
});

describe("candidate matrix vs food data", () => {
  it.runIf(real.length > 0 && existsSync("public/data/matrix.v1.json"))("the shipped matrix matches the shipped foods (labels and roles excluded)", async () => {
    const { createHash } = await import("node:crypto");
    const { matrixFoodsText } = await import("./matrix");
    const m = JSON.parse(readFileSync("public/data/matrix.v1.json", "utf8"));
    expect(m.manifest.foodsHash).toBe(createHash("sha256").update(matrixFoodsText(real)).digest("hex").slice(0, 16));
  });

  it.runIf(real.length > 0)("matrix sets are topped up with foods for every meal role", async () => {
    const { adaptSet } = await import("./matrix");
    const set = adaptSet(["lentils-dry", "kale", "eggs", "milk-1pct"], defaultProfile(), real, new Map());
    for (const role of ["breakfast", "starch", "main", "veg", "snack"] as const) expect(set.some((id) => hasRole(byId(id), role)), role).toBe(true);
  });
});
