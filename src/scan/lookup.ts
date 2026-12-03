/**
 * What a scanned barcode is: product lookup on Open Food Facts, package-size parsing, and matching a branded
 * product to one of Kirby's generic foods. Standalone: imports only the Food type.
 *
 * Privacy: the lookup sends the barcode digits and nothing else (no cookies, no referrer, no custom headers).
 */
import { NUTRIENTS, type Allergen, type Food, type NutrientId } from "../data/schema";

export type SizeUnit = "oz" | "lb" | "g" | "kg" | "fl oz" | "ml" | "l" | "ct";
export interface PackageSize {
  amount: number;
  unit: SizeUnit;
}
export interface ScannedProduct {
  code: string;
  /** Product name from the source; "" when the record has none. */
  name: string;
  brand?: string;
  /** raw quantity text from the source, e.g. "28 oz (794 g)" */
  quantityText?: string;
  size?: PackageSize;
  /** Open Food Facts category tags as given, e.g. "en:peanut-butters". */
  categories: string[];
  /** The nutrition label, when the source has one. */
  nutrition?: LabelNutrition;
  /** Allergens the source lists as ingredients. Sources miss some, so the person confirms them. */
  allergens?: Allergen[];
  /** Allergens the source lists as "may contain". */
  traces?: Allergen[];
  /** What the source's ingredient analysis says; absent when it doesn't know. */
  diet?: "vegan" | "vegetarian" | "non-vegetarian";
}

/** A product's nutrition label in Kirby's nutrients and units. Only nutrients the label lists are present. */
export interface LabelNutrition {
  per100g: Partial<Record<NutrientId, number>>;
  /** Grams (or millilitres) in one serving, when the label says. */
  servingG?: number;
  /** The serving as printed, e.g. "1 container (150 g)". */
  servingText?: string;
}

/* ───────────────────────────── package sizes ───────────────────────────── */

const G_PER_OZ = 28.3495;
const G_PER_LB = 453.592;
const ML_PER_FL_OZ = 29.5735;

/** [pattern, unit it is reported in, multiplier into that unit] */
const UNIT_DEFS: Array<[string, SizeUnit, number]> = [
  ["fl\\.?\\s*oz\\.?|fluid\\s+ounces?|floz", "fl oz", 1],
  ["gallons?|gal\\.?", "fl oz", 128],
  ["quarts?|qts?\\.?", "fl oz", 32],
  ["pints?|pts?\\.?", "fl oz", 16],
  ["ounces?|oz\\.?", "oz", 1],
  ["pounds?|lbs?\\.?", "lb", 1],
  ["kilograms?|kilos?|kgs?", "kg", 1],
  ["grams?|grammes?|gr?", "g", 1],
  ["millilit(?:er|re)s?|mls?", "ml", 1],
  ["centilit(?:er|re)s?|cl", "ml", 10],
  ["decilit(?:er|re)s?|dl", "ml", 100],
  ["lit(?:er|re)s?|l", "l", 1],
  ["dozen|doz\\.?", "ct", 12],
  ["count|ct\\.?|pieces?|pcs?\\.?|pack|pk|eggs?", "ct", 1],
];
const UNIT_TESTS = UNIT_DEFS.map(([p, unit, factor]) => ({ re: new RegExp(`^(?:${p})$`), unit, factor }));
const MEASURE_RE = new RegExp(
  `(?:(\\d+)\\s*[x×*]\\s*)?(\\d[\\d,]*(?:\\.\\d+)?|\\.\\d+)\\s*-?\\s*(${UNIT_DEFS.map(([p]) => p).join("|")})(?![a-z])`,
  "g",
);
const US_UNITS: ReadonlySet<SizeUnit> = new Set(["oz", "lb", "fl oz"]);

/** "1,000" → 1000, "1,5" → 1.5, "28" → 28; null when it isn't a number. */
function parseNumber(s: string): number | null {
  let t = s;
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, "");
  else if (/^\d+,\d+$/.test(t)) t = t.replace(",", ".");
  else if (t.includes(",")) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

const tidy = (n: number) => Math.round(n * 1e4) / 1e4;

/**
 * Parses "28 oz", "1 lb", "794 g", "1.5 L", "12 ct", "12 count", "16 FL OZ (473 mL)", "2 x 400 g" (→ total),
 * "1 lb 4 oz" (→ 1.25 lb), "half gallon" (→ 64 fl oz), etc. Prefers US units when both are given, and a weight or
 * volume over a count. null when unparseable.
 */
