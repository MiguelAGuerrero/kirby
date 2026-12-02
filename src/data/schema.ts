/**
 * Canonical data contracts for everything in public/data/*.json.
 * The ingest pipeline (ingest/, scripts/) must emit exactly these shapes; the app validates them at load.
 * See docs/SPEC.md §3.4 and §4.
 */
import { z } from "zod";

/** Nutrients Kirby tracks. Values are per 100 g edible portion. FDC nutrient numbers in comments. */
export const NUTRIENTS = [
  "energy_kcal", // 208
  "protein_g", // 203
  "fat_g", // 204
  "satfat_g", // 606
  "carb_g", // 205
  "fiber_g", // 291
  "added_sugar_g", // curated (not in SR Legacy)
  "calcium_mg", // 301
  "iron_mg", // 303
  "magnesium_mg", // 304
  "phosphorus_mg", // 305
  "potassium_mg", // 306
  "sodium_mg", // 307
  "zinc_mg", // 309
  "copper_mg", // 312
  "manganese_mg", // 315
  "selenium_ug", // 317
  "vit_a_ug", // 320 (RAE)
  "retinol_ug", // 319 (preformed vitamin A; its UL is the vitamin A UL)
  "vit_c_mg", // 401
  "thiamin_mg", // 404
  "riboflavin_mg", // 405
  "niacin_mg", // 406
  "vit_b6_mg", // 415
  "folate_ug", // 435 (DFE)
  "folic_acid_ug", // 431 (synthetic, from fortified foods; its UL is the folate UL)
  "vit_b12_ug", // 418
  "vit_d_ug", // 328
  "vit_e_mg", // 323
  "vit_k_ug", // 430
  "choline_mg", // 421
  "epa_dha_mg", // 629 + 621 (g → mg)
  "iodine_ug", // not in SR Legacy: USDA/FDA/ODS Iodine Database when available, else 0 (not counted)
] as const;
export type NutrientId = (typeof NUTRIENTS)[number];
export const NutrientIdZ = z.enum(NUTRIENTS);

export const FOOD_GROUPS = ["protein", "dairy", "grain", "vegetable", "fruit", "legume", "nut-seed", "fat-oil", "other"] as const;
export type FoodGroup = (typeof FOOD_GROUPS)[number];

export const ALLERGENS = ["milk", "egg", "fish", "shellfish", "tree_nut", "peanut", "wheat", "soy", "sesame"] as const;
export type Allergen = (typeof ALLERGENS)[number];

export const EATING_PATTERNS = ["omnivore", "pescatarian", "vegetarian", "vegan"] as const;
export type EatingPattern = (typeof EATING_PATTERNS)[number];

export const TEMPLATE_GROUPS = [
  "veg_dark_green", "veg_red_orange", "veg_starchy", "veg_other", "legumes",
  "fruit", "grain_whole", "grain_refined", "dairy",
  "meat_poultry", "red_processed_meat", "eggs", "seafood", "nuts_seeds", "soy", "oils",
] as const;
export type TemplateGroupId = (typeof TEMPLATE_GROUPS)[number];

export const ProvenanceZ = z.object({
  sourceId: z.string(),
  edition: z.string(),
  locator: z.string(),
  retrievedAt: z.string(),
  rawChecksum: z.string(),
  status: z.enum(["verified", "recalled", "derived", "estimate"]),
});
export type Provenance = z.infer<typeof ProvenanceZ>;

/** Every NUTRIENTS key is required (the pipeline fills absent values with 0). */
const nutrientRecord = z.object(Object.fromEntries(NUTRIENTS.map((k) => [k, z.number().nonnegative()])) as Record<NutrientId, z.ZodNumber>);

export const PurchaseUnitZ = z.object({
  label: z.string(),
  grams: z.number().positive(),
  kind: z.enum(["weight", "item", "package", "volume"]),
});

export const PriceQuoteZ = z.object({
  amount: z.number().positive(),
  unitLabel: z.string(), // must match a purchaseUnits[].label
  source: z.string(), // "estimate" | "ers" | "ams" | "bls" | user store label
  observedDate: z.string(),
  /** Data year of the underlying price when it was brought to `observedDate` dollars with a CPI index (ERS: "2023"). */
  adjustedFrom: z.string().optional(),
  region: z.string().optional(),
});

/** Where a food fits in a week of eating (data/food-kitchen.yaml). Most typical first. */
export const MEAL_ROLES = ["breakfast", "breakfast-add", "starch", "main", "veg", "snack", "pantry"] as const;
export type MealRole = (typeof MEAL_ROLES)[number];
export const PACKS = ["canned", "frozen", "dry"] as const;
export type Pack = (typeof PACKS)[number];
export const KitchenZ = z.object({
  /** Short, scannable list name with only the cues that change what you pick off the shelf. */
  label: z.string().min(2),
  /** Packaging tag shown after the label; fresh foods have none. */
  pack: z.enum(PACKS).optional(),
  roles: z.array(z.enum(MEAL_ROLES)).min(1),
  /** Grams as bought for one meal's worth in its role; defaults to caps.minServingG. */
  portionG: z.number().positive().optional(),
});
export type Kitchen = z.infer<typeof KitchenZ>;

