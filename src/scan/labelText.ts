/**
 * Reads the text of a photographed US Nutrition Facts panel into amounts per serving. Standalone and pure: the text
 * comes from on-device recognition (./ocr.ts), which misreads characters, so this is tolerant and the result is
 * always shown to the person to check. A nutrient it can't read with some confidence is left out, never guessed.
 */
import type { NutrientId } from "../data/schema";

export interface ReadLabel {
  /** Grams (or millilitres) in one serving, when the panel's serving size could be read. */
  servingG?: number;
  /** Servings in the package ("8 servings per container", "Servings Per Container about 18"). */
  servings?: number;
  /** Amount per serving, in Kirby's unit for each nutrient. */
  perServing: Partial<Record<NutrientId, number>>;
}

type Unit = "g" | "mg" | "ug" | "kcal";
interface Spec {
  id: NutrientId;
  /** Matches the nutrient's name on the panel (lower-case text). */
  name: RegExp;
  unit: Unit;
  /** FDA Daily Value in the nutrient's unit, to check a doubtful reading against the % column. */
  dv?: number;
}

/** Order matters only for readability: each name is searched for on every line. */
const SPECS: Spec[] = [
  { id: "fat_g", name: /total\s*fat/, unit: "g", dv: 78 },
  { id: "satfat_g", name: /sat(?:urated|\.)?\s*fat/, unit: "g", dv: 20 },
  { id: "sodium_mg", name: /sodium/, unit: "mg", dv: 2300 },
  { id: "carb_g", name: /(?<!other\s)(?:total\s*)?carb(?:ohydrates?|s|\.)?/, unit: "g", dv: 275 },
  { id: "fiber_g", name: /(?<!soluble\s)(?:dietary\s*)?fib(?:er|re)/, unit: "g", dv: 28 },
  { id: "protein_g", name: /protein/, unit: "g", dv: 50 },
  { id: "calcium_mg", name: /calcium/, unit: "mg", dv: 1300 },
  { id: "iron_mg", name: /iron/, unit: "mg", dv: 18 },
  { id: "potassium_mg", name: /potas(?:sium|\.)?/, unit: "mg", dv: 4700 },
  { id: "magnesium_mg", name: /magnesium/, unit: "mg", dv: 420 },
  { id: "phosphorus_mg", name: /phosphorus/, unit: "mg", dv: 1250 },
  { id: "zinc_mg", name: /zinc/, unit: "mg", dv: 11 },
  { id: "copper_mg", name: /copper/, unit: "mg", dv: 0.9 },
  { id: "manganese_mg", name: /manganese/, unit: "mg", dv: 2.3 },
  { id: "selenium_ug", name: /selenium/, unit: "ug", dv: 55 },
  { id: "iodine_ug", name: /iodine/, unit: "ug", dv: 150 },
  { id: "choline_mg", name: /choline/, unit: "mg", dv: 550 },
  { id: "vit_a_ug", name: /vit(?:amin|\.)?\s*a\b/, unit: "ug", dv: 900 },
  { id: "vit_c_mg", name: /vit(?:amin|\.)?\s*c\b/, unit: "mg", dv: 90 },
  { id: "vit_d_ug", name: /vit(?:amin|\.)?\s*d\b/, unit: "ug", dv: 20 },
  { id: "vit_e_mg", name: /vit(?:amin|\.)?\s*e\b/, unit: "mg", dv: 15 },
  { id: "vit_k_ug", name: /vit(?:amin|\.)?\s*k\b/, unit: "ug", dv: 120 },
  { id: "vit_b6_mg", name: /vit(?:amin|\.)?\s*b\s*[6₆]/, unit: "mg", dv: 1.7 },
  { id: "vit_b12_ug", name: /vit(?:amin|\.)?\s*b\s*(?:12|₁₂)/, unit: "ug", dv: 2.4 },
  { id: "thiamin_mg", name: /thiamine?/, unit: "mg", dv: 1.2 },
  { id: "riboflavin_mg", name: /riboflavin/, unit: "mg", dv: 1.3 },
  { id: "niacin_mg", name: /niacin/, unit: "mg", dv: 16 },
  { id: "folate_ug", name: /folate|folic\s*acid/, unit: "ug", dv: 400 },
];

const TO_G: Record<string, number> = { g: 1, mg: 1e-3, mcg: 1e-6, ug: 1e-6, "µg": 1e-6, "μg": 1e-6 };
const FROM_G: Record<Unit, number> = { g: 1, mg: 1e3, ug: 1e6, kcal: 1 };
/** International Units on older panels, to Kirby's unit. */
const IU: Partial<Record<NutrientId, number>> = { vit_a_ug: 0.3, vit_d_ug: 0.025, vit_e_mg: 0.67 };

/** A number with an optional unit; "<1g" and "less than 1g" read as the number. */
const VALUE = /^[\s:.·•*-]*(?:less\s*than|<)?\s*(\d+(?:[.,]\d+)?)\s*(mcg|µg|μg|ug|mg|iu|g|%)?/;
const round = (v: number) => Number(v.toPrecision(4));

