/**
 * Food know-how (SPEC §5.15): rules Kirby applies while building the list so the user doesn't need to know them.
 * Evidence, grades and measured costs: reports/Conventional food wisdom catalogue.md.
 * Kind 1 (target correctness) and kind 2 (risk limits) apply in both budget modes and are silent by default.
 */
import type { Food, NutrientId } from "../data/schema";
import type { Blueprint, Profile, Targets } from "./types";

/** Iron (kind 1): the minimum ramps from 1.8× the RDA with no meat, fish or poultry down to 1× at this many cooked
 *  grams a day. 1.8× is NASEM's vegetarian factor (mixed-diet 18% vs vegetarian 10% absorption); the 50 g point is a
 *  Kirby choice, since no source sets one (catalogue, "Decisions"). Fish counts; eggs and whey don't. */
export const IRON_RAMP = { maxFactor: 1.8, fullCreditCookedGPerDay: 50 } as const;

/** Zinc (kind 1): NASEM says vegetarians may need up to 50% more zinc (phytate); EFSA 2014 scales it by phytate. */
export const ZINC_PLANT_FACTOR = 1.5;

/** B12 at 51+ (kind 1): NASEM advises meeting the RDA "mainly" with fortified foods or supplements, because food-bound
 *  B12 absorption falls with age. Kirby reads "mainly" as at least half. */
export const B12_FORTIFIED_SHARE_51 = 0.5;

/** Folic acid (kind 1): CDC advises 400 µg a day of folic acid for anyone who could become pregnant. */
export const FOLIC_ACID_UG = 400;

/** Rice arsenic (kind 2): weekly inorganic-arsenic budget from rice, µg per person. 14 µg ≈ 135 g dry white rice
 *  (FDA mean 0.102 µg/g) or 90 g brown (0.156 µg/g), about Consumer Reports' 3 servings a week. EFSA 2024 puts a
 *  70 kg adult's reference point at ~29 µg/week from all foods. */
export const RICE_IAS_UG_PER_WEEK = 14;

/** Cooked meat, poultry and fish grams per gram as bought (1 oz-eq = 1 oz cooked, DGA), from the template equivalents. */
export function cookedMfpPerGram(f: Food): number {
  return (((f.equiv.meat_poultry ?? 0) + (f.equiv.seafood ?? 0)) * 28.35) / 100;
}

/** Share of a nutrient that counts toward a minimum (absorption relative to the reference food). */
export const absorbFactor = (f: Food, n: NutrientId): number => f.absorb?.[n] ?? 1;

/** Deli and other processed meats are left out unless the user likes or locks one (kind 2; IARC group 1). */
export function processedMeatAllowed(p: Profile, f: Food): boolean {
  return !f.tags.processedMeat || p.likedFoods.some((l) => l.foodId === f.id);
}

/** Why a weekly cap set by know-how exists (other weekly caps come from fish advice, shown with the fish note). */
export const KNOWHOW_CAP_REASON: Record<string, string> = {
  "spinach-fresh": "cadmium, which leafy greens and seeds take up from soil",
  "sunflower-seeds": "cadmium, which leafy greens and seeds take up from soil",
};

export interface KnowHowNote { id: string; text: string; detail: string; source: string; grade?: "strong" | "moderate" }

/**
 * On-tap reasons for one food in the week (SPEC §5.15, "on tap" level): only rules that changed how Kirby treated
 * this food for this person. Each is a short line with a collapsed detail; none repeats an alert.
 */
