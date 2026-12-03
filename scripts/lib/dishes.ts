/**
 * data/cuisines.yaml + data/dishes.yaml + data/pantry.yaml → public/data/dishes.v1.json (SPEC §5.14).
 *
 * Fails (throws, listing every problem) on: unknown food ids, unknown pantry ids, unknown or missing cuisine ids,
 * duplicate ids, a dish with fewer than 2 (or more than 5) roles or no required role, an unknown alias, a stand-in that
 * isn't one of its role's foods, a pantry id that is also a food id, and a dish whose declared eating patterns don't
 * match what its roles (after swaps) can really be filled with.
 */
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import {
  ALLERGENS,
  CUISINE_IDS,
  DishesFileZ,
  EATING_PATTERNS,
  PANTRY_UNITS,
  type Dish,
  type DishRole,
  type DishSwap,
  type DishesFile,
  type EatingPattern,
  type Food,
  type PantryItem,
  type Provenance,
} from "../../src/data/schema";
import { eligibleDishes, patternClosure } from "../../src/engine/dishes";
import { defaultProfile } from "../../src/engine/targets";

export const DISHES_VERSION = 1;
/** When the research doc's pantry estimates were transcribed. */
export const PANTRY_RETRIEVED = "2026-12-03";
/** Tier floors (mg per typical use) for high and moderate items with no figure in the research doc. */
export const TIER_FLOOR_MG = { high: 300, moderate: 100 } as const;

const slug = z.string().regex(/^[a-z0-9-]+$/);
const PATTERN_SETS: Record<string, EatingPattern[]> = {
  all: [...EATING_PATTERNS],
  veg: ["omnivore", "pescatarian", "vegetarian"],
  pesc: ["omnivore", "pescatarian"],
  omni: ["omnivore"],
};
const PATTERN_CODE: Record<string, EatingPattern> = { O: "omnivore", P: "pescatarian", V: "vegetarian", Ve: "vegan" };

const CuisinesYamlZ = z.object({
  anything: z.object({ label: z.string(), hint: z.string(), kit: z.array(slug).min(1) }).strict(),
  cuisines: z.array(
    z.object({ id: z.string(), order: z.number().int().positive(), label: z.string(), hint: z.string(), kit: z.array(slug).min(1), optionalKit: z.array(slug).default([]) }).strict(),
  ),
});

const PantryYamlZ = z.object({
  pantry: z.array(
    z
      .object({
        id: slug,
        name: z.string().min(2),
        nameByPattern: z.partialRecord(z.enum(EATING_PATTERNS), z.string()).optional(),
        package: z.string(),
        price: z.tuple([z.number().positive(), z.number().positive()]),
        priceNote: z.string().optional(),
        specialty: z.boolean().optional(),
        sodium: z.enum(["high", "moderate", "low"]),
        sodiumNote: z.string().optional(),
        sodiumPerUse: z.object({ mg: z.number().nonnegative(), amount: z.number().positive(), unit: z.enum(PANTRY_UNITS), basis: z.enum(["fdc-recalled", "label-typical"]), locator: z.string() }).strict().optional(),
        use: z.enum(PANTRY_UNITS).optional(),
        addedSugar: z.boolean().optional(),
        allergens: z.array(z.enum(ALLERGENS)),
        mayContain: z.array(z.enum(ALLERGENS)).optional(),
        patterns: z.union([z.enum(Object.keys(PATTERN_SETS) as [string, ...string[]]), z.array(z.enum(EATING_PATTERNS)).min(1)]),
        alternatives: z.partialRecord(z.enum(EATING_PATTERNS), slug).optional(),
        note: z.string().optional(),
      })
      .strict(),
  ),
});

const RoleExprZ = z.string().min(1);
const DishYamlZ = z
  .object({
    id: slug,
    name: z.string().min(2),
    styleName: z.string().optional(),
    alwaysStyle: z.boolean().optional(),
    cuisine: z.string(),
    origin: z.array(slug).optional(),
    kind: z.enum(["dish", "side", "snack"]).default("dish"),
    patterns: z.string(),
    roles: z.record(z.string(), RoleExprZ),
    pantry: z.array(slug).default([]),
    pantryOpt: z.array(slug).default([]),
    swaps: z.partialRecord(z.enum(EATING_PATTERNS), z.object({ roles: z.record(z.string(), RoleExprZ.nullable()).optional(), addPantry: z.array(slug).optional(), removePantry: z.array(slug).optional() }).strict()).optional(),
    standIn: z.record(z.string(), RoleExprZ).optional(),
    note: z.string().optional(),
  })
  .strict();
const DishesYamlZ = z.object({ aliases: z.record(z.string().regex(/^@[a-z0-9-]+$/), z.array(slug).min(1)), dishes: z.array(DishYamlZ) });

