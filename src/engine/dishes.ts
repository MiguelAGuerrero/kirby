/**
 * Dishes, cuisines and pantry kits (SPEC §5.14; docs/research/cuisine-preferences.md §5–8). Pure functions, no UI,
 * no solver. Data comes from public/data/dishes.v1.json (`AppData.dishes`).
 *
 * - A dish is a name plus ingredient roles. Kirby never shows recipe text and never assigns days: these functions
 *   answer "which dishes can these groceries make", never "what to eat on Monday".
 * - Eligibility re-derives from foods: a role is fillable when one of its foods is allowed for this profile (eating
 *   pattern, allergens, exclusions, bans, pregnancy and freezer filters — `allowedFoods`), after pattern swaps.
 * - Seasonings and sauces are a one-time pantry kit: never optimized, never in the weekly cost. Their sodium is
 *   estimated and reserved inside the sodium limit (`pantrySodiumReserve`).
 */
import { CUISINE_IDS, EATING_PATTERNS, type CuisineId, type Dish, type DishPantryUse, type DishRole, type DishSwap, type DishesFile, type EatingPattern, type Food, type PantryItem, type PantryUnit } from "../data/schema";
import { allowedFoods } from "./optimize";
import type { Profile } from "./types";

export type CuisineLean = "light" | "moderate" | "strong";
export const CUISINE_LEANS: readonly CuisineLean[] = ["light", "moderate", "strong"];
export const DEFAULT_CUISINE_LEAN: CuisineLean = "moderate";

/** The report shows at most this many dishes (§8.2). */
export const MAX_DISHES_SHOWN = 6;
/** Each dish shown counts as 2 servings for one person per week (§5.3). */
export const DEFAULT_SERVINGS_PER_WEEK = 2;
/** The pantry reservation never takes more than this share of the weekly sodium (or added-sugar) limit (§5.3). */
export const PANTRY_RESERVE_MAX_SHARE = 0.5;
/** CDRR for adults (NASEM 2019); the caller should pass the profile's real target max when it has one. */
export const DEFAULT_SODIUM_MAX_MG_PER_DAY = 2300;

/** Least to most strict. A dish that suits a pattern suits every less strict one. */
const STRICTNESS: readonly EatingPattern[] = EATING_PATTERNS;
const strictness = (p: EatingPattern) => STRICTNESS.indexOf(p);
const TSP: Record<PantryUnit, number> = { tsp: 1, tbsp: 3, cup: 48 };
const cuisineOrder = (c: CuisineId) => CUISINE_IDS.indexOf(c);

// ---------------------------------------------------------------- types

export interface ResolvedRole {
  role: string;
  /** AND of ORs, restricted to foods this profile allows. Every slot has at least one food. */
  slots: string[][];
  optional: boolean;
  standIn: string[];
  minGPerWeek?: number;
  /** Grams per serving by food id (data/portions.yaml); absent in hand-made dish lists. */
  portionG?: Record<string, number>;
  portionRef?: Record<string, string>;
}

export interface ResolvedPantryUse {
  /** The pantry id to buy: the dish's own, or its pattern alternative. */
  id: string;
  /** The dish's original id when an alternative replaced it (fish-sauce → soy-sauce). */
  from?: string;
  optional: boolean;
  perServing?: DishPantryUse["perServing"];
}

export interface EligibleDish {
  dish: Dish;
  roles: ResolvedRole[];
  pantry: ResolvedPantryUse[];
  /** Pantry ids left out: no alternative fits the pattern, or the item has one of the user's allergens. */
  pantryDropped: Array<{ id: string; reason: "pattern" | "allergen" }>;
  /** The swap used (keyed by eating pattern), or null for the default roles. */
  swap: EatingPattern | null;
  /** The dish's cuisine is one the user picked. Always false for "anything". */
  selected: boolean;
  /** Position in the data file, for stable ordering. */
  index: number;
}

export interface RoleFill {
  role: string;
  optional: boolean;
  /** Foods in the basket at or above the role minimum, across all slots. */
  filledBy: string[];
  filled: boolean;
  /** Slots with no food at the minimum (indexes into the resolved role's slots). */
  missingSlots: number[];
}

