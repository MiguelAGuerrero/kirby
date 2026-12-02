/** Reads data/pack-sizes.yaml: extra package sizes priced as a ratio of each food's default price (SPEC §5.15). */
import { z } from "zod";
import { parse as parseYaml } from "yaml";
import type { Food } from "../../src/data/schema";

const SizeZ = z
  .object({
    label: z.string().min(2),
    grams: z.number().positive().optional(),
    kind: z.enum(["package", "volume"]).optional(),
    ratio: z.number().positive(),
    bulk: z.boolean().optional(),
  })
  .strict();
export type SizeEntry = z.infer<typeof SizeZ>;

export function parsePackSizes(text: string): Record<string, SizeEntry[]> {
  return z.object({ foods: z.record(z.string(), z.array(SizeZ).min(1)) }).parse(parseYaml(text)).foods;
}

/**
 * Sizes for one built food, priced from its final default price. A label that matches an existing purchase unit takes
 * that unit's grams and kind; any other label needs grams. The default unit itself is never repeated.
 */
export function sizesFor(f: Pick<Food, "id" | "purchaseUnits" | "defaultPrice">, entries: SizeEntry[] | undefined): NonNullable<Food["sizes"]> | undefined {
  if (!entries?.length) return undefined;
  return entries.map((e) => {
    if (e.label === f.defaultPrice.unitLabel) throw new Error(`${f.id}: "${e.label}" is already the default price unit`);
    const unit = f.purchaseUnits.find((u) => u.label === e.label);
    const grams = e.grams ?? unit?.grams;
    if (!grams) throw new Error(`${f.id}: size "${e.label}" needs grams (not a listed purchase unit)`);
    const kind = e.kind ?? (unit?.kind === "volume" ? "volume" : "package");
    const size: NonNullable<Food["sizes"]>[number] = { label: e.label, grams, kind, price: Math.round(f.defaultPrice.amount * e.ratio * 100) / 100 };
    if (e.bulk) size.bulk = true;
    return size;
  });
}

export function checkPackSizes(ids: string[], map: Record<string, SizeEntry[]>): string[] {
  const known = new Set(ids);
  return Object.keys(map).filter((id) => !known.has(id)).map((id) => `${id}: not a curated food`);
}
