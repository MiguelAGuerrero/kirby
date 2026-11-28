/**
 * Supplement doses (SPEC §5.13). Kirby doesn't know the user's product, so it assumes a typical label amount per day
 * for each kind and lets the user edit it. Doses count toward minimums and against upper limits.
 * Typical amounts are product conventions, not reference values: the UI says "check your label".
 */
import type { NutrientId } from "../data/schema";
import type { Profile, SupplementKind } from "./types";

export type Dose = Partial<Record<NutrientId, number>>;

export const DEFAULT_DOSES: Record<SupplementKind, Dose> = {
  b12: { vit_b12_ug: 250 },
  vit_d: { vit_d_ug: 25 }, // 1,000 IU
  // Prenatal: 800 µg folic acid (= 1,360 µg DFE), 27 mg iron, 10 µg vitamin D, 150 µg iodine.
  prenatal: { folic_acid_ug: 800, folate_ug: 1360, iron_mg: 27, vit_d_ug: 10, iodine_ug: 150 },
  calcium: { calcium_mg: 500 },
  fish_oil: { epa_dha_mg: 300 }, // one 1,000 mg fish-oil capsule
  // Adult multivitamin (about 100% DV; iron 18 mg = the DV): vitamin A 900 µg RAE of which half preformed; folic acid 400 µg (665 µg DFE).
  multivitamin: { vit_a_ug: 900, retinol_ug: 450, vit_c_mg: 90, vit_d_ug: 20, vit_e_mg: 13.5, vit_b6_mg: 1.7, vit_b12_ug: 6, thiamin_mg: 1.2, riboflavin_mg: 1.3, niacin_mg: 16, folate_ug: 665, folic_acid_ug: 400, zinc_mg: 11, iron_mg: 18, iodine_ug: 150, selenium_ug: 55 },
  iron: { iron_mg: 65 }, // 325 mg ferrous sulfate tablet
};

export const SUPPLEMENT_LABEL: Record<SupplementKind, string> = {
  b12: "B12", vit_d: "Vitamin D", prenatal: "Prenatal", calcium: "Calcium", fish_oil: "Fish or algae oil", multivitamin: "Multivitamin", iron: "Iron",
};

/** The dose Kirby assumes for one supplement: the user's edits over the typical amounts. */
export function doseOf(p: Pick<Profile, "supplementDoses">, kind: SupplementKind): Dose {
  return { ...DEFAULT_DOSES[kind], ...(p.supplementDoses?.[kind] ?? {}) };
}

/** Total daily supplement intake per nutrient for this person. */
export function supplementTotals(p: Pick<Profile, "supplements" | "supplementDoses">): Dose {
  const out: Dose = {};
  for (const kind of p.supplements) for (const [n, v] of Object.entries(doseOf(p, kind)) as Array<[NutrientId, number]>) if (v > 0) out[n] = (out[n] ?? 0) + v;
  return out;
}
