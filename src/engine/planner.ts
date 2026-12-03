/**
 * Runtime orchestration (SPEC §5.8): cached food set → fixed-set LP (first result) → neighbourhood MIP (refine).
 */
import { adaptSet, selectCell, substitutesMap, type MatrixFile, type Selection } from "./matrix";
import { stapleIds } from "./cuisine";
import { plan, type PlanRequest } from "./optimize";
import { computeTargets } from "./targets";
import type { Blueprint } from "./types";

export interface PlanResult {
  blueprint: Blueprint;
  source: "matrix" | "full";
  selection?: Selection;
  foodSet?: string[];
}

export async function firstResult(req: PlanRequest, matrix: MatrixFile | null): Promise<PlanResult> {
  const targets = req.targets ?? computeTargets(req.profile, req.dri);
  // "Change it up" (SPEC §5.11) and seeded variety need the full candidate list, not the cached set.
  const sel = matrix && !req.vary && req.seed === undefined ? selectCell(matrix, req.profile, targets) : null;
  if (matrix && sel) {
    // Picked cuisines (SPEC §5.14): their staples join the set so the quick result can already form dishes.
    const set = adaptSet(sel.foodIds, req.profile, req.foods, substitutesMap(matrix), stapleIds(req.profile, req.dishes));
    if (set.length >= 6) {
      const bp = await plan({ ...req, targets, fixedSet: set });
      if (bp.status !== "infeasible") return { blueprint: bp, source: "matrix", selection: sel, foodSet: set };
    }
  }
  return { blueprint: await plan({ ...req, targets }), source: "full" };
}

export async function refine(req: PlanRequest, first: PlanResult, matrix: MatrixFile | null): Promise<PlanResult> {
  if (first.source === "full" || !matrix || !first.foodSet) return first;
  const subs = substitutesMap(matrix);
  const hood = new Set(first.foodSet);
  for (const id of first.foodSet) for (const s of subs.get(id) ?? []) hood.add(s);
  const warm = new Map(first.blueprint.items.map((i) => [i.foodId, i.gramsPerDay]));
  const bp = await plan({ ...req, neighbourhood: [...hood], warmStart: warm });
  if (bp.status === "infeasible") return { ...first, blueprint: await plan(req), source: "full" };
  return { blueprint: bp, source: "matrix", selection: first.selection, foodSet: [...hood] };
}