export function knowHowNotes(f: Food, gramsPerDay: number, t: Pick<Targets, "nutrients" | "ironRamp" | "b12FortifiedMin">): KnowHowNote[] {
  const out: KnowHowNote[] = [];
  const counted = (n: NutrientId) => t.nutrients.some((x) => x.nutrient === n && x.counted);
  const ca = f.absorb?.calcium_mg;
  if (ca !== undefined && ca < 1 && f.per100g.calcium_mg > 0 && counted("calcium_mg"))
    out.push({ id: "calcium.absorbed", text: `Calcium counted at ${Math.round(ca * 100)}% of milk's`, detail: ca < 0.5 ? "Oxalate holds on to most of the calcium here, so Kirby counts only what you absorb and gets calcium from other foods too." : "Your body absorbs this calcium a little less well than milk's, so Kirby counts what you absorb.", source: "Weaver & Heaney, calcium bioavailability studies", grade: "strong" });
  if (t.ironRamp && cookedMfpPerGram(f) > 0 && gramsPerDay > 0)
    out.push({ id: "iron.meat_fish_ramp", text: "Helps you absorb iron from the whole week", detail: "Meat, poultry and fish make the iron in beans, grains and greens easier to absorb. With some in the week, Kirby plans for less iron than a meatless week needs (up to 1.8× more).", source: "NASEM Dietary Reference Intakes, iron", grade: "strong" });
  if (t.b12FortifiedMin && f.tags.fortified?.includes("vit_b12_ug"))
    out.push({ id: "b12.fortified_51", text: "Fortified B12, which you absorb well after 50", detail: "After 50 the body absorbs less of the B12 naturally in food, so Kirby gets at least half your B12 from fortified foods or a supplement.", source: "NASEM DRI, B12 for adults over 50", grade: "strong" });
  if ((f.per100g.folic_acid_ug ?? 0) > 0 && counted("folic_acid_ug") && t.nutrients.find((x) => x.nutrient === "folic_acid_ug")?.ruleIds.includes("folic_acid.could_become_pregnant"))
    out.push({ id: "folic_acid.could_become_pregnant", text: "Carries folic acid", detail: "400 µg of folic acid a day is advised for anyone who could become pregnant. Enriched grains and fortified cereals carry it.", source: "NASEM DRI, folate", grade: "strong" });
  if (f.iAsUgPerG)
    out.push({ id: "rice.arsenic", text: "Kept to about 3 servings of rice a week", detail: "Rice takes up some arsenic from water and soil. Kirby varies grains so rice stays a regular part of the week without being most of it. Cooking it in plenty of water and draining lowers the arsenic further.", source: "FDA, Arsenic in Food", grade: "moderate" });
  const cap = KNOWHOW_CAP_REASON[f.id];
  if (cap && f.caps.maxGPerWeek)
    out.push({ id: "cap.cadmium", text: `Kept under ${f.caps.maxGPerWeek} g a week`, detail: `A cap for ${cap}. It's a Kirby limit for variety, not a safety threshold for one food.`, source: "EFSA, cadmium in food", grade: "moderate" });
  return out;
}

export interface AboutLine { id: string; title: string; text: string }

/**
 * "About your list" (SPEC §5.15): what Kirby took care of in this week, one line per rule that applied.
 * Collapsed by default; nothing here repeats an alert, which speaks only when a rule couldn't be followed.
 */
