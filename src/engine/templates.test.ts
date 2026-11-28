import { describe, expect, it } from "vitest";
import { templateFor } from "./templates";
import type { PatternTableRow } from "../data/schema";

const prov = { sourceId: "usda.dga", edition: "2020-2025", locator: "A3", retrievedAt: "x", rawChecksum: "x", status: "verified" as const };
const levels = [1000, 1200, 1400, 1600, 1800, 2000, 2200, 2400, 2600, 2800, 3000, 3200];
const rows: PatternTableRow[] = [];
for (const [i, k] of levels.entries()) {
  for (const pid of ["us_style", "mediterranean_style", "vegetarian"] as const) {
    rows.push({ patternId: pid, kcalLevel: k, group: "fruit", amount: 1 + i * 0.1, unit: "cup_eq", period: "day", provenance: prov });
    rows.push({ patternId: pid, kcalLevel: k, group: "grain_whole", amount: 3 + i * 0.25, unit: "oz_eq", period: "day", provenance: prov });
    rows.push({ patternId: pid, kcalLevel: k, group: "oils", amount: 15 + i * 2, unit: "g", period: "day", provenance: prov });
    rows.push({ patternId: pid, kcalLevel: k, group: "legumes", amount: 1 + i * 0.25, unit: "cup_eq", period: "week", provenance: prov });
    rows.push({ patternId: pid, kcalLevel: k, group: "dairy", amount: 3, unit: "cup_eq", period: "day", provenance: prov });
    if (pid !== "vegetarian") rows.push({ patternId: pid, kcalLevel: k, group: "meat_poultry", amount: 20 + i, unit: "oz_eq", period: "week", provenance: prov });
    rows.push({ patternId: pid, kcalLevel: k, group: "eggs", amount: 3, unit: "oz_eq", period: "week", provenance: prov });
    rows.push({ patternId: pid, kcalLevel: k, group: "seafood", amount: pid === "mediterranean_style" ? 15 : 8, unit: "oz_eq", period: "week", provenance: prov });
  }
}

describe("templateFor", () => {
  it("maps omnivores to the U.S.-style pattern and converts weekly amounts to daily", () => {
    const t = templateFor(rows, { eatingPattern: "omnivore", kcal: 2000, carbShare: 0.6 });
    expect(t.templateId).toBe("usda.us-style.omnivore");
    expect(t.daily.legumes).toBeCloseTo((1 + 5 * 0.25) / 7, 4);
    expect(t.daily.fruit).toBeCloseTo(1.5, 4);
  });
  it("interpolates between calorie levels", () => {
    const t = templateFor(rows, { eatingPattern: "omnivore", kcal: 2100, carbShare: 0.6 });
    expect(t.daily.fruit).toBeCloseTo(1.55, 4);
  });
  it("extrapolates above 3,200 kcal and flags it", () => {
    const t = templateFor(rows, { eatingPattern: "omnivore", kcal: 3600, carbShare: 0.6 });
    expect(t.daily.fruit).toBeGreaterThan(2.1);
    expect(t.extrapolated).toBe(true);
  });
  it("pescatarians use the Mediterranean-style pattern without meat or poultry", () => {
    const t = templateFor(rows, { eatingPattern: "pescatarian", kcal: 2000, carbShare: 0.6 });
    expect(t.daily.meat_poultry).toBeUndefined();
    expect(t.daily.seafood).toBeCloseTo(15 / 7, 4);
  });
  it("vegans drop eggs and keep dairy (met by fortified soy) on the vegetarian pattern", () => {
    const t = templateFor(rows, { eatingPattern: "vegan", kcal: 2000, carbShare: 0.6 });
    expect(t.daily.eggs).toBeUndefined();
    expect(t.daily.dairy).toBe(3);
    expect(t.templateId).toBe("usda.vegetarian.vegan");
  });
  it("rescales grain, fruit and oil targets with the macro split, within bounds", () => {
    const low = templateFor(rows, { eatingPattern: "omnivore", kcal: 2000, carbShare: 0.3 });
    const base = templateFor(rows, { eatingPattern: "omnivore", kcal: 2000, carbShare: 0.6 });
    expect(low.daily.grain_whole!).toBeLessThan(base.daily.grain_whole!);
    expect(low.daily.grain_whole!).toBeGreaterThanOrEqual(base.daily.grain_whole! * 0.6 - 1e-9);
    expect(low.daily.oils!).toBeGreaterThan(base.daily.oils!);
  });
});
