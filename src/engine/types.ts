import type { Allergen, EatingPattern, FoodGroup, NutrientId, TemplateGroupId } from "../data/schema";

export type SupplementKind = "b12" | "vit_d" | "prenatal" | "calcium" | "fish_oil" | "multivitamin" | "iron";
export type Priority = "protein" | "micros" | "variety" | "budget";
export type MacroPresetId = "higher_carb" | "balanced" | "lower_carb" | "low_carb";
export type ProteinLevel = "standard" | "active" | "high" | "very_high";
export type Period = "weekly" | "biweekly" | "monthly";

export interface Profile {
  ageYears: number;
  sex: "female" | "male";
  heightCm: number;
  weightKg: number;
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
  proteinLevel: ProteinLevel;
  macro: { presetId: MacroPresetId; carbShareOfRemainder: number };
  eatingPattern: EatingPattern;
  allergens: Allergen[];
  excludeFoodIds: string[];
  excludeGroups: FoodGroup[];
  likedFoods: Array<{ foodId: string; locked: boolean }>;
  bannedFoodIds: string[];
  budget: { amount: number; period: Period };
  priorities: Priority[];
  conservativeMode: boolean;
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
  coveredBySupplement?: boolean;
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
  totals: { cost: number; checkoutCost: number; kcal: number; proteinG: number; carbG: number; fatG: number; satFatG: number };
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
