import type { Citation, Food, NutrientId } from "../data/schema";
import { allowedFoods } from "../engine/optimize";
import type { Profile } from "../engine/types";

export const money = (v: number) => `$${(Math.round(v * 100) / 100).toFixed(2)}`;
export const kg2lb = (kg: number) => kg * 2.20462;
export const lb2kg = (lb: number) => lb / 2.20462;
/** Protein per body weight in the units the person chose: g/lb for "lb · ft", g/kg for "kg · cm". */
export const proteinRate = (gPerKg: number, units: "us" | "metric") =>
  units === "metric" ? `${gPerKg.toFixed(1)} g/kg` : `${(gPerKg / 2.20462).toFixed(2)} g/lb`;
export const PERIOD_LABEL = { weekly: "week", biweekly: "2 weeks", monthly: "month" } as const;
export const shortName = (name: string) => name.split(",")[0]!;
/** The scannable list name ("Tuna, light in water"), from data/food-kitchen.yaml; the full name is the fallback. */
export const listLabel = (f: Pick<Food, "name" | "kitchen">) => f.kitchen?.label ?? f.name;
const PACK_WORD = { canned: "Canned", frozen: "Frozen", dry: "Dry" } as const;
/** "Canned" / "Frozen" / "Dry", or undefined for fresh foods. */
export const packWord = (f: Pick<Food, "kitchen">) => (f.kitchen?.pack ? PACK_WORD[f.kitchen.pack] : undefined);
/** Label plus pack for plain text (share text, aria labels): "Tuna, light in water (canned)". */
export const listText = (f: Pick<Food, "name" | "kitchen">) => { const w = packWord(f); return w ? `${listLabel(f)} (${w.toLowerCase()})` : listLabel(f); };

export function sourceLine(ids: string[], citations: Citation[]): { text: string; grade?: Citation["evidence"]; verified: boolean } | null {
  const found = ids.map((id) => citations.find((c) => c.id === id)).filter((c): c is Citation => Boolean(c));
  if (!found.length) return null;
  const c = found[0]!;
  return { text: [c.org ?? c.authors, c.year].filter(Boolean).join(" ") || c.title, grade: c.evidence, verified: found.every((x) => x.verified) };
}

/**
 * Parses a typed price. Accepts "3.50", "$3.50" and "3,50" (a trailing ",dd" is the decimal), nothing else:
 * no exponents ("1e2"), thousands separators or more than two decimals. Returns null when it doesn't parse.
 */
