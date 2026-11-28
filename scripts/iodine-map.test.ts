import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NUTRIENTS, type NutrientId, type Provenance } from "../src/data/schema";
import type { Canonical } from "../ingest/types";
import type { IodineFood, NutrientProfile } from "../ingest/canonical";
import { runAdapter, readRawFiles } from "../ingest/lib/run";
import { iodineAdapter } from "../ingest/adapters/usda-iodine";
import { buildFood } from "./build-data";
import { parseCurated } from "./lib/curated";
import { checkIodineMap, iodineFor, parseIodineMap } from "./lib/iodine-map";

const prov = (status: Provenance["status"] = "verified"): Provenance => ({ sourceId: "usda.iodine", edition: "Release 4.0 (October 2024)", locator: "DB", retrievedAt: "2026-11-28", rawChecksum: "sha256:" + "2".repeat(64), status });
const io = (r: Partial<IodineFood> & Pick<IodineFood, "dbId" | "description" | "iodineUgPer100g">): Canonical<IodineFood> => ({
  record: { category: "c", ndb: [], foundation: [], iodateDoughConditioner: false, tdsNo: "", n: 1, sources: "FDA", years: "2020", notes: [], ...r },
  provenance: { ...prov(), locator: `DB_ID ${r.dbId}` },
});
const iodine = new Map([
  [353, io({ dbId: 353, description: "Egg, whole, raw, fresh", ndb: ["01123"], iodineUgPer100g: 49.2 })],
  [46, io({ dbId: 46, description: "Bread, white, enriched, pre-sliced", ndb: ["18069"], iodineUgPer100g: 1.8 })],
  [440, io({ dbId: 440, description: "Bread, white, with iodate dough conditioner", ndb: ["18069"], iodateDoughConditioner: true, iodineUgPer100g: 592 })],
  [498, io({ dbId: 498, description: "Fish, cod, Atlantic, wild, raw", foundation: ["100328"], iodineUgPer100g: 113.7 })],
]);
const per100g = (extra: Partial<Record<NutrientId, number>> = {}) => ({ ...(Object.fromEntries(NUTRIENTS.map((n) => [n, 0])) as Record<NutrientId, number>), ...extra });
const profile = (fdcId: number, ndbNumber?: string, extra = {}): Canonical<NutrientProfile> => ({
  record: { fdcId, description: "x", dataType: "sr_legacy_food", per100g: per100g(extra), missing: [], portions: [], ...(ndbNumber ? { ndbNumber } : {}) },
  provenance: { ...prov(), sourceId: "usda.fdc.sr-legacy", edition: "2018-04" },
});
const curated = parseCurated(`
foods:
  - { id: eggs, name: "Eggs", fdcId: 1, group: protein, units: [[dozen, 600, package]], refuse: 12, caps: [50, 200], shelf: 35,
      pat: veg, allergens: [egg], eq: { eggs: 50 }, eqNote: "n", price: [3, dozen] }
  - { id: white-bread-enriched, name: "White bread", fdcId: 2, group: grain, units: [[loaf, 567, package]], refuse: 0, caps: [25, 300], shelf: 7,
      pat: all, allergens: [wheat], eq: { grain_refined: 28 }, eqNote: "n", price: [3, loaf] }
  - { id: cod-frozen, name: "Cod", fdcId: 3, group: protein, units: [[lb, 453.6, weight]], refuse: 0, caps: [85, 300], shelf: 180,
      pat: pesc, allergens: [fish], eq: { seafood: 28.35 }, eqNote: "n", price: [8, lb] }
  - { id: lentils-dry, name: "Lentils", fdcId: 4, group: legume, units: [[bag, 453.6, package]], refuse: 0, caps: [40, 200], shelf: 365,
      pat: all, allergens: [], eq: { legumes: 77 }, eqNote: "n", price: [1.5, bag] }
`);
const nutrients = new Map([[1, profile(1, "01123")], [2, profile(2, "18069")], [3, profile(3, "15015")], [4, profile(4, "16069")]]);
const good = `foods:
  eggs: { dbId: 353, match: ndb }
  white-bread-enriched: { dbId: 46, match: ndb, note: "generic bread" }
  cod-frozen: { dbId: 498, match: description, note: "same species and state" }
  lentils-dry: { unmapped: "only cooked in the database" }
`;