export interface DishSources {
  cuisinesYaml: string;
  dishesYaml: string;
  pantryYaml: string;
  /** Checksum of the pantry YAML, for provenance. */
  pantryChecksum?: string;
}

/** `a / b + c` → [[a, b], [c]] ("+" = all of, "/" = any of), with @aliases expanded. */
export function parseRoleExpr(expr: string, aliases: Record<string, string[]>, problems: string[], where: string): string[][] {
  return expr.split("+").map((part) => {
    const ids: string[] = [];
    for (const raw of part.split("/").map((s) => s.trim()).filter(Boolean)) {
      const expanded = raw.startsWith("@") ? aliases[raw] : [raw];
      if (!expanded) problems.push(`${where}: unknown alias "${raw}"`);
      for (const id of expanded ?? []) if (!ids.includes(id)) ids.push(id);
    }
    if (!ids.length) problems.push(`${where}: empty role expression "${expr}"`);
    return ids;
  });
}

/** "O, V; Ve*" → the expanded pattern list (a pattern implies every less strict one). */
export function parsePatterns(text: string, problems: string[], where: string): EatingPattern[] {
  const out: EatingPattern[] = [];
  for (const tok of text.split(/[,;]/).map((s) => s.trim().replace(/\*$/, "")).filter(Boolean)) {
    const p = PATTERN_CODE[tok];
    if (!p) problems.push(`${where}: unknown pattern code "${tok}" (use O, P, V, Ve)`);
    else if (!out.includes(p)) out.push(p);
  }
  return out.length ? patternClosure(out) : [];
}

const dupes = (ids: string[]) => ids.filter((id, i) => ids.indexOf(id) !== i);