export function parsePrice(text: string): number | null {
  const t = text.trim().replace(/\s+/g, "");
  if (!/^\$?\d+([.,]\d{1,2})?$/.test(t)) return null;
  return Number(t.replace(/^\$/, "").replace(",", "."));
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-11" or "2026-11-27" → "Nov 2026"; anything else is returned as is. */
export function monthYear(date: string): string {
  const m = /^(\d{4})-(\d{2})/.exec(date);
  return m && MONTHS[Number(m[2]) - 1] ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : date;
}

/** How a food's default price is described (audit P1: say whose figure and when). */
export function defaultPriceLabel(q: { source: string; observedDate: string; adjustedFrom?: string }): string {
  if (q.source === "ers" && q.adjustedFrom) return `USDA ERS ${q.adjustedFrom} US average, in ${monthYear(q.observedDate)} dollars`;
  if (q.source === "estimate" && q.adjustedFrom) return `Kirby ${monthYear(q.adjustedFrom)} estimate of US average, in ${monthYear(q.observedDate)} dollars`;
  if (q.source === "ams") return `USDA average advertised US price (${monthYear(q.observedDate)})`;
  const who = q.source === "estimate" ? "Kirby estimate of US average" : q.source === "ers" ? "USDA ERS US average" : `${q.source.toUpperCase()} US average`;
  return `${who} (${monthYear(q.observedDate)})`;
}

/** One line naming the national averages behind a set of default-price sources ("estimate" | "ers" | "ams" | "bls"); null when empty. */
export function defaultSourcesLabel(sources: Iterable<string>): string | null {
  const s = new Set(sources);
  if (!s.size) return null;
  const official = [s.has("bls") ? "BLS" : "", s.has("ers") || s.has("ams") ? "USDA" : ""].filter(Boolean).join(" + ");
  if (!official) return "est. · Kirby US averages";
  return s.has("estimate") ? `est. · ${official} + Kirby US averages` : `${official} US averages`;
}

/** Whole days between an ISO date (YYYY-MM-DD) and now; NaN when the date doesn't parse. */
export function daysSince(date: string, now: number = Date.now()): number {
  return Math.floor((now - new Date(`${date.slice(0, 10)}T00:00:00`).getTime()) / 86400e3);
}

/** Today (local) as YYYY-MM-DD, optionally shifted by whole days. */
export function isoDay(offsetDays = 0, now: Date = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Simple search: case-insensitive, with a few spelling synonyms (yoghurt → yogurt, garbanzo → chickpea). */
const SYNONYMS: Array<[RegExp, string]> = [
  [/yoghurt/g, "yogurt"],
  [/garbanzo(s| beans?)?/g, "chickpea"],
  [/chick peas?/g, "chickpea"],
  [/porridge/g, "oats"],
  [/aubergine/g, "eggplant"],
  [/courgette/g, "zucchini"],
  [/coriander/g, "cilantro"],
  [/edamame/g, "soybeans"],
];
const norm = (s: string) => SYNONYMS.reduce((t, [re, to]) => t.replace(re, to), s.toLowerCase());
export function matchesFood(name: string, query: string): boolean {
  const q = norm(query.trim());
  if (!q) return true;
  const n = norm(name);
  return q.split(/\s+/).every((w) => n.includes(w) || n.includes(w.replace(/s$/, "")));
}

/** Protein foods for unit prices and swaps: ≥ 8 g protein per 100 kcal, or ≥ 10 g per 100 g (eggs, lentils, peanut butter). */
export function isProteinFood(f: Food): boolean {
  const p = f.per100g.protein_g, kcal = f.per100g.energy_kcal;
  return p >= 10 || (p > 0 && kcal > 0 && (p * 100) / kcal >= 8);
}

/** Unit prices (SPEC §5.11): $ per 100 g and per lb edible, plus $ per 10 g protein for protein foods. */
export function unitPrices(f: Food, perGram: number): string {
  const per100 = perGram * 100;
  const parts = [`${money(per100)} per 100 g edible`, `${money(perGram * 453.592)}/lb edible`];
  const p = f.per100g.protein_g;
  if (isProteinFood(f)) parts.push(`${money((per100 * 10) / p)} per 10 g protein`);
  else if (f.per100g.fiber_g >= 3) parts.push(`${money((per100 * 5) / f.per100g.fiber_g)} per 5 g fiber`);
  return parts.join(" · ");
}

/** The nutrient a swap is compared on: calcium for dairy, protein for protein foods, otherwise energy (audit P1). */
export function swapBasis(f: Food): { nutrient: NutrientId; label: string } {
  if (f.group === "dairy" || f.tags.fortified?.includes("calcium_mg")) return { nutrient: "calcium_mg", label: "calcium" };
  if (isProteinFood(f)) return { nutrient: "protein_g", label: "protein" };
  return { nutrient: "energy_kcal", label: "calories" };
}

/**
 * Cost change of getting the same amount of `from`'s main nutrient from `to` instead, for `grams` (edible) of `from`.
 * null when `to` has none of that nutrient. perGram values are $ per edible gram.
 */
export function swapDelta(from: Food, fromPerGram: number, to: Food, toPerGram: number, grams: number): number | null {
  const { nutrient } = swapBasis(from);
  const a = from.per100g[nutrient] / 100, b = to.per100g[nutrient] / 100;
  if (!(a > 0) || !(b > 0)) return null;
  const amount = grams * a;
  return amount * (toPerGram / b - fromPerGram / a);
}

export type ExclusionKind = "pattern" | "allergen" | "banned" | "excluded" | "group" | "safety";
const PATTERN_WORD: Record<Profile["eatingPattern"], string> = { omnivore: "for everyone", pescatarian: "pescatarian", vegetarian: "vegetarian", vegan: "vegan" };
const GROUP_WORD: Record<Food["group"], string> = { protein: "meat, fish and eggs", dairy: "dairy", grain: "grains", vegetable: "vegetables", fruit: "fruit", legume: "beans and lentils", "nut-seed": "nuts and seeds", "fat-oil": "oils", other: "other foods" };

/** Why the planner can't use this food at all, from simple local checks that mirror allowedFoods; null when it can. */
export function exclusionReason(p: Profile, f: Food): { kind: ExclusionKind; text: string } | null {
  if (!f.tags.patternOk.includes(p.eatingPattern)) return { kind: "pattern", text: `Not ${PATTERN_WORD[p.eatingPattern]}` };
  if (f.tags.allergens.some((a) => p.allergens.includes(a))) return { kind: "allergen", text: "Your allergy" };
  if (p.bannedFoodIds.includes(f.id)) return { kind: "banned", text: "You banned it" };
  if (p.excludeFoodIds.includes(f.id)) return { kind: "excluded", text: "You chose to never include it" };
  if (p.excludeGroups.includes(f.group)) return { kind: "group", text: `You left out ${GROUP_WORD[f.group]}` };
  if (!allowedFoods(p, [f]).length) {
    const why = f.tags.liver ? "vitamin A" : f.tags.fishMercury === "avoid" ? "mercury" : "pregnancy";
    return { kind: "safety", text: `Left out for safety (${why})` };
  }
  return null;
}
