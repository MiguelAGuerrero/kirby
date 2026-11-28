/** `npm run data`: ingest from the committed snapshots (offline), then build public/data/*.v1.json. KIRBY_STRICT=1 for release. */
import { ingest } from "./ingest";
import { buildAll } from "./build-data";

const root = process.cwd();
try {
  await ingest(root);
  buildAll(root);
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
