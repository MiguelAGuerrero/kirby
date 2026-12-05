import type { Allergen, CuisineId, EatingPattern, FoodGroup, NutrientId, TemplateGroupId } from "../data/schema";

export type SupplementKind = "b12" | "vit_d" | "prenatal" | "calcium" | "fish_oil" | "multivitamin" | "iron";
export type Priority = "protein" | "micros" | "variety" | "budget";
export type BudgetMode = "balanced" | "cheapest";
export type MacroPresetId = "higher_carb" | "balanced" | "lower_carb" | "low_carb";
export type ProteinLevel = "standard" | "active" | "high" | "very_high";
export type Period = "weekly" | "biweekly" | "monthly";

export interface Profile {
  ageYears: number;
  sex: "female" | "male";
  heightCm: number;
  weightKg: number;
  /** Units the person chose on step 1; display only (the engine works in kg and cm). Missing means "us". */
  units?: "us" | "metric";
  activity: "sedentary" | "light" | "moderate" | "very" | "extra";
  trainingHoursPerWeek?: number;
  lifeStage: "none" | "pregnant" | "breastfeeding";
  trimester?: 1 | 2 | 3;
  couldBecomePregnant?: boolean;
  managesCondition: boolean;
  goal: "lose" | "maintain" | "gain";
  training: "none" | "endurance" | "strength" | "mixed";
  overrides?: {
    kcal?: number;
    proteinGPerKg?: number;
    proteinGPerDay?: number;
    nutrients?: Partial<Record<NutrientId, { min?: number; max?: number }>>;
  };
  kcalOutsideBasket?: number;
  supplements: SupplementKind[];
  /** Edited supplement doses per kind (SPEC §5.13); missing values use typical label amounts. */
  supplementDoses?: Partial<Record<SupplementKind, Partial<Record<NutrientId, number>>>>;
  proteinLevel: ProteinLevel;
  macro: { presetId: MacroPresetId; carbShareOfRemainder: number };
  eatingPattern: EatingPattern;
  allergens: Allergen[];
  excludeFoodIds: string[];
  excludeGroups: FoodGroup[];
  likedFoods: Array<{ foodId: string; locked: boolean }>;
  bannedFoodIds: string[];
  budget: { amount: number; period: Period };
  /** Fixed internally to protein → micronutrients → cost → variety; no longer user-ranked (SPEC v0.5). */
  priorities: Priority[];
  /** Range bands aren't shipped, so this has no effect and is not shown (SPEC §3.1). Always false. */
  conservativeMode: boolean;
  /** "balanced" (default): stages after cost may spend up to 25% above the minimum for a basket closer to the USDA
   *  pattern (more fruit, vegetables, varied protein). "cheapest": the strict
   *  cheapest week that meets the same targets. Nutrition always comes before cost either way (SPEC v0.5). */
  budgetMode?: BudgetMode;
  /** Opt-in 30-plants-a-week target (graded emerging). Off: the plant count is shown but not pursued. */
  plantsGoal?: boolean;
  /**
   * "Do you eat the same things every day, or like variety?" (SPEC §5.18). "same": calories and protein come from
   * foods eaten every day, with at most a few extras, and no minimum number of different foods. Absent = "variety".
   */
  eatingRhythm?: "same" | "variety";
  /**
   * Large amounts (SPEC §5.18). `amountCaps`: food-pattern groups the person wants kept at ordinary amounts, as
   * USDA equivalents per 2,000 kcal (scaled to the basket at solve time). `largeAmountsOk`: groups the person chose to
   * keep at a large amount ("Keep it"), so the note doesn't ask again.
   */
  amountCaps?: Partial<Record<TemplateGroupId, number>>;
  largeAmountsOk?: TemplateGroupId[];
  /** Other people this basket feeds (SPEC §5.10). The profile itself is the primary person. */
  members?: HouseholdMember[];
  /** Shopping trips and storage (SPEC §5.9). */
  shopping?: Shopping;
  /** Fresh / frozen / canned / dried preferences per food type (SPEC §5.12). Absent = neutral. */
  formPrefs?: FormPrefs;
  /**
   * Cuisines the person likes to cook and eat (SPEC §5.14), in any order; a culinary preference, never nationality.
   * Empty = "Anything" (the default): no lean, the Basics pantry kit, and the dish list runs over every cuisine.
   * Affects the solve (food and dish-completion lean), so it is part of the plan-cache key when non-empty.
   */
  cuisines: CuisineId[];
  /** How strongly the basket leans toward those cuisines' dishes (Adjust sheet). Default "moderate". Ignored for "Anything". */
  cuisineLean: "light" | "moderate" | "strong";
  /** Dishes the person hid ("Not for me"). Never shown, and never rewarded by the lean. Part of the plan-cache key when non-empty. */
  hiddenDishIds: string[];
  /**
   * Pantry kit items the person already has (the kit checklist ticks). Display only: they change the kit cost and the
   * dish order, never the solve (the pantry sodium reserve doesn't depend on ownership), so they are not in the plan-cache key.
   */
  pantryOwned: string[];
}

