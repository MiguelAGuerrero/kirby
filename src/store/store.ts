import { create } from "zustand";
import type { NutrientId } from "../data/schema";
import { loadData, type AppData } from "../data/load";
import { requestPlan, subscribe, type WorkerEvent } from "../engine/client";
import type { Cause, CompromiseOption } from "../engine/explain";
import type { Blueprint, Profile, Targets, UserPriceSource } from "../engine/types";
import { clearAll, exportState, importState, loadKey, reviveSaved, saveKey } from "./persist";
import { STATE_VERSION } from "./profile";

export type PlanStatus = "idle" | "planning" | "refining" | "ready" | "error";

export interface Change {
  added: string[];
  removed: string[];
  costDelta: number;
  targetsDelta: number;
}

interface State {
  data: AppData | null;
  loadError: string | null;
  profile: Profile | null;
  userPrices: UserPriceSource[];
  onboarded: boolean;
  status: PlanStatus;
  error: string | null;
  blueprint: Blueprint | null;
  targets: Targets | null;
  source: "matrix" | "full" | null;
  tradeoffs: CompromiseOption[];
  /** True between the refined plan and the trade-off options arriving (UI audit P0). */
  tradeoffsPending: boolean;
  causes: Partial<Record<NutrientId, Cause>>;
  change: Change | null;
  history: Array<{ profile: Profile; userPrices: UserPriceSource[] }>;
  init: () => Promise<void>;
  finishOnboarding: (p: Profile) => void;
  updateProfile: (patch: Partial<Profile>, opts?: { replan?: boolean; record?: boolean }) => void;
  setPrices: (prices: UserPriceSource[]) => void;
  replan: (userInitiated?: boolean) => void;
  undo: () => void;
  applyTradeoff: (mode: CompromiseOption["mode"]) => void;
  exportJson: () => string;
  importJson: (text: string) => void;
  reset: () => Promise<void>;
}

let userInitiated = false;
let previous: Blueprint | null = null;
let debounce: ReturnType<typeof setTimeout> | null = null;

function diff(a: Blueprint | null, b: Blueprint): Change | null {
  if (!a) return null;
  const ai = new Set(a.items.map((i) => i.foodId));
  const bi = new Set(b.items.map((i) => i.foodId));
  return {
    added: [...bi].filter((x) => !ai.has(x)),
    removed: [...ai].filter((x) => !bi.has(x)),
    costDelta: b.totals.cost - a.totals.cost,
    targetsDelta: b.targetsMet - a.targetsMet,
  };
}

export const useKirby = create<State>((set, get) => {
  subscribe((e: WorkerEvent) => {
    if (e.kind === "error") set({ status: "error", error: e.message });
    else if (e.kind === "first" || e.kind === "refined") {
      const change = userInitiated && e.kind === "refined" ? diff(previous, e.blueprint) : get().change;
      set({ blueprint: e.blueprint, targets: e.targets, source: e.source, status: e.kind === "first" ? "refining" : "ready", change, ...(e.kind === "first" ? { tradeoffs: [], causes: {}, tradeoffsPending: true } : {}) });
    } else if (e.kind === "tradeoffs") set({ tradeoffs: e.options, causes: e.causes, tradeoffsPending: false });
  });

  const persist = () => {
    const { profile, userPrices, onboarded } = get();
    void saveKey("state", { v: STATE_VERSION, profile, userPrices, onboarded });
  };

  return {
    data: null,
    loadError: null,
    profile: null,
    userPrices: [],
    onboarded: false,
    status: "idle",
    error: null,
    blueprint: null,
    targets: null,
    source: null,
    tradeoffs: [],
    tradeoffsPending: false,
    causes: {},
    change: null,
    history: [],
    async init() {
      try {
        const [data, raw] = await Promise.all([loadData(), loadKey<unknown>("state")]);
        const saved = reviveSaved(raw);
        set({ data, loadError: null, ...(saved ?? {}) });
        if (saved?.onboarded && saved.profile) get().replan(false);
      } catch (e) {
        set({ loadError: e instanceof Error ? e.message : String(e) });
      }
    },
    finishOnboarding(p) {
      set({ profile: p, onboarded: true, change: null, history: [] });
      persist();
      get().replan(false);
    },
    updateProfile(patch, opts = {}) {
      const { profile, userPrices, history } = get();
      if (!profile) return;
      // One undo step per burst of edits (e.g. a whole slider drag), not per tick (frontend audit P1).
      const record = (opts.record ?? true) && !debounce;
      set({ profile: { ...profile, ...patch }, history: record ? [...history.slice(-19), { profile, userPrices }] : history });
      persist();
      if (opts.replan ?? true) {
        set({ status: "planning" }); // show "updating" immediately; the solve starts after the debounce
        if (debounce) clearTimeout(debounce);
        debounce = setTimeout(() => {
          debounce = null;
          get().replan(true);
        }, 300);
      }
    },
    setPrices(prices) {
      const { profile, userPrices, history } = get();
      set({ userPrices: prices, history: profile ? [...history.slice(-19), { profile, userPrices }] : history });
      persist();
      get().replan(true);
    },
    replan(isUser = false) {
      const { profile, userPrices, blueprint } = get();
      if (!profile) return;
      userInitiated = isUser;
      previous = blueprint;
      set({ status: "planning", error: null, ...(isUser ? {} : { change: null }) });
      requestPlan(profile, userPrices);
    },
    undo() {
      const { history } = get();
      const last = history[history.length - 1];
      if (!last) return;
      set({ profile: last.profile, userPrices: last.userPrices, history: history.slice(0, -1), change: null });
      persist();
      get().replan(false);
    },
    applyTradeoff(mode) {
      const opt = get().tradeoffs.find((o) => o.mode === mode);
      if (!opt) return;
      previous = get().blueprint;
      set({ blueprint: opt.blueprint, change: diff(previous, opt.blueprint) });
    },
    exportJson() {
      const { profile, userPrices, onboarded } = get();
      return exportState({ profile, userPrices, onboarded });
    },
    importJson(text) {
      const s = importState(text);
      set({ ...s, blueprint: null, targets: null, tradeoffs: [], causes: {}, change: null, history: [] });
      persist();
      if (s.onboarded && s.profile) get().replan(false);
    },
    async reset() {
      await clearAll();
      if (debounce) clearTimeout(debounce);
      debounce = null;
      set({ profile: null, userPrices: [], onboarded: false, blueprint: null, targets: null, tradeoffs: [], tradeoffsPending: false, causes: {}, change: null, history: [], status: "idle" });
    },
  };
});