export function parseQuantity(text: string): PackageSize | null {
  const t = text
    .toLowerCase()
    .replace(/(\d+)\s+(\d+)\/(\d+)/g, (_m, w: string, a: string, b: string) => String(Number(w) + Number(a) / Number(b)))
    .replace(/(\d+)\/(\d+)/g, (_m, a: string, b: string) => String(Number(a) / Number(b)))
    .replace(/\bhalf(?:\s+a)?[\s-]+(?=gallon|pint|quart|pound|dozen|lit|kilo)/g, "0.5 ")
    // A bare "gallon" or "dozen" means one of them.
    .replace(/(\d\s*-?\s*)?\b(gallon|quart|pint|dozen)/g, (_m, n: string | undefined, u: string) => (n ? `${n}${u}` : `1 ${u}`));

  const found: Array<PackageSize & { start: number; end: number }> = [];
  for (const m of t.matchAll(MEASURE_RE)) {
    const n = parseNumber(m[2]!);
    const def = UNIT_TESTS.find((u) => u.re.test(m[3]!));
    if (n === null || !def) continue;
    const amount = n * def.factor * (m[1] ? Number(m[1]) : 1);
    if (!(amount > 0) || !Number.isFinite(amount)) continue;
    found.push({ amount, unit: def.unit, start: m.index, end: m.index + m[0].length });
  }

  // "1 lb 4 oz" is one weight, not two.
  for (let i = 0; i + 1 < found.length; i++) {
    const a = found[i]!, b = found[i + 1]!;
    if (a.unit === "lb" && b.unit === "oz" && b.amount < 16 && /^[\s,]*$/.test(t.slice(a.end, b.start))) {
      a.amount += b.amount / 16;
      found.splice(i + 1, 1);
    }
  }

  const pick = found.find((f) => US_UNITS.has(f.unit)) ?? found.find((f) => f.unit !== "ct") ?? found[0];
  return pick ? { amount: tidy(pick.amount), unit: pick.unit } : null;
}

/** Millilitres in a purchase-unit label such as "gallon", "half gallon" or "32-oz carton" (oz read as fluid ounces). */
function labelMl(label: string): number | null {
  const s = parseQuantity(label);
  if (!s) return null;
  if (s.unit === "fl oz" || s.unit === "oz") return s.amount * ML_PER_FL_OZ;
  if (s.unit === "ml") return s.amount;
  if (s.unit === "l") return s.amount * 1000;
  return null;
}

/** g/ml for a food, from its own purchase units; 1 when they don't say. */
function density(food: Food | undefined): number {
  if (!food) return 1;
  for (const u of food.purchaseUnits) {
    if (u.kind !== "volume") continue;
    const ml = labelMl(u.label);
    if (ml && u.grams / ml >= 0.5 && u.grams / ml <= 1.6) return u.grams / ml;
  }
  // Bottled liquids listed as a package ("16.9-oz bottle", 458 g): when the grams are clearly not the label's
  // ounces as weight, the label is fluid ounces and the pair gives the density (olive oil ≈ 0.92).
  for (const u of food.purchaseUnits) {
    if (u.kind !== "package") continue;
    const s = parseQuantity(u.label);
    if (!s || s.unit !== "oz") continue;
    const asWeight = u.grams / (s.amount * G_PER_OZ);
    const d = u.grams / (s.amount * ML_PER_FL_OZ);
    if (Math.abs(asWeight - 1) > 0.02 && d >= 0.85 && d < 0.98) return d;
  }
  return 1;
}

/** Grams of one item of a food ("large egg" 57 g; else a counted package such as "30-count package" 720 g → 24 g). */
function gramsPerItem(food: Food | undefined): number | null {
  if (!food) return null;
  const item = food.purchaseUnits.find((u) => u.kind === "item");
  if (item) return item.grams;
  for (const u of food.purchaseUnits) {
    const s = parseQuantity(u.label);
    if (s?.unit === "ct" && s.amount > 1) return u.grams / s.amount;
  }
  return null;
}

