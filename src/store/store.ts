import { create } from "zustand";
import type { NutrientId } from "../data/schema";
import { loadData, type AppData } from "../data/load";
import { requestPlan, subscribe, type WorkerEvent } from "../engine/client";
import type { Cause, CompromiseOption, TargetCost } from "../engine/explain";
import type { Blueprint, Profile, Targets, UserPriceSource } from "../engine/types";
import { clearAll, exportState, importState, loadKey, reviveSaved, saveKey, type Variation } from "./persist";
import { STATE_VERSION } from "./profile";
import { FEATURES } from "../features";
import { EMPTY_TRIP, reviveTrip, tripActive, type ScanRecord, type Trip } from "./trip";
import { newPantry, type CustomFood, type LogEntry, type PantryState } from "../app/asyougo";
import { customId, revivePantry } from "./pantry";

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
  onboarded: boolean;
  status: PlanStatus;
  error: string | null;
  /** The planner couldn't even start (see WorkerEvent): the person needs a reload, not a retry. */
  errorStale: boolean;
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
  /** Seed for the plan's variety shuffle; a fresh one per new or cleared profile, so the same inputs can give a different basket. */
  seed: number | null;
  /** The shopping trip, scans and kitchen state (device-only). */
  trip: Trip;
  /** Eat as you go (SPEC §5.19): the week's groceries since Done shopping, and what's been eaten. Device-only. */
  pantry: PantryState | null;
  /** Logs foods eaten (edible grams) for a day, as one meal or the whole day. */
  logFoods: (entries: Array<{ foodId: string; grams: number }>, day: string, meal: number | null) => void;
  removeLog: (id: string) => void;
  /** Changes what was bought of a food (edible grams); 0 removes it. */
  setStock: (foodId: string, grams: number) => void;
  /** A food from outside the list, entered in full from its label: joins the pantry with `servings` bought. Returns its id. */
  addCustomFood: (c: Omit<CustomFood, "id">, servings: number) => string;
  /** Food eaten that isn't in the pantry and wasn't added: named, never counted. */
  noteOffList: (name: string, day: string) => void;
  setMealsPerDay: (n: number) => void;
  toggleChecked: (foodId: string) => void;
  /** Ends the trip: snapshots what was bought for the kitchen and applies prices typed while shopping. */
  doneShopping: () => void;
  newList: () => void;
  setOpened: (foodId: string, opened: boolean) => void;
  /** Saves a scanned package. Its price, if any, updates the week now, or at "Done shopping" when a trip is under way. */
  saveScan: (scan: ScanRecord) => void;
  removeScan: (id: string) => void;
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
  /** A fresh basket from scratch: a new seed and no variation, with liked and locked foods kept. Undo restores the plan. */
  shuffle: () => void;
  backToUsual: () => void;
  exportJson: () => string;
  importJson: (text: string) => void;
  reset: () => Promise<void>;
}

/** A fresh 32-bit seed for the variety shuffle. */
const newSeed = (): number => Math.floor(Math.random() * 2 ** 32);

let userInitiated = false;
/** Key of the inputs the current plan was solved for (SPEC §5.2 notes: cached plan for unchanged inputs). */
let pendingKey: string | null = null;

/**
 * The profile as the solve sees it (SPEC §5.14). `pantryOwned` never affects the solve, so it is left out. The cuisine
 * fields join only when they differ from the defaults (cuisines picked, dishes hidden), so saves from before the dish
 * layer keep their cached plan. `cuisineLean` is no longer read by the solve (SPEC §5.14), so it is left out.
 */
export function planKeyProfile(profile: Profile): { profile: Record<string, unknown>; usesDishes: boolean } {
  const { pantryOwned: _owned, cuisines, cuisineLean: _lean, hiddenDishIds, ...rest } = profile;
  const out: Record<string, unknown> = rest;
  if (cuisines?.length) out.cuisines = [...cuisines].sort();
  if (hiddenDishIds?.length) out.hiddenDishIds = [...hiddenDishIds].sort();
  return { profile: out, usesDishes: !!cuisines?.length || !!hiddenDishIds?.length };
}

/**
 * FNV-1a over the plan inputs. Same profile, prices, variation and data → same key → show the saved plan.
 * `dishesHash` (dishes.v1.json) counts for every profile: whole-portion shaping (SPEC §5.14 "Portions") uses the dish
 * data's real-world portions for "Anything" too.
 */
