/**
 * Candidate matrix: an active-set cache (SPEC §5.8). Cells store WHICH foods to use; amounts are
 * recomputed on the device. Sets are de-duplicated and stored as gap + varint + base64.
 */
import { z } from "zod";
import type { EatingPattern, Food } from "../data/schema";
import { allowedFoods, priceTable } from "./optimize";
import { hasRole, mealNeeds, portionOf } from "./meals";
import type { MacroPresetId, Profile, Targets } from "./types";

export const PROTEIN_BANDS = [0.12, 0.18, 0.22, 0.27] as const;
export type Variant = "lean" | "mid" | "full";

/** [variant, setIndex, costPerWeekNational, hei2020, medasMet, driMet] */
export type VariantTuple = [Variant, number, number, number, number, boolean];
/** [pattern, lifeStage, kcal, proteinBand, macroPreset, status, variants] */
export type CellTuple = [EatingPattern, "standard" | "preg_lact", number, number, MacroPresetId, "ok" | "infeasible", VariantTuple[]];

export interface MatrixFile {
  version: number;
  manifest: { foodsHash: string; referenceHash?: string; builtAt: string; solver: string; kcalLevels: number[]; proteinBands: readonly number[]; qa?: unknown };
  foodIds: string[];
  sets: string[];
  substitutes: number[][];
  cells: CellTuple[];
}

export const MatrixFileZ = z.object({
  version: z.number(),
  manifest: z.object({ foodsHash: z.string(), referenceHash: z.string().optional(), builtAt: z.string(), solver: z.string(), kcalLevels: z.array(z.number()), proteinBands: z.array(z.number()), qa: z.unknown().optional() }),
  foodIds: z.array(z.string()),
  sets: z.array(z.string()),
  substitutes: z.array(z.array(z.number())),
  cells: z.array(z.tuple([z.string(), z.string(), z.number(), z.number(), z.string(), z.string(), z.array(z.tuple([z.string(), z.number(), z.number(), z.number(), z.number(), z.boolean()]))])),
});

// ---- encoding ----
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

export function encodeSet(sorted: number[]): string {
  const bytes: number[] = [];
  let prev = -1;
  for (const v of sorted) {
    let gap = v - prev - 1;
    prev = v;
    do {
      let b = gap & 0x7f;
      gap >>>= 7;
      if (gap) b |= 0x80;
      bytes.push(b);
    } while (gap);
  }
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i]! << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    const chars = i + 2 < bytes.length ? 4 : i + 1 < bytes.length ? 3 : 2;
    for (let c = 0; c < chars; c++) out += B64[(n >> (18 - 6 * c)) & 63];
  }
  return out;
}

export function decodeSet(s: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < s.length; i += 4) {
    const chunk = s.slice(i, i + 4);
    let n = 0;
    for (let c = 0; c < 4; c++) n = (n << 6) | (c < chunk.length ? B64.indexOf(chunk[c]!) : 0);
    const count = chunk.length === 4 ? 3 : chunk.length === 3 ? 2 : 1;
    for (let b = 0; b < count; b++) bytes.push((n >> (16 - 8 * b)) & 0xff);
  }
  const out: number[] = [];
  let prev = -1, gap = 0, shift = 0;
  for (const b of bytes) {
    gap |= (b & 0x7f) << shift;
    if (b & 0x80) {
      shift += 7;
      continue;
    }
    prev = prev + gap + 1;
    out.push(prev);
    gap = 0;
    shift = 0;
  }
  return out;
}

// ---- selection ----
export function proteinBandFor(t: Targets): number {
  const pct = (t.proteinG * 4) / Math.max(t.kcalBasket, 1);
  const i = PROTEIN_BANDS.findIndex((b) => b >= pct - 1e-9);
  return i === -1 ? PROTEIN_BANDS.length - 1 : i;
}

export interface Selection {
  cell: CellTuple;
  cellKcal: number;
  variant: Variant;
  foodIds: string[];
  overBudget: boolean;
}