/**
 * Grams for a size. Weight units convert exactly (oz 28.3495, lb 453.592). Volume units use the food's own
 * purchaseUnits of kind "volume" to derive density when available, else 1 g/ml (fl oz = 29.5735 ml). "ct" uses the
 * food's purchaseUnits of kind "item" grams per item when available. null when it cannot be derived.
 */
export function sizeToGrams(size: PackageSize, food?: Food): number | null {
  const { amount, unit } = size;
  if (!(amount > 0) || !Number.isFinite(amount)) return null;
  let grams: number | null;
  switch (unit) {
    case "g": grams = amount; break;
    case "kg": grams = amount * 1000; break;
    case "oz": grams = amount * G_PER_OZ; break;
    case "lb": grams = amount * G_PER_LB; break;
    case "ml": grams = amount * density(food); break;
    case "l": grams = amount * 1000 * density(food); break;
    case "fl oz": grams = amount * ML_PER_FL_OZ * density(food); break;
    case "ct": {
      const each = gramsPerItem(food);
      grams = each === null ? null : amount * each;
      break;
    }
    default: grams = null;
  }
  return grams === null ? null : Math.round(grams * 10) / 10;
}

const UNIT_TEXT: Record<SizeUnit, string> = { oz: "oz", lb: "lb", g: "g", kg: "kg", "fl oz": "fl oz", ml: "mL", l: "L", ct: "ct" };

/** "28 oz", "1.5 lb", "12 ct" — short label for UI (at most two decimals). */
export function sizeLabel(size: PackageSize): string {
  return `${Math.round(size.amount * 100) / 100} ${UNIT_TEXT[size.unit]}`;
}

/* ───────────────────────────── nutrition label ───────────────────────────── */

/**
 * Open Food Facts nutrient → Kirby nutrient, with the factor from its "_100g" value. Open Food Facts stores every
 * mass in grams per 100 g whatever the label's unit (sodium 0.044 = 44 mg), and energy-kcal in kcal.
 */
const OFF_NUTRIENTS: Array<[string, NutrientId, number]> = [
  ["energy-kcal", "energy_kcal", 1],
  ["proteins", "protein_g", 1],
  ["fat", "fat_g", 1],
  ["saturated-fat", "satfat_g", 1],
  ["carbohydrates", "carb_g", 1],
  ["fiber", "fiber_g", 1],
  ["added-sugars", "added_sugar_g", 1],
  ["calcium", "calcium_mg", 1e3],
  ["iron", "iron_mg", 1e3],
  ["magnesium", "magnesium_mg", 1e3],
  ["phosphorus", "phosphorus_mg", 1e3],
  ["potassium", "potassium_mg", 1e3],
  ["sodium", "sodium_mg", 1e3],
  ["zinc", "zinc_mg", 1e3],
  ["copper", "copper_mg", 1e3],
  ["manganese", "manganese_mg", 1e3],
  ["selenium", "selenium_ug", 1e6],
  ["vitamin-a", "vit_a_ug", 1e6],
  ["vitamin-c", "vit_c_mg", 1e3],
  ["vitamin-b1", "thiamin_mg", 1e3],
  ["vitamin-b2", "riboflavin_mg", 1e3],
  ["vitamin-pp", "niacin_mg", 1e3],
  ["vitamin-b6", "vit_b6_mg", 1e3],
  ["vitamin-b9", "folate_ug", 1e6],
  ["folates", "folate_ug", 1e6],
  ["vitamin-b12", "vit_b12_ug", 1e6],
  ["vitamin-d", "vit_d_ug", 1e6],
  ["vitamin-e", "vit_e_mg", 1e3],
  ["vitamin-k", "vit_k_ug", 1e6],
  ["phylloquinone", "vit_k_ug", 1e6],
  ["choline", "choline_mg", 1e3],
  ["iodine", "iodine_ug", 1e6],
];
/** What a label has to list before Kirby can plan with the product. */
export const LABEL_CORE: NutrientId[] = ["energy_kcal", "protein_g", "fat_g", "carb_g"];

const round = (v: number) => Number(v.toPrecision(4));

/**
 * Reads Open Food Facts "nutriments" into Kirby's nutrients, per 100 g. A nutrient is present only when the record
 * has a usable number for it: per 100 g, or per serving with a serving weight. undefined when nothing is usable.
 */
