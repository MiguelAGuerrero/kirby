/**
 * USDA FSIS FoodKeeper: storage times by product for pantry, refrigerator and freezer.
 *
 * Raw snapshot: data/raw/fsis-foodkeeper/v128-mirror/foodkeeper.json, a third-party GitHub mirror of FoodKeeper data
 * version 128 (2018), plus source.json (mirror URL, official URL, sha256, retrieval date). The official FSIS file
 * returned HTTP 403 from the build environment, so the mirror is not verified against it: records are `derived`
 * (unit conversion of values read from the file) and the `fsis-foodkeeper` citation stays `verified: false`.
 *
 * The file is untrusted data: it is JSON.parse'd and shape-checked with Zod; nothing in it is executed.
 *
 * Interpretation (all of it lives here; the snapshot is byte-for-byte the downloaded file):
 *   - Locations: pantry ← DOP_Pantry | Pantry, fridge ← DOP_Refrigerate | Refrigerate, freezer ← DOP_Freeze | Freeze.
 *     DOP_ means "from date of purchase", which is what Kirby plans with, so a DOP_ field with a day count wins;
 *     otherwise the plain field with a day count; otherwise whichever field exists (DOP_ first). The field not used
 *     is listed in `notes`.
 *   - Days 1, Weeks 7, Months 30, Years 365, Hours 1/24 (only pies/quiche at room temperature use Hours).
 *   - Only one bound printed (product 432 "Fruit cocktail, canned": "?-18 Months"): that bound is both min and max,
 *     with a note. A duration metric with neither bound: the field is skipped, with a note.
 *   - "Not Recommended" → kind not-recommended (for the freezer: not freezable).
 *   - "Package use-by date" → kind use-by (no day count; the package date governs).
 *   - "When Ripe" → kind when-ripe (keep at room temperature until ripe; the other locations then apply).
 *   - "Indefinitely" → kind indefinite (no day count).
 *   - Any other metric string → error, so a changed snapshot cannot be silently misread.
 */
import { basename } from "node:path";
import { z } from "zod";
import { StorageLifeZ, type StorageLife, type StorageLocation, type StorageRange } from "../canonical";
import { sha256 } from "../lib/run";
import type { Canonical, RawFile, SourceAdapter } from "../types";

export const FOODKEEPER_DIR = "data/raw/fsis-foodkeeper/v128-mirror";
export const FOODKEEPER_EDITION = "v128-mirror";

const DAYS_PER: Record<string, number> = { Hours: 1 / 24, Days: 1, Weeks: 7, Months: 30, Years: 365 };
const NO_COUNT: Record<string, StorageRange["kind"]> = {
  "Not Recommended": "not-recommended",
  "Package use-by date": "use-by",
  "When Ripe": "when-ripe",
  Indefinitely: "indefinite",
};
const FIELDS: Record<StorageLocation, string> = { pantry: "Pantry", fridge: "Refrigerate", freezer: "Freeze" };

export function toDays(n: number, metric: string): number {
  const f = DAYS_PER[metric];
  if (f === undefined) throw new Error(`FoodKeeper: unknown metric "${metric}"`);
  return Number((n * f).toFixed(4));
}

const cell = z.union([z.number().finite().nonnegative(), z.string(), z.null()]).optional();
const ProductZ = z
  .object({
    ID: z.number().int(),
    Category_ID: z.number().int(),
    Name: z.string().min(1),
    Name_subtitle: z.string().nullish(),
    Keywords: z.string().nullish(),
  })
  .catchall(cell);
type Product = z.infer<typeof ProductZ>;
const FileZ = z.object({
  dataVersion: z.number().int().optional(),
  categories: z.array(z.object({ ID: z.number().int(), Category_Name: z.string(), Subcategory_Name: z.string().nullable() })),
  products: z.array(ProductZ),
});

export interface FoodkeeperRaw {
  product: Product;
  category: string;
  checksum: string;
  retrievedAt: string;
}

type Fields = Record<string, unknown>;
const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : undefined);

/** One field (e.g. "DOP_Refrigerate") → a range, or undefined when the product doesn't have it. */
function readField(p: Fields, field: string, notes: string[]): StorageRange | undefined {
  const metric = p[`${field}_Metric`];
  if (metric === undefined || metric === null) return undefined;
  if (typeof metric !== "string") throw new Error(`FoodKeeper product ${p.ID}: ${field}_Metric is not a string`);
  const basis = field.startsWith("DOP_") ? "purchase" : "unspecified";
  const noCount = NO_COUNT[metric];
  if (noCount) return { kind: noCount, field, basis, printed: metric };
  if (DAYS_PER[metric] === undefined) throw new Error(`FoodKeeper product ${p.ID}: unknown metric "${metric}" in ${field}_Metric`);
  let lo = num(p[`${field}_Min`]);
  let hi = num(p[`${field}_Max`]);
  if (lo === undefined && hi === undefined) {
    notes.push(`${field}: metric ${metric} with no min/max; skipped`);
    return undefined;
  }
  const printed = lo === hi ? `${lo} ${metric}` : `${lo ?? "?"}-${hi ?? "?"} ${metric}`;
  if (lo === undefined) {
    notes.push(`${field}: min missing, max ${hi} ${metric} used as min`);
    lo = hi;
  }
  if (hi === undefined) {
    notes.push(`${field}: max missing, min ${lo} ${metric} used as max`);
    hi = lo;
  }
  const [minDays, maxDays] = [toDays(lo!, metric), toDays(hi!, metric)];
  if (minDays > maxDays) throw new Error(`FoodKeeper product ${p.ID}: ${field} min > max`);
  return { kind: "range", minDays, maxDays, field, basis, printed };
}