export function selectCell(m: MatrixFile, p: Profile, t: Targets): Selection | null {
  // Households (SPEC §5.10): the cell follows the primary person's kcal; any pregnant or breastfeeding adult picks preg_lact.
  const stage = p.lifeStage !== "none" || (p.members ?? []).some((m) => m.ageYears >= 18 && m.lifeStage !== "none") ? "preg_lact" : "standard";
  const cellKcalTarget = t.kcalBasket / (t.household?.scale ?? 1);
  const band = proteinBandFor(t);
  let candidates = m.cells.filter((c) => c[0] === p.eatingPattern && c[4] === p.macro.presetId && c[3] === band && c[1] === stage);
  // Fallbacks round the protein band UP (a higher-protein set still covers the target) and keep the preset when possible.
  if (!candidates.length && stage === "preg_lact") {
    const preg = m.cells.filter((c) => c[0] === p.eatingPattern && c[1] === "preg_lact");
    const up = preg.filter((c) => c[3] >= band).sort((a, b) => a[3] - b[3] || Number(b[4] === p.macro.presetId) - Number(a[4] === p.macro.presetId));
    candidates = up.length ? up.filter((c) => c[3] === up[0]![3]) : preg.sort((a, b) => b[3] - a[3]);
    const samePreset = candidates.filter((c) => c[4] === p.macro.presetId);
    if (samePreset.length) candidates = samePreset;
  }
  if (!candidates.length) candidates = m.cells.filter((c) => c[0] === p.eatingPattern && c[1] === "standard" && c[4] === p.macro.presetId && c[3] >= band).sort((a, b) => a[3] - b[3]);
  if (!candidates.length) return null;
  const cell = candidates.reduce((best, c) => (Math.abs(c[2] - cellKcalTarget) < Math.abs(best[2] - cellKcalTarget) ? c : best));
  if (cell[5] === "infeasible" || !cell[6].length) return null;
  const weekly = p.budget.amount / (t.weeks);
  const scale = t.kcalBasket / cell[2];
  const order: Variant[] = ["full", "mid", "lean"];
  const sorted = [...cell[6]].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
  const fits = sorted.find((v) => v[2] * scale <= weekly + 0.01);
  const chosen = fits ?? sorted.reduce((a, b) => (a[2] <= b[2] ? a : b));
  return { cell, cellKcal: cell[2], variant: chosen[0], foodIds: decodeSet(m.sets[chosen[1]]!).map((i) => m.foodIds[i]!).filter(Boolean), overBudget: !fits };
}

/** Step 1 (SPEC §5.8): remove disallowed foods, add locked foods and same-group substitutes. */
export function adaptSet(set: string[], p: Profile, foods: Food[], substitutes: Map<string, string[]>): string[] {
  const allowed = new Set(allowedFoods(p, foods).map((f) => f.id));
  const out = new Set<string>();
  for (const id of set) {
    if (allowed.has(id)) out.add(id);
    else for (const s of (substitutes.get(id) ?? []).slice(0, 3)) if (allowed.has(s)) out.add(s);
  }
  for (const l of p.likedFoods) if (l.locked && allowed.has(l.foodId)) out.add(l.foodId);
  // Meal coverage (src/engine/meals.ts): matrix cells are built for the default meals, so a set can miss a role the
  // person needs (or the cell predates meal rows). Add the cheapest allowed foods for any role short of its count.
  const ok = allowedFoods(p, foods);
  const prices = priceTable(ok);
  const perPortion = (f: Food) => prices.get(f.id)!.perGram * portionOf(f);
  for (const n of mealNeeds(p)) {
    const pool = ok.filter((f) => hasRole(f, n.role));
    const want = Math.min(pool.length, n.minFoods + 1);
    let have = pool.filter((f) => out.has(f.id)).length;
    for (const f of pool.filter((x) => !out.has(x.id)).sort((a, b) => perPortion(a) - perPortion(b))) {
      if (have >= want) break;
      out.add(f.id);
      have++;
    }
  }
  return [...out];
}

/**
 * The food data a matrix depends on, as hashed into manifest.foodsHash: everything the solver reads except list
 * labels and meal roles (kitchen), extra package sizes and provenance notes. Meal roles are applied at runtime (adaptSet tops sets up, refine
 * re-solves), so editing a label or role doesn't throw away hours of precomputed sets; a nutrient or price change does.
 */
export function matrixFoodsText(foods: Food[]): string {
  return JSON.stringify(foods.map(({ kitchen: _k, provenance: _p, sizes: _s, ...rest }) => rest));
}

export function substitutesMap(m: MatrixFile): Map<string, string[]> {
  return new Map(m.foodIds.map((id, i) => [id, (m.substitutes[i] ?? []).map((j) => m.foodIds[j]!).filter(Boolean)]));
}
