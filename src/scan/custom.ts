/**
 * A scanned product as a food of its own: its label's nutrients, with everything a label doesn't say (food group,
 * serving size, shelf life) borrowed from the Kirby food it is most like. Standalone: no app or store imports.
 */
import { EATING_PATTERNS, NUTRIENTS, type Allergen, type EatingPattern, type Food, type NutrientId } from "../data/schema";
import { labelIsPlannable, type ScannedProduct } from "./lookup";

export interface CustomFoodInput {
  product: ScannedProduct;
  /** Where the label's numbers came from; Open Food Facts unless said. */
  source?: "openfoodfacts" | "photo" | "typed";
  name: string;
  /** The Kirby food it is most like; null when it's like nothing Kirby has. */
  like: Food | null;
  /** Servings in the package, as the label says. */
  servings?: number;
  /** Allergens it contains, as the person confirmed them. */
  allergens: Allergen[];
  /** The package: its printed size and its weight in grams. */
  sizeLabel: string;
  grams: number;
  /** Price for one package; without it the borrowed food's average price per gram is used (so `like` is required). */
  price?: number;
  store?: string;
  /** Local day, YYYY-MM-DD. */
  date: string;
  /** Ids already taken, so the new food gets one of its own. */
  takenIds?: Iterable<string>;
}

const ALL: EatingPattern[] = [...EATING_PATTERNS];

/** Eating patterns a product fits: what the borrowed food fits, narrowed by its allergens and the source's ingredient analysis. */
export function patternsFor(product: Pick<ScannedProduct, "diet">, like: Food | null, allergens: Allergen[]): EatingPattern[] {
  // Nothing known about the ingredients and nothing to borrow from: only an omnivore can be sure.
  let ok: EatingPattern[] = like ? [...like.tags.patternOk] : product.diet === "vegan" ? ALL : product.diet === "vegetarian" ? ["omnivore", "pescatarian", "vegetarian"] : ["omnivore"];
  const drop = (...out: EatingPattern[]) => { ok = ok.filter((p) => !out.includes(p)); };
  if (product.diet === "non-vegetarian") drop("vegetarian", "vegan");
  if (product.diet === "vegetarian") drop("vegan");
  if (allergens.includes("milk") || allergens.includes("egg")) drop("vegan");
  if (allergens.includes("fish") || allergens.includes("shellfish")) drop("vegetarian", "vegan");
  return ok.length ? ok : ["omnivore"];
}

/** Nutrients Kirby tracks that the label doesn't list. */
export const unknownNutrients = (known: readonly NutrientId[]): NutrientId[] => NUTRIENTS.filter((n) => !known.includes(n));

/**
 * Builds the food, or returns null when it can't be planned with: the label lacks calories, protein, fat or
 * carbohydrate, the package has no weight, or there is neither a price nor a food to borrow one from.
 */
export function buildCustomFood(input: CustomFoodInput): Food | null {
  const { product, like, grams } = input;
  const label = product.nutrition;
  if (!labelIsPlannable(label) || !(grams > 0) || !Number.isFinite(grams)) return null;
  const typed = input.price !== undefined && input.price > 0;
  if (!typed && !like) return null;

  const taken = new Set(input.takenIds ?? []);
  // A product without a barcode (its label was photographed or typed) is numbered instead.
  const stem = product.code ? `my-${product.code}` : "my-label";
  let id = product.code ? stem : `${stem}-1`;
  for (let i = 2; taken.has(id); i++) id = `${stem}-${i}`;

  const known = NUTRIENTS.filter((n) => label.per100g[n] !== undefined);
  const per100g = Object.fromEntries(NUTRIENTS.map((n) => [n, label.per100g[n] ?? 0])) as Record<NutrientId, number>;
  const serving = label.servingG;
  const likePerGram = like ? like.defaultPrice.amount / (like.purchaseUnits.find((u) => u.label === like.defaultPrice.unitLabel) ?? like.purchaseUnits[0]!).grams : 0;
  const amount = typed ? input.price! : Math.max(0.01, Math.round(likePerGram * grams * 100) / 100);
  const traces = (product.traces ?? []).filter((a) => !input.allergens.includes(a));
  const cross = [...new Set([...(like?.tags.crossContactCommon ?? []), ...traces])].filter((a) => !input.allergens.includes(a));

  return {
    id,
    name: input.name.trim().slice(0, 80) || product.name || `Barcode ${product.code}`,
    group: like?.group ?? "other",
    fdcId: 0,
    per100g,
    equiv: like ? { ...like.equiv } : {},
    purchaseUnits: [{ label: input.sizeLabel, grams, kind: "package" }],
    refusePct: 0,
    caps: like
      ? { ...like.caps }
      : { minServingG: serving ?? 30, maxGPerDay: (serving ?? 30) * 3 },
    perishability: like
      ? { shelfDays: like.perishability.shelfDays, ...(like.perishability.storage ? { storage: like.perishability.storage } : {}), ...(like.perishability.freezable !== undefined ? { freezable: like.perishability.freezable } : {}), ...(like.perishability.freezerDays ? { freezerDays: like.perishability.freezerDays } : {}) }
      : { shelfDays: 30, storage: "pantry" },
    tags: {
      allergens: [...input.allergens],
      ...(cross.length ? { crossContactCommon: cross } : {}),
      patternOk: patternsFor(product, like, input.allergens),
      ...(like?.tags.plantKey ? { plantKey: like.tags.plantKey } : {}),
      ...(like?.tags.pregnancyCaution ? { pregnancyCaution: true } : {}),
      ...(like?.tags.fishMercury ? { fishMercury: like.tags.fishMercury } : {}),
      ...(like?.tags.redMeat ? { redMeat: true } : {}),
      ...(like?.tags.processedMeat ? { processedMeat: true } : {}),
      ...(like?.tags.liver ? { liver: true } : {}),
    },
    defaultPrice: { amount, unitLabel: input.sizeLabel, source: typed ? (input.store?.trim() || "your price") : "estimate", observedDate: input.date },
    ...(like?.proteinQuality ? { proteinQuality: like.proteinQuality } : {}),
    provenance: [{ sourceId: input.source === "photo" ? "label-photo" : input.source === "typed" ? "label-typed" : "openfoodfacts", edition: "live", locator: product.code || id, retrievedAt: input.date, rawChecksum: "", status: "estimate" }],
    custom: {
      ...(product.code ? { code: product.code } : {}),
      ...(input.source && input.source !== "openfoodfacts" ? { source: input.source } : {}),
      ...(product.brand ? { brand: product.brand.slice(0, 80) } : {}),
      known,
      ...(like ? { likeId: like.id } : {}),
      ...(serving ? { servingG: serving } : {}),
      ...(input.servings && input.servings > 0 ? { servings: input.servings } : {}),
      ...(label.servingText ? { servingText: label.servingText } : {}),
      ...(typed ? {} : { priceBorrowed: true }),
    },
  };
}
