/**
 * Real-world portion data (SPEC §5.14 "Portions"; data/portions.yaml, scripts/lib/portions.ts): every food in every
 * dish role gets a sourced figure within its group's plausible range, and the build fails when one is missing or wrong.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { parse as parseYaml, stringify } from "yaml";
import { describe, expect, it } from "vitest";
import { FoodsFileZ } from "../src/data/schema";
import { loadPortions } from "./build-data";
import { buildDishes } from "./lib/dishes";
import { PLAUSIBLE_G } from "./lib/portions";

const hasFoods = existsSync("public/data/foods.v1.json");
const foods = hasFoods ? FoodsFileZ.parse(JSON.parse(readFileSync("public/data/foods.v1.json", "utf8"))).foods : [];
const dishes = () => buildDishes({ cuisinesYaml: readFileSync("data/cuisines.yaml", "utf8"), dishesYaml: readFileSync("data/dishes.yaml", "utf8"), pantryYaml: readFileSync("data/pantry.yaml", "utf8") }, foods, "2026-12-03T00:00:00Z").file.dishes;

describe.runIf(hasFoods)("portions on the real data", () => {
  const built = loadPortions(".", dishes(), foods, "2026-12-03T00:00:00Z");
  const byId = new Map(foods.map((f) => [f.id, f]));

  it("gives every food in every role a figure, in range, with a reference", () => {
    let n = 0;
    for (const d of built.dishes)
      for (const r of [...d.roles, ...Object.values(d.swaps ?? {}).flatMap((s) => s?.roles ?? []).filter((x) => x.slots)])
        for (const id of new Set((r.slots ?? []).flat())) {
          const g = r.portionG?.[id];
          const [lo, hi] = PLAUSIBLE_G[byId.get(id)!.group];
          expect(g, `${d.id} ${r.role} ${id}`).toBeGreaterThanOrEqual(lo);
          expect(g).toBeLessThanOrEqual(hi);
          expect(built.portions.refs[r.portionRef![id]!], `${d.id} ${r.role} ${id} ref`).toBeDefined();
          n++;
        }
    expect(n).toBeGreaterThan(600);
  });

  it("uses FNDDS recipes first and reports coverage by source", () => {
    const c = built.coverage.requiredFigures;
    const total = c.fndds + c.racc + c.estimate;
    expect(c.fndds / total).toBeGreaterThan(0.2);
    expect(c.estimate / total).toBeLessThan(0.15);
    expect(built.coverage.dishesWithFndds).toBeGreaterThanOrEqual(30);
  });

  it("keeps per-figure provenance in Kirby's style", () => {
    for (const [id, r] of Object.entries(built.portions.refs)) {
      expect(r.label.length, id).toBeGreaterThan(8);
      const want = { fndds: ["usda.fdc.fndds", "derived"], racc: [/^(fda|usda\.fsis)\.racc$/, "verified"], estimate: ["kirby.portion-estimate", "estimate"] }[r.source];
      expect(r.provenance.sourceId).toMatch(want[0] as string | RegExp);
      expect(r.provenance.status).toBe(want[1]);
      expect(r.provenance.rawChecksum).toMatch(/^sha256:[0-9a-f]{64}$/);
    }
  });

  it("gives realistic figures for familiar foods", () => {
    const own = built.portions.foods;
    expect(own["milk-lowfat"]?.g ?? own["milk-2pct"]?.g ?? 245).toBeCloseTo(245, -1);
    const chili = built.dishes.find((d) => d.id === "am-chili")!;
    const beef = chili.roles.find((r) => r.slots.flat().includes("ground-beef-90"));
    if (beef) expect(beef.portionG!["ground-beef-90"]).toBeGreaterThan(25);
  });
});

describe.runIf(hasFoods)("the build fails on bad portion data", () => {
  const yaml = parseYaml(readFileSync("data/portions.yaml", "utf8")) as { foods: Record<string, unknown>; refs: Record<string, { g: number }>; dishes: Record<string, unknown> };
  const run = (mut: (y: typeof yaml) => void) => {
    const y = structuredClone(yaml);
    mut(y);
    const tmp = `${tmpdir()}/kirby-portions-${process.pid}`;
    // loadPortions reads data/portions.yaml under a root; point a root at the real raw snapshots and a mutated yaml.
    return () => {
      rmSync(tmp, { recursive: true, force: true });
      mkdirSync(`${tmp}/data`, { recursive: true });
      symlinkSync(`${process.cwd()}/data/raw`, `${tmp}/data/raw`);
      writeFileSync(`${tmp}/data/portions.yaml`, stringify(y));
      try {
        loadPortions(tmp, dishes(), foods, "2026-12-03T00:00:00Z");
      } finally {
        rmSync(tmp, { recursive: true, force: true });
      }
    };
  };
  it("a food in a required role with no portion", () => {
    expect(run((y) => delete y.foods["chicken-breast"])).toThrow(/no portion for food "chicken-breast"/);
  });
  it("a figure outside the group's plausible range", () => {
    expect(run((y) => { y.refs["racc-nuts"]!.g = 400; })).toThrow(/outside the plausible/);
  });
  it("unknown ids", () => {
    expect(run((y) => { y.foods["no-such-food"] = { portion: "racc-nuts" }; })).toThrow(/unknown food id/);
    expect(run((y) => { y.dishes["no-such-dish"] = { roles: {} }; })).toThrow(/unknown dish id/);
  });
});