export interface MatchedDish {
  id: string;
  name: string;
  /** "-style" or the dish's styleName when a stand-in fills a role (§8.3). */
  displayName: string;
  styled: boolean;
  cuisine: CuisineId;
  kind: Dish["kind"];
  selected: boolean;
  roles: RoleFill[];
  optionalFilled: number;
  pantry: Array<ResolvedPantryUse & { owned: boolean }>;
  /** Required pantry items not owned. */
  pantryUnowned: number;
  eligible: EligibleDish;
}

export interface FillOption {
  foodId: string;
  /** Dollars per week for the role minimum of this food. */
  costPerWeek: number;
  /** Near-miss dishes (this one included) this food would complete. */
  unlocks: number;
}

export interface NearMiss extends MatchedDish {
  missingRole: string;
  /** The cheapest food that fills the missing role. */
  fillWith: FillOption;
  /** Every allowed food that fills it, cheapest first. */
  options: FillOption[];
}

export interface DishMatches {
  /** Complete dishes, sorted per §8.2. Sides and snacks are never here. The report shows the first MAX_DISHES_SHOWN. */
  complete: MatchedDish[];
  /** Complete sides and snacks (raita, miso soup, edamame), same order. */
  sides: MatchedDish[];
  /** Dishes with exactly one required role unfilled, where one more food would complete them. */
  nearMisses: NearMiss[];
}

export interface PlanItemGrams {
  foodId: string;
  /** Edible grams per day (BlueprintItem.gramsPerDay). */
  gramsPerDay: number;
}

export interface DishContext {
  profile: Profile;
  foods: Food[];
  /** Pantry items, for pattern alternatives and allergen drops. Without them pantry ids pass through unchanged. */
  pantry?: PantryItem[];
  /** Price per gram by food id (priceTable output fits). Missing foods use the food's default price. */
  prices?: ReadonlyMap<string, { perGram: number }>;
  /** Servings per dish per week for role minimums (default 2). */
  servingsPerWeek?: number;
  /** Owned pantry ids for sorting. Default: `profile.pantryOwned`. */
  pantryOwned?: readonly string[];
}

// ---------------------------------------------------------------- eligibility

const profileCuisines = (p: Profile): CuisineId[] => p.cuisines ?? [];

function applySwap(roles: DishRole[], swap: DishSwap | undefined): DishRole[] {
  if (!swap?.roles) return roles;
  let out = [...roles];
  for (const s of swap.roles) {
    const i = out.findIndex((r) => r.role === s.role);
    if (s.drop) {
      if (i >= 0) out = out.filter((_, j) => j !== i);
      continue;
    }
    const prev = i >= 0 ? out[i] : undefined;
    const next: DishRole = { role: s.role, slots: s.slots!, ...(s.optional ? { optional: true } : {}), ...(prev?.standIn ? { standIn: prev.standIn } : {}), ...(prev?.minGPerWeek ? { minGPerWeek: prev.minGPerWeek } : {}), ...(s.portionG ? { portionG: s.portionG } : {}), ...(s.portionRef ? { portionRef: s.portionRef } : {}) };
    if (i >= 0) out[i] = next;
    else out.push(next);
  }
  return out;
}

function resolveRoles(roles: DishRole[], allowed: ReadonlySet<string>): ResolvedRole[] | null {
  const out: ResolvedRole[] = [];
  for (const r of roles) {
    const slots = r.slots.map((s) => s.filter((id) => allowed.has(id)));
    if (slots.some((s) => s.length === 0)) {
      if (r.optional) continue; // an optional role nobody can fill is simply left out
      return null;
    }
    out.push({ role: r.role, slots, optional: r.optional === true, standIn: r.standIn ?? [], ...(r.minGPerWeek ? { minGPerWeek: r.minGPerWeek } : {}), ...(r.portionG ? { portionG: r.portionG } : {}), ...(r.portionRef ? { portionRef: r.portionRef } : {}) });
  }
  return out.some((r) => !r.optional) ? out : null;
}

