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

export const FoodZ = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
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
  /** Share of a nutrient absorbed relative to the reference food (milk for calcium). The optimizer and coverage count
   *  amount × factor toward a minimum; upper limits use the full amount (SPEC §5.15). Absent means 1. */
  absorb: z.partialRecord(NutrientIdZ, z.number().positive().max(1.5)).optional(),
  /** Inorganic arsenic, µg per g as bought, counted against the weekly arsenic budget (SPEC §5.15). */
  iAsUgPerG: z.number().nonnegative().optional(),
  /**
   * What US adults usually eat (SPEC §5.17; data/canonical/usual.json from NHANES 2017-2018 + FNDDS, data/survey-map.yaml).
   * reach: share of adults eating it on at least one of two days. g50/g90: edible grams a day per 2,000 kcal among those
   * eating it ("serving": too few survey eaters, so one and two of the food's minimum servings, as the dish layer counts
   * a serving). meals: share eaten at each meal, when the survey has enough eaters.
   */
  usual: z
    .object({
      reach: z.number().min(0).max(1),
      g50: z.number().positive(),
      g90: z.number().positive(),
      amounts: z.enum(["survey", "serving"]),
      meals: z.object({ breakfast: z.number(), lunch: z.number(), dinner: z.number(), snack: z.number() }).optional(),
    })
    .optional(),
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
  /**
   * Usual amounts per food-pattern group (SPEC §5.18), NHANES 2017-2018: median and 90th percentile of the group's
   * USDA equivalents (cup-eq, oz-eq; oils in grams) per 2,000 kcal on a day, among adults eating any of it.
   */
  usualGroups: z.partialRecord(z.enum(TEMPLATE_GROUPS), z.object({ g50: z.number().nonnegative(), g90: z.number().nonnegative(), n: z.number().int(), reachDay: z.number() })).optional(),
});
export type ReferenceFile = z.infer<typeof ReferenceFileZ>;

// ---------------------------------------------------------------- dishes, cuisines and pantry kits (SPEC §5.14)

/**
 * Cuisine families, in chip order (geographic, roughly west to east). Asked as a culinary preference, never
 * nationality. "Anything" is not an id: it is `profile.cuisines = []`. See docs/research/cuisine-preferences.md §3.
 */
export const CUISINE_IDS = [
  "american-classics", "southern-soul", "mexican-tex-mex", "caribbean-latin", "italian",
  "mediterranean-middle-eastern", "west-african-ethiopian", "south-asian", "chinese",
  "japanese-korean", "southeast-asian",
] as const;
export type CuisineId = (typeof CUISINE_IDS)[number];
export const CuisineIdZ = z.enum(CUISINE_IDS);

const slugZ = z.string().regex(/^[a-z0-9-]+$/);

/** Volume units for pantry uses. 1 tbsp = 3 tsp, 1 cup = 48 tsp. */
export const PANTRY_UNITS = ["tsp", "tbsp", "cup"] as const;
export type PantryUnit = (typeof PANTRY_UNITS)[number];

export const PantryItemZ = z.object({
  id: slugZ,
  name: z.string(),
  /** The same item under another name for a pattern (e.g. vegetable bouillon for vegetarians). */
  nameByPattern: z.partialRecord(z.enum(EATING_PATTERNS), z.string()).optional(),
  packageLabel: z.string(),
  /** One-time cost of a package. Never part of the weekly cost or the budget. */
  price: z.object({
    lo: z.number().positive(),
    hi: z.number().positive(),
    source: z.enum(["estimate", "bls", "observed"]),
    observedDate: z.string().optional(),
    note: z.string().optional(),
  }),
  /** Tier for a typical use (1 tsp spice, 1 Tbsp sauce): high ≥ 300 mg, moderate 100–300 mg, low < 100 mg (ignored). */
  sodium: z.enum(["high", "moderate", "low"]),
  sodiumNote: z.string().optional(),
  /** Approximate sodium per stated use. Present for every high and moderate item (a tier floor when no figure exists). */
  sodiumMgPerUse: z
    .object({
      mg: z.number().nonnegative(),
      amount: z.number().positive(),
      unit: z.enum(PANTRY_UNITS),
      /** fdc-recalled: SR Legacy values as remembered (unverified); label-typical: typical label range; tier-floor: the tier's lower bound. */
      basis: z.enum(["fdc-recalled", "label-typical", "tier-floor"]),
      approximate: z.literal(true),
      provenance: ProvenanceZ,
    })
    .optional(),
  /** Grams of added sugar per use, when known. Items flagged `addedSugar` without it are listed, not counted. */
  addedSugarGPerUse: z.object({ g: z.number().nonnegative(), amount: z.number().positive(), unit: z.enum(PANTRY_UNITS), provenance: ProvenanceZ }).optional(),
  addedSugar: z.boolean().optional(),
  allergens: z.array(z.enum(ALLERGENS)),
  /** "Check the label": some brands contain these. Shown as a label check, never silently dropped. */
  mayContain: z.array(z.enum(ALLERGENS)).optional(),
  patternOk: z.array(z.enum(EATING_PATTERNS)).min(1),
  /** The item offered instead for a pattern it doesn't fit (fish sauce → soy sauce). No entry = dropped. */
  alternatives: z.partialRecord(z.enum(EATING_PATTERNS), slugZ).optional(),
  /** Hard to find in a regular supermarket. */
  specialty: z.boolean().optional(),
  note: z.string().optional(),
});
export type PantryItem = z.infer<typeof PantryItemZ>;

