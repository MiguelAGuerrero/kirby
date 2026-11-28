/**
 * Runs the active adapters (data/sources.yaml) over the committed snapshots in data/raw/ and writes
 * data/canonical/<kind>.json. Offline by default.
 *
 *   tsx scripts/ingest.ts                       # all active adapters, from snapshots
 *   tsx scripts/ingest.ts --refresh <adapterId> # re-download that adapter's upstream source, rewrite its snapshot, then ingest
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import { otherUsesFrom } from "../ingest/adapters/dga-2020-2025-patterns";
import { getAdapter } from "../ingest/registry";
import { readRawFiles, runAdapter } from "../ingest/lib/run";
import type { Canonical } from "../ingest/types";
import { parseCurated } from "./lib/curated";

/** Valid JSON with one record per line: compact, and diffs cleanly when a snapshot changes. */
function jsonLines(head: Record<string, unknown>, records: unknown[]): string {
  const h = JSON.stringify(head).slice(0, -1);
  return `${h},"records":[\n${records.map((r) => JSON.stringify(r)).join(",\n")}\n]}\n`;
}

const SourcesZ = z.object({ active: z.record(z.string(), z.object({ adapters: z.array(z.string()).min(1) })) }).passthrough();

export async function ingest(root: string, { refresh, log = console.log }: { refresh?: string; log?: (s: string) => void } = {}) {
  const sources = SourcesZ.parse(parseYaml(readFileSync(join(root, "data/sources.yaml"), "utf8")));

  if (refresh) {
    const adapter = getAdapter(refresh, root);
    if (!adapter.refresh) throw new Error(`${refresh} has no refresh(); its snapshot is a hand transcription — re-open the source and edit ${adapter.rawFiles.join(", ")}`);
    const fdcIds = parseCurated(readFileSync(join(root, "data/foods.curated.yaml"), "utf8")).map((f) => f.fdcId);
    const before = Object.fromEntries(adapter.rawFiles.filter((f) => existsSync(join(root, f))).map((f) => [f, readFileSync(join(root, f), "utf8")]));
    const { changedFiles, notes } = await adapter.refresh({ root, options: { fdcIds } });
    for (const f of changedFiles) log(`${before[f] === undefined ? "new" : before[f] === readFileSync(join(root, f), "utf8") ? "unchanged" : "CHANGED"}: ${f}`);
    notes.forEach((n) => log(`note: ${n}`));
  }

  const outDir = join(root, "data/canonical");
  mkdirSync(outDir, { recursive: true });
  for (const [kind, { adapters }] of Object.entries(sources.active)) {
    // Reconciliation: first adapter with a record for an entity wins (only one active adapter per kind in v1).
    const records: Canonical<unknown>[] = [];
    for (const id of adapters) {
      const adapter = getAdapter(id, root);
      if (adapter.kind !== kind) throw new Error(`data/sources.yaml: adapter ${id} has kind ${adapter.kind}, listed under ${kind}`);
      const out = runAdapter(adapter, readRawFiles(root, adapter.rawFiles));
      records.push(...out);
      const counts: Record<string, number> = {};
      out.forEach((c) => (counts[c.provenance.status] = (counts[c.provenance.status] ?? 0) + 1));
      log(`${kind}: ${id} → ${out.length} records (${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(", ")})`);
    }
    writeFileSync(join(outDir, `${kind}.json`), jsonLines({ kind, adapters }, records));
    if (kind === "pattern-table" && adapters.includes("usda.dga.2020-2025.food-patterns")) {
      const a = getAdapter("usda.dga.2020-2025.food-patterns", root);
      writeFileSync(join(outDir, "pattern-other-uses.json"), jsonLines({ kind: "pattern-other-uses", adapters: [a.id] }, otherUsesFrom(readRawFiles(root, a.rawFiles))));
    }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const i = process.argv.indexOf("--refresh");
  const refresh = i >= 0 ? process.argv[i + 1] : undefined;
  ingest(process.cwd(), { refresh }).catch((e) => {
    console.error((e as Error).message);
    process.exit(1);
  });
}
