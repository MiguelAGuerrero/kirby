import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FoodZ, NUTRIENTS, type Provenance } from "../src/data/schema";
import type { Canonical } from "../ingest/types";
import type { NutrientProfile, StorageLife } from "../ingest/canonical";
import { buildFood } from "./build-data";
import { parseCurated } from "./lib/curated";
import { checkFoodkeeperMap, parseFoodkeeperMap, perishabilityFor } from "./lib/foodkeeper-map";

const prov: Provenance = { sourceId: "fsis.foodkeeper", edition: "v128-mirror", locator: "x", retrievedAt: "2026-11-28", rawChecksum: "sha256:" + "1".repeat(64), status: "derived" };
const sl = (r: Partial<StorageLife> & Pick<StorageLife, "productId" | "name">): Canonical<StorageLife> => ({ record: { category: "c", keywords: [], notes: [], ...r }, provenance: prov });
const range = (minDays: number, maxDays: number, printed: string, field = "DOP_Refrigerate") => ({ kind: "range" as const, minDays, maxDays, field, basis: "purchase" as const, printed });
const none = (kind: "not-recommended" | "use-by" | "when-ripe" | "indefinite", printed: string, field = "Freeze") => ({ kind, field, basis: "unspecified" as const, printed });

const storage = new Map<number, Canonical<StorageLife>>([
  [117, sl({ productId: 117, name: "Chicken parts", subtitle: "breast halves, boneless", fridge: range(1, 2, "1-2 Days"), freezer: range(270, 270, "9 Months", "DOP_Freeze") })],
  [21, sl({ productId: 21, name: "Eggs", subtitle: "in shell", fridge: range(21, 35, "3-5 Weeks"), freezer: none("not-recommended", "Not Recommended") })],
  [27, sl({ productId: 27, name: "Milk", subtitle: "plain or flavored", fridge: none("use-by", "Package use-by date", "Refrigerate"), freezer: range(90, 90, "3 Months", "DOP_Freeze") })],
  [331, sl({ productId: 331, name: "Vegetables", fridge: range(3, 4, "3-4 Days", "Refrigerate"), freezer: range(300, 540, "10-18 Months", "DOP_Freeze") })],
  [333, sl({ productId: 333, name: "Beans", subtitle: "dried", pantry: range(365, 730, "1-2 Years", "DOP_Pantry") })],
]);

const curated = parseCurated(`
foods:
  - { id: chicken-breast, name: "Chicken breast", fdcId: 1, group: protein, units: [[lb, 453.6, weight]], refuse: 0, caps: [85, 450], shelf: 3,
      pat: omni, allergens: [], eq: { meat_poultry: 37.8 }, eqNote: "n", price: [4.29, lb] }
  - { id: eggs, name: "Eggs, large", fdcId: 2, group: protein, units: [[dozen, 600, package]], refuse: 12, caps: [50, 200], shelf: 35,
      pat: veg, allergens: [egg], eq: { eggs: 50 }, eqNote: "n", price: [3, dozen] }
  - { id: milk-1pct, name: "Milk, 1%", fdcId: 3, group: dairy, units: [[gallon, 3900, volume]], refuse: 0, caps: [120, 1000], shelf: 10,
      pat: veg, allergens: [milk], eq: { dairy: 244 }, eqNote: "n", price: [4, gallon] }
  - { id: peas-frozen, name: "Peas, frozen", fdcId: 4, group: vegetable, units: [[bag, 340, package]], refuse: 0, caps: [40, 300], shelf: 240,
      pat: all, allergens: [], eq: { veg_starchy: 134 }, eqNote: "n", price: [2, bag] }
  - { id: black-beans-dry, name: "Black beans, dry", fdcId: 5, group: legume, units: [[bag, 453.6, package]], refuse: 0, caps: [40, 200], shelf: 365,
      pat: all, allergens: [], eq: { legumes: 77 }, eqNote: "n", price: [1.5, bag] }
  - { id: whey-protein, name: "Whey protein", fdcId: 6, group: protein, units: [[tub, 900, package]], refuse: 0, caps: [20, 60], shelf: 365,
      pat: veg, allergens: [milk], eq: {}, eqNote: "n", price: [30, tub] }
`);
const byId = Object.fromEntries(curated.map((c) => [c.id, c]));

const map = parseFoodkeeperMap(`
foods:
  chicken-breast: { product: 117, fk: "Chicken parts, breast halves", storage: fridge, why: "raw chicken" }
  eggs: { product: 21, fk: "Eggs, in shell", storage: fridge, why: "eggs" }
  milk-1pct: { product: 27, fk: "Milk", storage: fridge, shelfDays: 7, why: "use-by date; 7 days after opening" }
  peas-frozen: { product: 331, fk: "Vegetables", storage: freezer, why: "frozen" }
  black-beans-dry: { product: 333, fk: "Beans, dried", storage: pantry, why: "dry beans" }
  whey-protein: { unmapped: true, why: "no row" }
`);