export type FoodForm = "fresh" | "frozen" | "canned" | "dried";
export type FormScope = "vegetables" | "fruit" | "beans" | "fish_meat";
export type FormPrefs = Partial<Record<FormScope, Partial<Record<FoodForm, "prefer" | "avoid">>>>;

export interface Shopping {
  tripsPerWeek: 1 | 2;
  freezer: boolean;
}

/** A household member. Children (4–17) use child DRIs and energy equations; life stages are for adults only. */
export interface HouseholdMember {
  id: string;
  label: string;
  ageYears: number;
  sex: "female" | "male";
  heightCm: number;
  weightKg: number;
  activity: Profile["activity"];
  lifeStage: Profile["lifeStage"];
  trimester?: 1 | 2 | 3;
  couldBecomePregnant?: boolean;
  managesCondition?: boolean;
  goal: Profile["goal"];
  proteinLevel: ProteinLevel;
  supplements: SupplementKind[];
  kcalOutsideBasket?: number;
}

export interface PersonSummary {
  id: string;
  label: string;
  child: boolean;
  /** Basket kcal for this person. */
  kcal: number;
  proteinG: number;
  pregnantLike: boolean;
  /** Pregnancy/breastfeeding minimums (iron, folate) for the even-split check in the report. */
  keyMins?: Partial<Record<NutrientId, number>>;
}

export interface HouseholdTargets {
  persons: PersonSummary[];
  /** Household basket kcal ÷ primary person's basket kcal; scales per-food caps. */
  scale: number;
  /** Seafood cap in g/day for the whole basket, from pregnant-like adults' and children's shares. */
  seafoodMaxGPerDay?: number;
  /** Cap for FDA/EPA "good choice" fish (e.g. albacore), from pregnant-like adults' and children's shares. */
  goodFishMaxGPerDay?: number;
  weightKg: number;
}

export interface UserPriceSource {
  id: string;
  foodId: string;
  storeLabel: string;
  amount: number;
  unitLabel: string;
  source: string;
  observedDate: string;
  available: boolean;
  temporary?: boolean;
  /** Last day (YYYY-MM-DD) a sale or temporary price counts; after it the price is ignored. */
  validUntil?: string;
  /** Purchased weight in grams when this is the real package from a scan, not one of the food's preset sizes. `unitLabel` then names it ("28 oz"). */
  grams?: number;
}

export type TargetBasis = "RDA" | "AI" | "UL" | "CDRR" | "AMDR" | "guideline" | "override";

export interface NutrientTarget {
  nutrient: NutrientId;
  /** Daily minimum (soft unless noted). */
  min?: number;
  /** Daily hard maximum (UL / CDRR / guideline cap). */
  max?: number;
  basis: TargetBasis;
  /** Counted toward "targets met". */
  counted: boolean;
  /** Which priority bucket a shortfall belongs to. */
  bucket: "protein" | "micros";
  /** The supplement dose alone reaches the minimum. */
  coveredBySupplement?: boolean;
  /** Daily amount from the user's supplements (SPEC §5.13): food must supply min − dose and stay under max − dose. */
  supplementDose?: number;
  /** The supplement alone is at or above the upper limit: no food limit is applied and the report flags it. */
  supplementOverUl?: boolean;
  ruleIds: string[];
}

export interface Targets {
  /** Total daily energy need. */
  kcalTotal: number;
  /** Energy the basket must supply (total − outside calories). */
  kcalBasket: number;
  proteinG: number;
  /** Macro bands as fraction of basket kcal. */
  carbPct: number;
  fatPct: number;
  /** Carbohydrate RDA floor as a fraction of basket kcal. */
  carbMinPct: number;
  satFatMaxPct: number;
  addedSugarMaxPct: number;
  nutrients: NutrientTarget[];
  plantsTarget: number;
  /** Notes explaining derived values (shown in "how we got this"). */
  notes: string[];
  scopeMode: boolean;
  weeks: 1 | 2 | 4;
  household?: HouseholdTargets;
  /** Iron minimum ramps with cooked meat, fish and poultry (SPEC §5.15): the iron target's min is the RDA, and the
   *  optimizer and coverage raise it toward maxFactor × RDA as the basket has less. Absent for plant-based patterns
   *  (already ×1.8), pregnancy, breastfeeding, children and households. */
  ironRamp?: { maxFactor: number; fullCreditCookedGPerDay: number };
  /** B12 per day that must come from fortified foods or a supplement (age 51+, SPEC §5.15). */
  b12FortifiedMin?: number;
}

