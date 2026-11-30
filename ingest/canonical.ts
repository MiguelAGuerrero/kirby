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
  /** SR NDB number, 5 digits (SR Legacy sr_legacy_food.csv), for mapping to USDA tables keyed by NDB (iodine database). */
  ndbNumber: z.string().regex(/^\d{5}$/).optional(),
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

/**
 * kind "iodine": one food of the USDA, FDA and ODS-NIH Database for the Iodine Content of Common Foods (per 100 g).
 * Mapped to curated foods by data/iodine-map.yaml in the build step (SR Legacy has no iodine).
 */
export const IodineFoodZ = z.object({
  dbId: z.number().int(),
  description: z.string(),
  category: z.string(),
  /** SR Legacy NDB numbers the database lists for this food (5 digits, as printed, asterisk removed). */
  ndb: z.array(z.string().regex(/^\d{5}$/)),
  /** Foundation Foods ids printed in parentheses (6 digits). */
  foundation: z.array(z.string().regex(/^\d{6}$/)),
  /** "*" on the identifier: the product contains iodate dough conditioners (database footnote). */
  iodateDoughConditioner: z.boolean(),
  tdsNo: z.string(),
  n: z.number().int().nonnegative(),
  iodineUgPer100g: z.number().nonnegative(),
  sd: z.number().nonnegative().optional(),
  min: z.number().nonnegative().optional(),
  max: z.number().nonnegative().optional(),
  sources: z.string(),
  years: z.string(),
  /** Footnote texts that apply to the row (markers on the description, sources or category), as printed. */
  notes: z.array(z.string()),
});
export type IodineFood = z.infer<typeof IodineFoodZ>;

/**
 * kind "prices": one national average retail price for one product and form (USDA ERS Fruit and Vegetable Prices).
 * Mapped to curated foods by data/price-map.yaml in the build step.
 */
export const RetailPriceZ = z.object({
  /** "Black beans|Dried": the source's product name and form, joined by "|". Unique within an edition. */
  key: z.string(),
  item: z.string(),
  form: z.string(),
  /** USD per `unit`, as purchased. */
  price: z.number().positive(),
  unit: z.enum(["lb", "pint"]),
  /** As printed, e.g. "per pound", "per pint (16 fluid ounces ready to drink)". */
  unitPrinted: z.string(),
  yieldFactor: z.number().positive(),
  pricePerCupEq: z.number().positive(),
  /** Year of the scanner data the price averages. */
  dataYear: z.number().int(),
});
export type RetailPrice = z.infer<typeof RetailPriceZ>;

/**
 * kind "bls-prices": the latest US city average price of one BLS Average Price Data item (series APU0000<itemCode>).
 * Mapped to curated foods by data/price-map.yaml in the build step.
 */
export const BlsAveragePriceZ = z.object({
  itemCode: z.string(),
  seriesId: z.string(),
  /** As printed in ap.item, e.g. "Eggs, Grade A, Large, per doz.". */
  itemName: z.string(),
  /** The quantity priced, as printed after "per", e.g. "lb. (453.6 gm)", "doz.", "gal. (3.8 lit)". */
  per: z.string(),
  /** Grams of that quantity when it is a weight (a pound, or a printed "(… gm)"); absent for counts and volumes. */
  grams: z.number().positive().optional(),
  /** USD, latest month with a published value. */
  price: z.number().positive(),
  /** "YYYY-MM" of that month. */
  period: z.string().regex(/^\d{4}-\d{2}$/),
  /** True when that month is more than 6 months behind the newest month in the snapshot. */
  stale: z.boolean(),
  /** Up to 13 most recent published months, oldest first (the last one is `price`). */
  history: z.array(z.object({ period: z.string().regex(/^\d{4}-\d{2}$/), price: z.number().positive() })).min(1),
});
export type BlsAveragePrice = z.infer<typeof BlsAveragePriceZ>;

/** kind "cpi": one BLS CPI-U series (US city average, not seasonally adjusted), used to bring older prices to current dollars. */
export const CpiSeriesZ = z.object({
  seriesId: z.string(),
  itemCode: z.string(),
  itemName: z.string(),
  /** Latest month with a published index, "YYYY-MM", and its value. */
  period: z.string().regex(/^\d{4}-\d{2}$/),
  value: z.number().positive(),
  /** Every monthly index in the snapshot, by "YYYY-MM" (the base for indexing a dated estimate). */
  monthly: z.record(z.string().regex(/^\d{4}-\d{2}$/), z.number().positive()),
  /** Annual averages as printed (period M13), by year. */
  annual: z.record(z.string().regex(/^\d{4}$/), z.number().positive()),
});
export type CpiSeries = z.infer<typeof CpiSeriesZ>;

/**
 * kind "ams-retail": one product and pack of a USDA AMS weekly grocery feature (advertised price) report, national,
 * conventional: the store-weighted mean of the weekly averages in the snapshot. Mapped by data/price-map.yaml.
 */
export const AmsRetailPriceZ = z.object({
  /** "report|item|pack", e.g. "dairy|Yogurt, Greek|32 oz", "chicken|Thighs, Boneless/Skinless, Fresh|Regular". */
  key: z.string(),
  report: z.string(),
  item: z.string(),
  pack: z.string(),
  /** "lb": price per pound. "pack": price of the pack named in `pack`. */
  per: z.enum(["lb", "pack"]),
  grams: z.number().positive().optional(),
  /** USD, store-weighted mean over `weeks` weekly reports. */
  price: z.number().positive(),
  weeks: z.number().int().positive(),
  /** Sum of stores with ads over those weeks. */
  stores: z.number().int().positive(),
  /** "YYYY-MM" of the latest week, and that week's end date. */
  period: z.string().regex(/^\d{4}-\d{2}$/),
  latestWeek: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weekly: z.array(z.object({ week: z.string(), price: z.number().positive(), stores: z.number().int().positive() })).min(1),
});
export type AmsRetailPrice = z.infer<typeof AmsRetailPriceZ>;
