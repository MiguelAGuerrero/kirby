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

/**
 * kind "storage": one FSIS FoodKeeper product's storage times, per location, in days.
 * kind "range" carries minDays/maxDays; the other kinds are FoodKeeper metrics with no day count.
 */
export const StorageRangeZ = z.object({
  kind: z.enum(["range", "not-recommended", "use-by", "when-ripe", "indefinite"]),
  minDays: z.number().positive().optional(),
  maxDays: z.number().positive().optional(),
  /** FoodKeeper field the range came from, e.g. "DOP_Refrigerate". */
  field: z.string(),
  /** "purchase" for DOP_ fields (from date of purchase); "unspecified" for the plain fields. */
  basis: z.enum(["purchase", "unspecified"]),
  /** As printed in the source, e.g. "1-2 Days", "Package use-by date". */
  printed: z.string(),
});
export type StorageRange = z.infer<typeof StorageRangeZ>;
export const STORAGE_LOCATIONS = ["pantry", "fridge", "freezer"] as const;
export type StorageLocation = (typeof STORAGE_LOCATIONS)[number];

export const StorageLifeZ = z.object({
  productId: z.number().int(),
  name: z.string(),
  subtitle: z.string().optional(),
  /** "Category / Subcategory" as named in the source. */
  category: z.string(),
  keywords: z.array(z.string()),
  pantry: StorageRangeZ.optional(),
  fridge: StorageRangeZ.optional(),
  freezer: StorageRangeZ.optional(),
  /** Interpretation notes (alternate fields not used, missing bounds). */
  notes: z.array(z.string()),
});
export type StorageLife = z.infer<typeof StorageLifeZ>;
