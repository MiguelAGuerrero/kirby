import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ProvenanceZ, type Canonical, type RawFile, type SourceAdapter } from "../types";

export function sha256(data: Buffer | string): string {
  return "sha256:" + createHash("sha256").update(data).digest("hex");
}

export function readRawFiles(root: string, paths: string[]): RawFile[] {
  return paths.map((p) => ({ path: p, data: readFileSync(join(root, p)) }));
}

/** parse → normalize → validate every record (and its provenance). Throws with a readable message on mismatch. */
export function runAdapter<Raw, T>(adapter: SourceAdapter<Raw, T>, files: RawFile[]): Canonical<T>[] {
  const out: Canonical<T>[] = [];
  const errors: string[] = [];
  for (const raw of adapter.parse(files)) {
    for (const c of adapter.normalize(raw)) {
      const r = adapter.recordSchema.safeParse(c.record);
      const p = ProvenanceZ.safeParse(c.provenance);
      if (!r.success) errors.push(`${adapter.id}: record ${JSON.stringify(c.record).slice(0, 160)}: ${r.error.message}`);
      if (!p.success) errors.push(`${adapter.id}: provenance ${c.provenance?.locator}: ${p.error.message}`);
      out.push(c);
    }
  }
  if (errors.length) throw new Error(`Adapter ${adapter.id} produced ${errors.length} invalid record(s):\n` + errors.slice(0, 20).join("\n"));
  return out;
}