export interface TemplateTargets {
  templateId: string;
  displayName: string;
  /** Daily amount per template group (cup-eq / oz-eq / g, matching food equiv units). */
  daily: Partial<Record<TemplateGroupId, number>>;
}

export interface BlueprintItem {
  foodId: string;
  gramsPerDay: number;
  gramsPeriod: number;
  displayQty: string;
  cost: number;
  checkoutCost: number;
  priceSource: "user" | "default";
  /** Days the food keeps after a trip, when it's short-lived (< 7 days) (SPEC §5.9). */
  useWithinDays?: number;
  /** Freezable short-lived food: suggest freezing part on day 1. */
  freezeTip?: boolean;
  /** Per-trip display quantities when shopping twice a week. */
  trips?: Array<{ trip: 1 | 2; displayQty: string }>;
  /** Weekly cost of package grams that can't be eaten before they spoil. */
  spoilageCost?: number;
  /** What to buy for the period (or per week for short-lived foods in longer periods), matching checkout. */
  buyQty?: string;
  /** Whole packages bought per trip, by size (trip-bound packaged foods). */
  packs?: Array<{ count: number; label: string }>;
  /** This item's share of the first trip's spend when shopping twice a week. */
  firstTripCost?: number;
  /** Set when the food's form is one the user would rather avoid (it stayed because it's worth it). */
  avoidedForm?: FoodForm;
  /**
   * Real-world portion (SPEC §5.14 "Portions"): grams per serving as purchased on the food's basis, rounded for display;
   * the week's amount in those servings (nearest half); the source; up to 3 dish names it was derived from, and the
   * reference behind it. Food-centred only: never a split between dishes, never a day or a meal.
   */
  portionG?: number;
  portionsPerWeek?: number;
  portionSource?: "fndds" | "racc" | "estimate";
  portionFrom?: string[];
  portionRef?: string;
}

export interface CoverageRow {
  nutrient: NutrientId;
  /** Amount counted toward the minimum: absorbed amount where foods carry an absorption factor (SPEC §5.15). */
  amount: number;
  /** Total amount in the food when it differs from the counted amount; upper limits are checked against it. */
  totalAmount?: number;
  target: NutrientTarget;
  status: "met" | "short" | "below_ai" | "over" | "covered_by_supplement";
  pct: number;
}

export interface Blueprint {
  status: "optimal" | "approximate" | "infeasible";
  /** True when no plan within the budget could meet energy needs; the report shows the overage. */
  overBudget: boolean;
  period: Period;
  weeks: 1 | 2 | 4;
  items: BlueprintItem[];
  totals: { cost: number; checkoutCost: number; kcal: number; proteinG: number; carbG: number; fatG: number; satFatG: number; spoilageCost: number; firstTripCost?: number; /** Pantry-kit sodium reserved inside the sodium limit (SPEC §5.14), only with cuisines picked; same as `pantrySodium.mgPerDay`. */ pantrySodiumMgPerDay?: number };
  tripsPerWeek: 1 | 2;
  /**
   * Which candidate pool the plan came from (SPEC §5.17): "familiar" (everyday and common foods, the picked cuisines'
   * foods, liked foods), "uncommon" (widened to less common foods), "all" (every allowed food). Absent for a fixed set.
   */
  pool?: "familiar" | "uncommon" | "all";
  /** Set when the plan is a "Change it up" variation. */
  variation?: { avoided: string[] };
  coverage: CoverageRow[];
  targetsMet: number;
  targetsCounted: number;
  plantsCount: number;
  plants: string[];
  budget: number;
  templateId?: string;
  templateDrift: Partial<Record<TemplateGroupId, { actual: number; target: number; ratio: number }>>;
  solveMs: number;
  stages: Array<{ name: string; objective: number; ms: number; status: string }>;
  /**
   * Pantry-kit sodium reserved inside the sodium limit before the solve (SPEC §5.14), only when cuisines are picked.
   * Foods were planned against the limit minus `mgPerDay`; the coverage row counts food only. For the Nutrients tab:
   * "≈ X mg/day from your pantry kit (estimated)".
   */
  /** Round-out goals and where the basket stands, per day (SPEC §5.15). Goals other than whole grains need a template. */
  roundOut?: Array<{ id: "wholeGrain" | "vegetables" | "fruit" | "nuts"; have: number; goal: number; short: number; unit: string }>;
  pantrySodium?: { mgPerDay: number; mgPerWeek: number; estimatedMgPerWeek: number; capped: boolean; dishIds: string[] };
}
