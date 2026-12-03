import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CUISINE_IDS, FoodsFileZ } from "../src/data/schema";
import { loadPortions } from "./build-data";
import { buildDishes, parsePatterns, parseRoleExpr, strictDishProblems } from "./lib/dishes";

const hasFoods = existsSync("public/data/foods.v1.json");
const foods = hasFoods ? FoodsFileZ.parse(JSON.parse(readFileSync("public/data/foods.v1.json", "utf8"))).foods : [];
const real = () => ({ cuisinesYaml: readFileSync("data/cuisines.yaml", "utf8"), dishesYaml: readFileSync("data/dishes.yaml", "utf8"), pantryYaml: readFileSync("data/pantry.yaml", "utf8") });

describe("role and pattern notation", () => {
  it('parses "a / b + @alias" as an AND of ORs', () => {
    const problems: string[] = [];
    expect(parseRoleExpr("onions + @bell-pepper", { "@bell-pepper": ["bell-pepper-red", "bell-pepper-green"] }, problems, "t")).toEqual([["onions"], ["bell-pepper-red", "bell-pepper-green"]]);
    expect(parseRoleExpr("a / b / a", {}, problems, "t")).toEqual([["a", "b"]]);
    expect(problems).toEqual([]);
    parseRoleExpr("@nope", {}, problems, "t");
    expect(problems[0]).toMatch(/unknown alias/);
  });
  it("expands patterns to every less strict one", () => {
    expect(parsePatterns("V", [], "t")).toEqual(["omnivore", "pescatarian", "vegetarian"]);
    expect(parsePatterns("O; Ve*", [], "t")).toEqual(["omnivore", "pescatarian", "vegetarian", "vegan"]);
    expect(parsePatterns("P", [], "t")).toEqual(["omnivore", "pescatarian"]);
  });
});

describe.runIf(hasFoods)("buildDishes on the real data", () => {
  const { file, warnings } = buildDishes(real(), foods, "2026-12-03T00:00:00Z");

  it("transcribes every cuisine, dish and pantry item from the research doc", () => {
    expect(file.cuisines.map((c) => c.id)).toEqual([...CUISINE_IDS]);
    expect(file.dishes).toHaveLength(107);
    expect(file.dishes.filter((d) => d.kind === "dish")).toHaveLength(104);
    expect(file.dishes.filter((d) => d.kind !== "dish").map((d) => d.id).sort()).toEqual(["jk-edamame", "jk-miso-soup", "sa-raita"]);
    expect(file.pantry).toHaveLength(63);
    for (const c of CUISINE_IDS) {
      const n = file.dishes.filter((d) => d.cuisine === c).length;
      expect(n).toBeGreaterThanOrEqual(7);
      expect(n).toBeLessThanOrEqual(11);
    }
    expect(file.anything.kit).toEqual(["black-pepper", "garlic-powder", "onion-powder", "paprika", "italian-seasoning"]);
    expect(warnings).toEqual([]);
  });

  it("marks prices as estimates and gives every reserved sodium item an approximate figure", () => {
    expect(file.pantry.every((p) => p.price.source === "estimate")).toBe(true);
    for (const p of file.pantry) {
      if (p.sodium === "low") continue;
      expect(p.sodiumMgPerUse, p.id).toBeDefined();
      expect(p.sodiumMgPerUse!.approximate).toBe(true);
    }
    expect(file.pantry.find((p) => p.id === "soy-sauce")!.sodiumMgPerUse).toMatchObject({ mg: 880, unit: "tbsp", basis: "fdc-recalled" });
    expect(file.pantry.find((p) => p.id === "gochujang")!.sodiumMgPerUse).toMatchObject({ mg: 300, basis: "tier-floor" });
    // Values recalled from memory fail a release build until verified (SPEC §7.3).
    expect(strictDishProblems(file).map((s) => s.split(":")[0])).toEqual(["pantry soy-sauce", "pantry fish-sauce", "pantry oyster-sauce", "pantry miso"]);
  });

  it("matches the committed public/data/dishes.v1.json (with the real-world portions, SPEC §5.14)", () => {
    const committed = JSON.parse(readFileSync("public/data/dishes.v1.json", "utf8"));
    const portions = loadPortions(".", file.dishes, foods, "2026-12-03T00:00:00Z");
    const built = { ...file, dishes: portions.dishes, portions: portions.portions };
    // Estimates are dated by the build that wrote them.
    const refs = (r: Record<string, { provenance: { sourceId: string } }>) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.provenance.sourceId === "kirby.portion-estimate" ? { ...v, provenance: { ...v.provenance, retrievedAt: "" } } : v]));
    const strip = (f: typeof built) => JSON.parse(JSON.stringify({ ...f, generatedAt: "", portions: { ...f.portions, refs: refs(f.portions.refs) }, pantry: f.pantry.map((p) => (p.sodiumMgPerUse ? { ...p, sodiumMgPerUse: { ...p.sodiumMgPerUse, provenance: { ...p.sodiumMgPerUse.provenance, rawChecksum: "" } } } : p)) }));
    expect(strip(committed)).toEqual(strip(built));
  });
});