/** Swaps tried for this pattern: first the one that applies by pattern (the closest at or below it), then stricter ones as fallbacks. */
function swapOrder(dish: Dish, pattern: EatingPattern): Array<EatingPattern | null> {
  const keys = (Object.keys(dish.swaps ?? {}) as EatingPattern[]).sort((a, b) => strictness(a) - strictness(b));
  const applies = [...keys].reverse().find((k) => strictness(k) <= strictness(pattern)) ?? null;
  const fallbacks = keys.filter((k) => k !== applies && strictness(k) > strictness(pattern));
  return [applies, ...(applies ? [null] : []), ...fallbacks].filter((k, i, a) => a.indexOf(k) === i);
}

function resolvePantry(dish: Dish, swap: DishSwap | undefined, profile: Profile, pantryById: ReadonlyMap<string, PantryItem> | null): Pick<EligibleDish, "pantry" | "pantryDropped"> {
  const removed = new Set(swap?.removePantry ?? []);
  const uses: DishPantryUse[] = [...dish.pantry.filter((u) => !removed.has(u.id)), ...(swap?.addPantry ?? []).filter((id) => !dish.pantry.some((u) => u.id === id)).map((id) => ({ id }))];
  const pantry: ResolvedPantryUse[] = [];
  const pantryDropped: EligibleDish["pantryDropped"] = [];
  for (const u of uses) {
    const r = resolvePantryId(u.id, profile, pantryById);
    if ("dropped" in r) {
      pantryDropped.push({ id: u.id, reason: r.dropped });
      continue;
    }
    const existing = pantry.find((x) => x.id === r.id);
    if (existing) {
      if (!u.optional) existing.optional = false;
      continue;
    }
    pantry.push({ id: r.id, ...(r.id !== u.id ? { from: u.id } : {}), optional: u.optional === true, ...(u.perServing ? { perServing: u.perServing } : {}) });
  }
  return { pantry, pantryDropped };
}

/** The pantry id this profile would buy for `id`: itself, its pattern alternative, or dropped. */
export function resolvePantryId(id: string, profile: Pick<Profile, "eatingPattern" | "allergens">, pantryById: ReadonlyMap<string, PantryItem> | null): { id: string } | { dropped: "pattern" | "allergen" } {
  if (!pantryById) return { id };
  const item = pantryById.get(id);
  if (!item) return { id };
  let chosen: PantryItem | undefined = item;
  if (!item.patternOk.includes(profile.eatingPattern)) {
    const alt = item.alternatives?.[profile.eatingPattern];
    chosen = alt ? pantryById.get(alt) : undefined;
    if (!chosen || !chosen.patternOk.includes(profile.eatingPattern)) return { dropped: "pattern" };
  }
  if (chosen.allergens.some((a) => profile.allergens.includes(a))) return { dropped: "allergen" };
  return { id: chosen.id };
}

function resolveDish(dish: Dish, index: number, profile: Profile, allowed: ReadonlySet<string>, pantryById: ReadonlyMap<string, PantryItem> | null, selected: ReadonlySet<CuisineId>): EligibleDish | null {
  for (const key of swapOrder(dish, profile.eatingPattern)) {
    const swap = key ? dish.swaps?.[key] : undefined;
    const roles = resolveRoles(applySwap(dish.roles, swap), allowed);
    if (!roles) continue;
    return { dish, roles, ...resolvePantry(dish, swap, profile, pantryById), swap: key, selected: selected.has(dish.cuisine), index };
  }
  return null;
}

/**
 * Dishes this profile can make: every required role fillable with allowed foods (eating pattern with swaps,
 * allergens, exclusions, bans, pregnancy and freezer filters), not hidden, and in a selected cuisine — or every
 * cuisine for "anything" (`cuisines: []`) or with `allCuisines`. Sides and snacks are included (check `dish.kind`).
 * `pantry` enables pattern alternatives and allergen drops for seasonings.
 */
