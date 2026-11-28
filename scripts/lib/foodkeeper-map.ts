/**
 * data/foodkeeper-map.yaml: curated food id → FSIS FoodKeeper product + storage location, and the rule that turns it
 * into Food.perishability (shelfDays = FoodKeeper min at the chosen location; freezable / freezerDays from the
 * freezer range). See the header of the YAML for the field definitions.
 */
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import type { Food, Provenance } from "../../src/data/schema";
import type { Canonical } from "../../ingest/types";
import type { StorageLife, StorageRange } from "../../ingest/canonical";
import { productLabel } from "../../ingest/adapters/fsis-foodkeeper";
import type { CuratedFood } from "./curated";

const why = z.string().min(3);
export const MapEntryZ = z.union([
  z.object({ unmapped: z.literal(true), why }).strict(),
  z
    .object({
      product: z.number().int(),
      fk: z.string().min(1),
      storage: z.enum(["pantry", "fridge", "freezer"]),
      shelfDays: z.number().positive().optional(),
      why,
    })
    .strict(),
]);
export type MapEntry = z.infer<typeof MapEntryZ>;
export const FoodkeeperMapZ = z.object({ foods: z.record(z.string(), MapEntryZ) });

export function parseFoodkeeperMap(text: string): Record<string, MapEntry> {
  const res = FoodkeeperMapZ.safeParse(parseYaml(text));
  if (!res.success) throw new Error("data/foodkeeper-map.yaml is invalid:\n" + res.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n"));
  return res.data.foods;
}

const LOC_KEY = { pantry: "pantry", fridge: "fridge", freezer: "freezer" } as const;
const hasDays = (r: StorageRange | undefined): r is StorageRange & { minDays: number } => r?.kind === "range" && typeof r.minDays === "number";

/** Every problem with the map (empty = OK). The build fails on any. */
export function checkFoodkeeperMap(curated: CuratedFood[], map: Record<string, MapEntry>, storage: Map<number, Canonical<StorageLife>>): string[] {
  const errors: string[] = [];
  const ids = new Set(curated.map((c) => c.id));
  for (const c of curated) if (!map[c.id]) errors.push(`${c.id}: missing from data/foodkeeper-map.yaml (add a product or unmapped: true)`);
  for (const [id, e] of Object.entries(map)) {
    if (!ids.has(id)) errors.push(`${id}: not a curated food`);
    if ("unmapped" in e) continue;
    const s = storage.get(e.product);
    if (!s) {
      errors.push(`${id}: unknown FoodKeeper product ${e.product}`);
      continue;
    }
    const label = productLabel(s.record);
    if (!label.startsWith(e.fk)) errors.push(`${id}: fk "${e.fk}" does not match product ${e.product} "${label}"`);
    const r = s.record[LOC_KEY[e.storage]];
    if (!r) errors.push(`${id}: product ${e.product} has no ${e.storage} range`);
    else if (hasDays(r) && e.shelfDays !== undefined) errors.push(`${id}: shelfDays override of a printed range (${e.storage} ${r.printed}); remove it`);
    else if (!hasDays(r) && e.shelfDays === undefined) errors.push(`${id}: ${e.storage} is "${r.printed}" (no day count); give shelfDays with a reason`);
  }
  return errors;
}

export interface PerishabilityResult {
  perishability: Food["perishability"];
  provenance: Provenance[];
  /** false when the curated shelf value was kept (unmapped). */
  mapped: boolean;
}

/** Perishability for one curated food. Assumes checkFoodkeeperMap passed. */
export function perishabilityFor(
  c: CuratedFood,
  entry: MapEntry,
  storage: Map<number, Canonical<StorageLife>>,
  { mapChecksum = "sha256:" + "0".repeat(64), retrievedAt = "2026-11-28" }: { mapChecksum?: string; retrievedAt?: string } = {},
): PerishabilityResult {
  const alts: Partial<Food["perishability"]> = {};
  if (c.frozenAlt) alts.frozenAltId = c.frozenAlt;
  if (c.cannedAlt) alts.cannedAltId = c.cannedAlt;
  if ("unmapped" in entry) return { perishability: { shelfDays: c.shelf, ...alts }, provenance: [], mapped: false };

  const s = storage.get(entry.product);
  if (!s) throw new Error(`${c.id}: unknown FoodKeeper product ${entry.product}`);
  const at = s.record[LOC_KEY[entry.storage]];
  if (!at) throw new Error(`${c.id}: product ${entry.product} has no ${entry.storage} range`);
  const fz = s.record.freezer;
  const shelfDays = entry.shelfDays ?? (hasDays(at) ? at.minDays : undefined);
  if (shelfDays === undefined) throw new Error(`${c.id}: ${entry.storage} "${at.printed}" has no day count and no shelfDays override`);

  const freezable = fz !== undefined && (fz.kind === "range" || fz.kind === "indefinite");
  const perishability: Food["perishability"] = { shelfDays, storage: entry.storage, freezable };
  if (freezable && hasDays(fz)) perishability.freezerDays = fz.minDays;
  Object.assign(perishability, alts);

  const parts = [`${entry.storage} ${at.field} ${at.printed}` + (entry.shelfDays === undefined ? ` → shelfDays ${shelfDays}` : "")];
  if (fz) parts.push(`freezer ${fz.field} ${fz.printed}` + (perishability.freezerDays ? ` → freezerDays ${perishability.freezerDays}` : freezable ? " → freezable" : " → not freezable"));
  const provenance: Provenance[] = [
    { ...s.provenance, locator: `perishability: FoodKeeper v128 (mirror) product ${s.record.productId} "${productLabel(s.record)}": ${parts.join("; ")}` },
  ];
  if (entry.shelfDays !== undefined)
    provenance.push({
      sourceId: "kirby.curation",
      edition: "kirby-curated-v1",
      locator: `data/foodkeeper-map.yaml ${c.id}: shelfDays ${entry.shelfDays} (FoodKeeper ${entry.storage} "${at.printed}" has no day count): ${entry.why}`,
      retrievedAt,
      rawChecksum: mapChecksum,
      status: "estimate",
    });
  return { perishability, provenance, mapped: true };
}
