import { describe, expect, it } from "vitest";
import { FoodZ, NUTRIENTS, type Citation, type DriRow, type Provenance } from "../src/data/schema";
import type { Canonical } from "../ingest/types";
import type { NutrientProfile } from "../ingest/canonical";
import { buildFood, buildReference, strictCheck, round } from "./build-data";
import { parseCurated } from "./lib/curated";

const prov = (status: Provenance["status"], sourceId = "usda.fdc.sr-legacy"): Provenance => ({
  sourceId,
  edition: "2018-04",
  locator: "test",
  retrievedAt: "2026-11-27",
  rawChecksum: "sha256:" + "0".repeat(64),
  status,
});

const curated = parseCurated(`
foods:
  - { id: lentils-dry, name: "Lentils, dry", fdcId: 172420, group: legume,
      units: [["1-lb bag", 453.6, package]], refuse: 0, caps: [40, 200], shelf: 365,
      pat: all, allergens: [], plantKey: lentil, eq: { legumes: 77 }, eqStatus: estimate, eqNote: "yield 2.5",
      price: [1.69, "1-lb bag"], pq: plant }
  - { id: tuna-albacore-canned, name: "Tuna, canned albacore", fdcId: 175158, group: protein,
      units: [["5-oz can", 142, package]], refuse: 20, caps: [56, 113], capsExtra: { week: 113 }, shelf: 730,
      pat: pesc, allergens: [fish], fishMercury: good, eq: { seafood: 28.35 }, eqNote: "1 oz = 1 oz-eq", sugar: 0.5,
      price: [2.29, "5-oz can"], pq: complete }
`);

const per100g = Object.fromEntries(NUTRIENTS.map((n) => [n, 0])) as NutrientProfile["per100g"];
const profile = (fdcId: number, over: Partial<NutrientProfile["per100g"]>): Canonical<NutrientProfile> => ({
  record: { fdcId, description: `food ${fdcId}`, dataType: "sr_legacy_food", per100g: { ...per100g, ...over }, missing: ["vit_d_ug"], portions: [] },
  provenance: prov("verified"),
});

describe("buildFood", () => {
  const tuna = buildFood(curated[1]!, profile(175158, { protein_g: 23.6234, epa_dha_mg: 862.0001, selenium_ug: 65.7 }));

  it("produces a schema-valid Food with every nutrient present", () => {
    expect(FoodZ.safeParse(tuna).success).toBe(true);
    expect(Object.keys(tuna.per100g).sort()).toEqual([...NUTRIENTS].sort());
  });

  it("rounds nutrient values to 3 significant figures and adds curated added sugar", () => {
    expect(tuna.per100g.protein_g).toBe(23.6);
    expect(tuna.per100g.epa_dha_mg).toBe(862);
    expect(tuna.per100g.added_sugar_g).toBe(0.5);
    expect(round(0.0123456)).toBe(0.0123);
  });

  it("converts grams-per-equivalent into equivalents per 100 g", () => {
    expect(tuna.equiv.seafood).toBeCloseTo(3.527, 3);
    const lentils = buildFood(curated[0]!, profile(172420, { protein_g: 24.6 }));
    expect(lentils.equiv.legumes).toBeCloseTo(1.299, 3);
    expect(lentils.equiv).not.toHaveProperty("meat_poultry");
  });

  it("expands caps, tags, units and the default price", () => {
    expect(tuna.caps).toEqual({ minServingG: 56, maxGPerDay: 113, maxGPerWeek: 113 });
    expect(tuna.tags).toMatchObject({ allergens: ["fish"], patternOk: ["omnivore", "pescatarian"], fishMercury: "good" });
    expect(tuna.purchaseUnits).toEqual([{ label: "5-oz can", grams: 142, kind: "package" }]);
    expect(tuna.defaultPrice).toMatchObject({ amount: 2.29, unitLabel: "5-oz can", source: "estimate", observedDate: "2026-11", region: "US national" });
  });

  it("carries provenance for the FDC record, equivalents, curation and price", () => {
    const statuses = Object.fromEntries(tuna.provenance.map((p) => [p.sourceId, p.status]));
    expect(statuses).toMatchObject({ "usda.fdc.sr-legacy": "verified", "kirby.equivalents": "derived", "kirby.curation": "estimate", "kirby.price-estimate": "estimate" });
    const lentils = buildFood(curated[0]!, profile(172420, {}));
    expect(lentils.provenance.find((p) => p.sourceId === "kirby.equivalents")!.status).toBe("estimate");
  });

  it("refuses a nutrient profile for the wrong fdcId", () => {
    expect(() => buildFood(curated[0]!, profile(1, {}))).toThrow(/fdcId/);
  });
});

describe("strict mode", () => {
  const cite = (id: string, verified: boolean): Citation => ({ id, title: id, year: 2020, type: "dri", claimType: "dri", verified, claim: "x" });
  const dri = (status: Provenance["status"], citationIds: string[]): Canonical<DriRow> => {
    const p = prov(status, "nasem.dri");
    return { record: { nutrient: "zinc_mg", group: "m19_30", basis: "RDA", min: 11, citationIds, provenance: p }, provenance: p };
  };
  const food = buildFood(curated[0]!, profile(172420, {}));
  const sourceCitations = { "usda.fdc.sr-legacy": "fdc", "nasem.dri": "dri", "kirby.equivalents": null, "kirby.curation": null, "kirby.price-estimate": null };

  it("passes when everything is verified/derived/estimate and cited sources are verified", () => {
    const ref = buildReference([dri("verified", ["dri"])], [], [cite("dri", true), cite("fdc", true)]);
    expect(strictCheck([food], ref, sourceCitations).errors).toEqual([]);
  });

  it("fails on recalled provenance and on unverified referenced citations", () => {
    const ref = buildReference([dri("recalled", ["dri", "other"])], [], [cite("dri", true), cite("other", false), cite("fdc", true)]);
    const { errors } = strictCheck([food], ref, sourceCitations);
    expect(errors.some((e) => /recalled/.test(e))).toBe(true);
    expect(errors.some((e) => /unverified citation "other"/.test(e))).toBe(true);
  });

  it("fails when a referenced citation id does not exist", () => {
    const ref = buildReference([dri("verified", ["missing"])], [], [cite("fdc", true), cite("dri", true)]);
    expect(() => strictCheck([food], ref, sourceCitations)).toThrow(/unknown citation "missing"/);
  });
});