export function eligibleDishes(dishes: readonly Dish[], profile: Profile, foods: Food[], opts: { pantry?: readonly PantryItem[]; allCuisines?: boolean } = {}): EligibleDish[] {
  const allowed = new Set(allowedFoods(profile, foods).map((f) => f.id));
  const hidden = new Set(profile.hiddenDishIds ?? []);
  const selected = new Set(profileCuisines(profile));
  const pantryById = opts.pantry ? new Map(opts.pantry.map((p) => [p.id, p])) : null;
  const out: EligibleDish[] = [];
  dishes.forEach((d, i) => {
    if (hidden.has(d.id)) return;
    if (!opts.allCuisines && selected.size && !selected.has(d.cuisine)) return;
    const r = resolveDish(d, i, profile, allowed, pantryById, selected);
    if (r) out.push(r);
  });
  return out;
}

// ---------------------------------------------------------------- names

/**
 * Display name (§8.3): when every food filling a role is one of that role's stand-ins (or the dish is `alwaysStyle`),
 * the name becomes the dish's `styleName`, default "<name>-style". `filledBy` per role; without it, a role counts as a
 * stand-in when all of its allowed foods are stand-ins.
 */
export function dishDisplayName(e: Pick<EligibleDish, "dish" | "roles">, filledBy?: ReadonlyMap<string, readonly string[]>): { name: string; styled: boolean } {
  const styled = e.dish.alwaysStyle === true || e.roles.some((r) => {
    if (!r.standIn.length) return false;
    const foods = filledBy ? filledBy.get(r.role) ?? [] : r.slots.flat();
    return foods.length > 0 && foods.every((f) => r.standIn.includes(f));
  });
  return { name: styled ? e.dish.styleName ?? `${e.dish.name}-style` : e.dish.name, styled };
}

// ---------------------------------------------------------------- matching

function defaultPerGram(f: Food): number {
  const unit = f.purchaseUnits.find((u) => u.label === f.defaultPrice.unitLabel) ?? f.purchaseUnits[0]!;
  return f.defaultPrice.amount / unit.grams / (1 - f.refusePct / 100);
}

/** A food fills a role at 2 servings a week of that role's real-world portion (data/portions.yaml), else of minServingG. */
function roleMinG(r: ResolvedRole, id: string, food: Food | undefined, servings: number): number {
  return r.minGPerWeek ?? (food ? servings * (r.portionG?.[id] ?? food.caps.minServingG) : 0);
}

function fillRoles(e: EligibleDish, weekly: ReadonlyMap<string, number>, foodById: ReadonlyMap<string, Food>, servings: number): RoleFill[] {
  return e.roles.map((r) => {
    const filledBy: string[] = [];
    const missingSlots: number[] = [];
    r.slots.forEach((slot, i) => {
      const ok = slot.filter((id) => (weekly.get(id) ?? 0) + 1e-6 >= roleMinG(r, id, foodById.get(id), servings) && (weekly.get(id) ?? 0) > 0);
      if (!ok.length) missingSlots.push(i);
      for (const id of ok) if (!filledBy.includes(id)) filledBy.push(id);
    });
    return { role: r.role, optional: r.optional, filledBy, filled: missingSlots.length === 0, missingSlots };
  });
}

/** §8.2 order: selected cuisines first, fewest unowned pantry items, variety across cuisines, then completeness and chip order. */
function sortDishes<T extends MatchedDish>(list: T[], extra?: (a: T, b: T) => number): T[] {
  const base = [...list].sort((a, b) => Number(b.selected) - Number(a.selected) || (extra?.(a, b) ?? 0) || a.pantryUnowned - b.pantryUnowned || b.optionalFilled - a.optionalFilled || cuisineOrder(a.cuisine) - cuisineOrder(b.cuisine) || a.eligible.index - b.eligible.index);
  const seen = new Map<CuisineId, number>();
  const rank = new Map<T, number>();
  for (const d of base) {
    const n = seen.get(d.cuisine) ?? 0;
    rank.set(d, n);
    seen.set(d.cuisine, n + 1);
  }
  const pos = new Map(base.map((d, i) => [d, i]));
  return base.sort((a, b) => Number(b.selected) - Number(a.selected) || (extra?.(a, b) ?? 0) || a.pantryUnowned - b.pantryUnowned || rank.get(a)! - rank.get(b)! || pos.get(a)! - pos.get(b)!);
}

