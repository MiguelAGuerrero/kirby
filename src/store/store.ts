import { create } from "zustand";
import type { Food, NutrientId } from "../data/schema";
import { loadData, type AppData } from "../data/load";
import { requestPlan, setExtraFoods, subscribe, type WorkerEvent } from "../engine/client";
import type { Cause, CompromiseOption, TargetCost } from "../engine/explain";
import type { Blueprint, Profile, Targets, UserPriceSource } from "../engine/types";
import { clearAll, exportState, importState, loadKey, reviveSaved, saveKey, type Variation } from "./persist";
import { STATE_VERSION } from "./profile";
import { FEATURES } from "../features";
import { EMPTY_TRIP, reviveTrip, tripActive, type ScanRecord, type Trip } from "./trip";

const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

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
  /** Foods added from scanned nutrition labels; they are also in `data.foods`. */
  customFoods: Food[];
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
  /** What each target adds to the weekly cost (SPEC v0.5), largest first; empty until the worker's last message. */
  costs: TargetCost[];
  change: Change | null;
  /** Each entry restores the inputs and, when known, the exact plan that was showing (audit round 3, R5). */
  history: Array<{ profile: Profile; userPrices: UserPriceSource[]; variation?: Variation | null; blueprint?: Blueprint | null; targets?: Targets | null; tradeoffs?: CompromiseOption[] }>;
  /** The current "Change it up" variation (SPEC §5.11). */
  variation: Variation | null;
  /** The shopping trip, scans and kitchen state (device-only). */
  trip: Trip;
  toggleChecked: (foodId: string) => void;
  /** Ends the trip: snapshots what was bought for the kitchen and applies prices typed while shopping. */
  doneShopping: () => void;
  newList: () => void;
  setOpened: (foodId: string, opened: boolean) => void;
  /** Saves a scanned package. Its price, if any, updates the week now, or at "Done shopping" when a trip is under way. */
  saveScan: (scan: ScanRecord, newFood?: Food) => void;
  removeScan: (id: string) => void;
  /** Removes a food that was added from a scanned label, with its prices and any lock or ban on it. */
  removeFood: (foodId: string) => void;
  /** A short confirmation shown above the tab bar; `scanId` adds Undo. Not saved. */
  toast: { text: string; scanId?: string } | null;
  setToast: (t: { text: string; scanId?: string } | null) => void;
  init: () => Promise<void>;
  finishOnboarding: (p: Profile) => void;
  updateProfile: (patch: Partial<Profile>, opts?: { replan?: boolean; record?: boolean }) => void;
  setPrices: (prices: UserPriceSource[]) => void;
  replan: (userInitiated?: boolean) => void;
  undo: () => void;
  applyTradeoff: (mode: CompromiseOption["mode"]) => void;
  changeItUp: () => void;
  backToUsual: () => void;
  exportJson: () => string;
  importJson: (text: string) => void;
  reset: () => Promise<void>;
}

let userInitiated = false;
/** Key of the inputs the current plan was solved for (SPEC §5.2 notes: cached plan for unchanged inputs). */
let pendingKey: string | null = null;

/** FNV-1a over the plan inputs. Same profile, prices, variation and data → same key → show the saved plan. */
export function planKey(profile: Profile, userPrices: UserPriceSource[], variation: Variation | null, foodsHash: string): string {
  const text = JSON.stringify({ profile, userPrices, variation, foodsHash, v: STATE_VERSION });
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return `${h.toString(16)}-${text.length}`;
}

interface CachedPlan {
  key: string;
  blueprint: Blueprint;
  targets: Targets;
  source: "matrix" | "full";
  tradeoffs?: CompromiseOption[];
  causes?: Partial<Record<NutrientId, Cause>>;
  costs?: TargetCost[];
}
/** The data as bundled, before scanned-label foods are added. */
let bundled: AppData | null = null;

/** The bundled foods plus the person's own; the hash changes with them so a saved plan isn't reused across a change. */
function withFoods(custom: Food[]): AppData | null {
  setExtraFoods(custom);
  if (!bundled) return null;
  const own = custom.filter((f) => !bundled!.foods.some((b) => b.id === f.id));
  if (!own.length) return bundled;
  const text = JSON.stringify(own);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return { ...bundled, foods: [...bundled.foods, ...own], foodsHash: `${bundled.foodsHash}+${h.toString(16)}-${text.length}` };
}

let previous: Blueprint | null = null;
let debounce: ReturnType<typeof setTimeout> | null = null;