export function planKey(profile: Profile, userPrices: UserPriceSource[], variation: Variation | null, foodsHash: string, seed: number | null = null, dishesHash: string | null = null): string {
  const p = planKeyProfile(profile);
  const text = JSON.stringify({ profile: p.profile, userPrices, variation, seed, foodsHash, ...(dishesHash !== null || p.usesDishes ? { dishesHash } : {}), v: STATE_VERSION });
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
    if (e.kind === "error") set({ status: "error", error: e.message, errorStale: Boolean(e.stale) });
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

  const setPantry = (pantry: PantryState | null) => {
    set({ pantry });
    void saveKey("pantry", pantry);
  };
  const logId = () => `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

  const persist = () => {
    const { profile, userPrices, onboarded, variation, seed } = get();
    void saveKey("state", { v: STATE_VERSION, profile, userPrices, onboarded, variation, seed });
  };

  return {
    data: null,
    loadError: null,
    profile: null,
    userPrices: [],
    onboarded: false,
    status: "idle",
    error: null,
    errorStale: false,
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
    seed: null,
    trip: EMPTY_TRIP,
    pantry: null,
    logFoods(entries, day, meal) {
      const p = get().pantry;
      if (!p) return;
      const add: LogEntry[] = entries.filter((e) => e.grams > 0).map((e) => ({ id: logId(), day, meal, foodId: e.foodId, grams: Math.round(e.grams) }));
      setPantry({ ...p, logs: [...p.logs, ...add] });
    },
    removeLog(id) {
      const p = get().pantry;
      if (p) setPantry({ ...p, logs: p.logs.filter((l) => l.id !== id) });
    },
    setStock(foodId, grams) {
      const p = get().pantry;
      if (!p) return;
      const stock = { ...p.stock };
      if (grams > 0) stock[foodId] = Math.round(grams);
      else delete stock[foodId];
      setPantry({ ...p, stock });
    },
    addCustomFood(c, servings) {
      const p = get().pantry;
      if (!p) return "";
      const id = customId(c.name, p.custom);
      setPantry({ ...p, custom: [...p.custom, { ...c, id }], stock: { ...p.stock, [id]: Math.round(c.servingG * servings) } });
      return id;
    },
    noteOffList(name, day) {
      const p = get().pantry;
      if (p) setPantry({ ...p, offList: [...p.offList, { id: logId(), day, name }] });
    },
    setMealsPerDay(n) {
      const p = get().pantry;
      if (p) setPantry({ ...p, mealsPerDay: Math.max(1, Math.min(8, Math.round(n))) });
    },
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
      // The week's groceries become the pantry (SPEC §5.19); meals a day carry over from the last one.
      if (blueprint) setPantry(newPantry(got, blueprint.weeks, localDay(), get().pantry?.mealsPerDay));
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
    saveScan(scan) {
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
    },
    removeScan(id) {
      const { trip, userPrices } = get();
      const scan = trip.scans.find((x) => x.id === id);
      setTrip({ scans: trip.scans.filter((x) => x.id !== id), pendingPrices: trip.pendingPrices.filter((x) => x.id !== `scan-${id}`), ...(scan?.foodId ? { checked: trip.checked.filter((x) => x !== scan.foodId) } : {}) });
      if (userPrices.some((x) => x.id === `scan-${id}`)) get().setPrices(userPrices.filter((x) => x.id !== `scan-${id}`));
    },
    async init() {
      try {
        const [data, raw, cachedRaw, tripRaw, pantryRaw] = await Promise.all([loadData(), loadKey<unknown>("state"), loadKey<unknown>("plan"), loadKey<unknown>("trip"), loadKey<unknown>("pantry")]);
        const saved = reviveSaved(raw);
        // Saves from before seeded variety get a seed now, so their next re-solve varies like a fresh plan's.
        const seed = saved?.onboarded ? (saved.seed ?? newSeed()) : (saved?.seed ?? null);
        set({ data, loadError: null, ...(saved ?? {}), seed, trip: reviveTrip(tripRaw), pantry: revivePantry(pantryRaw) });
        if (saved?.onboarded && saved.profile) {
          // Same inputs as last time → show the saved plan instead of re-solving (solves are time-limited, so a
          // re-solve on a busy device could differ for no visible reason).
          const cached = cachedRaw as CachedPlan | undefined;
          const key = planKey(saved.profile, saved.userPrices, saved.variation ?? null, data.foodsHash, seed, data.dishesHash);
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
      set({ profile: p, onboarded: true, change: null, history: [], variation: null, seed: newSeed() });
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
      const { profile, userPrices, blueprint, variation, seed } = get();
      if (!profile) return;
      userInitiated = isUser;
      previous = blueprint;
      set({ status: "planning", error: null, errorStale: false, ...(isUser ? {} : { change: null }) });
      const data = get().data;
      pendingKey = data ? planKey(profile, userPrices, variation, data.foodsHash, seed, data.dishesHash) : null;
      requestPlan(profile, userPrices, variation ?? undefined, seed ?? undefined);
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
        pendingKey = planKey(last.profile, last.userPrices, last.variation ?? get().variation, data.foodsHash, get().seed, data.dishesHash);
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
    shuffle() {
      const { blueprint, profile, userPrices, history, variation, targets, tradeoffs } = get();
      if (!profile) return;
      set({ seed: newSeed(), variation: null, history: [...history.slice(-19), { profile, userPrices, variation, blueprint, targets, tradeoffs }] });
      persist();
      get().replan(true);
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
      const { profile, userPrices, onboarded } = get();
      return exportState({ profile, userPrices, onboarded });
    },
    importJson(text) {
      const s = importState(text);
      set({ ...s, blueprint: null, targets: null, tradeoffs: [], causes: {}, change: null, history: [], variation: null, seed: newSeed(), trip: EMPTY_TRIP, pantry: null });
      void saveKey("trip", EMPTY_TRIP);
      void saveKey("pantry", null);
      persist();
      if (s.onboarded && s.profile) get().replan(false);
    },
    async reset() {
      await clearAll();
      if (debounce) clearTimeout(debounce);
      debounce = null;
      set({ profile: null, userPrices: [], onboarded: false, blueprint: null, targets: null, tradeoffs: [], tradeoffsPending: false, causes: {}, change: null, history: [], variation: null, seed: null, status: "idle", trip: EMPTY_TRIP, pantry: null });
    },
  };
});
