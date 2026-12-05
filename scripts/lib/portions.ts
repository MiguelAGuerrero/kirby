/**
 * data/portions.yaml + the FNDDS snapshot (data/raw/fdc-fndds/2021-2023) → real-world portions on every dish role
 * (SPEC §5.14 "Portions"). Called by buildDishes's caller (scripts/build-data.ts) after the dishes are built.
 *
 * For each dish role (default roles and swap roles) and each food in its slots, one figure: grams per serving as
 * purchased on the food's nutrient basis, with its reference.
 *   1. fndds: the dish's FNDDS recipe. Leaves matching the slot's foods (their `fndds` regexes, or the dish's
 *      `match` for the role) are summed as ready grams (ingredientReady) per serving, then divided by the food's
 *      `ready` factor.
 *   2. the dish's per-role override ref, or the food's `flavor` / `topping` ref when the role name plays that part,
 *      else the food's own `portion` ref (RACC or estimate), × the food's `basis` factor.
 *
 * Fails (throws, listing every problem) on: unknown dish, food or ref ids; a food in a dish role with no portion
 * entry (every required role must have a figure for each of its foods); an FNDDS code or portion description missing
 * from the snapshot; an FNDDS dish none of whose roles matched; and figures outside a plausible range for the food's
 * group.
 */
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import { parseCsv } from "../../ingest/lib/csv";
import { PORTION_SOURCES, PortionsZ, type Dish, type DishRole, type Food, type FoodGroup, type PortionSource, type Portions, type Provenance } from "../../src/data/schema";

/** Plausible grams per serving by food group (as purchased). A figure outside fails the build. */
export const PLAUSIBLE_G: Record<FoodGroup, [number, number]> = {
  protein: [15, 260], dairy: [4, 300], legume: [8, 260], grain: [10, 170], vegetable: [2, 300], fruit: [8, 300], "nut-seed": [3, 60], "fat-oil": [1, 30], other: [0.2, 10],
};

const RefZ = z.object({ source: z.enum(PORTION_SOURCES), g: z.number().positive(), cite: z.string().min(8) }).strict();
const PortionsYamlZ = z.object({
  refs: z.record(z.string().regex(/^[a-z0-9-]+$/), RefZ),
  ingredientReady: z.array(z.object({ match: z.string(), ready: z.number().positive(), note: z.string() }).strict()),
  foods: z.record(z.string(), z.object({ portion: z.string(), flavor: z.string().optional(), topping: z.string().optional(), ready: z.number().positive().optional(), basis: z.number().positive().max(1).optional(), fndds: z.string().optional() }).strict()),
  roleUses: z.object({ flavor: z.array(z.string()), topping: z.array(z.string()) }).strict(),
  dishes: z.record(z.string(), z.object({
    fndds: z.number().int().optional(),
    portion: z.string().optional(),
    count: z.number().positive().optional(),
    grams: z.number().positive().optional(),
    gramsCite: z.string().optional(),
    match: z.record(z.string(), z.string()).optional(),
    roles: z.record(z.string(), z.string()).optional(),
    note: z.string().optional(),
  }).strict()),
});

export interface FnddsSnapshot {
  food: string;
  survey: string;
  input: string;
  portion: string;
  /** source.json, for provenance (zip checksum and retrieval date). */
  source: { zipSha256: string; retrievedAt: string; edition: string; files: Array<{ name: string; sha256: string }> };
}

export interface RaccSnapshot {
  retrievedAt: string;
  /** sha256 of the eCFR XML files: 21 CFR 101.12, 9 CFR 317.312, 9 CFR 381.412. */
  checksums: { fda: string; fsisMeat: string; fsisPoultry: string };
  edition: string;
}

export interface PortionCoverage {
  /** (role, food) figures in required roles of `kind: dish` and side dishes, default roles only, by source. */
  requiredFigures: Record<PortionSource, number>;
  /** The same over every role including optional and swap roles. */
  allFigures: Record<PortionSource, number>;
  /** Roles (default, required) whose figures came from FNDDS for at least one food. */
  rolesWithFndds: number;
  roles: number;
  dishesWithFndds: number;
}

