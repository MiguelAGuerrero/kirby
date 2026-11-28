/**
 * data/iodine-map.yaml: curated food id → USDA/FDA/ODS-NIH Iodine Database food, and the rule that turns it into
 * per100g.iodine_ug plus a provenance entry. See the header of the YAML for the field definitions.
 */
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import type { Provenance } from "../../src/data/schema";
import type { Canonical } from "../../ingest/types";
import type { IodineFood, NutrientProfile } from "../../ingest/canonical";
import type { CuratedFood } from "./curated";

export const IodineMapEntryZ = z.union([
  z.object({ unmapped: z.string().min(3) }).strict(),
  z.object({ dbId: z.number().int(), match: z.literal("ndb"), note: z.string().min(3).optional() }).strict(),
  z.object({ dbId: z.number().int(), match: z.literal("description"), note: z.string().min(3) }).strict(),
]);
export type IodineMapEntry = z.infer<typeof IodineMapEntryZ>;
const IodineMapZ = z.object({ foods: z.record(z.string(), IodineMapEntryZ) });

export function parseIodineMap(text: string): Record<string, IodineMapEntry> {
  const res = IodineMapZ.safeParse(parseYaml(text));
  if (!res.success) throw new Error("data/iodine-map.yaml is invalid:\n" + res.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n"));
  return res.data.foods;
}

/** Every problem with the map (empty = OK). The build fails on any. */
export function checkIodineMap(
  curated: CuratedFood[],
  map: Record<string, IodineMapEntry>,
  iodine: Map<number, Canonical<IodineFood>>,
  nutrients: Map<number, Canonical<NutrientProfile>>,
): string[] {
  const errors: string[] = [];
  const ids = new Set(curated.map((c) => c.id));
  for (const c of curated) if (!map[c.id]) errors.push(`${c.id}: missing from data/iodine-map.yaml (add a dbId or unmapped: <reason>)`);
  for (const id of Object.keys(map)) if (!ids.has(id)) errors.push(`${id}: not a curated food`);
  for (const c of curated) {
    const e = map[c.id];
    if (!e) continue;
    const profile = nutrients.get(c.fdcId)?.record;
    const ndb = profile?.ndbNumber;
    const listing = ndb ? [...iodine.values()].filter((r) => r.record.ndb.includes(ndb) && !r.record.iodateDoughConditioner).map((r) => r.record.dbId) : [];
    if (profile && (profile.per100g.iodine_ug ?? 0) > 0 && !("unmapped" in e))
      errors.push(`${c.id}: the nutrients source already has iodine_ug (${profile.per100g.iodine_ug}); it takes precedence, remove the map entry`);
    if ("unmapped" in e) {
      if (listing.length) errors.push(`${c.id}: unmapped, but DB_ID ${listing.join(", ")} lists its SR NDB ${ndb}`);
      continue;
    }
    const r = iodine.get(e.dbId)?.record;
    if (!r) {
      errors.push(`${c.id}: unknown iodine database DB_ID ${e.dbId}`);
      continue;
    }
    if (e.match === "ndb") {
      if (!ndb) errors.push(`${c.id}: match ndb, but its nutrient profile has no SR NDB number`);
      else if (!r.ndb.includes(ndb)) errors.push(`${c.id}: match ndb, but DB_ID ${e.dbId} "${r.description}" lists ${r.ndb.join("/") || "no NDB"}, not ${ndb}`);
      if (r.iodateDoughConditioner) errors.push(`${c.id}: DB_ID ${e.dbId} is the iodate-dough-conditioner variant; use match: description with a note if intended`);
    } else if (listing.length) errors.push(`${c.id}: match description, but DB_ID ${listing.join(", ")} lists its SR NDB ${ndb}; use match: ndb`);
  }
  return errors;
}

export interface IodineResult {
  value: number;
  provenance: Provenance;
}

/** The iodine value and provenance for one curated food, or undefined when unmapped. */
export function iodineFor(c: CuratedFood, e: IodineMapEntry, iodine: Map<number, Canonical<IodineFood>>, ndb?: string): IodineResult | undefined {
  if ("unmapped" in e) return undefined;
  const r = iodine.get(e.dbId);
  if (!r) throw new Error(`${c.id}: unknown iodine database DB_ID ${e.dbId}`);
  const how = e.match === "ndb" ? `match ndb (SR ${ndb})` : "match description";
  return {
    value: r.record.iodineUgPer100g,
    provenance: {
      ...r.provenance,
      locator: `iodine_ug: ${r.provenance.locator}; data/iodine-map.yaml ${c.id}: ${how}${e.note ? `: ${e.note}` : ""}`,
      status: e.match === "ndb" ? r.provenance.status : "estimate",
    },
  };
}
