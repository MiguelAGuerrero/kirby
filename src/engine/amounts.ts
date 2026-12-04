/**
 * Large amounts (SPEC §5.18). The cheapest way to meet a target can be a lot of one kind of food: a 200 g protein
 * week on a budget can mean about 6 cups of cooked beans a day. Kirby doesn't silently prevent it (it may be the only
 * way within the budget) and doesn't silently accept it: it says so and lets the person choose. This finds food-pattern
 * groups (beans, meat, nuts...) whose daily total is well above what people usually eat (NHANES 2017-2018, the
 * group's 90th percentile per 2,000 kcal), and turns "use ordinary amounts" into a cap the solve respects.
 */
import type { Food, ReferenceFile, TemplateGroupId } from "../data/schema";
import type { Profile } from "./types";

/** A group is large when its daily total is at least this many times the usual high (the survey's 90th percentile). */
export const LARGE_GROUP_FACTOR = 2;

type UsualGroups = NonNullable<ReferenceFile["usualGroups"]>;

/** How each group is named and measured (USDA food-pattern equivalents: cup-eq, oz-eq; oils in grams). */
export const GROUP_NOUN: Partial<Record<TemplateGroupId, { name: string; unit: "cups" | "oz" | "g" | "eggs" }>> = {
  legumes: { name: "beans, lentils and peas", unit: "cups" },
  meat_poultry: { name: "meat and poultry", unit: "oz" },
  seafood: { name: "fish and seafood", unit: "oz" },
  eggs: { name: "eggs", unit: "eggs" },
  dairy: { name: "milk, yogurt and cheese", unit: "cups" },
  nuts_seeds: { name: "nuts, seeds and nut butters", unit: "oz" },
  soy: { name: "tofu and tempeh", unit: "oz" },
  grain_whole: { name: "whole grains", unit: "oz" },
  grain_refined: { name: "refined grains", unit: "oz" },
  fruit: { name: "fruit", unit: "cups" },
  veg_dark_green: { name: "dark green vegetables", unit: "cups" },
  veg_red_orange: { name: "red and orange vegetables", unit: "cups" },
  veg_starchy: { name: "starchy vegetables", unit: "cups" },
  veg_other: { name: "other vegetables", unit: "cups" },
  oils: { name: "oil", unit: "g" },
};

/**
 * The usual high for a group, in equivalents per 2,000 kcal. For vegetarian and vegan people, beans and soy stand in
 * for meat, so their high adds the meat and poultry high (1 cup of beans = 4 oz-eq; 1 oz tofu ≈ 1 oz-eq, USDA).
 */
export function groupHighPer2000(group: TemplateGroupId, usual: UsualGroups, pattern: Profile["eatingPattern"]): number | null {
  const g = usual[group];
  if (!g) return null;
  const meat = pattern === "vegetarian" || pattern === "vegan" ? usual.meat_poultry?.g90 ?? 0 : 0;
  return g.g90 + (group === "legumes" ? meat / 4 : group === "soy" ? meat : 0);
}

export interface LargeGroup {
  group: TemplateGroupId;
  /** Equivalents a day in the plan, and the usual high for this basket's energy. */
  amount: number;
  high: number;
  /** amount ÷ high. */
  factor: number;
  /** The plan's foods in the group, most first. */
  foods: Array<{ food: Food; gramsPerDay: number }>;
}

/**
 * Groups at LARGE_GROUP_FACTOR or more times their usual high, unless the person already chose ("Keep it" or a cap).
 * Red and processed meat is a subset of meat and poultry and isn't judged on its own here.
 */
export function largeGroups(items: ReadonlyArray<{ foodId: string; gramsPerDay: number }>, foods: ReadonlyMap<string, Food>, usual: UsualGroups | undefined, kcal: number, profile: Profile): LargeGroup[] {
  if (!usual) return [];
  const chosen = new Set<string>([...(profile.largeAmountsOk ?? []), ...Object.keys(profile.amountCaps ?? {})]);
  const out: LargeGroup[] = [];
  for (const group of Object.keys(GROUP_NOUN) as TemplateGroupId[]) {
    if (chosen.has(group)) continue;
    const per2000 = groupHighPer2000(group, usual, profile.eatingPattern);
    if (!per2000) continue;
    const members = items.flatMap((i) => { const f = foods.get(i.foodId); return f && (f.equiv[group] ?? 0) > 0 && i.gramsPerDay > 0 ? [{ food: f, gramsPerDay: i.gramsPerDay }] : []; });
    const amount = members.reduce((s, m) => s + ((m.food.equiv[group] ?? 0) * m.gramsPerDay) / 100, 0);
    const high = (per2000 * kcal) / 2000;
    if (amount >= LARGE_GROUP_FACTOR * high) out.push({ group, amount, high, factor: amount / high, foods: members.sort((a, b) => b.gramsPerDay * (b.food.equiv[group] ?? 0) - a.gramsPerDay * (a.food.equiv[group] ?? 0)) });
  }
  return out.sort((a, b) => b.factor - a.factor);
}

/** "Use ordinary amounts": the cap to store on the profile, in equivalents per 2,000 kcal (scaled to the basket at solve time). */
export function ordinaryCap(group: TemplateGroupId, usual: UsualGroups, pattern: Profile["eatingPattern"]): number | null {
  const h = groupHighPer2000(group, usual, pattern);
  return h === null ? null : Math.round(h * 100) / 100;
}
