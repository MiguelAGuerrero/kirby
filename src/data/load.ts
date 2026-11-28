/** Loads and validates the bundled data files (SPEC §3.3). Works in the window and in the worker. */
import { FoodsFileZ, ReferenceFileZ, type FoodsFile, type ReferenceFile } from "./schema";
import { MatrixFileZ, type MatrixFile } from "../engine/matrix";

export interface AppData {
  foods: FoodsFile["foods"];
  reference: ReferenceFile;
  matrix: MatrixFile | null;
  foodsHash: string;
}

let cache: Promise<AppData> | null = null;

async function sha16(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

export function loadData(base = import.meta.env?.BASE_URL ?? "/"): Promise<AppData> {
  if (!cache) {
    cache = (async () => {
      const [foodsText, refText, matrixText] = await Promise.all([
        fetch(`${base}data/foods.v1.json`).then((r) => r.text()),
        fetch(`${base}data/reference.v1.json`).then((r) => r.text()),
        fetch(`${base}data/matrix.v1.json`).then((r) => (r.ok ? r.text() : "")).catch(() => ""),
      ]);
      const foods = FoodsFileZ.parse(JSON.parse(foodsText)).foods;
      const reference = ReferenceFileZ.parse(JSON.parse(refText));
      const foodsHash = await sha16(foodsText);
      let matrix: MatrixFile | null = null;
      if (matrixText) {
        const parsed = MatrixFileZ.safeParse(JSON.parse(matrixText));
        // A stale matrix (food data changed) is ignored: it costs speed, never correctness (SPEC §5.8).
        if (parsed.success && parsed.data.manifest.foodsHash === foodsHash) matrix = parsed.data as MatrixFile;
      }
      return { foods, reference, matrix, foodsHash };
    })();
  }
  return cache;
}