/**
 * Names the dishes a week's groceries can make. `planItems` are the plan's foods with grams per day; `dishes` the
 * full dish list (eligibility is applied here, over all cuisines; the user's cuisines sort first).
 * - complete: every required role has a food at or above its minimum (role `minGPerWeek`, default servings per week
 *   × the role's real-world portion for that food, data/portions.yaml; `caps.minServingG` when the data has none). Sides and snacks go to `sides`, never `complete`.
 * - nearMisses: exactly one required role unfilled, and one more food would fill it; with the cheapest such food and
 *   how many near-miss dishes that food would complete.
 * A food can fill roles in several dishes: grams are not split between dishes. Never assigns days.
 */
export function matchDishes(planItems: readonly PlanItemGrams[], dishes: readonly Dish[], ctx: DishContext): DishMatches {
  const servings = ctx.servingsPerWeek ?? DEFAULT_SERVINGS_PER_WEEK;
  const foodById = new Map(ctx.foods.map((f) => [f.id, f]));
  const weekly = new Map<string, number>();
  for (const i of planItems) weekly.set(i.foodId, (weekly.get(i.foodId) ?? 0) + i.gramsPerDay * 7);
  const owned = new Set(ctx.pantryOwned ?? ctx.profile.pantryOwned ?? []);
  const eligible = eligibleDishes(dishes, ctx.profile, ctx.foods, { ...(ctx.pantry ? { pantry: ctx.pantry } : {}), allCuisines: true });

  const matched = eligible.map((e): MatchedDish => {
    const roles = fillRoles(e, weekly, foodById, servings);
    const { name, styled } = dishDisplayName(e, new Map(roles.map((r) => [r.role, r.filledBy])));
    const pantry = e.pantry.map((p) => ({ ...p, owned: owned.has(p.id) }));
    return {
      id: e.dish.id, name: e.dish.name, displayName: name, styled, cuisine: e.dish.cuisine, kind: e.dish.kind, selected: e.selected, roles,
      optionalFilled: roles.filter((r) => r.optional && r.filled).length,
      pantry, pantryUnowned: pantry.filter((p) => !p.optional && !p.owned).length, eligible: e,
    };
  });
  const isComplete = (m: MatchedDish) => m.roles.every((r) => r.optional || r.filled);
  const complete = sortDishes(matched.filter((m) => isComplete(m) && m.kind === "dish"));
  const sides = sortDishes(matched.filter((m) => isComplete(m) && m.kind !== "dish"));

  // Near misses: one required role unfilled, with one slot missing, so a single food completes the dish.
  const cost = (r: ResolvedRole, id: string) => {
    const f = foodById.get(id);
    const perGram = ctx.prices?.get(id)?.perGram ?? (f ? defaultPerGram(f) : Infinity);
    // Already in the basket below the minimum: only the top-up costs money.
    return Math.max(0, roleMinG(r, id, f, servings) - (weekly.get(id) ?? 0)) * perGram;
  };
  const candidates = matched.flatMap((m) => {
    if (m.kind !== "dish") return [];
    const missing = m.roles.filter((r) => !r.optional && !r.filled);
    if (missing.length !== 1 || missing[0]!.missingSlots.length !== 1) return [];
    const fill = missing[0]!;
    const role = m.eligible.roles.find((r) => r.role === fill.role)!;
    return [{ m, role, foods: role.slots[fill.missingSlots[0]!]! }];
  });
  const unlockCount = new Map<string, number>();
  for (const c of candidates) for (const id of c.foods) unlockCount.set(id, (unlockCount.get(id) ?? 0) + 1);
  const nearMisses = sortDishes(
    candidates.map(({ m, role, foods }): NearMiss => {
      const options = foods.map((id) => ({ foodId: id, costPerWeek: Math.round(cost(role, id) * 100) / 100, unlocks: unlockCount.get(id) ?? 1 })).sort((a, b) => a.costPerWeek - b.costPerWeek || b.unlocks - a.unlocks || a.foodId.localeCompare(b.foodId));
      return { ...m, missingRole: role.role, fillWith: options[0]!, options };
    }),
    (a, b) => b.fillWith.unlocks - a.fillWith.unlocks || a.fillWith.costPerWeek - b.fillWith.costPerWeek,
  );
  return { complete, sides, nearMisses };
}

