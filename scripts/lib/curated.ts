/** Reads data/foods.curated.yaml (compact authoring format) and expands it into typed entries. */
import { z } from "zod";
import { parse as parseYaml } from "yaml";
import { ALLERGENS, EATING_PATTERNS, FOOD_GROUPS, NutrientIdZ, TEMPLATE_GROUPS, type EatingPattern } from "../../src/data/schema";

const PATTERN_SETS: Record<string, EatingPattern[]> = {
  all: [...EATING_PATTERNS],
  veg: ["omnivore", "pescatarian", "vegetarian"],
  pesc: ["omnivore", "pescatarian"],
  omni: ["omnivore"],
};

const slug = /^[a-z0-9-]+$/;
export const CuratedFoodZ = z
  .object({
    id: z.string().regex(slug),
    name: z.string().min(3),
    fdcId: z.number().int(),
    group: z.enum(FOOD_GROUPS),
    units: z.array(z.tuple([z.string(), z.number().positive(), z.enum(["weight", "item", "package", "volume"])])).min(1),
    refuse: z.number().min(0).max(100),
    caps: z.tuple([z.number().positive(), z.number().positive()]),
    capsExtra: z.object({ week: z.number().positive().optional(), serving: z.number().positive().optional() }).strict().optional(),
    shelf: z.number().positive(),
    frozenAlt: z.string().regex(slug).optional(),
    cannedAlt: z.string().regex(slug).optional(),
    pat: z.enum(Object.keys(PATTERN_SETS) as [string, ...string[]]),
    allergens: z.array(z.enum(ALLERGENS)),
    cross: z.array(z.enum(ALLERGENS)).optional(),
    plantKey: z.string().regex(slug).optional(),
    pregnancyCaution: z.boolean().optional(),
    fortified: z.array(NutrientIdZ).optional(),
    fishMercury: z.enum(["best", "good", "avoid"]).optional(),
    redMeat: z.boolean().optional(),
    processedMeat: z.boolean().optional(),
    liver: z.boolean().optional(),
    eq: z.partialRecord(z.enum(TEMPLATE_GROUPS), z.number().positive()),
    eqStatus: z.enum(["derived", "estimate"]).default("derived"),
    eqNote: z.string(),
    sugar: z.number().nonnegative().default(0),
    price: z.tuple([z.number().positive(), z.string()]),
    pq: z.enum(["complete", "plant"]).optional(),
    absorb: z.partialRecord(NutrientIdZ, z.number().positive().max(1.5)).optional(),
    iAs: z.number().nonnegative().optional(),
  })
  .strict()
  .superRefine((f, ctx) => {
    if (!f.units.some((u) => u[0] === f.price[1])) ctx.addIssue({ code: "custom", message: `${f.id}: price unit "${f.price[1]}" is not one of its units` });
    if (f.caps[0] > f.caps[1]) ctx.addIssue({ code: "custom", message: `${f.id}: minServingG > maxGPerDay` });
  });
export type CuratedFood = z.output<typeof CuratedFoodZ>;

export const CuratedFileZ = z.object({ foods: z.array(CuratedFoodZ).min(1) }).superRefine((file, ctx) => {
  const ids = new Set<string>();
  for (const f of file.foods) {
    if (ids.has(f.id)) ctx.addIssue({ code: "custom", message: `duplicate food id ${f.id}` });
    ids.add(f.id);
  }
  for (const f of file.foods)
    for (const alt of [f.frozenAlt, f.cannedAlt]) if (alt && !ids.has(alt)) ctx.addIssue({ code: "custom", message: `${f.id}: unknown alt food ${alt}` });
});

export function parseCurated(text: string): CuratedFood[] {
  const res = CuratedFileZ.safeParse(parseYaml(text));
  if (!res.success) throw new Error("data/foods.curated.yaml is invalid:\n" + res.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n"));
  return res.data.foods;
}

export const patternsFor = (key: string): EatingPattern[] => PATTERN_SETS[key]!;
