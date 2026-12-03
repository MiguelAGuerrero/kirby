/// <reference lib="webworker" />
/**
 * Plan worker: keeps the solver off the UI thread (SPEC §5.2).
 * Messages out: "first" (fixed-set LP from the cache), "refined" (neighbourhood MIP), "tradeoffs" (when short).
 */
import wasmUrl from "highs/runtime?url";
import { loadData } from "../data/load";
import { compromises, diagnoseShortfalls, targetCosts } from "./explain";
import { loadHighs } from "./highs";
import { firstResult, refine } from "./planner";
import { computeTargets } from "./targets";
import { templateFor } from "./templates";
import { whyNot } from "./explain";
import type { Food } from "../data/schema";
import type { Profile, UserPriceSource } from "./types";
import type { PlanRequest } from "./optimize";

export type WorkerRequest =
  | { kind: "plan"; requestId: number; profile: Profile; userPrices: UserPriceSource[]; extraFoods?: Food[]; vary?: PlanRequest["vary"]; reproducible?: boolean }
  | { kind: "whyNot"; requestId: number; profile: Profile; userPrices: UserPriceSource[]; foodId: string; extraFoods?: Food[]; vary?: PlanRequest["vary"]; reproducible?: boolean };

/** Node caps for reproducible solves (see client.ts); the same caps the matrix build uses. */
const REPRODUCIBLE: PlanRequest["workLimit"] = { nodes: 2, backstopSec: 60 };

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;
  try {
    await loadHighs({ locateFile: () => wasmUrl });
    // Under GitHub Pages the app lives at /kirby/, so data paths follow the build's base URL.
    const bundled = await loadData(import.meta.env.BASE_URL);
    // Foods added from scanned labels come with the request; an id the bundled data already has is ignored.
    const own = (msg.extraFoods ?? []).filter((f) => !bundled.foods.some((b) => b.id === f.id));
    const data = own.length ? { ...bundled, foods: [...bundled.foods, ...own] } : bundled;
    const targets = computeTargets(msg.profile, data.reference.dri);
    // Households: the template is read at the primary person's kcal and scaled up (SPEC §5.10).
    const scale = targets.household?.scale ?? 1;
    const perPerson = templateFor(data.reference.patterns, { eatingPattern: msg.profile.eatingPattern, kcal: targets.kcalBasket / scale, carbShare: msg.profile.macro.carbShareOfRemainder });
    const template = scale !== 1 ? { ...perPerson, daily: Object.fromEntries(Object.entries(perPerson.daily).map(([g, v]) => [g, (v ?? 0) * scale])) } : perPerson;
    const req: PlanRequest = { profile: msg.profile, foods: data.foods, dri: data.reference.dri, userPrices: msg.userPrices, template, targets, ...(msg.reproducible ? { workLimit: REPRODUCIBLE } : { timeLimitSec: 6 }), ...(msg.vary ? { vary: msg.vary } : {}) };
    if (msg.kind === "whyNot") {
      const first = await firstResult(req, data.matrix);
      ctx.postMessage({ kind: "whyNot", requestId: msg.requestId, result: await whyNot(msg.foodId, req, first.blueprint) });
      return;
    }
    const first = await firstResult(req, data.matrix);
    ctx.postMessage({ kind: "first", requestId: msg.requestId, blueprint: first.blueprint, targets, source: first.source });
    const refined = await refine(req, first, data.matrix);
    // "What each target costs" (SPEC v0.5) rides on the last message; a failure there never blocks the plan.
    const costsFor = async (bp: typeof refined.blueprint) => targetCosts(req, bp).catch(() => []);
    ctx.postMessage({ kind: "refined", requestId: msg.requestId, blueprint: refined.blueprint, targets, source: refined.source });
    const isShort = (bp: typeof refined.blueprint) => bp.coverage.some((c) => c.target.counted && (c.status === "short" || c.status === "below_ai"));
    if (isShort(refined.blueprint)) {
      let current = refined.blueprint;
      let options = await compromises(req, current);
      // If another option meets more targets without going over the budget, it simply is the better plan: use it
      // rather than presenting a budget trade-off with money left (audit round 3, X1/P2).
      // …and only if its first trip doesn't go over the budget (or over the current plan's first trip): "Stretch"
      // doesn't apply the first-trip rule, so without this check an adopted option could break it.
      const firstTrip = (bp: typeof current) => bp.totals.firstTripCost ?? bp.totals.checkoutCost;
      const better = options.filter((o) => o.mode !== "default" && o.cost <= current.budget + 0.005 && o.targetsMet > current.targetsMet && firstTrip(o.blueprint) <= Math.max(current.budget, firstTrip(current)) + 0.005).sort((a, b) => b.targetsMet - a.targetsMet || a.cost - b.cost)[0];
      if (better) {
        current = better.blueprint;
        ctx.postMessage({ kind: "refined", requestId: msg.requestId, blueprint: current, targets, source: refined.source });
        options = isShort(current) ? await compromises(req, current) : [];
      }
      if (!options.length) {
        ctx.postMessage({ kind: "tradeoffs", requestId: msg.requestId, options: [], causes: {}, costs: await costsFor(current) });
        return;
      }
      const stretch = options.find((o) => o.mode === "stretch")!.blueprint;
      const causes = diagnoseShortfalls(req, current, stretch);
      ctx.postMessage({ kind: "tradeoffs", requestId: msg.requestId, options: options.map(({ blueprint, ...o }) => ({ ...o, blueprint })), causes, costs: await costsFor(current) });
    } else {
      ctx.postMessage({ kind: "tradeoffs", requestId: msg.requestId, options: [], causes: {}, costs: await costsFor(refined.blueprint) });
    }
  } catch (err) {
    ctx.postMessage({ kind: "error", requestId: msg.requestId, message: err instanceof Error ? err.message : String(err) });
  }
};
