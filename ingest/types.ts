/**
 * Ingest adapter contracts (docs/SPEC.md §3.4).
 *
 * Every external dataset is read by a SourceAdapter that turns ONE edition of ONE source into
 * canonical records, each carrying its own Provenance. Downstream build steps (scripts/build-data.ts)
 * only ever see Canonical<T> records, never raw files.
 */
import type { z } from "zod";
import { ProvenanceZ, type Provenance } from "../src/data/schema";

export { ProvenanceZ };
export type { Provenance };
export type ProvenanceStatus = Provenance["status"];

export type SourceKind = "nutrients" | "portions" | "food-equivalents" | "prices" | "dri" | "pattern-table" | "storage" | "iodine" | "bls-prices" | "cpi" | "ams-retail";

export interface Canonical<T> {
  record: T;
  provenance: Provenance;
}

/** A raw snapshot file committed under data/raw/<source>/<edition>/. */
export interface RawFile {
  /** Path relative to the repo root. */
  path: string;
  /** File bytes. */
  data: Buffer;
}

export interface AdapterContext {
  /** Repo root (absolute). */
  root: string;
  /** Options passed by scripts/ingest.ts (e.g. the curated fdcIds for a filtered FDC snapshot). */
  options?: Record<string, unknown>;
}

export interface SourceAdapter<Raw, T> {
  /** Stable id, e.g. "usda.dga.2020-2025.food-patterns". Referenced from data/sources.yaml. */
  id: string;
  kind: SourceKind;
  /** Provenance.sourceId of the records this adapter emits, e.g. "usda.dga". */
  sourceId: string;
  edition: string;
  /** Snapshot files (relative to repo root) that parse() needs, in order. */
  rawFiles: string[];
  /** Zod schema every normalized record must satisfy. */
  recordSchema: z.ZodType<T>;
  /** Format-specific parse (CSV, YAML transcription of a PDF table, ...). */
  parse(files: RawFile[]): Raw[];
  /** To canonical units and ids. */
  normalize(raw: Raw): Canonical<T>[];
  /**
   * Optional: re-download the upstream source and rewrite the snapshot under data/raw/.
   * Only `scripts/ingest.ts --refresh <id>` calls this; normal builds are offline.
   */
  refresh?(ctx: AdapterContext): Promise<{ changedFiles: string[]; notes: string[] }>;
}

/** Ranking used when several provenance entries combine into one record (weakest wins). */
export const STATUS_RANK: Record<ProvenanceStatus, number> = { verified: 3, derived: 2, estimate: 1, recalled: 0 };

export function weakestStatus(statuses: ProvenanceStatus[]): ProvenanceStatus {
  let worst: ProvenanceStatus = "verified";
  for (const s of statuses) if (STATUS_RANK[s] < STATUS_RANK[worst]) worst = s;
  return worst;
}