export const FoodZ = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  /** Extra package sizes with their shelf prices (data/pack-sizes.yaml, SPEC §5.15): estimates scaled from the
   *  default price. bulk = warehouse size, offered only with Shopping → "Buy in bulk". */
  sizes: z.array(z.object({ label: z.string(), grams: z.number().positive(), kind: z.enum(["package", "volume"]), price: z.number().positive(), bulk: z.boolean().optional() })).optional(),
  /** List label, pack tag and meal roles. Optional so fixtures without it still load; the built data always has it. */
  kitchen: KitchenZ.optional(),
  group: z.enum(FOOD_GROUPS),
  fdcId: z.number().int(),
  per100g: nutrientRecord, // every NUTRIENTS key present (0 when absent in source)
  bands: z.partialRecord(NutrientIdZ, z.object({ p10: z.number(), p50: z.number(), p90: z.number(), n: z.number(), estimated: z.boolean().optional() })).optional(),
  equiv: z.partialRecord(z.enum(TEMPLATE_GROUPS), z.number().nonnegative()), // cup-eq or oz-eq per 100 g edible
  purchaseUnits: z.array(PurchaseUnitZ).min(1),
  refusePct: z.number().min(0).max(100),
  caps: z.object({
    minServingG: z.number().positive(),
    maxGPerDay: z.number().positive(),
    maxGPerWeek: z.number().positive().optional(),
    maxGPerServing: z.number().positive().optional(),
  }),
  perishability: z.object({
    /** Days the food keeps where it's normally stored after purchase (the planning value: FoodKeeper's minimum). */
    shelfDays: z.number().positive(),
    /** Where it's stored after purchase. Defaults to "fridge" when shelfDays < 30, otherwise "pantry". */
    storage: z.enum(["pantry", "fridge", "freezer"]).optional(),
    /** Whether freezing a portion at home keeps it usable (FoodKeeper has a freezer range and doesn't say "Not Recommended"). */
    freezable: z.boolean().optional(),
    /** Freezer keep time in days, when freezable. */
    freezerDays: z.number().positive().optional(),
    frozenAltId: z.string().optional(),
    cannedAltId: z.string().optional(),
  }),
  tags: z.object({
    allergens: z.array(z.enum(ALLERGENS)),
    crossContactCommon: z.array(z.enum(ALLERGENS)).optional(),
    patternOk: z.array(z.enum(EATING_PATTERNS)).min(1),
    plantKey: z.string().optional(),
    pregnancyCaution: z.boolean().optional(),
    fortified: z.array(NutrientIdZ).optional(),
    fishMercury: z.enum(["best", "good", "avoid"]).optional(), // FDA/EPA category
    redMeat: z.boolean().optional(),
    processedMeat: z.boolean().optional(),
    liver: z.boolean().optional(),
  }),
  defaultPrice: PriceQuoteZ,
  /** Protein quality note for the prices screen. */
  proteinQuality: z.enum(["complete", "plant"]).optional(),
  provenance: z.array(ProvenanceZ).min(1),
});
export type Food = z.infer<typeof FoodZ>;

export const FoodsFileZ = z.object({
  version: z.number().int(),
  generatedAt: z.string(),
  foods: z.array(FoodZ).min(1),
});
export type FoodsFile = z.infer<typeof FoodsFileZ>;

/** DRI rows. One row per (nutrient, group). Groups cover children 4–18 (household members), adults 19+ and pregnancy/lactation. */
export const DRI_GROUPS = [
  "c4_8", "m9_13", "f9_13", "m14_18", "f14_18",
  "m19_30", "m31_50", "m51_70", "m71p",
  "f19_30", "f31_50", "f51_70", "f71p",
  "preg19_30", "preg31_50", "lact19_30", "lact31_50",
] as const;
export type DriGroup = (typeof DRI_GROUPS)[number];

export const DriRowZ = z.object({
  nutrient: NutrientIdZ,
  group: z.enum(DRI_GROUPS),
  min: z.number().nonnegative().optional(), // RDA or AI
  basis: z.enum(["RDA", "AI", "CDRR", "guideline"]),
  ul: z.number().positive().optional(), // tolerable upper intake level (food + supplements unless noted)
  ulNote: z.string().optional(), // e.g. "supplements and fortified foods only" → not applied to food totals
  citationIds: z.array(z.string()).min(1),
  provenance: ProvenanceZ,
});
export type DriRow = z.infer<typeof DriRowZ>;

export const PatternTableRowZ = z.object({
  patternId: z.enum(["us_style", "mediterranean_style", "vegetarian"]),
  kcalLevel: z.number().int(),
  group: z.enum(TEMPLATE_GROUPS),
  amount: z.number().nonnegative(),
  unit: z.enum(["cup_eq", "oz_eq", "g"]),
  period: z.enum(["day", "week"]),
  provenance: ProvenanceZ,
});
export type PatternTableRow = z.infer<typeof PatternTableRowZ>;

export const CitationZ = z.object({
  id: z.string(),
  title: z.string(),
  org: z.string().optional(),
  authors: z.string().optional(),
  year: z.number().int(),
  edition: z.string().optional(),
  url: z.string().url().optional(),
  doi: z.string().optional(),
  type: z.enum(["gov-guideline", "dri", "position-stand", "meta-analysis", "rct", "observational", "fact-sheet", "method", "dataset"]),
  evidence: z.enum(["strong", "moderate", "emerging", "insufficient"]).optional(),
  claimType: z.enum(["dri", "dietary-guidance", "structure-function", "authorized-health-claim", "qualified-health-claim", "safety", "method"]),
  verified: z.boolean(),
  claim: z.string(),
  caveat: z.string().optional(),
});
export type Citation = z.infer<typeof CitationZ>;

export const ReferenceFileZ = z.object({
  version: z.number().int(),
  generatedAt: z.string(),
  dri: z.array(DriRowZ),
  patterns: z.array(PatternTableRowZ),
  citations: z.array(CitationZ),
});
export type ReferenceFile = z.infer<typeof ReferenceFileZ>;