export function parseNutriments(raw: unknown, serving?: { quantity?: unknown; unit?: unknown; text?: unknown }): LabelNutrition | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const n = raw as Record<string, unknown>;
  const num = (v: unknown): number | null => {
    const x = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
    return Number.isFinite(x) && x >= 0 ? x : null;
  };
  const servingQty = num(serving?.quantity);
  const servingUnit = typeof serving?.unit === "string" ? serving.unit.toLowerCase() : "g";
  const servingG = servingQty && servingQty > 0 && servingQty <= 2000 && (servingUnit === "g" || servingUnit === "ml") ? servingQty : undefined;
  /** Grams (kcal for energy) per 100 g. */
  const per100 = (key: string): number | null => {
    const direct = num(n[`${key}_100g`]);
    if (direct !== null) return direct;
    const perServing = num(n[`${key}_serving`]);
    return perServing !== null && servingG ? (perServing / servingG) * 100 : null;
  };
  const out: Partial<Record<NutrientId, number>> = {};
  for (const [key, id, factor] of OFF_NUTRIENTS) {
    if (out[id] !== undefined) continue;
    const v = per100(key);
    // More than 100 g of anything in 100 g (or 900 kcal) is a data-entry mistake, not a label.
    if (v === null || (id === "energy_kcal" ? v > 900 : v > 100)) continue;
    out[id] = round(v * factor);
  }
  if (out.energy_kcal === undefined) {
    const kj = per100("energy-kj") ?? per100("energy");
    if (kj !== null && kj <= 3766) out.energy_kcal = round(kj / 4.184);
  }
  if (out.sodium_mg === undefined) {
    const salt = per100("salt");
    if (salt !== null && salt <= 100) out.sodium_mg = round((salt / 2.5) * 1e3);
  }
  // Open Food Facts estimates added sugar from the ingredients when the label has none, and the estimate can exceed
  // the label's own sugars or carbohydrate. Added sugar is never more than either.
  if (out.added_sugar_g !== undefined) {
    const sugars = per100("sugars");
    out.added_sugar_g = Math.min(out.added_sugar_g, sugars !== null ? round(sugars) : Infinity, out.carb_g ?? Infinity);
  }
  const epa = per100("eicosapentaenoic-acid"), dha = per100("docosahexaenoic-acid");
  if (epa !== null || dha !== null) out.epa_dha_mg = round(((epa ?? 0) + (dha ?? 0)) * 1e3);
  if (!NUTRIENTS.some((k) => out[k] !== undefined)) return undefined;
  const servingText = text(serving?.text);
  return { per100g: out, ...(servingG ? { servingG } : {}), ...(servingText ? { servingText: servingText.slice(0, 60) } : {}) };
}

/** Whether a label says enough (calories, protein, fat, carbohydrate) for Kirby to plan with the product. */
export const labelIsPlannable = (n: LabelNutrition | undefined): n is LabelNutrition => Boolean(n) && LABEL_CORE.every((k) => n!.per100g[k] !== undefined);

const OFF_ALLERGENS: Record<string, Allergen> = {
  milk: "milk", eggs: "egg", fish: "fish", crustaceans: "shellfish", molluscs: "shellfish", nuts: "tree_nut", peanuts: "peanut",
  gluten: "wheat", wheat: "wheat", soybeans: "soy", "sesame-seeds": "sesame",
};
function allergensFrom(tags: unknown): Allergen[] {
  if (!Array.isArray(tags)) return [];
  const out = new Set<Allergen>();
  for (const t of tags) {
    const a = typeof t === "string" ? OFF_ALLERGENS[t.replace(/^[a-z]{2,3}:/i, "").toLowerCase()] : undefined;
    if (a) out.add(a);
  }
  return [...out];
}
function dietFrom(tags: unknown): ScannedProduct["diet"] {
  if (!Array.isArray(tags)) return undefined;
  if (tags.includes("en:non-vegetarian")) return "non-vegetarian";
  if (tags.includes("en:vegan")) return "vegan";
  if (tags.includes("en:vegetarian")) return "vegetarian";
  return undefined;
}

/* ───────────────────────────── product lookup ───────────────────────────── */

const LOOKUP_TIMEOUT_MS = 8000;
const LOOKUP_FIELDS = "product_name,brands,quantity,categories_tags,nutriments,serving_size,serving_quantity,serving_quantity_unit,allergens_tags,traces_tags,ingredients_analysis_tags";

