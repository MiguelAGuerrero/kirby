/** `npm run data`: ingest from the committed snapshots (offline), then build public/data/*.v1.json. KIRBY_STRICT=1 for release. */
import { ingest } from "./ingest";
import { buildAll } from "./build-data";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildPairings } from "./build-pairings";

const root = process.cwd();
try {
  await ingest(root);
  buildAll(root);
  // Build a meal's pairing weights (SPEC §5.19); needs foods.v1.json, so after buildAll.
  writeFileSync(join(root, "public/data/pairings.v1.json"), JSON.stringify(buildPairings(root)));
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
