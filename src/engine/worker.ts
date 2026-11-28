/// <reference lib="webworker" />
/**
 * Plan worker: keeps the solver off the UI thread (SPEC §5.2).
 * Messages out: "first" (fixed-set LP from the cache), "refined" (neighbourhood MIP), "tradeoffs" (when short).
 */
import wasmUrl from "highs/runtime?url";
import { loadData } from "../data/load";
import { compromises, diagnoseShortfalls } from "./explain";
import { loadHighs } from "./highs";
import { firstResult, refine } from "./planner";
import { computeTargets } from "./targets";
import { templateFor } from "./templates";
import { whyNot } from "./explain";
import type { Profile, UserPriceSource } from "./types";
import type { PlanRequest } from "./optimize";

export type WorkerRequest =
  | { kind: "plan"; requestId: number; profile: Profile; userPrices: UserPriceSource[]; vary?: PlanRequest["vary"] }
  | { kind: "whyNot"; requestId: number; profile: Profile; userPrices: UserPriceSource[]; foodId: string; vary?: PlanRequest["vary"] };

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;
  try {
    await loadHighs({ locateFile: () => wasmUrl });
    const data = await loadData("/");
    const targets = computeTargets(msg.profile, data.reference.dri);
    // Households: the template is read at the primary person's kcal and scaled up (SPEC §5.10).
    const scale = targets.household?.scale ?? 1;
    const perPerson = templateFor(data.reference.patterns, { eatingPattern: msg.profile.eatingPattern, kcal: targets.kcalBasket / scale, carbShare: msg.profile.macro.carbShareOfRemainder });
    const template = scale !== 1 ? { ...perPerson, daily: Object.fromEntries(Object.entries(perPerson.daily).map(([g, v]) => [g, (v ?? 0) * scale])) } : perPerson;
    const req: PlanRequest = { profile: msg.profile, foods: data.foods, dri: data.reference.dri, userPrices: msg.userPrices, template, targets, timeLimitSec: 4, ...(msg.vary ? { vary: msg.vary } : {}) };
    if (msg.kind === "whyNot") {
      const first = await firstResult(req, data.matrix);
      ctx.postMessage({ kind: "whyNot", requestId: msg.requestId, result: await whyNot(msg.foodId, req, first.blueprint) });
      return;
    }
    const first = await firstResult(req, data.matrix);
    ctx.postMessage({ kind: "first", requestId: msg.requestId, blueprint: first.blueprint, targets, source: first.source });
    const refined = await refine(req, first, data.matrix);
    ctx.postMessage({ kind: "refined", requestId: msg.requestId, blueprint: refined.blueprint, targets, source: refined.source });
    const short = refined.blueprint.coverage.some((c) => c.target.counted && (c.status === "short" || c.status === "below_ai"));
    if (short) {
      const options = await compromises(req, refined.blueprint);
      const stretch = options.find((o) => o.mode === "stretch")!.blueprint;
      const causes = diagnoseShortfalls(req, refined.blueprint, stretch);
      ctx.postMessage({ kind: "tradeoffs", requestId: msg.requestId, options: options.map(({ blueprint, ...o }) => ({ ...o, blueprint })), causes });
    } else {
      ctx.postMessage({ kind: "tradeoffs", requestId: msg.requestId, options: [], causes: {} });
    }
  } catch (err) {
    ctx.postMessage({ kind: "error", requestId: msg.requestId, message: err instanceof Error ? err.message : String(err) });
  }
};