/**
 * Eligible dishes (all cuisines; the user's first) that use a food in any role, for food detail and the Kitchen
 * ("use in"). Dishes where the food is in a required role come before optional-only ones.
 */
export function foodToDishes(foodId: string, dishes: readonly Dish[], ctx: Pick<DishContext, "profile" | "foods" | "pantry">): Array<{ dish: EligibleDish; displayName: string; roles: string[]; optionalOnly: boolean }> {
  return eligibleDishes(dishes, ctx.profile, ctx.foods, { ...(ctx.pantry ? { pantry: ctx.pantry } : {}), allCuisines: true })
    .flatMap((e) => {
      const roles = e.roles.filter((r) => r.slots.some((s) => s.includes(foodId)));
      if (!roles.length) return [];
      return [{ dish: e, displayName: dishDisplayName(e).name, roles: roles.map((r) => r.role), optionalOnly: roles.every((r) => r.optional) }];
    })
    .sort((a, b) => Number(b.dish.selected) - Number(a.dish.selected) || Number(a.optionalOnly) - Number(b.optionalOnly) || Number(a.dish.dish.kind !== "dish") - Number(b.dish.dish.kind !== "dish") || cuisineOrder(a.dish.dish.cuisine) - cuisineOrder(b.dish.dish.cuisine) || a.dish.index - b.dish.index);
}

// ---------------------------------------------------------------- pantry kit

export interface KitItem {
  id: string;
  /** Name for this profile's pattern (e.g. "Vegetable bouillon base"). */
  name: string;
  packageLabel: string;
  price: PantryItem["price"];
  /** Offered unticked (optional in every selected cuisine's kit). */
  optional: boolean;
  owned: boolean;
  sodium: PantryItem["sodium"];
  addedSugar: boolean;
  allergens: PantryItem["allergens"];
  /** "Check the label for …": some brands contain these, and the user listed them as allergens. */
  checkLabel: PantryItem["allergens"];
  specialty: boolean;
  /** Selected cuisines whose kit includes it (empty for the Basics kit). */
  cuisines: CuisineId[];
  /** The kit's original item when a pattern alternative replaced it. */
  replaces?: string[];
}

export interface PantryKit {
  /** "anything" → the Basics kit. */
  basis: CuisineId[] | "anything";
  items: KitItem[];
  dropped: Array<{ id: string; reason: "pattern" | "allergen" }>;
  /** One-time cost of the required items not yet owned, as a range. Never part of the weekly cost. */
  cost: { lo: number; hi: number };
  /** The same including optional items not owned. */
  costWithOptional: { lo: number; hi: number };
}

/**
 * The one-time pantry kit for the selected cuisines, deduplicated (the Basics kit for "anything"), with eating-pattern
 * alternatives (fish sauce → soy sauce for vegetarians), allergen drops, owned flags and a cost range.
 */
