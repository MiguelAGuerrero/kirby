import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fdcSrLegacyAdapter, FDC_SNAPSHOT_FILES, NUTRIENT_MAP, TRACKED_NBRS } from "./fdc-sr-legacy";
import { runAdapter } from "../lib/run";

const fx = join(__dirname, "..", "__fixtures__", "fdc");
const files = FDC_SNAPSHOT_FILES.map((name) => ({ path: `fixture/${name}`, data: readFileSync(join(fx, name)) }));

describe("FDC SR Legacy adapter", () => {
  const out = runAdapter(fdcSrLegacyAdapter, files);
  const sardine = out.find((c) => c.record.fdcId === 175139)!;
  const spinach = out.find((c) => c.record.fdcId === 168462)!;

  it("maps nutrient numbers to Kirby nutrient ids per 100 g", () => {
    expect(sardine.record.per100g.energy_kcal).toBe(208);
    expect(sardine.record.per100g.protein_g).toBe(24.62);
    expect(sardine.record.per100g.sodium_mg).toBe(307);
    expect(sardine.record.per100g.vit_d_ug).toBe(4.8);
  });

  it("sums EPA (629) + DHA (621) grams into epa_dha_mg", () => {
    expect(sardine.record.per100g.epa_dha_mg).toBeCloseTo(982, 5);
  });

  it("maps retinol (319) to retinol_ug and folic acid (431) to folic_acid_ug, µg per 100 g", () => {
    expect(sardine.record.per100g.retinol_ug).toBe(32);
    expect(sardine.record.per100g.folic_acid_ug).toBe(0);
    expect(sardine.record.missing).not.toContain("retinol_ug");
    expect(sardine.record.missing).not.toContain("folic_acid_ug");
    expect(spinach.record.per100g.retinol_ug).toBe(0);
    // absent in the snapshot → 0 and listed as missing, like any other mapped nutrient
    expect(spinach.record.per100g.folic_acid_ug).toBe(0);
    expect(spinach.record.missing).toContain("folic_acid_ug");
  });

  it("iodine_ug is not in SR Legacy: always 0 and never reported missing", () => {
    expect(NUTRIENT_MAP.iodine_ug).toBeUndefined();
    expect(sardine.record.per100g.iodine_ug).toBe(0);
    expect(sardine.record.missing).not.toContain("iodine_ug");
    expect(TRACKED_NBRS.has("319") && TRACKED_NBRS.has("431")).toBe(true);
  });

  it("fills missing nutrients with 0 and records which were missing", () => {
    expect(spinach.record.per100g.epa_dha_mg).toBe(0);
    expect(spinach.record.missing).toContain("epa_dha_mg");
    expect(spinach.record.missing).toContain("vit_d_ug");
    expect(spinach.record.missing).not.toContain("protein_g");
    expect(spinach.provenance.locator).toMatch(/missing: .*vit_d_ug/);
    // added_sugar_g is curated, never "missing" from FDC
    expect(spinach.record.missing).not.toContain("added_sugar_g");
  });

  it("parses portions with unit names and gram weights", () => {
    expect(sardine.record.portions).toContainEqual({ amount: 1, label: "cup, drained", gramWeight: 149 });
    expect(sardine.record.portions).toContainEqual({ amount: 2, label: "sardines", gramWeight: 24 });
    // measure_unit_id 9999 ("undetermined") is dropped from the label; real units are kept
    expect(spinach.record.portions).toContainEqual({ amount: 1, label: "cup", gramWeight: 31 });
  });

  it("carries the SR NDB number (sr_legacy_food.csv) for mapping to other USDA tables", () => {
    expect(sardine.record.ndbNumber).toBe("15088");
    expect(spinach.record.ndbNumber).toBe("11457");
  });

  it("stamps provenance with source, edition, fdcId locator and checksum", () => {
    expect(sardine.provenance).toMatchObject({ sourceId: "usda.fdc.sr-legacy", edition: "2018-04", status: "verified" });
    expect(sardine.provenance.locator).toContain("fdcId 175139");
    expect(sardine.provenance.rawChecksum).toMatch(/^sha256:[0-9a-f]{64}$/);
  });
});
