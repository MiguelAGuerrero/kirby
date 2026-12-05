/** Loads and validates the bundled data files (SPEC §3.3). Works in the window and in the worker. */
import { DishesFileZ, FoodsFileZ, ReferenceFileZ, type DishesFile, type FoodsFile, type ReferenceFile } from "./schema";
import { MatrixFileZ, type MatrixFile } from "../engine/matrix";

export interface AppData {
  foods: FoodsFile["foods"];
  reference: ReferenceFile;
  matrix: MatrixFile | null;
  foodsHash: string;
  /**
   * Cuisines, dishes and pantry kits (SPEC §5.14). Optional like the matrix: a missing or invalid file means no dish
   * layer (no lean, no dish list, no kit), never a broken app. Dishes naming a food that isn't in `foods` are dropped.
   */
  dishes: DishesFile | null;
  /** Content hash of `dishes` (null when absent); part of the plan-cache key for profiles that use the dish layer. */
  dishesHash: string | null;
}

let cache: Promise<AppData> | null = null;

async function sha16(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

/** Validates dishes.v1.json against the loaded foods. Returns null when the file is unusable. */
export function parseDishes(text: string, foodIds: ReadonlySet<string>): DishesFile | null {
  if (!text) return null;
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = DishesFileZ.safeParse(json);
  if (!parsed.success) return null;
  const file = parsed.data;
  // A dishes file built against other foods: keep the dishes whose every role food still exists.
  const known = (ids: string[][]) => ids.every((s) => s.every((id) => foodIds.has(id)));
  const dishes = file.dishes.filter((d) => d.roles.every((r) => known(r.slots)) && Object.values(d.swaps ?? {}).every((s) => (s?.roles ?? []).every((r) => !r.slots || known(r.slots))));
  return { ...file, dishes };
}

export function loadData(base = import.meta.env?.BASE_URL ?? "/"): Promise<AppData> {
  if (!cache) {
    cache = (async () => {
      const [foodsText, refText, matrixText, dishesText] = await Promise.all([
        fetch(`${base}data/foods.v1.json`).then((r) => { if (!r.ok) throw new Error(`foods data: HTTP ${r.status}`); return r.text(); }),
        fetch(`${base}data/reference.v1.json`).then((r) => { if (!r.ok) throw new Error(`reference data: HTTP ${r.status}`); return r.text(); }),
        fetch(`${base}data/matrix.v1.json`).then((r) => (r.ok ? r.text() : "")).catch(() => ""),
        fetch(`${base}data/dishes.v1.json`).then((r) => (r.ok ? r.text() : "")).catch(() => ""),
      ]);
      const foods = FoodsFileZ.parse(JSON.parse(foodsText)).foods;
      const reference = ReferenceFileZ.parse(JSON.parse(refText));
      // Content hashes match scripts/build-matrix.ts (parsed data, so rebuild timestamps don't matter).
      const foodsHash = await sha16(JSON.stringify(foods));
      const referenceHash = await sha16(JSON.stringify({ dri: reference.dri, patterns: reference.patterns }));
      let matrix: MatrixFile | null = null;
      if (matrixText) {
        const parsed = MatrixFileZ.safeParse(JSON.parse(matrixText));
        // A stale matrix (food data changed) is ignored: it costs speed, never correctness (SPEC §5.8).
        const m = parsed.success ? parsed.data.manifest : null;
        if (m && m.foodsHash === foodsHash && (!m.referenceHash || m.referenceHash === referenceHash)) matrix = parsed.data as MatrixFile;
      }
      const dishes = parseDishes(dishesText, new Set(foods.map((f) => f.id)));
      const dishesHash = dishes ? await sha16(JSON.stringify({ cuisines: dishes.cuisines, dishes: dishes.dishes, pantry: dishes.pantry, anything: dishes.anything, portions: dishes.portions ?? null })) : null;
      return { foods, reference, matrix, foodsHash, dishes, dishesHash };
    })().catch((e) => {
      cache = null; // let "Try again" recover
      throw e;
    });
  }
  return cache;
}
