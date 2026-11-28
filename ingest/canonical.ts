/**
 * Canonical record schemas for kinds that are not already defined in src/data/schema.ts.
 * (pattern-table → PatternTableRowZ and dri → DriRowZ come straight from the app schema.)
 */
import { z } from "zod";
import { NUTRIENTS, NutrientIdZ } from "../src/data/schema";

export const PortionZ = z.object({ amount: z.number().positive(), label: z.string(), gramWeight: z.number().positive() });
export type Portion = z.infer<typeof PortionZ>;

/** kind "nutrients": one reference profile per FDC food, per 100 g edible portion. */
export const NutrientProfileZ = z.object({
  fdcId: z.number().int(),
  description: z.string(),
  dataType: z.string(),
  per100g: z
    .record(NutrientIdZ, z.number().nonnegative())
    .refine((r) => NUTRIENTS.every((n) => typeof r[n] === "number"), "every NUTRIENTS key must be present"),
  /** Nutrients absent from the source record (filled with 0 in per100g). added_sugar_g is curated, never listed. */
  missing: z.array(NutrientIdZ),
  /** FDC food_portion rows (household measures → grams). */
  portions: z.array(PortionZ),
});
export type NutrientProfile = z.infer<typeof NutrientProfileZ>;

/** Extra pattern-table information that has no slot in PatternTableRowZ (see schema change request in ingest/README.md). */
export const PatternOtherUsesZ = z.object({
  patternId: z.enum(["us_style", "mediterranean_style", "vegetarian"]),
  kcalLevel: z.number().int(),
  kcalPerDay: z.number().nonnegative(),
  pctOfKcal: z.number().nonnegative(),
});
export type PatternOtherUses = z.infer<typeof PatternOtherUsesZ>;