/** A lookup that reached no usable answer. `status` is the HTTP status when the server answered with an error. */
export class LookupError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "LookupError";
    this.status = status;
  }
}

const text = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim() : undefined);

/**
 * GET https://world.openfoodfacts.org/api/v2/product/{code}.json?fields=… (name, brand, size, categories, nutrition
 * label, serving, allergens, ingredient analysis; credentials: "omit", no referrer, no custom headers). Resolves null when the product is not found (status 0 / 404).
 * Throws on network failure, other HTTP errors (LookupError with `status`, e.g. 429 when rate-limited), an
 * unreadable response, or a code that is not 8 to 14 digits. 8 s timeout via AbortController. `fetchImpl` is for tests.
 */
export async function lookupProduct(code: string, fetchImpl: typeof fetch = fetch): Promise<ScannedProduct | null> {
  // Only digits ever go into the URL.
  if (!/^\d{8,14}$/.test(code)) throw new LookupError("Not a barcode number");
  const url = `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${LOOKUP_FIELDS}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
  try {
    let res: Response;
    try {
      res = await fetchImpl(url, { method: "GET", credentials: "omit", referrerPolicy: "no-referrer", signal: controller.signal });
    } catch (e) {
      throw new LookupError(controller.signal.aborted ? "The lookup timed out" : `The lookup could not reach Open Food Facts: ${e instanceof Error ? e.message : String(e)}`);
    }
    if (res.status === 404) return null;
    if (!res.ok) throw new LookupError(`Open Food Facts answered ${res.status}`, res.status);
    let body: unknown;
    try {
      body = await res.json();
    } catch {
      throw new LookupError(controller.signal.aborted ? "The lookup timed out" : "Open Food Facts sent an unreadable answer");
    }
    if (!body || typeof body !== "object") throw new LookupError("Open Food Facts sent an unreadable answer");
    const { status, product } = body as { status?: unknown; product?: unknown };
    if (status === 0 || status === "0") return null;
    if (!product || typeof product !== "object") throw new LookupError("Open Food Facts sent an unreadable answer");
    const p = product as Record<string, unknown>;
    const quantityText = text(p.quantity);
    const out: ScannedProduct = {
      code,
      name: text(p.product_name) ?? "",
      categories: Array.isArray(p.categories_tags) ? p.categories_tags.filter((c): c is string => typeof c === "string") : [],
    };
    const brand = text(text(p.brands)?.split(",")[0]);
    if (brand) out.brand = brand;
    if (quantityText) {
      out.quantityText = quantityText;
      const size = parseQuantity(quantityText);
      if (size) out.size = size;
    }
    const nutrition = parseNutriments(p.nutriments, { quantity: p.serving_quantity, unit: p.serving_quantity_unit, text: p.serving_size });
    if (nutrition) out.nutrition = nutrition;
    const allergens = allergensFrom(p.allergens_tags), traces = allergensFrom(p.traces_tags).filter((a) => !allergens.includes(a));
    if (allergens.length) out.allergens = allergens;
    if (traces.length) out.traces = traces;
    const diet = dietFrom(p.ingredients_analysis_tags);
    if (diet) out.diet = diet;
    return out;
  } finally {
    clearTimeout(timer);
  }
}

/* ───────────────────────────── matching to Kirby foods ───────────────────────────── */

/** Spelling and phrasing made uniform before words are compared (applied to lower-case text). */
const REWRITES: Array<[RegExp, string]> = [
  [/['’`]/g, ""],
  [/(\d+)\s*%/g, " $1pct "],
  [/\b(\d+)\s*percent\b/g, " $1pct "],
  [/yoghurt/g, "yogurt"],
  [/garbanzos?(\s+beans?)?/g, "chickpea"],
  [/chick\s+peas?/g, "chickpea"],
  [/porridge|oatmeal/g, "oats"],
  [/old[\s-]fashioned/g, "rolled"],
  [/soya/g, "soy"],
  [/soymilk/g, "soy milk"],
  [/sweetcorn/g, "sweet corn"],
  [/capsicum/g, "bell pepper"],
  [/\b(spaghetti|penne|macaroni|rotini|fusilli|linguine|fettuccine|rigatoni|farfalle|elbows)\b/g, "$1 pasta"],
  [/whole[\s-]?wheat|wholemeal|whole[\s-]meal/g, "wholewheat"],
  [/whole[\s-]?grain/g, "wholegrain"],
  [/dry[\s-]roasted/g, "roasted"],
  [/low[\s-]?fat|reduced[\s-]fat|semi[\s-]skimmed/g, "lowfat"],
  [/non[\s-]?fat|fat[\s-]free|skimmed|skim\b/g, "nonfat"],
  [/part[\s-]skim/g, "partskim"],
  [/tinned/g, "canned"],
  [/dried/g, "dry"],
  [/creamy/g, "smooth"],
  [/pepitas?/g, "pumpkin seed"],
  [/flax\s+seeds?|linseeds?/g, "flaxseed"],
  [/cremini|baby\s+bellas?|portabell[ao]/g, "crimini"],
  [/cheerios/g, "cheerio cereal"],
  [/\byams?\b/g, "sweet potato"],
  [/\bprawns?\b/g, "shrimp"],
  [/\bfillets?\b|\bfilets?\b/g, "fillet"],
];

