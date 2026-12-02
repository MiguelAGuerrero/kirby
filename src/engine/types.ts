import type { Allergen, EatingPattern, FoodGroup, NutrientId, TemplateGroupId } from "../data/schema";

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
  /** Other people this basket feeds (SPEC §5.10). The profile itself is the primary person. */
  members?: HouseholdMember[];
  /** Shopping trips and storage (SPEC §5.9). */
  shopping?: Shopping;
  /** Fresh / frozen / canned / dried preferences per food type (SPEC §5.12). Absent = neutral. */
  formPrefs?: FormPrefs;
  /** Meals this basket covers (src/engine/meals.ts). Absent = breakfast, lunch, dinner and snacks. */
  meals?: MealSlot[];
  /** Foods the person picked (SPEC §5.16). With `only`, the week is built from these alone, each one included, and
   *  Kirby suggests what to add; without it they're kept as picks for later. */
  picks?: { foodIds: string[]; only: boolean };
}

export type MealSlot = "breakfast" | "brunch" | "lunch" | "dinner" | "snacks";

export type FoodForm = "fresh" | "frozen" | "canned" | "dried";
export type FormScope = "vegetables" | "fruit" | "beans" | "fish_meat";
export type FormPrefs = Partial<Record<FormScope, Partial<Record<FoodForm, "prefer" | "avoid">>>>;

export interface Shopping {
  tripsPerWeek: 1 | 2;
  freezer: boolean;
  /** Offer warehouse and wholesale sizes (60 eggs, 20-lb rice) (SPEC §5.15). Absent = off. */
  bulk?: boolean;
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
  /** Whole packages bought per trip (trip-bound) or per week (foods that keep), by size. */
  packs?: Array<{ count: number; label: string }>;
  /** Value of what's left in the packages after this period, at the price paid: it keeps for later (SPEC §5.15). */
  carryover?: number;
  /** This item's share of the first trip's spend when shopping twice a week. */
  firstTripCost?: number;
  /** Set when the food's form is one the user would rather avoid (it stayed because it's worth it). */
  avoidedForm?: FoodForm;
}

export interface CoverageRow {
  nutrient: NutrientId;
  amount: number;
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
  totals: { cost: number; checkoutCost: number; kcal: number; proteinG: number; carbG: number; fatG: number; satFatG: number; spoilageCost: number; firstTripCost?: number; carryover?: number };
  tripsPerWeek: 1 | 2;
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
}