export function buildDishes(src: DishSources, foods: Pick<Food, "id" | "tags" | "group" | "caps" | "perishability" | "purchaseUnits" | "defaultPrice" | "refusePct">[], generatedAt = new Date().toISOString()): { file: DishesFile; warnings: string[] } {
  const problems: string[] = [];
  const warnings: string[] = [];
  const cy = CuisinesYamlZ.parse(parseYaml(src.cuisinesYaml));
  const py = PantryYamlZ.parse(parseYaml(src.pantryYaml));
  const dy = DishesYamlZ.parse(parseYaml(src.dishesYaml));
  const foodIds = new Set(foods.map((f) => f.id));
  const pantryIds = new Set(py.pantry.map((p) => p.id));
  const cuisineIds = new Set<string>(CUISINE_IDS);

  // ---- duplicates and cross-namespace clashes
  for (const id of dupes(py.pantry.map((p) => p.id))) problems.push(`pantry: duplicate id "${id}"`);
  for (const id of dupes(dy.dishes.map((d) => d.id))) problems.push(`dishes: duplicate id "${id}"`);
  for (const id of dupes(cy.cuisines.map((c) => c.id))) problems.push(`cuisines: duplicate id "${id}"`);
  for (const p of py.pantry) if (foodIds.has(p.id)) problems.push(`pantry ${p.id}: is a Kirby food; foods are never pantry items (§5.1)`);
  for (const [alias, ids] of Object.entries(dy.aliases)) for (const id of ids) if (!foodIds.has(id)) problems.push(`alias ${alias}: unknown food id "${id}"`);
  const needPantry = (id: string, where: string) => { if (!pantryIds.has(id)) problems.push(`${where}: unknown pantry id "${id}"`); };
  const needFood = (id: string, where: string) => { if (!foodIds.has(id)) problems.push(`${where}: unknown food id "${id}"`); };

  // ---- cuisines
  for (const c of cy.cuisines) if (!cuisineIds.has(c.id)) problems.push(`cuisines: unknown cuisine id "${c.id}" (add it to CUISINE_IDS in src/data/schema.ts)`);
  for (const id of CUISINE_IDS) if (!cy.cuisines.some((c) => c.id === id)) problems.push(`cuisines: missing cuisine "${id}"`);
  for (const id of dupes(cy.cuisines.map((c) => String(c.order)))) problems.push(`cuisines: duplicate order ${id}`);
  for (const id of cy.anything.kit) needPantry(id, "anything kit");
  for (const c of cy.cuisines) {
    for (const id of [...c.kit, ...c.optionalKit]) needPantry(id, `cuisine ${c.id} kit`);
    for (const id of c.kit.filter((x) => c.optionalKit.includes(x))) problems.push(`cuisine ${c.id}: "${id}" is in both kit and optionalKit`);
  }

  // ---- pantry
  const prov = (status: Provenance["status"], sourceId: string, edition: string, locator: string): Provenance => ({ sourceId, edition, locator, retrievedAt: PANTRY_RETRIEVED, rawChecksum: src.pantryChecksum ?? "sha256:" + "0".repeat(64), status });
  const pantry: PantryItem[] = py.pantry.map((p) => {
    const where = `pantry ${p.id}`;
    if (p.price[0] > p.price[1]) problems.push(`${where}: price range lo > hi`);
    for (const [pat, alt] of Object.entries(p.alternatives ?? {})) {
      needPantry(alt, `${where} alternative`);
      if (alt === p.id) problems.push(`${where}: is its own alternative`);
      const patternOk = Array.isArray(p.patterns) ? p.patterns : PATTERN_SETS[p.patterns]!;
      if (patternOk.includes(pat as EatingPattern)) problems.push(`${where}: has an alternative for ${pat}, which it already suits`);
    }
    if (p.sodium !== "low" && !p.sodiumPerUse && !p.use) problems.push(`${where}: ${p.sodium} sodium needs sodiumPerUse or a typical \`use\``);
    const item: PantryItem = {
      id: p.id,
      name: p.name,
      ...(p.nameByPattern ? { nameByPattern: p.nameByPattern } : {}),
      packageLabel: p.package,
      price: { lo: p.price[0], hi: p.price[1], source: "estimate", observedDate: "2025/2026", ...(p.priceNote ? { note: p.priceNote } : {}) },
      sodium: p.sodium,
      ...(p.sodiumNote ? { sodiumNote: p.sodiumNote } : {}),
      allergens: p.allergens,
      ...(p.mayContain?.length ? { mayContain: p.mayContain } : {}),
      patternOk: Array.isArray(p.patterns) ? p.patterns : PATTERN_SETS[p.patterns]!,
      ...(p.alternatives ? { alternatives: p.alternatives } : {}),
      ...(p.addedSugar ? { addedSugar: true } : {}),
      ...(p.specialty ? { specialty: true } : {}),
      ...(p.note ? { note: p.note } : {}),
    };
    if (p.sodiumPerUse) {
      const s = p.sodiumPerUse;
      item.sodiumMgPerUse = {
        mg: s.mg, amount: s.amount, unit: s.unit, basis: s.basis, approximate: true,
        provenance: s.basis === "fdc-recalled"
          ? prov("recalled", "usda.fdc.sr-legacy", "SR Legacy 2018-04 (as remembered; fdcId not verified)", s.locator)
          : prov("estimate", "kirby.pantry-estimate", "docs/research/cuisine-preferences.md §5.3", s.locator),
      };
    } else if (p.sodium !== "low" && p.use) {
      item.sodiumMgPerUse = {
        mg: TIER_FLOOR_MG[p.sodium], amount: 1, unit: p.use, basis: "tier-floor", approximate: true,
        provenance: prov("estimate", "kirby.pantry-estimate", "docs/research/cuisine-preferences.md §5.4", `${p.sodium} sodium tier floor (${TIER_FLOOR_MG[p.sodium]} mg per 1 ${p.use}); no per-item figure in the research doc`),
      };
    }
    return item;
  });

  // ---- dishes
  const dishes: Dish[] = dy.dishes.map((d) => {
    const where = `dish ${d.id}`;
    if (!cuisineIds.has(d.cuisine)) problems.push(`${where}: unknown cuisine id "${d.cuisine}"`);
    const roleEntries = Object.entries(d.roles);
    if (roleEntries.length < 2) problems.push(`${where}: has ${roleEntries.length} role(s); a dish needs at least 2`);
    if (roleEntries.length > 5) problems.push(`${where}: has ${roleEntries.length} roles; at most 5`);
    const roleName = (k: string) => k.replace(/\?$/, "");
    const roles: DishRole[] = roleEntries.map(([k, expr]) => {
      const slots = parseRoleExpr(expr, dy.aliases, problems, `${where} role ${k}`);
      slots.flat().forEach((id) => needFood(id, `${where} role ${k}`));
      return { role: roleName(k), slots, ...(k.endsWith("?") ? { optional: true } : {}) };
    });
    if (roles.length && roles.every((r) => r.optional)) problems.push(`${where}: every role is optional`);
    for (const n of dupes(roles.map((r) => r.role))) problems.push(`${where}: duplicate role "${n}"`);
    for (const [k, expr] of Object.entries(d.standIn ?? {})) {
      const r = roles.find((x) => x.role === k);
      const ids = parseRoleExpr(expr, dy.aliases, problems, `${where} standIn ${k}`).flat();
      const swapSlots = Object.values(d.swaps ?? {}).flatMap((s) => Object.entries(s?.roles ?? {}).filter(([rk, e]) => roleName(rk) === k && e).map(([, e]) => parseRoleExpr(e!, dy.aliases, [], "")));
      if (!r && !swapSlots.length) problems.push(`${where}: standIn for unknown role "${k}"`);
      const roleFoods = new Set([...(r?.slots.flat() ?? []), ...swapSlots.flat(2)]);
      for (const id of ids) if (!roleFoods.has(id)) problems.push(`${where}: stand-in "${id}" is not one of role ${k}'s foods`);
      if (r) r.standIn = ids;
    }
    const pantryUses = [...d.pantry.map((id) => ({ id })), ...d.pantryOpt.map((id) => ({ id, optional: true as const }))];
    for (const u of pantryUses) needPantry(u.id, where);
    for (const id of dupes(pantryUses.map((u) => u.id))) problems.push(`${where}: pantry "${id}" listed twice`);
    let swaps: Dish["swaps"];
    if (d.swaps) {
      swaps = {};
      for (const [pat, s] of Object.entries(d.swaps) as [EatingPattern, NonNullable<typeof d.swaps[EatingPattern]>][]) {
        const out: DishSwap = {};
        if (s.roles) {
          out.roles = Object.entries(s.roles).map(([k, expr]) => {
            if (expr === null) {
              if (!roles.some((r) => r.role === roleName(k))) problems.push(`${where} swap ${pat}: drops unknown role "${k}"`);
              return { role: roleName(k), drop: true as const };
            }
            const slots = parseRoleExpr(expr, dy.aliases, problems, `${where} swap ${pat} role ${k}`);
            slots.flat().forEach((id) => needFood(id, `${where} swap ${pat} role ${k}`));
            return { role: roleName(k), slots, ...(k.endsWith("?") ? { optional: true } : {}) };
          });
        }
        if (s.addPantry) { s.addPantry.forEach((id) => needPantry(id, `${where} swap ${pat}`)); out.addPantry = s.addPantry; }
        if (s.removePantry) { s.removePantry.forEach((id) => needPantry(id, `${where} swap ${pat}`)); out.removePantry = s.removePantry; }
        swaps[pat] = out;
      }
    }
    const patterns = parsePatterns(d.patterns, problems, where);
    if (!patterns.length) problems.push(`${where}: no eating patterns`);
    return {
      id: d.id, name: d.name, ...(d.styleName ? { styleName: d.styleName } : {}), ...(d.alwaysStyle ? { alwaysStyle: true } : {}),
      cuisine: d.cuisine as Dish["cuisine"], ...(d.origin ? { origin: d.origin } : {}), roles, pantry: pantryUses, patterns,
      ...(swaps ? { swaps } : {}), kind: d.kind, ...(d.note ? { note: d.note } : {}),
    };
  });

  if (problems.length) throw new Error(`dish data: ${problems.length} problem(s):\n  ` + problems.join("\n  "));

  // ---- declared patterns vs. what the roles can be filled with (after swaps)
  const allFoods = foods as Food[];
  for (const pattern of EATING_PATTERNS) {
    // No freezer filter, allergens or exclusions: only the eating pattern.
    const profile = defaultProfile({ eatingPattern: pattern, shopping: { tripsPerWeek: 1, freezer: true } });
    const ok = new Set(eligibleDishes(dishes, profile, allFoods).map((e) => e.dish.id));
    for (const d of dishes) {
      const declared = d.patterns.includes(pattern);
      if (declared !== ok.has(d.id)) problems.push(`dish ${d.id}: patterns say ${declared ? "" : "not "}${pattern}, but its roles ${ok.has(d.id) ? "can" : "can't"} be filled for ${pattern}`);
    }
  }
  if (problems.length) throw new Error(`dish data: ${problems.length} problem(s):\n  ` + problems.join("\n  "));

  // ---- soft checks
  const used = new Set([...dishes.flatMap((d) => [...d.pantry.map((u) => u.id), ...Object.values(d.swaps ?? {}).flatMap((s) => s?.addPantry ?? [])]), ...cy.anything.kit, ...cy.cuisines.flatMap((c) => [...c.kit, ...c.optionalKit])]);
  for (const p of pantry) if (!used.has(p.id)) warnings.push(`pantry ${p.id}: used by no dish or kit`);
  for (const c of cy.cuisines) {
    const n = dishes.filter((d) => d.cuisine === c.id && d.kind === "dish").length;
    if (n < 2) warnings.push(`cuisine ${c.id}: only ${n} dish(es)`);
  }

  const file: DishesFile = {
    version: DISHES_VERSION,
    generatedAt,
    anything: cy.anything,
    cuisines: [...cy.cuisines].sort((a, b) => a.order - b.order) as DishesFile["cuisines"],
    dishes,
    pantry,
  };
  return { file: DishesFileZ.parse(file), warnings };
}

/** Pantry sodium values whose provenance would fail a KIRBY_STRICT=1 build (recalled, not verified). */
export function strictDishProblems(file: DishesFile): string[] {
  return file.pantry.flatMap((p) => (p.sodiumMgPerUse?.provenance.status === "recalled" ? [`pantry ${p.id}: sodium per use is recalled, not verified (${p.sodiumMgPerUse.provenance.locator.slice(0, 80)})`] : []));
}
