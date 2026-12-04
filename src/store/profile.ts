/**
 * Profile validation and migration (frontend audit P1). Saved and imported profiles are merged onto
 * defaults field by field; anything invalid falls back to the default instead of breaking the app.
 */
import { z } from "zod";
import { ALLERGENS, CUISINE_IDS, EATING_PATTERNS, FOOD_GROUPS, NUTRIENTS, TEMPLATE_GROUPS, type CuisineId } from "../data/schema";
import { defaultProfile } from "../engine/targets";
import type { Profile } from "../engine/types";
import { FEATURES } from "../features";

/** v2 adds household members, shopping settings and the saved variation (SPEC §5.9–5.11). */
export const STATE_VERSION = 2;

const num = (lo: number, hi: number) => z.number().finite().min(lo).max(hi);

const MemberZ = z.object({
  id: z.string().max(40),
  label: z.string().max(40),
  ageYears: num(4, 120),
  sex: z.enum(["female", "male"]),
  heightCm: num(80, 250),
  weightKg: num(12, 350),
  activity: z.enum(["sedentary", "light", "moderate", "very", "extra"]),
  lifeStage: z.enum(["none", "pregnant", "breastfeeding"]),
  trimester: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  couldBecomePregnant: z.boolean().optional(),
  managesCondition: z.boolean().optional(),
  goal: z.enum(["lose", "maintain", "gain"]),
  proteinLevel: z.enum(["standard", "active", "high", "very_high"]),
  supplements: z.array(z.enum(["b12", "vit_d", "prenatal", "calcium", "fish_oil", "multivitamin", "iron"])),
  kcalOutsideBasket: num(0, 5000).optional(),
});

/** Members that are invalid are dropped one by one, never the whole household. */
const MembersZ = z.array(z.unknown()).transform((xs) => xs.slice(0, 11).flatMap((x) => {
  const m = MemberZ.safeParse(x);
  return m.success ? [m.data] : [];
}));

const PrefZ = z.enum(["prefer", "avoid"]);
const FormRowZ = z.object({ fresh: PrefZ.optional(), frozen: PrefZ.optional(), canned: PrefZ.optional(), dried: PrefZ.optional() });
/** Fresh / frozen / canned / dried preferences per food type (SPEC §5.12). */
const FormPrefsZ = z.object({ vegetables: FormRowZ.optional(), fruit: FormRowZ.optional(), beans: FormRowZ.optional(), fish_meat: FormRowZ.optional() });

/** Unknown or repeated ids are dropped one by one; "anything" (the research doc's spelling) means none picked. */
const CuisinesZ = z.union([
  z.literal("anything").transform((): CuisineId[] => []),
  z.array(z.unknown()).max(50).transform((xs) => [...new Set(xs.filter((x): x is CuisineId => (CUISINE_IDS as readonly unknown[]).includes(x)))]),
]);
/** Dish and pantry ids: kebab-case, deduplicated; anything else is dropped. */
const IdListZ = z.array(z.unknown()).max(1000).transform((xs) => [...new Set(xs.filter((x): x is string => typeof x === "string" && x.length <= 80 && /^[a-z0-9-]+$/.test(x)))]);