export function pantryKit(profile: Profile, data: Pick<DishesFile, "anything" | "cuisines" | "pantry">): PantryKit {
  const pantryById = new Map(data.pantry.map((p) => [p.id, p]));
  const selected = profileCuisines(profile);
  const owned = new Set(profile.pantryOwned ?? []);
  const entries: Array<{ id: string; optional: boolean; cuisine: CuisineId | null }> = [];
  if (!selected.length) for (const id of data.anything.kit) entries.push({ id, optional: false, cuisine: null });
  else {
    const cs = data.cuisines.filter((c) => selected.includes(c.id)).sort((a, b) => a.order - b.order);
    for (const c of cs) {
      for (const id of c.kit) entries.push({ id, optional: false, cuisine: c.id });
      for (const id of c.optionalKit) entries.push({ id, optional: true, cuisine: c.id });
    }
  }
  const items: KitItem[] = [];
  const dropped: PantryKit["dropped"] = [];
  for (const e of entries) {
    const r = resolvePantryId(e.id, profile, pantryById);
    if ("dropped" in r) {
      if (!dropped.some((d) => d.id === e.id)) dropped.push({ id: e.id, reason: r.dropped });
      continue;
    }
    const existing = items.find((i) => i.id === r.id);
    if (existing) {
      if (!e.optional) existing.optional = false;
      if (e.cuisine && !existing.cuisines.includes(e.cuisine)) existing.cuisines.push(e.cuisine);
      if (r.id !== e.id && !existing.replaces?.includes(e.id)) existing.replaces = [...(existing.replaces ?? []), e.id];
      continue;
    }
    const item = pantryById.get(r.id);
    if (!item) continue;
    items.push({
      id: item.id, name: item.nameByPattern?.[profile.eatingPattern] ?? item.name, packageLabel: item.packageLabel, price: item.price,
      optional: e.optional, owned: owned.has(item.id), sodium: item.sodium, addedSugar: item.addedSugar === true, allergens: item.allergens,
      checkLabel: (item.mayContain ?? []).filter((a) => profile.allergens.includes(a)), specialty: item.specialty === true,
      cuisines: e.cuisine ? [e.cuisine] : [], ...(r.id !== e.id ? { replaces: [e.id] } : {}),
    });
  }
  const sum = (xs: KitItem[]) => ({ lo: Math.round(xs.reduce((s, i) => s + i.price.lo, 0) * 100) / 100, hi: Math.round(xs.reduce((s, i) => s + i.price.hi, 0) * 100) / 100 });
  const toBuy = items.filter((i) => !i.owned);
  return { basis: selected.length ? selected : "anything", items, dropped, cost: sum(toBuy.filter((i) => !i.optional)), costWithOptional: sum(toBuy) };
}

// ---------------------------------------------------------------- sodium and added-sugar reservation

export interface PantryReserve {
  /** Reserved inside the sodium limit: min(estimate, 50% of the weekly limit). */
  sodiumMgPerWeek: number;
  sodiumMgPerDay: number;
  /** The estimate before the cap. */
  estimatedSodiumMgPerWeek: number;
  capped: boolean;
  limitMgPerWeek: number;
  /** Largest first. */
  byItem: Array<{ id: string; mgPerWeek: number }>;
  /** Dishes the estimate counted (the saltiest `maxDishes`). */
  dishIds: string[];
  /** Added sugar from items with a known grams-per-use figure, capped like sodium when a limit is given. */
  addedSugarGPerWeek: number;
  /** Added-sugar items in the counted dishes (ketchup, mirin, kecap manis, sriracha), counted or not. */
  addedSugarItems: string[];
}

type ReserveDish = { id?: string; pantry: ReadonlyArray<Pick<ResolvedPantryUse, "id" | "optional" | "perServing">> };

/** Typical uses of `item` per serving in a dish: the dish's own amount, or half a use (1 Tbsp soy sauce per 2 servings). */
function usesPerServing(u: ReserveDish["pantry"][number], per: { amount: number; unit: PantryUnit }): number {
  return u.perServing ? (u.perServing.amount * TSP[u.perServing.unit]) / (per.amount * TSP[per.unit]) : 0.5;
}

/**
 * Weekly pantry sodium to reserve inside the sodium limit (§5.3): Σ dishes × servings × uses per serving × mg per use.
 * Counts required pantry items only, over the saltiest `maxDishes` (default 6) of the dishes given, so the figure
 * doesn't depend on their order or on which items the user owns (you use the soy sauce whether it's new or not).
 * Capped at 50% of the weekly limit so seasonings can never make a basket infeasible.
 * `sodiumMaxMgPerDay`: the profile's sodium target max (default: a user override, else 2,300 mg).
 */