type Leaf = { share: number; desc: string };

function fnddsIndex(snap: FnddsSnapshot) {
  const foods = new Map(parseCsv(snap.food).map((r) => [r.fdc_id!, r.description!]));
  const codeToFdc = new Map(parseCsv(snap.survey).map((r) => [r.food_code!, r.fdc_id!]));
  const inputs = new Map<string, Array<Record<string, string>>>();
  for (const r of parseCsv(snap.input)) inputs.set(r.fdc_id!, [...(inputs.get(r.fdc_id!) ?? []), r]);
  const portions = new Map<string, Array<{ desc: string; g: number }>>();
  for (const r of parseCsv(snap.portion)) portions.set(r.fdc_id!, [...(portions.get(r.fdc_id!) ?? []), { desc: r.portion_description!, g: Number(r.gram_weight) }]);
  /** Recipe leaves with their share of the input weight, nested survey foods expanded. */
  const leaves = (fdc: string, w = 1, depth = 0): Leaf[] => {
    const rows = inputs.get(fdc) ?? [];
    const total = rows.reduce((a, r) => a + Number(r.gram_weight || 0), 0);
    if (!total || depth > 6) return [];
    return rows.flatMap((r) => {
      const share = (w * Number(r.gram_weight || 0)) / total;
      const nested = codeToFdc.get(r.sr_code!);
      if (nested && inputs.get(nested)?.length) return leaves(nested, share, depth + 1);
      return [{ share, desc: r.sr_description! }];
    });
  };
  return { foods, codeToFdc, portions, leaves };
}

export interface BuiltPortions {
  dishes: Dish[];
  portions: Portions;
  coverage: PortionCoverage;
  warnings: string[];
}