export const CuisineZ = z.object({
  id: CuisineIdZ,
  label: z.string(),
  hint: z.string(),
  order: z.number().int().positive(),
  kit: z.array(slugZ).min(1),
  /** Offered but unticked by default. */
  optionalKit: z.array(slugZ),
});
export type Cuisine = z.infer<typeof CuisineZ>;

/**
 * Real-world portions (SPEC §5.14, data/portions.yaml): grams per serving of each food in a role, as purchased on the
 * food's nutrient basis, with the reference behind each figure. Never shown per dish: they set role minimums, the
 * food's "real-world portion" and the whole-portion shaping of amounts. Optional so hand-made dish lists still parse.
 */
const rolePortionFields = {
  /** Grams per serving by food id, for every food in the role's slots. */
  portionG: z.record(slugZ, z.number().positive()).optional(),
  /** The `DishesFile.portions.refs` id behind each figure, by food id. */
  portionRef: z.record(slugZ, z.string()).optional(),
};

export const PORTION_SOURCES = ["fndds", "racc", "estimate"] as const;
export type PortionSource = (typeof PORTION_SOURCES)[number];
export const PortionRefZ = z.object({
  source: z.enum(PORTION_SOURCES),
  /** Short human label: "USDA FNDDS: Chili with meat and beans, 1 cup (255 g)", "FDA RACC: …", "Estimate: …". */
  label: z.string(),
  provenance: ProvenanceZ,
});
export type PortionRef = z.infer<typeof PortionRefZ>;
export const PortionsZ = z.object({
  refs: z.record(z.string(), PortionRefZ),
  /** Each food's own reference serving (RACC or estimate), for foods no dish names and as the last fallback. */
  foods: z.record(slugZ, z.object({ g: z.number().positive(), ref: z.string() })),
});
export type Portions = z.infer<typeof PortionsZ>;

/**
 * One ingredient role. `slots` is an AND of ORs: the role is filled when every slot has at least one of its foods in
 * the basket (e.g. `onions + @bell-pepper` = [["onions"], ["bell-pepper-red", "bell-pepper-green"]]). This merges the
 * research doc's `anyOf` / `allOf`, since an all-of member can itself be an any-of group.
 */
export const DishRoleZ = z.object({
  role: z.string(),
  slots: z.array(z.array(slugZ).min(1)).min(1),
  optional: z.boolean().optional(),
  /** Foods that only stand in for the real ingredient (§8.3): when they alone fill the role the name reads "-style". */
  standIn: z.array(slugZ).optional(),
  /** Minimum grams per week for a food to count as filling this role. Default: 2 × the role's portion for that food. */
  minGPerWeek: z.number().positive().optional(),
  ...rolePortionFields,
});
export type DishRole = z.infer<typeof DishRoleZ>;

export const DishPantryUseZ = z.object({
  id: slugZ,
  optional: z.boolean().optional(),
  /** Amount per serving. Default: half the item's typical use (1 Tbsp of soy sauce per 2 servings). */
  perServing: z.object({ amount: z.number().positive(), unit: z.enum(PANTRY_UNITS) }).optional(),
});
export type DishPantryUse = z.infer<typeof DishPantryUseZ>;

export const DishSwapRoleZ = z
  .object({
    role: z.string(),
    slots: z.array(z.array(slugZ).min(1)).min(1).optional(),
    optional: z.boolean().optional(),
    /** Removes the role instead of replacing it. */
    drop: z.literal(true).optional(),
    ...rolePortionFields,
  })
  .refine((r) => (r.drop === true) !== (r.slots !== undefined), { message: "a swap role either drops (drop: true) or gives slots" });
export type DishSwapRole = z.infer<typeof DishSwapRoleZ>;

export const DishSwapZ = z.object({
  /** Roles replaced (same name) or added (new name); `drop: true` removes the role. */
  roles: z.array(DishSwapRoleZ).optional(),
  addPantry: z.array(slugZ).optional(),
  removePantry: z.array(slugZ).optional(),
});
export type DishSwap = z.infer<typeof DishSwapZ>;

export const DishZ = z.object({
  id: slugZ,
  name: z.string(),
  /** Display name when a stand-in fills a role, or always when `alwaysStyle` (default `${name}-style`). */
  styleName: z.string().optional(),
  alwaysStyle: z.boolean().optional(),
  cuisine: CuisineIdZ,
  /** Subtags so a chip can be split later (e.g. japanese / korean) without changing dish ids. */
  origin: z.array(slugZ).optional(),
  roles: z.array(DishRoleZ).min(2).max(5),
  pantry: z.array(DishPantryUseZ),
  /** Patterns the dish suits as data says (expanded: a vegan dish lists all four). The engine re-derives eligibility from foods. */
  patterns: z.array(z.enum(EATING_PATTERNS)).min(1),
  /** Per pattern; a stricter pattern's swap is also tried by less strict patterns and for allergies. */
  swaps: z.partialRecord(z.enum(EATING_PATTERNS), DishSwapZ).optional(),
  /** Sides and snacks never count as complete dishes. */
  kind: z.enum(["dish", "side", "snack"]),
  note: z.string().optional(),
});
export type Dish = z.infer<typeof DishZ>;

export const DishesFileZ = z.object({
  version: z.number().int(),
  generatedAt: z.string(),
  /** "Anything": no lean, and the Basics kit. */
  anything: z.object({ label: z.string(), hint: z.string(), kit: z.array(slugZ).min(1) }),
  cuisines: z.array(CuisineZ),
  dishes: z.array(DishZ),
  pantry: z.array(PantryItemZ),
  /** Real-world portion references and per-food fallbacks (data/portions.yaml). Absent: role minimums fall back to minServingG. */
  portions: PortionsZ.optional(),
});
export type DishesFile = z.infer<typeof DishesFileZ>;