/** Text recognition's usual slips, undone where they are unambiguous. */
function tidy(text: string): string {
  return text
    .toLowerCase()
    .replace(/[|]/g, " ")
    // "Og", "Omg", "Ong" are a zero before a unit.
    .replace(/(^|[\s(])o\s?(mcg|mg|ng|g)\b/g, (_m, pre: string, u: string) => `${pre}0${u === "ng" ? "mg" : u}`)
    .replace(/(\d)\s?(mq|rng|ng)\b/g, "$1mg")
    .replace(/(\d)\s?meg\b/g, "$1mcg")
    .replace(/(\d)o\b/g, "$10")
    .replace(/\bb\s*,,/g, "b12")
    .replace(/[ \t]+/g, " ");
}

/**
 * The amount after a nutrient's name. A bare number (no unit read) is doubtful, because "g" is often read as "9"
 * or "0" ("29g" → "299"): the % Daily Value on the same line decides when it can, otherwise a trailing 9 is taken
 * as the "g". A reading that disagrees wildly with its own % Daily Value is left out.
 */
function amountAfter(rest: string, spec: Spec): number | null {
  const m = VALUE.exec(rest);
  if (!m) return null;
  const raw = m[1]!.replace(",", ".");
  const unit = m[2];
  if (unit === "%") return null; // older panels give vitamins as a percentage only
  const pct = /(\d{1,3})\s?%/.exec(rest.slice(m[0].length, m[0].length + 14));
  const expected = pct && spec.dv ? (Number(pct[1]) / 100) * spec.dv : null;
  const fits = (v: number) => expected !== null && Math.abs(v - expected) <= Math.max(expected * 0.35, spec.dv! * 0.012);

  let value: number;
  if (unit === "iu") {
    const k = IU[spec.id];
    if (!k) return null;
    value = Number(raw) * k;
  } else if (unit) {
    value = Number(raw) * TO_G[unit]! * FROM_G[spec.unit];
  } else {
    const whole = Number(raw);
    const cut = raw.length > 1 && /[90]$/.test(raw) ? Number(raw.slice(0, -1).replace(/\.$/, "")) : null;
    // Labels don't print hundredths, so "0.59" is "0.5g" whenever that fits too.
    if (cut !== null && expected !== null) value = fits(cut) && (!fits(whole) || /\.\d\d$/.test(raw)) ? cut : whole;
    else value = cut !== null && spec.unit === "g" && raw.endsWith("9") ? cut : whole;
  }
  if (!Number.isFinite(value) || value < 0) return null;
  // Four times its own % Daily Value (or a quarter) is a misread digit, not a label.
  if (expected !== null && expected > 0 && value > 0 && (value / expected > 4 || expected / value > 4)) return null;
  return round(value);
}

export function parseLabelText(text: string): ReadLabel {
  const t = tidy(text);
  const lines = t.split(/\n+/);
  const out: Partial<Record<NutrientId, number>> = {};

  for (const line of lines) {
    for (const spec of SPECS) {
      if (out[spec.id] !== undefined) continue;
      const m = spec.name.exec(line);
      if (!m) continue;
      const v = amountAfter(line.slice(m.index + m[0].length), spec);
      if (v !== null) out[spec.id] = v;
    }
    // "Calories 80", not "Calories from Fat 15" and not the footnote's "2,000 calorie diet".
    if (out.energy_kcal === undefined) {
      const c = /calories(?!\s*from)\s*[:.]?\s*(\d{1,4})(?![\d,])/.exec(line);
      if (c && Number(c[1]) <= 2000) out.energy_kcal = Number(c[1]);
    }
    // "Includes 5g Added Sugars": the amount comes first.
    if (out.added_sugar_g === undefined) {
      const a = /incl(?:udes|\.)?\s*(\d+(?:\.\d+)?)\s*(g|9)?\s*added\s*sugars?/.exec(line);
      if (a) out.added_sugar_g = Number(a[1]);
    }
  }
  // Calories that the macros can't come close to are a misread ("100" → "500"): leave them for the person.
  if (out.energy_kcal !== undefined && out.fat_g !== undefined && out.carb_g !== undefined && out.protein_g !== undefined) {
    const est = out.fat_g * 9 + out.carb_g * 4 + out.protein_g * 4;
    if (Math.abs(out.energy_kcal - est) > Math.max(40, est * 0.35)) delete out.energy_kcal;
  }
  if (out.added_sugar_g !== undefined && out.carb_g !== undefined && out.added_sugar_g > out.carb_g) delete out.added_sugar_g;
  if (out.satfat_g !== undefined && out.fat_g !== undefined && out.satfat_g > out.fat_g) delete out.satfat_g;

  const result: ReadLabel = { perServing: out };
  const serving = /serving\s*size[^\n]*/.exec(t)?.[0] ?? "";
  const grams = /(\d+(?:\.\d+)?)\s?(g|ml)\b/.exec(serving);
  const oz = /(\d+(?:\.\d+)?)\s?(fl\.?\s?)?[o0]z\b/.exec(serving);
  // "(55g)" read as "559)": the weight is the last thing in the brackets, and its "g" became a 9.
  const slipped = /(\d+(?:\.\d+)?)9\s*\)/.exec(serving);
  const g = grams ? Number(grams[1]) : slipped ? Number(slipped[1]) : oz ? Math.round(Number(oz[1]) * (oz[2] ? 29.57 : 28.35)) : null;
  if (g && g > 0 && g <= 2000) result.servingG = g;
  const per = /(\d+(?:\.\d+)?)[ \t]*servings?\s*per\s*(?:container|package|pack|bag|box|can|bottle)/.exec(t)
    ?? /servings?\s*per\s*(?:container|package|pack|bag|box|can|bottle)\s*[:.]?\s*(?:about|approx\.?|usually)?\s*(\d+(?:\.\d+)?)/.exec(t);
  const n = per ? Number(per[1]) : null;
  if (n && n > 0 && n <= 500) result.servings = n;
  return result;
}