export function buildPortions(yamlText: string, snap: FnddsSnapshot, racc: RaccSnapshot, dishes: Dish[], foods: Pick<Food, "id" | "group">[], retrievedAt: string, yamlChecksum: string): BuiltPortions {
  const y = PortionsYamlZ.parse(parseYaml(yamlText));
  const problems: string[] = [];
  const warnings: string[] = [];
  const foodById = new Map(foods.map((f) => [f.id, f]));
  const dishById = new Map(dishes.map((d) => [d.id, d]));
  const idx = fnddsIndex(snap);
  const inputSha = snap.source.files.find((f) => f.name === "input_food.csv")?.sha256 ?? "sha256:" + "0".repeat(64);

  for (const id of Object.keys(y.foods)) if (!foodById.has(id)) problems.push(`portions foods: unknown food id "${id}"`);
  for (const id of Object.keys(y.dishes)) if (!dishById.has(id)) problems.push(`portions dishes: unknown dish id "${id}"`);
  const needRef = (id: string | undefined, where: string) => { if (id !== undefined && !y.refs[id]) problems.push(`${where}: unknown ref "${id}"`); };
  for (const [id, f] of Object.entries(y.foods)) { needRef(f.portion, `food ${id}`); needRef(f.flavor, `food ${id} flavor`); needRef(f.topping, `food ${id} topping`); }
  for (const [id, d] of Object.entries(y.dishes)) for (const [r, ref] of Object.entries(d.roles ?? {})) needRef(ref, `dish ${id} role ${r}`);
  const ready = y.ingredientReady.map((r) => ({ re: new RegExp(r.match, "i"), ready: r.ready }));
  const readyOf = (desc: string) => ready.find((r) => r.re.test(desc))?.ready ?? 1;
  const foodRe = new Map(Object.entries(y.foods).filter(([, f]) => f.fndds).map(([id, f]) => [id, new RegExp(f.fndds!, "i")]));

  // ---- references with provenance (Kirby style: SPEC §7.3)
  const refs: Portions["refs"] = {};
  const raccProv = (cite: string): Provenance => {
    const fsis = cite.startsWith("9 CFR");
    return {
      sourceId: fsis ? "usda.fsis.racc" : "fda.racc",
      edition: racc.edition,
      locator: cite,
      retrievedAt: racc.retrievedAt,
      rawChecksum: fsis ? (cite.includes("381.412") ? racc.checksums.fsisPoultry : racc.checksums.fsisMeat) : racc.checksums.fda,
      status: "verified",
    };
  };
  for (const [id, r] of Object.entries(y.refs)) {
    refs[id] = {
      source: r.source,
      label: r.source === "racc" ? `FDA/USDA reference amount: ${r.cite.replace(/^\d+ CFR [\d.()a-z]+( Table 2)?: /, "")}` : `Estimate: ${r.cite}`,
      provenance: r.source === "racc" ? raccProv(r.cite) : { sourceId: "kirby.portion-estimate", edition: "data/portions.yaml", locator: `${id}: ${r.cite}`, retrievedAt, rawChecksum: yamlChecksum, status: "estimate" },
    };
  }

  // ---- FNDDS dish servings
  const fnddsDish = new Map<string, { refId: string; leaves: Leaf[]; grams: number }>();
  for (const [id, d] of Object.entries(y.dishes)) {
    if (d.fndds === undefined) continue;
    const fdc = idx.codeToFdc.get(String(d.fndds));
    if (!fdc) { problems.push(`dish ${id}: FNDDS food code ${d.fndds} is not in data/raw/fdc-fndds (run scripts/fndds-snapshot.ts)`); continue; }
    const desc = idx.foods.get(fdc) ?? String(d.fndds);
    let grams = d.grams;
    let portionLabel = d.grams ? `${d.grams} g (${d.gramsCite ?? "serving weight"})` : "";
    if (!grams) {
      const want = d.portion ?? "1 cup";
      const p = idx.portions.get(fdc)?.find((x) => x.desc === want);
      if (!p || !(p.g > 0)) { problems.push(`dish ${id}: FNDDS ${d.fndds} has no portion "${want}" (has: ${(idx.portions.get(fdc) ?? []).map((x) => x.desc).join("; ")})`); continue; }
      grams = p.g * (d.count ?? 1);
      portionLabel = `${d.count && d.count !== 1 ? `${d.count} × ` : ""}${want} (${Math.round(grams)} g)`;
    }
    const leaves = idx.leaves(fdc);
    if (!leaves.length) { problems.push(`dish ${id}: FNDDS ${d.fndds} has no recipe rows`); continue; }
    const refId = `fndds-${d.fndds}`;
    refs[refId] = {
      source: "fndds",
      label: `USDA FNDDS 2021–2023 recipe: ${desc}, ${portionLabel}`,
      provenance: { sourceId: "usda.fdc.fndds", edition: snap.source.edition, locator: `food_code ${d.fndds} "${desc}"; serving ${portionLabel}; ingredient share of input weight × serving, form-adjusted (data/portions.yaml ingredientReady)`, retrievedAt: snap.source.retrievedAt, rawChecksum: inputSha, status: "derived" },
    };
    fnddsDish.set(id, { refId, leaves, grams });
  }

  const roleUseOf = (role: string): "flavor" | "topping" | null => (y.roleUses.flavor.includes(role) ? "flavor" : y.roleUses.topping.includes(role) ? "topping" : null);
  const usedFndds = new Set<string>();
  const coverage: PortionCoverage = { requiredFigures: { fndds: 0, racc: 0, estimate: 0 }, allFigures: { fndds: 0, racc: 0, estimate: 0 }, rolesWithFndds: 0, roles: 0, dishesWithFndds: 0 };

  const fill = (dish: Dish, role: Pick<DishRole, "role" | "slots" | "optional">, counted: boolean): { portionG: Record<string, number>; portionRef: Record<string, string> } => {
    const conf = y.dishes[dish.id];
    const fd = fnddsDish.get(dish.id);
    const portionG: Record<string, number> = {};
    const portionRef: Record<string, string> = {};
    let anyFndds = false;
    for (const slot of role.slots) {
      // FNDDS ready grams for this slot: leaves matching any of the slot's foods (or the dish's role match), each once.
      let readyG = 0;
      if (fd && !conf?.roles?.[role.role]) {
        const roleRe = conf?.match?.[role.role] ? new RegExp(conf.match[role.role]!, "i") : null;
        const res = roleRe ? [roleRe] : slot.map((id) => foodRe.get(id)).filter((r): r is RegExp => !!r);
        for (const l of fd.leaves) if (res.some((re) => re.test(l.desc))) readyG += l.share * fd.grams * readyOf(l.desc);
      }
      for (const id of slot) {
        const fy = y.foods[id];
        const f = foodById.get(id);
        if (!fy || !f) { problems.push(`dish ${dish.id} role ${role.role}: no portion for food "${id}" (add it to data/portions.yaml foods)`); continue; }
        let g: number;
        let ref: string;
        const [lo, hi] = PLAUSIBLE_G[f.group];
        const fromFndds = readyG / (fy.ready ?? 1);
        if (readyG > 0 && fromFndds < lo) warnings.push(`portions: dish ${dish.id} role ${role.role} food ${id}: FNDDS gives ${Math.round(fromFndds * 10) / 10} g, below ${lo} g; using the reference serving`);
        if (readyG > 0 && fromFndds >= lo) {
          g = fromFndds;
          ref = fd!.refId;
          anyFndds = true;
          usedFndds.add(dish.id);
        } else {
          const use = roleUseOf(role.role);
          ref = conf?.roles?.[role.role] ?? (use === "flavor" ? fy.flavor : use === "topping" ? fy.topping : undefined) ?? fy.portion;
          const r = y.refs[ref];
          if (!r) continue;
          g = r.g * (fy.basis ?? 1);
        }
        g = Math.round(g * 10) / 10;
        if (!(g > 0) || g < lo || g > hi) problems.push(`dish ${dish.id} role ${role.role} food ${id}: ${g} g a serving is outside the plausible ${lo}–${hi} g for ${f.group} (${ref})`);
        portionG[id] = g;
        portionRef[id] = ref;
        const src = refs[ref]?.source ?? y.refs[ref]?.source ?? "estimate";
        coverage.allFigures[src]++;
        if (counted && !role.optional) coverage.requiredFigures[src]++;
      }
    }
    if (counted && !role.optional) {
      coverage.roles++;
      if (anyFndds) coverage.rolesWithFndds++;
    }
    return { portionG, portionRef };
  };

  const out = dishes.map((d) => {
    const roles = d.roles.map((r) => ({ ...r, ...fill(d, r, true) }));
    let swaps = d.swaps;
    if (swaps) {
      swaps = Object.fromEntries(Object.entries(swaps).map(([pat, s]) => [pat, s && { ...s, ...(s.roles ? { roles: s.roles.map((r) => (r.slots ? { ...r, ...fill(d, { role: r.role, slots: r.slots, ...(r.optional ? { optional: true } : {}) }, false) } : r)) } : {}) }])) as Dish["swaps"];
    }
    return { ...d, roles, ...(swaps ? { swaps } : {}) };
  });
  for (const id of fnddsDish.keys()) if (!usedFndds.has(id)) problems.push(`dish ${id}: its FNDDS recipe matched none of its roles' foods`);
  coverage.dishesWithFndds = usedFndds.size;

  // Every food's own reference serving (fallback for foods no dish uses).
  const foodPortions: Portions["foods"] = {};
  for (const f of foods) {
    const fy = y.foods[f.id];
    if (!fy) { warnings.push(`portions: food ${f.id} has no reference serving (falls back to minServingG)`); continue; }
    const r = y.refs[fy.portion]!;
    foodPortions[f.id] = { g: Math.round(r.g * (fy.basis ?? 1) * 10) / 10, ref: fy.portion };
  }

  if (problems.length) throw new Error(`portion data: ${problems.length} problem(s):\n  ` + problems.join("\n  "));
  return { dishes: out, portions: PortionsZ.parse({ refs, foods: foodPortions }), coverage, warnings };
}