const ProfileFieldsZ = z.object({
  ageYears: num(18, 120),
  sex: z.enum(["female", "male"]),
  heightCm: num(90, 250),
  weightKg: num(25, 350),
  units: z.enum(["us", "metric"]),
  activity: z.enum(["sedentary", "light", "moderate", "very", "extra"]),
  trainingHoursPerWeek: num(0, 60).optional(),
  lifeStage: z.enum(["none", "pregnant", "breastfeeding"]),
  trimester: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  couldBecomePregnant: z.boolean().optional(),
  managesCondition: z.boolean(),
  goal: z.enum(["lose", "maintain", "gain"]),
  training: z.enum(["none", "endurance", "strength", "mixed"]),
  overrides: z
    .object({
      kcal: num(800, 8000).optional(),
      proteinGPerKg: num(0.4, 4).optional(),
      proteinGPerDay: num(20, 500).optional(),
      nutrients: z.record(z.string(), z.object({ min: z.number().nonnegative().optional(), max: z.number().nonnegative().optional() })).optional(),
    })
    .optional(),
  kcalOutsideBasket: num(0, 5000).optional(),
  supplements: z.array(z.enum(["b12", "vit_d", "prenatal", "calcium", "fish_oil", "multivitamin", "iron"])),
  proteinLevel: z.enum(["standard", "active", "high", "very_high"]),
  macro: z.object({ presetId: z.enum(["higher_carb", "balanced", "lower_carb", "low_carb"]), carbShareOfRemainder: num(0, 1) }),
  eatingPattern: z.enum(EATING_PATTERNS),
  allergens: z.array(z.enum(ALLERGENS)),
  excludeFoodIds: z.array(z.string().max(80)).max(500),
  excludeGroups: z.array(z.enum(FOOD_GROUPS)),
  likedFoods: z.array(z.object({ foodId: z.string().max(80), locked: z.boolean() })).max(500),
  bannedFoodIds: z.array(z.string().max(80)).max(500),
  budget: z.object({ amount: num(1, 100_000), period: z.enum(["weekly", "biweekly", "monthly"]) }),
  priorities: z.array(z.enum(["protein", "micros", "variety", "budget"])).length(4),
  conservativeMode: z.boolean(),
  // "usual" (v0.5 before the balanced default) is read and migrated to "balanced" below.
  budgetMode: z.enum(["balanced", "cheapest", "usual"]),
  plantsGoal: z.boolean(),
  eatingRhythm: z.enum(["same", "variety"]),
  amountCaps: z.partialRecord(z.enum(TEMPLATE_GROUPS), z.number().finite().positive().max(1000)),
  largeAmountsOk: z.array(z.enum(TEMPLATE_GROUPS)).max(TEMPLATE_GROUPS.length).transform((a) => [...new Set(a)]),
  members: MembersZ,
  shopping: z.object({ tripsPerWeek: z.union([z.literal(1), z.literal(2)]), freezer: z.boolean() }),
  formPrefs: FormPrefsZ,
  // Dish layer (SPEC §5.14). Older saves lack these and take the defaults: Anything, moderate, nothing hidden or owned.
  cuisines: CuisinesZ,
  cuisineLean: z.enum(["light", "moderate", "strong"]),
  hiddenDishIds: IdListZ,
  pantryOwned: IdListZ,
  supplementDoses: z.partialRecord(z.enum(["b12", "vit_d", "prenatal", "calcium", "fish_oil", "multivitamin", "iron"]), z.partialRecord(z.enum(NUTRIENTS), z.number().finite().min(0).max(100_000))),
});

/** Returns a valid profile, or null when the input isn't recognisably a profile. Invalid fields take defaults. */
export function sanitizeProfile(raw: unknown): Profile | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.ageYears !== "number" || typeof r.weightKg !== "number") return null;
  if (r.ageYears < 18) return null; // never revive an under-18 profile
  const base = defaultProfile();
  const out: Record<string, unknown> = { ...base };
  const shape = ProfileFieldsZ.shape as Record<string, z.ZodTypeAny>;
  for (const key of Object.keys(shape)) {
    if (!(key in r)) continue;
    const parsed = shape[key]!.safeParse(r[key]);
    if (parsed.success) out[key] = parsed.data;
  }
  const p = out as unknown as Profile;
  if (p.sex === "male") p.lifeStage = "none";
  if (p.lifeStage !== "none" && p.goal === "lose") p.goal = "maintain";
  // SPEC v0.5 consolidation. The priority ranking became one choice: a profile that ranked budget first meant
  // "cheapest week". Nutrition now always comes first, so the ranking itself resets to the fixed order.
  if (!("budgetMode" in r) && Array.isArray(r.priorities) && r.priorities[0] === "budget") p.budgetMode = "cheapest";
  // "More usual basket" (up to 1.6× the minimum) was replaced by "Balanced basket" (up to 1.25×).
  if ((p.budgetMode as string) === "usual") p.budgetMode = "balanced";
  p.priorities = base.priorities;
  // Range bands aren't shipped, so conservative mode had no effect; it's off and hidden.
  p.conservativeMode = false;
  // Plans are weekly only: a 2-week or monthly budget becomes its weekly equivalent.
  if (p.budget.period !== "weekly") {
    const weeks = p.budget.period === "biweekly" ? 2 : 4;
    p.budget = { amount: Math.max(10, Math.round((p.budget.amount / weeks) * 100) / 100), period: "weekly" };
  }
  // Life stages are for adult women; children never get a deficit (SPEC §5.10).
  p.members = (p.members ?? []).map((m) => {
    const adultWoman = m.ageYears >= 18 && m.sex === "female";
    const lifeStage = adultWoman ? m.lifeStage : "none";
    const goal = m.ageYears < 18 || (lifeStage !== "none" && m.goal === "lose") ? "maintain" : m.goal;
    const out = { ...m, lifeStage, goal, couldBecomePregnant: adultWoman && m.couldBecomePregnant === true };
    if (lifeStage !== "pregnant") delete out.trimester;
    return out;
  });
  if (!FEATURES.household) p.members = []; // households are hidden for now (src/features.ts)
  return p;
}