const STOPWORDS = new Set([
  "a", "an", "and", "or", "the", "of", "in", "with", "for", "to", "from", "no", "not", "added", "style", "product", "food",
  "their", "based", "100pct", "organic", "natural", "original", "classic", "premium", "brand", "fancy", "grade", "new",
]);
const FORMS = new Set(["canned", "frozen", "dry", "fresh"]);

function stem(w: string): string {
  if (w.length <= 3 || /\d/.test(w)) return w;
  if (w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (/(oes|ches|shes|xes|sses)$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s") && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
  return w;
}

function tokenize(s: string): string[] {
  let t = s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  for (const [re, to] of REWRITES) t = t.replace(re, to);
  return t.split(/[^a-z0-9]+/).filter((w) => w && !STOPWORDS.has(w)).map(stem);
}

/**
 * Words in a product name that make it a different food unless the Kirby food has the word too:
 * "peanut butter" is not peanuts, "tomato sauce" is not canned tomatoes, "rice cakes" are not rice.
 */
const BLOCKERS = new Set([
  "sauce", "soup", "juice", "milk", "butter", "oil", "flour", "chip", "crisp", "cracker", "cookie", "cake", "bar", "candy",
  "chocolate", "cereal", "granola", "bread", "bun", "bagel", "muffin", "pasta", "noodle", "tortilla", "drink", "beverage",
  "smoothie", "shake", "jam", "jelly", "preserve", "syrup", "powder", "extract", "paste", "ketchup", "salsa", "hummus",
  "dip", "dressing", "seasoning", "spice", "mix", "pie", "pizza", "burger", "sausage", "nugget", "jerky", "bacon", "broth",
  "stock", "vinegar", "spread", "cheese", "yogurt", "cream", "tea", "coffee", "snack", "puff", "fries", "flake", "seed",
  "protein", "salad", "dinner", "meal", "bowl", "pickle", "pickled", "relish", "stuffing", "gravy", "starch", "water",
  "soda", "cola", "wine", "beer", "sorbet", "pudding", "gelatin", "tofu", "tempeh", "egg", "ramen", "popcorn", "cup",
]);

/**
 * Words that change what a product is but name no Kirby food ("coconut milk", "goat cheese", "black-eyed peas").
 * They count against a match the same way another Kirby food's name does.
 */
const FOREIGN = new Set([
  "coconut", "cashew", "hemp", "goat", "sheep", "condensed", "evaporated", "buttermilk", "eyed", "snap", "snow", "wasabi",
  "pistachio", "pecan", "hazelnut", "macadamia", "sesame", "navy", "lima", "cannellini", "refried", "baked", "wild",
  "rye", "sourdough", "swiss", "parmesan", "feta", "provolone", "colby", "jack", "gouda", "cream",
  "turkey", "pork", "beef", "chicken", "lamb", "duck", "bison", "veggie", "vegan", "imitation", "flavored", "sweetened",
  "vanilla", "strawberry", "honey", "cinnamon", "maple", "pineapple", "mango", "cherry", "lemon", "lime", "grapefruit",
  "mandarin", "clementine", "tangerine", "plantain", "jalapeno", "chili", "cayenne", "habanero", "poblano", "banana",
  "rice", "oat", "almond", "soy", "pea", "trout", "mackerel", "anchovy", "herring", "crab", "lobster", "clam", "oyster",
  "wing", "drumstick", "tender", "nugget", "breaded", "smoked", "cured", "margarine", "ghee", "sea", "kosher",
  "himalayan", "garlic", "onion", "celery",
]);

/**
 * Per-food help where the first part of the name is not what a label says. `cores` replaces the default
 * (the words before the first comma): each entry is a phrase that, when all its words are present, makes the food
 * a candidate. `extra` adds words that favour this food among candidates; `bias` breaks a tie. Ids not in the foods list are ignored,
 * and foods not listed here still match on their own name.
 */
const HINTS: Record<string, { cores?: string[]; extra?: string; bias?: number }> = {
  "pork-loin-chops": { cores: ["pork chop", "pork loin"] },
  eggs: { extra: "dozen" },
  "tuna-light-canned": { extra: "chunk skipjack" },
  "tuna-albacore-canned": { cores: ["tuna", "albacore"], extra: "white solid" },
  "salmon-canned": { extra: "alaska alaskan" },
  "tilapia-frozen": { cores: ["tilapia"] },
  "cod-frozen": { cores: ["cod"] },
  "milk-1pct": { extra: "lowfat 1pct" },
  cheddar: { cores: ["cheddar"], extra: "sharp mild" },
  "mozzarella-part-skim": { cores: ["mozzarella"], extra: "partskim" },
  "cottage-cheese-1pct": { extra: "lowfat 1pct" },
  "peanut-butter": { extra: "smooth" },
  "sunflower-seeds": { cores: ["sunflower seed", "sunflower kernel"] },
  "pumpkin-seeds": { cores: ["pumpkin seed"] },
  "chia-seeds": { cores: ["chia"] },
  "flaxseed-ground": { cores: ["flaxseed", "flax"], extra: "meal milled" },
  "oats-rolled": { extra: "quick rolled" },
  "white-rice-enriched": { cores: ["white rice", "rice"], extra: "long grain" },
  // Pasta with nothing said about the flour is the enriched kind.
  "pasta-enriched": { extra: "semolina durum", bias: 0.1 },
  "fortified-cereal": { cores: ["cereal"], extra: "cheerio oat toasted" },
  "sweet-potatoes": { cores: ["sweet potato"] },
  "collards-frozen": { cores: ["collard"] },
  romaine: { cores: ["romaine"] },
  "tomatoes-canned": { extra: "diced crushed peeled whole stewed" },
  "pumpkin-canned": { cores: ["pumpkin"], extra: "puree pure" },
  "peas-frozen": { cores: ["green pea", "sweet pea", "pea"] },
  "corn-frozen": { cores: ["corn"], extra: "kernel" },
  "mushrooms-white": { extra: "button sliced" },
  "mushrooms-crimini-uv": { extra: "crimini" },
  "salt-iodized": { extra: "table" },
  "whey-protein": { cores: ["whey"] },
};

interface FoodProfile {
  food: Food;
  cores: string[][];
  tokens: Set<string>;
  forms: Set<string>;
  bias: number;
}
interface Index {
  profiles: FoodProfile[];
  idf: Map<string, number>;
  maxIdf: number;
  coreVocab: Set<string>;
}

const indexCache = new WeakMap<Food[], Index>();

function buildIndex(foods: Food[]): Index {
  const cached = indexCache.get(foods);
  if (cached) return cached;
  const profiles = foods.map((food): FoodProfile => {
    const plain = food.name.replace(/\([^)]*\)/g, " ");
    const hint = HINTS[food.id];
    const cores = (hint?.cores ?? [plain.split(",")[0]!]).map(tokenize).filter((c) => c.length > 0);
    const all = [...tokenize(plain), ...tokenize(food.id.replace(/-/g, " ")), ...tokenize(hint?.extra ?? ""), ...cores.flat()];
    return { food, cores, tokens: new Set(all), forms: new Set(all.filter((t) => FORMS.has(t))), bias: hint?.bias ?? 0 };
  });
  const df = new Map<string, number>();
  for (const p of profiles) for (const t of p.tokens) df.set(t, (df.get(t) ?? 0) + 1);
  const maxIdf = Math.log(foods.length + 1);
  const idf = new Map([...df].map(([t, n]) => [t, Math.log((foods.length + 1) / n)]));
  const index = { profiles, idf, maxIdf, coreVocab: new Set(profiles.flatMap((p) => p.cores.flat())) };
  indexCache.set(foods, index);
  return index;
}

/**
 * Kirby foods this product most likely is, best first (max 5), using the product name + categories against
 * Food.name / Food.id words. Returns [] when nothing scores reasonably.
 *
 * A food is a candidate when its core words (e.g. "peanut" + "butter") are all in the product name, or in one
 * category tag that the food fully explains ("en:canned-salmons"). Candidates are ranked by how distinctive the
 * matched words are, with extra credit for matching details ("1%", "whole-wheat", "frozen") and marks against
 * words that point at a different food ("almond milk", "sweet potatoes", "tomato sauce").
 */
export function matchFoods(product: Pick<ScannedProduct, "name" | "categories">, foods: Food[]): Food[] {
  return rank(product, foods, false);
}

/**
 * Kirby foods a product resembles, best first (max 5): the same candidates as matchFoods, without ruling one out
 * for the words that make the product a different food ("vanilla" yogurt is still most like plain yogurt). For
 * borrowing a food group, serving size and shelf life, not for saying what the product is.
 */
export function similarFoods(product: Pick<ScannedProduct, "name" | "categories">, foods: Food[]): Food[] {
  return rank(product, foods, true);
}

function rank(product: Pick<ScannedProduct, "name" | "categories">, foods: Food[], loose: boolean): Food[] {
  const { profiles, idf, maxIdf, coreVocab } = buildIndex(foods);
  const weight = (t: string) => idf.get(t) ?? maxIdf;

  const nameTokens = new Set(tokenize(product.name));
  // "in water", "in olive oil", "in juice" describe the packing, not the food: they can add to a match (sardines
  // in oil) but never make one (olive oil) or count against one.
  const unpacked = new Set(tokenize(product.name.toLowerCase().replace(/\b(in|with)\s+(\w+\s+){0,2}?(oil|water|juice|brine|syrup)\b/g, " ")));
  const categoryTokens = product.categories.map((c) => new Set(tokenize(c.replace(/^[a-z]{2,3}:/i, "").replace(/-/g, " "))));
  const anyCategory = new Set(categoryTokens.flatMap((c) => [...c]));
  const productForms = new Set([...nameTokens, ...anyCategory].filter((t) => FORMS.has(t)));

  const scored: Array<{ food: Food; score: number; order: number }> = [];
  profiles.forEach((p, order) => {
    if ([...unpacked].some((t) => BLOCKERS.has(t) && !p.tokens.has(t))) return;

    const coreWeight = (core: string[]) => core.reduce((s, t) => s + weight(t), 0) * 2;
    let base = 0;
    let core: string[] = [];
    for (const c of p.cores) {
      if (c.every((t) => unpacked.has(t)) && coreWeight(c) > base) {
        base = coreWeight(c);
        core = c;
      }
    }
    if (!base) {
      // Name says too little ("Creamy", "Chunk Light"): fall back to a category the food fully explains.
      for (const c of p.cores) {
        const hit = categoryTokens.some((cat) => cat.size > 0 && c.every((t) => cat.has(t)) && (loose || [...cat].every((t) => p.tokens.has(t))));
        if (hit && coreWeight(c) * 0.6 > base) {
          base = coreWeight(c) * 0.6;
          core = c;
        }
      }
    }
    if (!base) return;

    let score = base + p.bias;
    for (const t of p.tokens) {
      if (core.includes(t) || FORMS.has(t)) continue;
      if (nameTokens.has(t)) score += weight(t) * 0.5;
      else if (anyCategory.has(t)) score += weight(t) * 0.25;
    }
    for (const t of unpacked) {
      if (p.tokens.has(t) || FORMS.has(t)) continue;
      if (coreVocab.has(t) || FOREIGN.has(t)) score -= weight(t);
      else if (idf.has(t)) score -= weight(t) * 0.5;
    }
    if (productForms.size && p.forms.size) score += [...p.forms].some((f) => productForms.has(f)) ? 1.5 : -2.5;

    if (loose || score >= base * 0.6) scored.push({ food: p.food, score, order });
  });

  scored.sort((a, b) => b.score - a.score || a.order - b.order);
  const top = scored[0]?.score ?? 0;
  return scored.filter((s) => loose || s.score >= top * 0.5).slice(0, 5).map((s) => s.food);
}