describe("data/iodine-map.yaml rules", () => {
  it("accepts a complete, consistent map", () => {
    expect(checkIodineMap(curated, parseIodineMap(good), iodine, nutrients)).toEqual([]);
  });

  it("refuses missing foods, unknown foods and unknown DB_IDs", () => {
    const errs = checkIodineMap(curated, parseIodineMap(good.replace("  lentils-dry: { unmapped: \"only cooked in the database\" }\n", "  tofu: { unmapped: \"none\" }\n").replace("dbId: 498", "dbId: 9")), iodine, nutrients);
    expect(errs).toEqual(expect.arrayContaining([expect.stringMatching(/lentils-dry: missing/), expect.stringMatching(/tofu: not a curated food/), expect.stringMatching(/cod-frozen: unknown iodine database DB_ID 9/)]));
  });

  it("refuses an ndb claim the data doesn't back, and the iodate-conditioner bread under match: ndb", () => {
    const errs = checkIodineMap(curated, parseIodineMap(good.replace("eggs: { dbId: 353", "eggs: { dbId: 46").replace("dbId: 46, match: ndb, note", "dbId: 440, match: ndb, note")), iodine, nutrients);
    expect(errs).toEqual(expect.arrayContaining([expect.stringMatching(/eggs: match ndb, but DB_ID 46 .* lists 18069, not 01123/), expect.stringMatching(/white-bread-enriched: DB_ID 440 is the iodate-dough-conditioner variant/)]));
  });

  it("refuses match: description or unmapped when the database lists the food's NDB", () => {
    const errs = checkIodineMap(curated, parseIodineMap(good.replace("eggs: { dbId: 353, match: ndb }", 'eggs: { dbId: 353, match: description, note: "x y z" }').replace('white-bread-enriched: { dbId: 46, match: ndb, note: "generic bread" }', 'white-bread-enriched: { unmapped: "none" }')), iodine, nutrients);
    expect(errs).toEqual([expect.stringMatching(/eggs: match description, but DB_ID 353 lists its SR NDB 01123; use match: ndb/), expect.stringMatching(/white-bread-enriched: unmapped, but DB_ID 46 lists/)]);
  });

  it("a description match needs a note; a nutrients-source iodine value takes precedence", () => {
    expect(() => parseIodineMap(good.replace(', note: "same species and state"', ""))).toThrow(/iodine-map.yaml is invalid/);
    const withIodine = new Map(nutrients).set(1, profile(1, "01123", { iodine_ug: 30 }));
    expect(checkIodineMap(curated, parseIodineMap(good), iodine, withIodine)).toEqual([expect.stringMatching(/eggs: the nutrients source already has iodine_ug/)]);
  });

  it("ndb matches keep the database's verified status; description matches are estimates", () => {
    const map = parseIodineMap(good);
    const egg = iodineFor(curated[0]!, map.eggs!, iodine, "01123")!;
    expect(egg).toMatchObject({ value: 49.2, provenance: { sourceId: "usda.iodine", status: "verified" } });
    expect(egg.provenance.locator).toBe("iodine_ug: DB_ID 353; data/iodine-map.yaml eggs: match ndb (SR 01123)");
    const cod = iodineFor(curated[2]!, map["cod-frozen"]!, iodine)!;
    expect(cod).toMatchObject({ value: 113.7, provenance: { status: "estimate" } });
    expect(cod.provenance.locator).toContain("match description: same species and state");
    expect(iodineFor(curated[3]!, map["lentils-dry"]!, iodine)).toBeUndefined();
  });

  it("buildFood sets per100g.iodine_ug and adds the provenance; unmapped foods stay 0", () => {
    const map = parseIodineMap(good);
    const egg = buildFood(curated[0]!, nutrients.get(1)!, { iodine: iodineFor(curated[0]!, map.eggs!, iodine, "01123") });
    expect(egg.per100g.iodine_ug).toBe(49.2);
    expect(egg.provenance.map((p) => p.sourceId)).toContain("usda.iodine");
    const lentils = buildFood(curated[3]!, nutrients.get(4)!, { iodine: undefined });
    expect(lentils.per100g.iodine_ug).toBe(0);
    expect(lentils.provenance.map((p) => p.sourceId)).not.toContain("usda.iodine");
  });
});

describe("data/iodine-map.yaml (committed) against the snapshots", () => {
  const root = join(__dirname, "..");
  const cur = parseCurated(readFileSync(join(root, "data/foods.curated.yaml"), "utf8"));
  const map = parseIodineMap(readFileSync(join(root, "data/iodine-map.yaml"), "utf8"));
  const db = new Map(runAdapter(iodineAdapter, readRawFiles(root, iodineAdapter.rawFiles)).map((c) => [c.record.dbId, c]));

  it("covers every curated food with a mapping or a reason", () => {
    expect(Object.keys(map).sort()).toEqual(cur.map((c) => c.id).sort());
  });

  it("maps the main iodine sources (dairy, eggs, seafood, iodized salt) to database values", () => {
    const v = (id: string) => { const e = map[id]!; return "unmapped" in e ? undefined : db.get(e.dbId)!.record.iodineUgPer100g; };
    expect(v("milk-1pct")).toBe(36.1);
    expect(v("eggs")).toBe(49.2);
    expect(v("cod-frozen")).toBe(113.7);
    expect(v("salt-iodized")).toBe(5213.1);
    expect(v("white-bread-enriched")).toBe(1.8); // generic, not the iodate-conditioner variant
    expect(map["beef-liver"]).toHaveProperty("unmapped");
  });
});