/** A location's range: DOP_ with a day count, else the plain field with a day count, else whichever exists. */
export function readLocation(p: Fields, loc: StorageLocation): { range?: StorageRange; notes: string[] } {
  const notes: string[] = [];
  const base = FIELDS[loc];
  const dop = readField(p, `DOP_${base}`, notes);
  const plain = readField(p, base, notes);
  const candidates = [dop, plain].filter((r): r is StorageRange => r !== undefined);
  const range = candidates.find((r) => r.kind === "range") ?? candidates[0];
  for (const other of candidates) if (other !== range) notes.push(`${other.field} "${other.printed}" not used (${range!.field} preferred)`);
  return { range, notes };
}

function parseFoodkeeper(files: RawFile[]): FoodkeeperRaw[] {
  const fk = files.find((f) => basename(f.path) === "foodkeeper.json");
  if (!fk) throw new Error("FoodKeeper snapshot: foodkeeper.json missing");
  const src = files.find((f) => basename(f.path) === "source.json");
  const retrievedAt = src ? ((JSON.parse(src.data.toString("utf8")) as { retrievedAt?: unknown }).retrievedAt as string | undefined) : undefined;
  if (typeof retrievedAt !== "string") throw new Error("FoodKeeper snapshot: source.json retrievedAt missing");
  const res = FileZ.safeParse(JSON.parse(fk.data.toString("utf8")));
  if (!res.success) throw new Error("FoodKeeper snapshot is not FoodKeeper-shaped:\n" + res.error.issues.slice(0, 10).map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n"));
  const cats = new Map(res.data.categories.map((c) => [c.ID, c.Subcategory_Name ? `${c.Category_Name} / ${c.Subcategory_Name}` : c.Category_Name]));
  const checksum = sha256(fk.data);
  const seen = new Set<number>();
  return res.data.products.map((product) => {
    if (seen.has(product.ID)) throw new Error(`FoodKeeper: duplicate product ID ${product.ID}`);
    seen.add(product.ID);
    const category = cats.get(product.Category_ID);
    if (!category) throw new Error(`FoodKeeper product ${product.ID}: unknown Category_ID ${product.Category_ID}`);
    return { product, category, checksum, retrievedAt };
  });
}

export const productLabel = (r: Pick<StorageLife, "name" | "subtitle">) => (r.subtitle ? `${r.name}, ${r.subtitle}` : r.name);
const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

function normalizeFoodkeeper(raw: FoodkeeperRaw): Canonical<StorageLife>[] {
  const p = raw.product;
  const record: StorageLife = {
    productId: p.ID,
    name: clean(p.Name),
    category: raw.category,
    keywords: clean(p.Keywords).split(",").map((k) => k.trim()).filter(Boolean),
    notes: [],
  };
  const subtitle = clean(p.Name_subtitle);
  if (subtitle) record.subtitle = subtitle;
  const parts: string[] = [];
  for (const loc of ["pantry", "fridge", "freezer"] as const) {
    const { range, notes } = readLocation(p, loc);
    record.notes.push(...notes.map((n) => `${loc}: ${n}`));
    if (range) {
      record[loc] = range;
      parts.push(`${loc} ${range.field} ${range.printed}`);
    }
  }
  if (!parts.length) record.notes.push("no storage ranges in this snapshot");
  return [
    {
      record,
      provenance: {
        sourceId: "fsis.foodkeeper",
        edition: FOODKEEPER_EDITION,
        locator: `FoodKeeper v128 (mirror) product ${p.ID} "${productLabel(record)}" [${raw.category}]: ${parts.join("; ") || "no ranges"}`,
        retrievedAt: raw.retrievedAt,
        rawChecksum: raw.checksum,
        status: "derived",
      },
    },
  ];
}

export const foodkeeperAdapter: SourceAdapter<FoodkeeperRaw, StorageLife> = {
  id: "fsis.foodkeeper",
  kind: "storage",
  sourceId: "fsis.foodkeeper",
  edition: FOODKEEPER_EDITION,
  rawFiles: [`${FOODKEEPER_DIR}/foodkeeper.json`, `${FOODKEEPER_DIR}/source.json`],
  recordSchema: StorageLifeZ,
  parse: parseFoodkeeper,
  normalize: normalizeFoodkeeper,
};
