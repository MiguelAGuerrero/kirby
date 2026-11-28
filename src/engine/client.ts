/** Main-thread client for the plan worker. Only the latest request's messages are delivered. */
import type { WhyNot, CompromiseOption, Cause } from "./explain";
import type { Blueprint, Profile, Targets, UserPriceSource } from "./types";
import type { NutrientId } from "../data/schema";

export type WorkerEvent =
  | { kind: "first" | "refined"; requestId: number; blueprint: Blueprint; targets: Targets; source: "matrix" | "full" }
  | { kind: "tradeoffs"; requestId: number; options: CompromiseOption[]; causes: Partial<Record<NutrientId, Cause>> }
  | { kind: "whyNot"; requestId: number; result: WhyNot }
  | { kind: "error"; requestId: number; message: string };

let worker: Worker | null = null;
let seq = 0;
let latestPlan = 0;
const whyNotWaiters = new Map<number, (r: WhyNot) => void>();
let onEvent: ((e: WorkerEvent) => void) | null = null;

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<WorkerEvent>) => {
      const ev = e.data;
      if (ev.kind === "whyNot") {
        whyNotWaiters.get(ev.requestId)?.(ev.result);
        whyNotWaiters.delete(ev.requestId);
        return;
      }
      if (ev.requestId !== latestPlan) return; // stale
      onEvent?.(ev);
    };
  }
  return worker;
}

export function subscribe(fn: (e: WorkerEvent) => void) {
  onEvent = fn;
}

export function requestPlan(profile: Profile, userPrices: UserPriceSource[]): number {
  const id = ++seq;
  latestPlan = id;
  getWorker().postMessage({ kind: "plan", requestId: id, profile, userPrices });
  return id;
}

export function requestWhyNot(profile: Profile, userPrices: UserPriceSource[], foodId: string): Promise<WhyNot> {
  const id = ++seq;
  return new Promise((resolve) => {
    whyNotWaiters.set(id, resolve);
    getWorker().postMessage({ kind: "whyNot", requestId: id, profile, userPrices, foodId });
  });
}