export function pantrySodiumReserve(
  matchedDishes: readonly ReserveDish[],
  pantry: readonly PantryItem[],
  profile: Profile,
  opts: { maxDishes?: number; servingsPerWeek?: number; sodiumMaxMgPerDay?: number; addedSugarMaxGPerDay?: number } = {},
): PantryReserve {
  const byId = new Map(pantry.map((p) => [p.id, p]));
  const servings = opts.servingsPerWeek ?? DEFAULT_SERVINGS_PER_WEEK;
  const dishSodium = (d: ReserveDish) => {
    const items = new Map<string, number>();
    for (const u of d.pantry) {
      if (u.optional) continue;
      const s = byId.get(u.id)?.sodiumMgPerUse;
      if (!s) continue;
      items.set(u.id, (items.get(u.id) ?? 0) + servings * usesPerServing(u, s) * s.mg);
    }
    return items;
  };
  const ranked = matchedDishes.map((d, i) => ({ d, i, items: dishSodium(d) })).map((x) => ({ ...x, total: [...x.items.values()].reduce((a, b) => a + b, 0) }));
  const counted = ranked.sort((a, b) => b.total - a.total || a.i - b.i).slice(0, opts.maxDishes ?? MAX_DISHES_SHOWN);
  const byItem = new Map<string, number>();
  for (const c of counted) for (const [id, mg] of c.items) byItem.set(id, (byItem.get(id) ?? 0) + mg);
  const estimated = [...byItem.values()].reduce((a, b) => a + b, 0);
  const userMax = profile.overrides?.nutrients?.sodium_mg?.max;
  const perDay = opts.sodiumMaxMgPerDay ?? Math.min(DEFAULT_SODIUM_MAX_MG_PER_DAY, userMax ?? Infinity);
  const limit = perDay * 7;
  const reserved = Math.min(estimated, limit * PANTRY_RESERVE_MAX_SHARE);

  let sugar = 0;
  const sugarItems: string[] = [];
  for (const c of counted) for (const u of c.d.pantry) {
    const item = byId.get(u.id);
    if (u.optional || !item?.addedSugar) continue;
    if (!sugarItems.includes(u.id)) sugarItems.push(u.id);
    if (item.addedSugarGPerUse) sugar += servings * usesPerServing(u, item.addedSugarGPerUse) * item.addedSugarGPerUse.g;
  }
  if (opts.addedSugarMaxGPerDay !== undefined) sugar = Math.min(sugar, opts.addedSugarMaxGPerDay * 7 * PANTRY_RESERVE_MAX_SHARE);

  return {
    sodiumMgPerWeek: Math.round(reserved),
    sodiumMgPerDay: Math.round(reserved / 7),
    estimatedSodiumMgPerWeek: Math.round(estimated),
    capped: estimated > reserved,
    limitMgPerWeek: limit,
    byItem: [...byItem].map(([id, mg]) => ({ id, mgPerWeek: Math.round(mg) })).sort((a, b) => b.mgPerWeek - a.mgPerWeek),
    dishIds: counted.map((c, k) => c.d.id ?? `#${k}`),
    addedSugarGPerWeek: Math.round(sugar * 10) / 10,
    addedSugarItems: sugarItems,
  };
}

// ---------------------------------------------------------------- staples for the optimizer

/**
 * The foods used most across the selected cuisines' dishes (sides and snacks excluded), for the optimizer's adapted
 * set (§8.2: added like liked foods in matrix step 1). Each role slot shares one point among its foods (a sole option
 * scores 1, one of two 0.5), halved for optional roles, so the foods dishes can't do without rank first; ties by first
 * appearance. Empty for "anything". The caller filters by `allowedFoods`.
 */
export function cuisineStaples(cuisines: readonly CuisineId[], dishes: readonly Dish[], n: number): string[] {
  if (!cuisines.length || n <= 0) return [];
  const score = new Map<string, number>();
  const first = new Map<string, number>();
  let k = 0;
  for (const d of dishes) {
    if (d.kind !== "dish" || !cuisines.includes(d.cuisine)) continue;
    for (const r of d.roles)
      for (const slot of r.slots)
        for (const id of slot) {
          score.set(id, (score.get(id) ?? 0) + (r.optional ? 0.5 : 1) / slot.length);
          if (!first.has(id)) first.set(id, k++);
        }
  }
  return [...score.keys()].sort((a, b) => score.get(b)! - score.get(a)! || first.get(a)! - first.get(b)!).slice(0, n);
}

/** Expands a dish's declared patterns (e.g. ["vegetarian"]) to every less strict pattern too. */
export function patternClosure(patterns: readonly EatingPattern[]): EatingPattern[] {
  const max = Math.max(...patterns.map(strictness));
  return STRICTNESS.filter((p) => strictness(p) <= max);
}
