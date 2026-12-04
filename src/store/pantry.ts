/**
 * Eat as you go (SPEC §5.19): the pantry and the food log. Device-only like the trip: not a plan input, not in backups.
 */
import { z } from "zod";
import type { CustomFood, PantryState } from "../app/asyougo";

const id = z.string().max(200);
const day = z.string().max(40);
const n = z.number().finite().min(0).max(1_000_000);
const PantryZ = z.object({
  startedAt: day,
  days: z.number().int().min(1).max(31),
  stock: z.record(id, n),
  custom: z.array(z.object({
    id: z.string().regex(/^custom-[a-z0-9-]+$/).max(80),
    name: z.string().min(1).max(120),
    servingG: z.number().finite().positive().max(5000),
    perServing: z.object({ kcal: n, proteinG: n, carbG: n, fatG: n, fiberG: n, sodiumMg: n }),
  })).max(200),
  logs: z.array(z.object({ id, day, meal: z.number().int().min(1).max(12).nullable(), foodId: id, grams: z.number().finite().positive().max(10_000) })).max(5000),
  offList: z.array(z.object({ id, day, name: z.string().max(120) })).max(1000),
  mealsPerDay: z.number().int().min(1).max(8),
});

/** Whatever was saved on this device, or no pantry when it doesn't validate. */
export function revivePantry(raw: unknown): PantryState | null {
  const p = PantryZ.safeParse(raw);
  return p.success ? (p.data as PantryState) : null;
}

/** An id for a label entry, from its name. */
export function customId(name: string, taken: readonly CustomFood[]): string {
  const base = `custom-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "food"}`;
  let out = base;
  for (let k = 2; taken.some((c) => c.id === out); k++) out = `${base}-${k}`;
  return out;
}
