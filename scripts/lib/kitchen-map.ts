/** Reads data/food-kitchen.yaml: the list label, pack tag, meal roles and portion of each curated food. */
import { z } from "zod";
import { parse as parseYaml } from "yaml";
import { MEAL_ROLES, PACKS, type Kitchen } from "../../src/data/schema";

const EntryZ = z
  .object({
    label: z.string().min(2).max(40),
    pack: z.enum(PACKS).optional(),
    roles: z.array(z.enum(MEAL_ROLES)).min(1),
    portion: z.number().positive().optional(),
  })
  .strict();

export function parseKitchenMap(text: string): Record<string, Kitchen> {
  const raw = z.object({ foods: z.record(z.string(), EntryZ) }).parse(parseYaml(text));
  return Object.fromEntries(
    Object.entries(raw.foods).map(([id, e]) => {
      const k: Kitchen = { label: e.label, roles: e.roles };
      if (e.pack) k.pack = e.pack;
      if (e.portion) k.portionG = e.portion;
      return [id, k];
    }),
  );
}

/** Every curated food needs exactly one entry, and no entry may name a food that doesn't exist. */
export function checkKitchenMap(ids: string[], map: Record<string, Kitchen>): string[] {
  const errors = ids.filter((id) => !map[id]).map((id) => `${id}: no entry`);
  const known = new Set(ids);
  errors.push(...Object.keys(map).filter((id) => !known.has(id)).map((id) => `${id}: not a curated food`));
  return errors;
}