describe("perishabilityFor (FoodKeeper map → perishability)", () => {
  it("raw chicken: fridge min 1 day, freezable for 270 days", () => {
    const r = perishabilityFor(byId["chicken-breast"]!, map["chicken-breast"]!, storage);
    expect(r.perishability).toEqual({ shelfDays: 1, storage: "fridge", freezable: true, freezerDays: 270 });
    expect(r.mapped).toBe(true);
    expect(r.provenance).toHaveLength(1);
    expect(r.provenance[0]).toMatchObject({ sourceId: "fsis.foodkeeper", status: "derived" });
    expect(r.provenance[0]!.locator).toMatch(/product 117 "Chicken parts, breast halves, boneless".*fridge DOP_Refrigerate 1-2 Days → shelfDays 1/);
  });

  it("eggs: fridge 3 weeks, not freezable (Not Recommended)", () => {
    const r = perishabilityFor(byId.eggs!, map.eggs!, storage);
    expect(r.perishability).toEqual({ shelfDays: 21, storage: "fridge", freezable: false });
  });

  it("frozen vegetables: stored in the freezer, shelfDays = freezer min", () => {
    expect(perishabilityFor(byId["peas-frozen"]!, map["peas-frozen"]!, storage).perishability).toEqual({ shelfDays: 300, storage: "freezer", freezable: true, freezerDays: 300 });
  });

  it("dry beans: pantry, no freezer range → not freezable", () => {
    expect(perishabilityFor(byId["black-beans-dry"]!, map["black-beans-dry"]!, storage).perishability).toEqual({ shelfDays: 365, storage: "pantry", freezable: false });
  });

  it("milk: a use-by fridge range takes the mapped override, with an estimate provenance", () => {
    const r = perishabilityFor(byId["milk-1pct"]!, map["milk-1pct"]!, storage);
    expect(r.perishability).toEqual({ shelfDays: 7, storage: "fridge", freezable: true, freezerDays: 90 });
    expect(r.provenance.map((p) => [p.sourceId, p.status])).toEqual([["fsis.foodkeeper", "derived"], ["kirby.curation", "estimate"]]);
    expect(r.provenance[1]!.locator).toMatch(/shelfDays 7.*Package use-by date/);
  });

  it("unmapped foods keep the curated shelf value and say so", () => {
    const r = perishabilityFor(byId["whey-protein"]!, map["whey-protein"]!, storage);
    expect(r.perishability).toEqual({ shelfDays: 365 });
    expect(r.mapped).toBe(false);
    expect(r.provenance).toEqual([]);
  });

  it("buildFood carries the FoodKeeper perishability and provenance and stays schema-valid", () => {
    const per100g = Object.fromEntries(NUTRIENTS.map((n) => [n, 0])) as NutrientProfile["per100g"];
    const n: Canonical<NutrientProfile> = { record: { fdcId: 1, description: "d", dataType: "sr_legacy_food", per100g, missing: [], portions: [] }, provenance: { ...prov, sourceId: "usda.fdc.sr-legacy", status: "verified" } };
    const food = buildFood(byId["chicken-breast"]!, n, { perishability: perishabilityFor(byId["chicken-breast"]!, map["chicken-breast"]!, storage) });
    expect(FoodZ.safeParse(food).success).toBe(true);
    expect(food.perishability).toMatchObject({ shelfDays: 1, storage: "fridge", freezable: true, freezerDays: 270 });
    expect(food.provenance.some((p) => p.sourceId === "fsis.foodkeeper")).toBe(true);
  });
});

describe("checkFoodkeeperMap", () => {
  it("accepts a complete, consistent map", () => {
    expect(checkFoodkeeperMap(curated, map, storage)).toEqual([]);
  });

  it("reports missing and unknown foods, unknown products, name mismatches and bad overrides", () => {
    const bad = parseFoodkeeperMap(`
foods:
  chicken-breast: { product: 117, fk: "Turkey parts", storage: fridge, why: "wrong name" }
  eggs: { product: 21, fk: "Eggs", storage: fridge, shelfDays: 30, why: "override of a printed range" }
  milk-1pct: { product: 27, fk: "Milk", storage: fridge, why: "use-by with no override" }
  peas-frozen: { product: 999, fk: "Vegetables", storage: freezer, why: "bad id" }
  black-beans-dry: { product: 333, fk: "Beans", storage: fridge, why: "no fridge range" }
  tofu: { unmapped: true, why: "not curated" }
`);
    const errs = checkFoodkeeperMap(curated, bad, storage).join("\n");
    expect(errs).toMatch(/whey-protein: missing/);
    expect(errs).toMatch(/tofu: not a curated food/);
    expect(errs).toMatch(/chicken-breast: fk "Turkey parts" does not match/);
    expect(errs).toMatch(/eggs: shelfDays override.*printed range/);
    expect(errs).toMatch(/milk-1pct: .*no day count/);
    expect(errs).toMatch(/peas-frozen: unknown FoodKeeper product 999/);
    expect(errs).toMatch(/black-beans-dry: .*no fridge range/);
  });

  it("the committed map covers every curated food and passes against the snapshot", async () => {
    const root = join(__dirname, "..");
    const all = parseCurated(readFileSync(join(root, "data/foods.curated.yaml"), "utf8"));
    const committed = parseFoodkeeperMap(readFileSync(join(root, "data/foodkeeper-map.yaml"), "utf8"));
    const { foodkeeperAdapter } = await import("../ingest/adapters/fsis-foodkeeper");
    const { readRawFiles, runAdapter } = await import("../ingest/lib/run");
    const recs = runAdapter(foodkeeperAdapter, readRawFiles(root, foodkeeperAdapter.rawFiles));
    expect(checkFoodkeeperMap(all, committed, new Map(recs.map((r) => [r.record.productId, r])))).toEqual([]);
  });
});