describe.runIf(hasFoods)("buildDishes fails on bad data", () => {
  const base = real();
  const fails = (patch: Partial<typeof base>, re: RegExp) => expect(() => buildDishes({ ...base, ...patch }, foods)).toThrow(re);
  const dish = (body: string) => base.dishesYaml.replace("dishes:\n", `dishes:\n${body}\n`);

  it("rejects unknown food ids", () => fails({ dishesYaml: dish('  - { id: zz-x, name: Test, cuisine: italian, patterns: "Ve", roles: { a: unicorn-meat, b: onions } }') }, /unknown food id "unicorn-meat"/));
  it("rejects unknown pantry ids", () => fails({ dishesYaml: dish('  - { id: zz-x, name: Test, cuisine: italian, patterns: "Ve", roles: { a: garlic, b: onions }, pantry: [truffle-oil] }') }, /unknown pantry id "truffle-oil"/));
  it("rejects unknown cuisine ids", () => fails({ dishesYaml: dish('  - { id: zz-x, name: Test, cuisine: nordic, patterns: "Ve", roles: { a: garlic, b: onions } }') }, /unknown cuisine id "nordic"/));
  it("rejects duplicate dish ids", () => fails({ dishesYaml: dish('  - { id: mx-tacos, name: Test, cuisine: italian, patterns: "Ve", roles: { a: garlic, b: onions } }') }, /duplicate id "mx-tacos"/));
  it("rejects duplicate pantry ids", () => fails({ pantryYaml: base.pantryYaml.replace("pantry:\n", "pantry:\n  - { id: cayenne, name: Again, package: x, price: [1, 2], sodium: low, allergens: [], patterns: all }\n") }, /duplicate id "cayenne"/));
  it("rejects a dish with fewer than 2 roles", () => fails({ dishesYaml: dish('  - { id: zz-x, name: Test, cuisine: italian, patterns: "Ve", roles: { a: garlic } }') }, /at least 2/));
  it("rejects unknown pantry ids in a kit", () => fails({ cuisinesYaml: base.cuisinesYaml.replace("kit: [black-pepper, garlic-powder, onion-powder", "kit: [saffron, garlic-powder, onion-powder") }, /anything kit: unknown pantry id "saffron"/));
  it("rejects a pantry item that is a food", () => fails({ pantryYaml: base.pantryYaml.replace("pantry:\n", "pantry:\n  - { id: garlic, name: Garlic, package: x, price: [1, 2], sodium: low, allergens: [], patterns: all }\n") }, /is a Kirby food/));
  it("rejects declared patterns the roles can't back up", () => fails({ dishesYaml: dish('  - { id: zz-x, name: Test, cuisine: italian, patterns: "Ve", roles: { a: chicken-breast, b: onions } }') }, /zz-x: patterns say vegan/));
});
