/**
 * Main-thread client for the plan worker.
 * - A new plan request while one is still running terminates and respawns the worker, so a superseded
 *   solve never delays the latest one (frontend audit P0).
 * - "Why not?" questions use their own worker so they never block or cancel plans.
 * - Worker and wasm failures surface as error events instead of hanging.
 */
import type { WhyNot, CompromiseOption, Cause, TargetCost } from "./explain";
import type { Blueprint, Profile, Targets, UserPriceSource } from "./types";
import type { NutrientId } from "../data/schema";

export type WorkerEvent =
  | { kind: "first" | "refined"; requestId: number; blueprint: Blueprint; targets: Targets; source: "matrix" | "full" }
  | { kind: "tradeoffs"; requestId: number; options: CompromiseOption[]; causes: Partial<Record<NutrientId, Cause>>; costs?: TargetCost[] }
  | { kind: "whyNot"; requestId: number; result: WhyNot }
  /** `stale`: the worker died before running any of our code (its script or wasm is gone or blocked), typically because the app was updated while this page was open. Reloading fixes it. */
  | { kind: "error"; requestId: number; message: string; stale?: boolean };

let planWorker: Worker | null = null;
let whyWorker: Worker | null = null;
let seq = 0;
let latestPlan = 0;
let running = false;
const whyNotWaiters = new Map<number, (r: WhyNot) => void>();
let onEvent: ((e: WorkerEvent) => void) | null = null;

/**
 * Reproducible solving, opt-in: localStorage "kirby.solver" = "reproducible" caps solver work instead of time, so the
 * same answers give the same plan on any machine, however busy. It's slower, so real use keeps the time limits; E2E
 * tests that compare two plans turn it on (a loaded test machine otherwise cuts searches short at random).
 */
export const SOLVER_KEY = "kirby.solver";
function reproducible(): boolean {
  try {
    return localStorage.getItem(SOLVER_KEY) === "reproducible";
  } catch {
    return false;
  }
}

const spawn = () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });

function getPlanWorker(): Worker {
  if (!planWorker) {
    planWorker = spawn();
    planWorker.onmessage = (e: MessageEvent<WorkerEvent>) => {
      const ev = e.data;
      if (ev.requestId !== latestPlan) return; // stale
      if (ev.kind === "tradeoffs" || ev.kind === "error") running = false;
      onEvent?.(ev);
    };
    planWorker.onerror = (e) => {
      running = false;
      e.preventDefault();
      // A worker that fails to load reports no message at all.
      onEvent?.({ kind: "error", requestId: latestPlan, message: e.message || "The planner stopped unexpectedly.", ...(e.message ? {} : { stale: true }) });
      planWorker?.terminate();
      planWorker = null;
    };
  }
  return planWorker;
}

function getWhyWorker(): Worker {
  if (!whyWorker) {
    whyWorker = spawn();
    whyWorker.onmessage = (e: MessageEvent<WorkerEvent>) => {
      const ev = e.data;
      const done = whyNotWaiters.get(ev.requestId);
      if (!done) return;
      whyNotWaiters.delete(ev.requestId);
      done(ev.kind === "whyNot" ? ev.result : { reason: "unknown", message: ev.kind === "error" ? `Couldn't check right now: ${ev.message}` : "Couldn't check right now." });
    };
    whyWorker.onerror = (e) => {
      e.preventDefault();
      for (const [, done] of whyNotWaiters) done({ reason: "unknown", message: "Couldn't check right now." });
      whyNotWaiters.clear();
      whyWorker?.terminate();
      whyWorker = null;
    };
  }
  return whyWorker;
}

export function subscribe(fn: (e: WorkerEvent) => void) {
  onEvent = fn;
}

export function requestPlan(profile: Profile, userPrices: UserPriceSource[], vary?: { avoid: Array<{ foodId: string; weight: number }> }, seed?: number): number {
  if (running && planWorker) {
    planWorker.terminate();
    planWorker = null;
  }
  const id = ++seq;
  latestPlan = id;
  running = true;
  getPlanWorker().postMessage({ kind: "plan", requestId: id, profile, userPrices, ...(vary ? { vary } : {}), ...(seed !== undefined ? { seed } : {}), ...(reproducible() ? { reproducible: true } : {}) });
  return id;
}

export function requestWhyNot(profile: Profile, userPrices: UserPriceSource[], foodId: string, vary?: { avoid: Array<{ foodId: string; weight: number }> }, seed?: number): Promise<WhyNot> {
  const id = ++seq;
  return new Promise((resolve) => {
    whyNotWaiters.set(id, resolve);
    getWhyWorker().postMessage({ kind: "whyNot", requestId: id, profile, userPrices, foodId, ...(vary ? { vary } : {}), ...(seed !== undefined ? { seed } : {}), ...(reproducible() ? { reproducible: true } : {}) });
  });
}