export function aboutYourList(bp: Blueprint, t: Targets, p: Profile, foods: Map<string, Food>): AboutLine[] {
  const out: AboutLine[] = [];
  const inWeek = bp.items.map((i) => ({ i, f: foods.get(i.foodId) })).filter((x): x is { i: Blueprint["items"][number]; f: Food } => !!x.f);
  const names = (fs: Food[]) => { const n = fs.map((f) => f.name.split(",")[0]!.toLowerCase()); return n.length > 1 ? `${n.slice(0, -1).join(", ")} and ${n.at(-1)}` : n[0] ?? ""; };
  const rule = (n: NutrientId, id: string) => t.nutrients.some((x) => x.nutrient === n && x.ruleIds.includes(id));
  const scale = t.household?.scale ?? 1;
  if (t.ironRamp) {
    const cooked = inWeek.reduce((s, x) => s + x.i.gramsPerDay * cookedMfpPerGram(x.f), 0) / scale;
    const row = bp.coverage.find((c) => c.nutrient === "iron_mg");
    const usual = t.nutrients.find((n) => n.nutrient === "iron_mg")?.min;
    out.push({ id: "iron.meat_fish_ramp", title: "Iron, adjusted for meat and fish", text: cooked >= t.ironRamp.fullCreditCookedGPerDay ? `About ${Math.round(cooked)} g of cooked meat, poultry or fish a day helps you absorb iron from plants, so the regular iron target applies.` : `With about ${Math.round(cooked)} g of cooked meat, poultry or fish a day, less of the iron from plants is absorbed, so Kirby planned for ${row?.target.min ?? "more"} mg of iron a day instead of the usual ${usual ?? ""} mg.`.replace("usual  mg", "usual target") });
  }
  if (rule("zinc_mg", "zinc.plant_based_1.5x")) out.push({ id: "zinc.plant_based_1.5x", title: "More zinc for a plant-based week", text: "Beans, grains and seeds hold on to some of their zinc, so Kirby plans for 50% more than the usual target." });
  const lowCa = inWeek.filter((x) => (x.f.absorb?.calcium_mg ?? 1) < 1 && x.f.per100g.calcium_mg > 0).map((x) => x.f);
  if (lowCa.length) out.push({ id: "calcium.absorbed", title: "Calcium counted as absorbed", text: `Calcium from ${names(lowCa)} is absorbed less well than milk's, so Kirby counts only what you absorb.` });
  if (t.b12FortifiedMin) out.push({ id: "b12.fortified_51", title: "B12 from fortified foods", text: "After 50 the body absorbs less of the B12 in food, so at least half of yours comes from fortified foods or a supplement." });
  if (rule("folic_acid_ug", "folic_acid.could_become_pregnant")) out.push({ id: "folic_acid.could_become_pregnant", title: "Folic acid", text: "Because you could become pregnant, the week includes 400 µg of folic acid a day from enriched or fortified foods, as advised." });
  const rice = inWeek.filter((x) => x.f.iAsUgPerG).map((x) => x.f);
  if (rice.length) out.push({ id: "rice.arsenic", title: "Rice in moderation", text: "Rice carries some arsenic, so Kirby keeps it to about 3 servings a week and uses other grains too." });
  const capped = inWeek.filter((x) => KNOWHOW_CAP_REASON[x.f.id]).map((x) => x.f);
  if (capped.length) out.push({ id: "cap.cadmium", title: "Small weekly caps", text: `${names(capped)[0]!.toUpperCase()}${names(capped).slice(1)} ${capped.length > 1 ? "are" : "is"} kept to a modest amount a week because of cadmium, which leafy greens and seeds take up from soil.` });
  // Round-outs (kind 3): only when the Balanced stage ran and closed something the nutrient targets didn't need.
  if (bp.stages.some((s) => s.name === "roundout") && bp.roundOut?.length) {
    const met = bp.roundOut.filter((g) => g.short < 0.1 * g.goal).map((g) => ({ wholeGrain: "whole grains for half your grains", vegetables: "vegetables", fruit: "fruit", nuts: "nuts" })[g.id]);
    if (met.length) out.push({ id: "roundout", title: "Rounded out with your Balanced budget", text: `Beyond your nutrient targets, the week has the usual amounts of ${met.length > 1 ? `${met.slice(0, -1).join(", ")} and ${met.at(-1)}` : met[0]}, from the room Balanced leaves above the cheapest week.` });
  }
  if (p.eatingPattern !== "vegan" && p.eatingPattern !== "vegetarian" && !inWeek.some((x) => x.f.tags.processedMeat))
    out.push({ id: "processed_meat.default_off", title: "No processed meats", text: "Deli and cured meats are left out unless you add them, following advice to eat very little of them. Add one from Foods if you want it." });
  return out;
}

/**
 * Round-outs (kind 3, SPEC §5.15): what Balanced headroom buys after nutrition and cost are settled. Each is a
 * shortfall below a goal, valued in dollars a week per daily unit short, the same currency as the cuisine lean's dish
 * rewards (SPEC §5.14), so one stage weighs them together and a food that serves both (whole-wheat pasta in an Italian
 * dish) wins. Values sit a little above what closing a unit usually costs, so the headroom closes gaps it can afford.
 * Seasonings are not here: the pantry kit (SPEC §5.14) covers them, outside the weekly budget.
 */
export const ROUND_OUTS = {
  wholeGrain: { share: 0.5, dollarsPerUnit: 1.5, unit: "oz-eq" },
  vegetables: { dollarsPerUnit: 3.5, unit: "cup-eq" },
  fruit: { dollarsPerUnit: 3.5, unit: "cup-eq" },
  nuts: { dollarsPerUnit: 3, unit: "oz-eq" },
} as const;
export type RoundOutId = keyof typeof ROUND_OUTS;

const VEG = ["veg_dark_green", "veg_red_orange", "veg_starchy", "veg_other"] as const;
/** Per gram, the daily units a food adds toward each round-out (whole grains exclude rice: the arsenic budget). */
export function roundOutCoef(f: Food): Record<RoundOutId, number> & { grain: number } {
  const e = f.equiv;
  return {
    grain: ((e.grain_whole ?? 0) + (e.grain_refined ?? 0)) / 100,
    wholeGrain: f.iAsUgPerG ? 0 : (e.grain_whole ?? 0) / 100,
    vegetables: VEG.reduce((s, g) => s + (e[g] ?? 0), 0) / 100,
    fruit: (e.fruit ?? 0) / 100,
    nuts: KNOWHOW_CAP_REASON[f.id] ? 0 : (e.nuts_seeds ?? 0) / 100,
  };
}