function diff(a: Blueprint | null, b: Blueprint): Change | null {
  if (!a) return null;
  const ai = new Set(a.items.map((i) => i.foodId));
  const bi = new Set(b.items.map((i) => i.foodId));
  return {
    added: [...bi].filter((x) => !ai.has(x)),
    removed: [...ai].filter((x) => !bi.has(x)),
    // Per week, so a monthly plan's change isn't compared with a weekly one (audit round 3, R7).
    costDelta: (b.totals.cost + (b.totals.spoilageCost ?? 0)) / b.weeks - (a.totals.cost + (a.totals.spoilageCost ?? 0)) / a.weeks,
    targetsDelta: b.targetsMet - a.targetsMet,
  };
}

export const useKirby = create<State>((set, get) => {
  subscribe((e: WorkerEvent) => {
    if (e.kind === "error") set({ status: "error", error: e.message });
    else if (e.kind === "first" || e.kind === "refined") {
      const change = userInitiated && e.kind === "refined" ? diff(previous, e.blueprint) : get().change;
      set({ blueprint: e.blueprint, targets: e.targets, source: e.source, status: e.kind === "first" ? "refining" : "ready", change, ...(e.kind === "first" ? { tradeoffs: [], causes: {}, costs: [], tradeoffsPending: true } : {}) });
      if (e.kind === "refined" && pendingKey) void saveKey("plan", { key: pendingKey, blueprint: e.blueprint, targets: e.targets, source: e.source } satisfies CachedPlan);
    } else if (e.kind === "tradeoffs") {
      set({ tradeoffs: e.options, causes: e.causes, costs: e.costs ?? [], tradeoffsPending: false });
      const { blueprint, targets, source } = get();
      if (pendingKey && blueprint && targets && source) void saveKey("plan", { key: pendingKey, blueprint, targets, source, tradeoffs: e.options, causes: e.causes, costs: e.costs ?? [] } satisfies CachedPlan);
    }
  });

  const setTrip = (patch: Partial<Trip>) => {
    const trip = { ...get().trip, ...patch };
    set({ trip });
    void saveKey("trip", trip);
  };

  const persist = () => {
    const { profile, userPrices, onboarded, variation, customFoods } = get();
    void saveKey("state", { v: STATE_VERSION, profile, userPrices, onboarded, variation, customFoods });
  };

  return {
    data: null,
    loadError: null,
    profile: null,
    userPrices: [],
    customFoods: [],
    onboarded: false,
    status: "idle",
    error: null,
    blueprint: null,
    targets: null,
    source: null,
    tradeoffs: [],
    tradeoffsPending: false,
    causes: {},
    costs: [],
    change: null,
    history: [],
    variation: null,
    trip: EMPTY_TRIP,
    toast: null,
    setToast(t) {
      set({ toast: t });
    },
    toggleChecked(foodId) {
      const { checked } = get().trip;
      setTrip({ checked: checked.includes(foodId) ? checked.filter((x) => x !== foodId) : [...checked, foodId] });
    },
    doneShopping() {
      const { trip, blueprint, userPrices } = get();
      const items = blueprint?.items ?? [];
      // Nothing ticked means the list was used on paper: count everything as bought.
      const got = trip.checked.length ? items.filter((i) => trip.checked.includes(i.foodId)) : items;
      const pending = trip.pendingPrices;
      setTrip({ done: true, shoppedAt: localDay(), opened: {}, pendingPrices: [], bought: got.map((i) => ({ foodId: i.foodId, ...(i.useWithinDays !== undefined ? { useWithinDays: i.useWithinDays } : {}), ...(i.freezeTip ? { freezeTip: true } : {}) })) });
      if (pending.length) get().setPrices([...userPrices, ...pending]);
    },
    newList() {
      setTrip({ checked: [], done: false });
    },
    setOpened(foodId, opened) {
      const next = { ...get().trip.opened };
      if (opened) next[foodId] = localDay();
      else delete next[foodId];
      setTrip({ opened: next });
    },
    saveScan(scan, newFood) {
      if (newFood) {
        const customFoods = [...get().customFoods.filter((f) => f.id !== newFood.id), newFood];
        set({ customFoods, data: withFoods(customFoods) });
        persist();
      }
      const { trip, userPrices } = get();
      const price: UserPriceSource | null = scan.foodId && scan.price && scan.grams
        ? { id: `scan-${scan.id}`, foodId: scan.foodId, storeLabel: scan.store, amount: scan.price, unitLabel: scan.sizeLabel, source: "user", observedDate: scan.date, available: true, grams: scan.grams }
        : null;
      const active = tripActive(trip) || (!trip.done && price !== null && (get().blueprint?.items ?? []).some((i) => i.foodId === scan.foodId));
      setTrip({
        scans: [scan, ...trip.scans.filter((x) => x.id !== scan.id)].slice(0, 500),
        lastStore: scan.store,
        ...(scan.code ? { barcodes: { ...trip.barcodes, [scan.code]: { foodId: scan.foodId, name: scan.name } } } : {}),
        ...(scan.foodId && !trip.done && (get().blueprint?.items ?? []).some((i) => i.foodId === scan.foodId) && !trip.checked.includes(scan.foodId) ? { checked: [...trip.checked, scan.foodId] } : {}),
        ...(price && active ? { pendingPrices: [...trip.pendingPrices.filter((x) => x.id !== price.id), price] } : {}),
      });
      if (price && !active) get().setPrices([...userPrices.filter((x) => x.id !== price.id), price]);
      else if (newFood) get().replan(true);
    },
    removeScan(id) {
      const { trip, userPrices } = get();
      const scan = trip.scans.find((x) => x.id === id);
      setTrip({ scans: trip.scans.filter((x) => x.id !== id), pendingPrices: trip.pendingPrices.filter((x) => x.id !== `scan-${id}`), ...(scan?.foodId ? { checked: trip.checked.filter((x) => x !== scan.foodId) } : {}) });
      if (scan?.newFood && scan.foodId) get().removeFood(scan.foodId);
      else if (userPrices.some((x) => x.id === `scan-${id}`)) get().setPrices(userPrices.filter((x) => x.id !== `scan-${id}`));
    },
    removeFood(foodId) {
      const { customFoods, userPrices, profile, blueprint, trip } = get();
      if (!customFoods.some((f) => f.id === foodId)) return;
      const left = customFoods.filter((f) => f.id !== foodId);
      setTrip({
        // Its scans stay as reference-only records; its barcode is forgotten so the next scan asks again.
        scans: trip.scans.map((x) => (x.foodId === foodId ? { ...x, foodId: null, newFood: false } : x)),
        barcodes: Object.fromEntries(Object.entries(trip.barcodes).filter(([, b]) => b.foodId !== foodId)),
        checked: trip.checked.filter((x) => x !== foodId),
        bought: trip.bought.filter((b) => b.foodId !== foodId),
        pendingPrices: trip.pendingPrices.filter((x) => x.foodId !== foodId),
      });
      set({
        customFoods: left,
        data: withFoods(left),
        userPrices: userPrices.filter((u) => u.foodId !== foodId),
        ...(profile ? { profile: { ...profile, likedFoods: profile.likedFoods.filter((l) => l.foodId !== foodId), bannedFoodIds: profile.bannedFoodIds.filter((b) => b !== foodId), excludeFoodIds: profile.excludeFoodIds.filter((b) => b !== foodId) } } : {}),
        // The plan on screen must not name a food that no longer exists while the new one is solved.
        ...(blueprint ? { blueprint: { ...blueprint, items: blueprint.items.filter((i) => i.foodId !== foodId) } } : {}),
        history: [],
      });
      persist();
      get().replan(true);
    },
    async init() {
      try {
        const [loaded, raw, cachedRaw, tripRaw] = await Promise.all([loadData(), loadKey<unknown>("state"), loadKey<unknown>("plan"), loadKey<unknown>("trip")]);
        const saved = reviveSaved(raw);
        bundled = loaded;
        const customFoods = saved?.customFoods ?? [];
        const data = withFoods(customFoods)!;
        set({ data, loadError: null, ...(saved ?? {}), customFoods, trip: reviveTrip(tripRaw) });
        if (saved?.onboarded && saved.profile) {
          // Same inputs as last time → show the saved plan instead of re-solving (solves are time-limited, so a
          // re-solve on a busy device could differ for no visible reason).
          const cached = cachedRaw as CachedPlan | undefined;
          const key = planKey(saved.profile, saved.userPrices, saved.variation ?? null, data.foodsHash);
          if (cached && cached.key === key && Array.isArray(cached.blueprint?.items) && cached.targets) {
            pendingKey = key;
            set({ blueprint: cached.blueprint, targets: cached.targets, source: cached.source, status: "ready", tradeoffs: cached.tradeoffs ?? [], causes: cached.causes ?? {}, costs: cached.costs ?? [], tradeoffsPending: false });
          } else get().replan(false);
        }
      } catch (e) {
        set({ loadError: e instanceof Error ? e.message : String(e) });
      }
    },
    finishOnboarding(p) {
      if (!FEATURES.household) p = { ...p, members: [] };
      set({ profile: p, onboarded: true, change: null, history: [], variation: null });
      persist();
      get().replan(false);
    },
    updateProfile(patch, opts = {}) {
      const { profile, userPrices, history } = get();
      if (!profile) return;
      // One undo step per burst of edits (e.g. a whole slider drag), not per tick (frontend audit P1).
      const record = (opts.record ?? true) && !debounce;
      set({ profile: { ...profile, ...patch }, history: record ? [...history.slice(-19), { profile, userPrices, blueprint: get().blueprint, targets: get().targets, tradeoffs: get().tradeoffs }] : history });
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
      set({ userPrices: prices, history: profile ? [...history.slice(-19), { profile, userPrices, blueprint: get().blueprint, targets: get().targets, tradeoffs: get().tradeoffs }] : history });
      persist();
      get().replan(true);
    },
    replan(isUser = false) {
      const { profile, userPrices, blueprint, variation } = get();
      if (!profile) return;
      userInitiated = isUser;
      previous = blueprint;
      set({ status: "planning", error: null, ...(isUser ? {} : { change: null }) });
      const data = get().data;
      pendingKey = data ? planKey(profile, userPrices, variation, data.foodsHash) : null;
      requestPlan(profile, userPrices, variation ?? undefined);
    },
    undo() {
      const { history, data } = get();
      const last = history[history.length - 1];
      if (!last) return;
      set({ profile: last.profile, userPrices: last.userPrices, history: history.slice(0, -1), change: null, ...(last.variation !== undefined ? { variation: last.variation } : {}) });
      persist();
      // Restore the exact plan that was showing, instead of re-solving (time-limited solves can differ).
      if (last.blueprint && last.targets && data) {
        if (debounce) { clearTimeout(debounce); debounce = null; }
        pendingKey = planKey(last.profile, last.userPrices, last.variation ?? get().variation, data.foodsHash);
        set({ blueprint: last.blueprint, targets: last.targets, tradeoffs: last.tradeoffs ?? [], costs: [], status: "ready", tradeoffsPending: false });
        void saveKey("plan", { key: pendingKey, blueprint: last.blueprint, targets: last.targets, source: get().source ?? "full", tradeoffs: last.tradeoffs ?? [] } satisfies CachedPlan);
      } else get().replan(false);
    },
    applyTradeoff(mode) {
      const { tradeoffs, blueprint, targets, profile, userPrices, history, variation, source, causes } = get();
      const opt = tradeoffs.find((o) => o.mode === mode);
      if (!opt || !profile) return;
      previous = blueprint;
      // A chosen option is a real change: it can be undone, and it survives a reload (audit round 3, R3).
      set({ blueprint: opt.blueprint, change: diff(previous, opt.blueprint), history: [...history.slice(-19), { profile, userPrices, variation, blueprint, targets, tradeoffs }] });
      if (pendingKey && targets) void saveKey("plan", { key: pendingKey, blueprint: opt.blueprint, targets, source: source ?? "full", tradeoffs, causes } satisfies CachedPlan);
    },
    changeItUp() {
      const { blueprint, profile, userPrices, history, variation } = get();
      if (!blueprint || !profile || !blueprint.items.length) return;
      // Avoid this plan's foods (weighted by their share of grams) plus the plan before it (SPEC §5.11).
      const total = blueprint.items.reduce((s2, i) => s2 + i.gramsPerDay, 0) || 1;
      // Foods the user likes (locked or not) are never avoided: changing it up shouldn't drop favourites.
      const liked = new Set(profile.likedFoods.map((l) => l.foodId));
      const avoid = new Map(blueprint.items.filter((i) => !liked.has(i.foodId)).map((i) => [i.foodId, 1 + i.gramsPerDay / total]));
      // Only the current plan and the one before it, so repeated presses don't avoid everything (round 2 audit P1).
      for (const id of variation?.basis ?? []) if (!avoid.has(id) && !liked.has(id)) avoid.set(id, 1);
      const next: Variation = { avoid: [...avoid].map(([foodId, weight]) => ({ foodId, weight })), basis: blueprint.items.map((i) => i.foodId) };
      set({ variation: next, history: [...history.slice(-19), { profile, userPrices, variation }] });
      persist();
      get().replan(true);
    },
    backToUsual() {
      const { profile, userPrices, history, variation } = get();
      if (!variation || !profile) return;
      set({ variation: null, history: [...history.slice(-19), { profile, userPrices, variation }] });
      persist();
      get().replan(true);
    },
    exportJson() {
      const { profile, userPrices, onboarded, customFoods } = get();
      return exportState({ profile, userPrices, onboarded, ...(customFoods.length ? { customFoods } : {}) });
    },
    importJson(text) {
      const s = importState(text);
      const customFoods = s.customFoods ?? [];
      set({ ...s, customFoods, data: withFoods(customFoods) ?? get().data, blueprint: null, targets: null, tradeoffs: [], causes: {}, change: null, history: [], variation: null, trip: EMPTY_TRIP });
      void saveKey("trip", EMPTY_TRIP);
      persist();
      if (s.onboarded && s.profile) get().replan(false);
    },
    async reset() {
      await clearAll();
      if (debounce) clearTimeout(debounce);
      debounce = null;
      set({ profile: null, userPrices: [], customFoods: [], data: withFoods([]) ?? get().data, onboarded: false, blueprint: null, targets: null, tradeoffs: [], tradeoffsPending: false, causes: {}, change: null, history: [], variation: null, status: "idle", trip: EMPTY_TRIP });
    },
  };
});