/** Daily goals from the template: vegetables, fruit and nuts at the pattern amount; whole grains at half the grains. */
export function roundOutGoals(template: { daily: Partial<Record<string, number>> } | undefined): Partial<Record<Exclude<RoundOutId, "wholeGrain">, number>> {
  if (!template) return {};
  const d = template.daily;
  const veg = VEG.reduce((s, g) => s + (d[g] ?? 0), 0);
  return { ...(veg > 0 ? { vegetables: veg } : {}), ...((d.fruit ?? 0) > 0 ? { fruit: d.fruit } : {}), ...((d.nuts_seeds ?? 0) > 0 ? { nuts: d.nuts_seeds } : {}) };
}

export interface RoundOutGap { id: RoundOutId; have: number; goal: number; short: number; unit: string }

/** Where a basket falls short of each round-out, per person per day (SPEC §5.15). */
export function roundOutGaps(items: Array<{ foodId: string; gramsPerDay: number }>, foods: Map<string, Food>, template: { daily: Partial<Record<string, number>> } | undefined, scale = 1): RoundOutGap[] {
  const sum = { grain: 0, wholeGrain: 0, vegetables: 0, fruit: 0, nuts: 0 };
  for (const i of items) {
    const f = foods.get(i.foodId);
    if (!f) continue;
    const c = roundOutCoef(f);
    for (const k of Object.keys(sum) as Array<keyof typeof sum>) sum[k] += (i.gramsPerDay * c[k]) / scale;
  }
  const goals = { ...roundOutGoals(template), ...(sum.grain > 0 ? { wholeGrain: ROUND_OUTS.wholeGrain.share * sum.grain } : {}) } as Partial<Record<RoundOutId, number>>;
  return (Object.keys(ROUND_OUTS) as RoundOutId[]).filter((id) => goals[id] !== undefined).map((id) => {
    const goal = goals[id]!;
    const have = sum[id];
    return { id, have, goal, short: Math.max(0, goal - have), unit: ROUND_OUTS[id].unit };
  });
}

const ROUND_OUT_TEXT: Record<RoundOutId, { title: string; why: string }> = {
  wholeGrain: { title: "Whole grains for half your grains", why: "Whole grains bring fiber the refined kind loses (Dietary Guidelines)." },
  vegetables: { title: "Vegetables up to the usual amount", why: "The week meets your nutrient targets with fewer vegetables than the Dietary Guidelines pattern." },
  fruit: { title: "Fruit up to the usual amount", why: "The week meets your nutrient targets with less fruit than the Dietary Guidelines pattern." },
  nuts: { title: "A handful of nuts", why: "Nuts are part of the Dietary Guidelines pattern; Kirby skips sunflower seeds here (cadmium)." },
};

export interface LeftOut { id: RoundOutId; title: string; why: string; short: string; perWeek: number }

/**
 * "What the cheapest week leaves out" (SPEC §5.15): the round-outs a Cheapest week skips, each with an approximate
 * weekly cost from the cheapest allowed food that closes it (whole grains: the extra over refined). An estimate, not a
 * solve: the Balanced week is the real answer. Gaps under 10% of the goal or 10 cents a week are left off.
 */
export function leftOut(gaps: RoundOutGap[], allowed: Food[], perGram: (id: string) => number | undefined): LeftOut[] {
  const cheapest = (k: RoundOutId | "grain") => {
    let best = Infinity;
    for (const f of allowed) {
      const c = roundOutCoef(f)[k];
      const pg = perGram(f.id);
      if (c > 0 && pg !== undefined && !(k === "grain" && roundOutCoef(f).wholeGrain > 0)) best = Math.min(best, pg / c);
    }
    return best;
  };
  const out: LeftOut[] = [];
  for (const g of gaps) {
    if (g.short < 0.1 * g.goal) continue;
    const unit = g.id === "wholeGrain" ? Math.max(0, cheapest("wholeGrain") - cheapest("grain")) : cheapest(g.id);
    if (!Number.isFinite(unit)) continue;
    const perWeek = Math.round(unit * g.short * 7 * 100) / 100;
    if (perWeek < 0.1) continue;
    out.push({ id: g.id, ...ROUND_OUT_TEXT[g.id], short: `${Math.round(g.short * 10) / 10} ${g.unit} a day short`, perWeek });
  }
  return out;
}
