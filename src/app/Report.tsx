import { useEffect, useId, useMemo, useState } from "react";
import type { FoodGroup, NutrientId } from "../data/schema";
import { EvidencePips, Icon, MacroBar, RangeBar, Ring, Seg, SegmentedRing, SeverityMarker, Sheet } from "../components/visuals";
import { NumberField } from "../components/NumberField";
import { NUTRIENT_LABEL, formatAmount } from "../engine/labels";
import type { CoverageRow } from "../engine/types";
import { evaluateAlerts, groupAlerts, type FiredAlert } from "../rules/alerts";
import { useKirby } from "../store/store";
import { defaultSourcesLabel, listLabel, listText, money, PERIOD_LABEL, proteinRate, shortName, sourceLine } from "./format";
import { FoodName } from "../components/FoodName";
import { splitSuggestions, suggest, type Suggestion } from "../engine/suggest";
import { actionLabel, applySuggestion } from "./picks";
import { BudgetModeChoice, MealsChoice, PlantsGoalToggle, PRESETS } from "./Stepper";
import { StorageWarning } from "./Settings";
import { personTargets } from "../engine/targets";
import { ShoppingFields } from "./Household";
import { FormPrefsEditor } from "./FormPrefs";
import { SupplementDoses } from "./SupplementDoses";
import { FORM_LABEL } from "../engine/forms";
import { DEFAULT_SHOPPING } from "../engine/storage";
import { mealCoverage, mealsOf, SECTION_LABEL, SECTION_ORDER, sectionOf, type MealSection } from "../engine/meals";

const SECTION_ICON: Record<MealSection, FoodGroup> = { breakfast: "grain", meals: "protein", snacks: "fruit", pantry: "fat-oil" };
const ROLE_ORDER = ["breakfast", "breakfast-add", "starch", "main", "veg", "snack", "pantry"];
type ListView = "meal" | "aisle";
const VIEW_KEY = "kirby.listView";
function readView(): ListView {
  try { return localStorage.getItem(VIEW_KEY) === "meal" ? "meal" : "aisle"; } catch { return "aisle"; }
}

const GROUP_LABEL: Record<FoodGroup, string> = { protein: "Protein foods", dairy: "Dairy & alternatives", grain: "Grains", legume: "Beans & lentils", vegetable: "Vegetables", fruit: "Fruit", "nut-seed": "Nuts & seeds", "fat-oil": "Oils & fats", other: "Other" };
const GROUP_ORDER: FoodGroup[] = ["protein", "dairy", "grain", "legume", "vegetable", "fruit", "nut-seed", "fat-oil", "other"];

export function Report() {
  const s = useKirby();
  const { blueprint: bp, targets, profile, data, status, tradeoffs, causes, change, variation, costs } = s;
  const [tab, setTab] = useState<"week" | "shop" | "eat">("week");
  const [moreOpen, setMoreOpen] = useState(false);
  const [nutriOpen, setNutriOpen] = useState(false);
  const [view, setViewState] = useState<ListView>(readView);
  const setView = (v: ListView) => { setViewState(v); try { localStorage.setItem(VIEW_KEY, v); } catch { /* private mode: not remembered */ } };
  const [adjust, setAdjust] = useState(false);
  const [open, setOpen] = useState<string | null>("first");
  const [metOpen, setMetOpen] = useState(false);
  const [plantsOpen, setPlantsOpen] = useState(false);
  const [shared, setShared] = useState<string | null>(null);
  const foods = useMemo(() => new Map(data!.foods.map((f) => [f.id, f])), [data]);

  const alerts = useMemo(() => {
    if (!bp || !profile || !targets) return [];
    const causeMsgs = Object.fromEntries(Object.entries(causes).map(([k, v]) => [k, v!.message])) as Partial<Record<NutrientId, string>>;
    return groupAlerts(evaluateAlerts({ profile, blueprint: bp, targets, foods, causes: causeMsgs }), profile.eatingPattern);
  }, [bp, profile, targets, foods, causes]);

  if (!bp || !profile || !targets) {
    return (
      <div className="screen" style={{ justifyContent: "center", alignItems: "center", gap: 12 }} aria-busy="true">
        {status === "error" ? (
          <>
            <h1>Something went wrong</h1>
            <p className="muted">{s.error}</p>
            <button type="button" className="btn" onClick={() => s.replan(false)}>Try again</button>
          </>
        ) : (
          <>
            <span className="spinner" role="status" aria-label="Building your week" />
            <p className="muted">Building your week…</p>
          </>
        )}
      </div>
    );
  }

  const per = PERIOD_LABEL[bp.period];
  // Which national averages the plan leans on (BLS monthly averages, USDA ERS in current dollars, Kirby estimates).
  const priceLabel = defaultSourcesLabel(bp.items.filter((i) => i.priceSource === "default").map((i) => foods.get(i.foodId)?.defaultPrice?.source ?? "estimate"));
  // Spoilage is real money and counts against the budget (SPEC §5.9).
  const spoil = bp.totals.spoilageCost ?? 0;
  // The week's checkout leads (SPEC §5.15): every package is paid for. What's eaten and what keeps are shown under it.
  const spend = bp.totals.checkoutCost;
  const eaten = bp.totals.cost + spoil;
  const left = bp.budget - spend;
  // Checkout = eaten + may spoil + what stays (whole packages, loose rounding), so the three always add up.
  const kept = Math.max(0, spend - bp.totals.cost - spoil);
  const persons = targets.household?.persons ?? [];
  const eatFirstItems = bp.items.filter((i) => i.useWithinDays !== undefined).sort((a, b) => a.useWithinDays! - b.useWithinDays!);
  const proteinRow = bp.coverage.find((c) => c.nutrient === "protein_g");
  const proteinPerDollar = bp.totals.cost > 0 ? (bp.totals.proteinG * bp.weeks * 7) / (bp.totals.cost + (bp.totals.spoilageCost ?? 0)) : 0;
  const counted = bp.coverage.filter((c) => c.target.counted);
  const short = counted.filter((c) => c.status === "short" || c.status === "below_ai");
  const limits = bp.coverage.filter((c) => c.target.max !== undefined && c.target.min === undefined);
  const nearLimits = limits.filter((c) => c.amount >= 0.8 * c.target.max!);
  const okLimits = limits.filter((c) => c.amount < 0.8 * c.target.max!);
  // Over an upper limit is never "met" (audit round 3, R9): it goes to Needs attention.
  const overRows = bp.coverage.filter((c) => c.status === "over");
  const met = counted.filter((c) => !short.includes(c) && c.status !== "over");
  const displayGroup = (id: string): FoodGroup => { const f = foods.get(id)!; return f.group === "legume" && (f.equiv.dairy ?? 0) > 0 ? "dairy" : f.group; };
  const groups = GROUP_ORDER.map((g) => ({ g, items: bp.items.filter((i) => displayGroup(i.foodId) === g) })).filter((x) => x.items.length);
  // "By meal" (src/engine/meals.ts): breakfast, lunch & dinner, snacks, pantry; within a section, starches before
  // proteins before vegetables, so the plate reads top to bottom.
  const meals = mealsOf(profile);
  const roleRank = (id: string) => ROLE_ORDER.indexOf(foods.get(id)?.kitchen?.roles[0] ?? "pantry");
  const hasKitchen = bp.items.some((i) => foods.get(i.foodId)?.kitchen);
  const mealScale = targets.household?.scale ?? 1;
  const coverage = mealCoverage(profile, foods, new Map(bp.items.map((i) => [i.foodId, i.gramsPerDay])));
  const shortMeals = coverage.filter((c) => c.portions < 0.95 * c.perWeek * mealScale);
  const sections = view === "meal" && hasKitchen
    ? SECTION_ORDER.map((sec) => ({ key: sec, label: SECTION_LABEL[sec], icon: SECTION_ICON[sec], items: bp.items.filter((i) => sectionOf(foods.get(i.foodId)!, meals) === sec).sort((a, b) => roleRank(a.foodId) - roleRank(b.foodId)) })).filter((x) => x.items.length)
    : groups.map(({ g, items }) => ({ key: g as string, label: GROUP_LABEL[g], icon: g, items }));
  // Suggestions (SPEC §5.16): behind a row's ⓘ when they're about that food; "Round it out" for the whole week.
  const picksMode = profile.picks?.only === true && (profile.picks.foodIds.length ?? 0) > 0;
  const { byFood, week: weekTips } = splitSuggestions(data ? suggest(profile, data.foods, bp, s.userPrices) : []);
  const apply = (x: Suggestion) => s.updateProfile(applySuggestion(profile, x));
  const pK = bp.totals.proteinG * 4, cK = bp.totals.carbG * 4, fK = bp.totals.fatG * 9;

  const twoTrips = bp.tripsPerWeek === 2;
  const qtyFor = (i: (typeof bp.items)[number]) => (twoTrips && i.trips ? `${i.trips[0]!.displayQty} each trip` : i.displayQty);
  // What goes in the cart leads; the week's use follows when it differs (audit round 3, X3).
  const buyFor = (i: (typeof bp.items)[number]) => i.buyQty ?? qtyFor(i);
  // Names in the change strip: the short name, plus the next part when two foods share it ("Pasta, whole-wheat").
  const changeName = (id: string, ids: string[]) => {
    const f = foods.get(id);
    if (!f) return id;
    const short = shortName(listLabel(f));
    const clash = ids.some((o) => { const g = foods.get(o); return o !== id && g !== undefined && shortName(listLabel(g)) === short; });
    return clash ? listText(f) : short;
  };
  const signed = (v: number, fmt: (x: number) => string) => `${v >= 0 ? "+" : "−"}${fmt(Math.abs(v))}`;
  const midweek = twoTrips ? bp.items.filter((i) => i.trips) : [];
  const shareText = sections.map(({ label, items }) => `${label.toUpperCase()}\n${items.map((i) => `- ${listText(foods.get(i.foodId)!)}: ${buyFor(i)}`).join("\n")}`).join("\n\n")
    + (midweek.length ? `\n\nMID-WEEK TOP-UP\n${midweek.map((i) => `- ${listText(foods.get(i.foodId)!)}: ${i.trips![1]!.displayQty}`).join("\n")}` : "")
    + (eatFirstItems.length ? `\n\nEAT FIRST: ${eatFirstItems.map((i) => `${listLabel(foods.get(i.foodId)!)} (${i.useWithinDays} days)`).join(", ")}` : "")
    + (profile.allergens.length ? "\n\nCheck labels for 'may contain' warnings." : "");
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Kirby shopping list", text: shareText });
      else {
        await navigator.clipboard.writeText(shareText);
        setShared("Copied to clipboard");
      }
    } catch {
      setShared(shareText);
    }
  };

  const variationText = variation && change
    ? `${change.added.length} new food${change.added.length === 1 ? "" : "s"} · ${bp.items.length - change.added.length} kept · ${change.costDelta >= 0 ? "+" : "−"}${money(Math.abs(change.costDelta))} · ${bp.targetsMet}/${bp.targetsCounted} targets`
    : null;
  const changeText = variationText ?? (change && (change.added.length || change.removed.length || Math.abs(change.costDelta) > 0.01)
    ? [change.removed.length ? `− ${change.removed.slice(0, 2).map((id) => changeName(id, [...change.removed, ...change.added])).join(", ")}` : "", change.added.length ? `+ ${change.added.slice(0, 2).map((id) => changeName(id, [...change.removed, ...change.added])).join(", ")}` : "", Math.abs(change.costDelta) >= 0.005 ? `${signed(change.costDelta, money)}/week` : "", change.targetsDelta ? `${signed(change.targetsDelta, String)} target${Math.abs(change.targetsDelta) > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ")
    : null);

  // ---- Ideas (SPEC §2.2, results page): one next step, the rest behind "More ideas" ----
  const costStage = bp.stages.find((st) => st.name === "cost");
  const cheapestWeek = costStage && Number.isFinite(costStage.objective) ? costStage.objective * 7 : undefined;
  const cheapestSaving = profile.budgetMode !== "cheapest" && cheapestWeek !== undefined && cheapestWeek > 0 ? eaten - cheapestWeek * bp.weeks : 0;
  const tipBody = (x: Suggestion) => (
    <>
      {x.detail}
      {x.checkout && ` At checkout: ${x.checkout.label.match(/^\d/) ? `1 × ${x.checkout.label}` : `1 ${x.checkout.label}`}, ${money(x.checkout.price)}.`}
      {x.tip && <span className="xsmall muted"> Evidence grade {x.tip.grade} (food pairings {x.tip.id}).</span>}
    </>
  );
  const tradeoffBody = (
    <div role="radiogroup" aria-label="Trade-off" className="stack" style={{ gap: 6 }}>
      {tradeoffs.map((o) => {
        const selected = bp === o.blueprint || (o.mode === "default" && !tradeoffs.some((t) => t.blueprint === bp));
        return (
          <label key={o.mode} className="stack" style={{ gap: 6, padding: "10px 12px", border: selected ? "2px solid var(--accent)" : "1px solid var(--line)", borderRadius: 12, background: selected ? "var(--accent-soft)" : "#fff", cursor: "pointer" }}>
            <span className="row" style={{ minHeight: 28 }}>
              <input type="radio" name="tradeoff" checked={selected} onChange={() => s.applyTradeoff(o.mode)} style={{ width: 18, height: 18, margin: 0, accentColor: "#1E6B45" }} />
              <span style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{o.label}</span>
              <span className="num" style={{ fontSize: 14 }}>{money(o.cost)}</span>
            </span>
            <span role="img" aria-label={`${o.targetsMet} of ${o.targetsCounted} targets met`} style={{ display: "flex", gap: 2, paddingLeft: 28 }}>
              {Array.from({ length: o.targetsCounted }, (_, i) => <span key={i} style={{ width: 6, height: 12, borderRadius: 2, background: i < o.targetsMet ? "#1E6B45" : "#C26A12" }} />)}
            </span>
            {selected && <span className="small" style={{ paddingLeft: 28, color: "var(--text-2)" }}>{o.mode === "stretch" ? `${o.cost > bp.budget ? `+${money(o.cost - bp.budget)} over budget. ` : ""}${o.addedFoods.length ? `Adds ${o.addedFoods.slice(0, 3).map((id) => (foods.get(id) ? listLabel(foods.get(id)!) : id).toLowerCase()).join(", ")}.` : ""}` : o.short.length ? `${o.short.map((n) => NUTRIENT_LABEL[n]).join(", ")} ${o.short.length === 1 ? "falls" : "fall"} short.` : "Every target met."}{o.mode === "balanced" ? ` No target below ${Math.round(o.minPct * 100)}%.` : ""}</span>}
          </label>
        );
      })}
    </div>
  );
  // `major`: worth being the one next step (a gap, a trade-off, a real saving); the rest wait under "More ideas".
  interface Idea { key: string; title: string; body: React.ReactNode; action?: { label: string; run: () => void }; major?: boolean }
  const ideas: Idea[] = [];
  if (tradeoffs.length > 0 && short.length > 0) ideas.push({ key: "tradeoffs", title: spend >= 0.95 * bp.budget ? `${money(bp.budget)} can't cover ${short.length} target${short.length === 1 ? "" : "s"}: pick a trade-off` : `${short.length} target${short.length === 1 ? "" : "s"} fall${short.length === 1 ? "s" : ""} short: pick a trade-off`, body: tradeoffBody, major: true });
  // Whole-week suggestions: what closes a gap first (picks-only weeks get them all), then cheaper swaps, biggest saving first.
  for (const x of weekTips.filter((t) => t.kind === "gap" || picksMode)) ideas.push({ key: `${x.kind}-${x.foodId}`, title: x.title, body: tipBody(x), action: { label: actionLabel(profile, x), run: () => apply(x) }, major: x.kind === "gap" });
  if (cheapestSaving >= 2) ideas.push({ key: "cheapest", title: `Save about ${money(cheapestSaving)} a ${per} with Cheapest week`, body: <>Same targets, a plainer basket: the cheapest week uses about {money(cheapestWeek!)} of food.</>, action: { label: "Switch", run: () => s.updateProfile({ budgetMode: "cheapest" }) }, major: true });
  const swaps = [...byFood.values()].flat().filter((x) => x.kind === "cheaper").sort((a, b) => (a.weekDelta ?? 0) - (b.weekDelta ?? 0));
  for (const x of swaps) ideas.push({ key: `${x.kind}-${x.foodId}-${x.forFoodId}`, title: `${x.title} of ${listLabel(foods.get(x.forFoodId!)!).toLowerCase()}`, body: tipBody(x), action: { label: actionLabel(profile, x), run: () => apply(x) }, major: (x.weekDelta ?? 0) <= -1 });
  if (!picksMode) for (const x of weekTips.filter((t) => t.kind === "variety")) ideas.push({ key: `${x.kind}-${x.foodId}`, title: x.title, body: tipBody(x), action: { label: actionLabel(profile, x), run: () => apply(x) } });
  const next = ideas.find((x) => x.major);
  const moreIdeas = ideas.filter((x) => x !== next);
  const pairings = [...byFood.values()].flat().filter((x) => x.kind === "pairing");
  // How-to-eat notes (E: timing such as calcium and iron apart; F: perishables) go to Eat. Everything else
  // (safety and life stage, limits, eating-pattern notes, scope) stays visible on Week as "Good to know".
  const eatNotes = alerts.filter((a) => a.category === "E" || a.category === "F");
  const weekNotes = alerts.filter((a) => !eatNotes.includes(a));
  const nutritionLine = short.length
    ? `Short on ${short.slice(0, 3).map((c) => `${NUTRIENT_LABEL[c.nutrient]} (${Math.round(c.pct * 100)}%)`).join(", ")}${short.length > 3 ? ` and ${short.length - 3} more` : ""}`
    : overRows.length ? `Over a safe limit: ${overRows.map((c) => NUTRIENT_LABEL[c.nutrient]).join(", ")}`
    : nearLimits.length ? `All ${bp.targetsCounted} targets met · near a limit: ${nearLimits.map((c) => NUTRIENT_LABEL[c.nutrient]).join(", ")}`
    : `All ${bp.targetsCounted} targets met`;
  const ideaCard = (x: Idea, primary: boolean) => (
    <div key={x.key} className="stack" style={{ gap: 6, padding: primary ? "12px 14px" : "10px 0", borderRadius: primary ? 14 : 0, background: primary ? "var(--accent-soft)" : undefined, borderTop: primary ? undefined : "1px solid var(--line-2)" }}>
      <span className="between" style={{ gap: 8, alignItems: "flex-start" }}>
        <span style={{ fontSize: primary ? 16 : 14, fontWeight: 600 }}>{x.title}</span>
        {x.action && <button type="button" className="btn" style={{ fontSize: 13, flexShrink: 0 }} onClick={x.action.run}>{x.action.label}</button>}
      </span>
      <span className="small" style={{ color: "var(--text-2)" }}>{x.body}</span>
    </div>
  );
  const row = (i: (typeof bp.items)[number], right: React.ReactNode) => {
    const f = foods.get(i.foodId)!;
    const locked = profile.likedFoods.some((l) => l.foodId === f.id && l.locked);
    return (
      <a key={i.foodId} href={`#/food/${encodeURIComponent(i.foodId)}`} className="list-row">
        <span style={{ flex: 1, fontSize: 15 }}><FoodName food={f} />{i.avoidedForm && <span className="xsmall muted" style={{ display: "block" }}>{FORM_LABEL[i.avoidedForm]}, though you'd rather avoid it: needed for a target or much cheaper</span>}</span>
        {locked && <Icon name="lock" size={14} />}
        {right}
      </a>
    );
  };
  const sectionHead = (icon: FoodGroup, label: string, extra?: React.ReactNode) => (
    <div className="row" style={{ paddingBottom: 6 }}>
      <Icon name={icon} />
      <span style={{ flex: 1, fontSize: 14, fontWeight: 700 }}>{label}</span>
      {extra}
    </div>
  );
  const mealSections = hasKitchen
    ? SECTION_ORDER.map((sec) => ({ key: sec, label: SECTION_LABEL[sec], icon: SECTION_ICON[sec], items: bp.items.filter((i) => sectionOf(foods.get(i.foodId)!, meals) === sec).sort((a, b) => roleRank(a.foodId) - roleRank(b.foodId)) })).filter((x) => x.items.length)
    : sections;
  const userPriced = bp.items.filter((i) => i.priceSource === "user").length;

  return (
    <div className="screen" style={{ gap: 20 }}>
      <header className="top">
        <a href="#/report" className="wordmark">kirby</a>
        <nav className="row" style={{ gap: 4 }} aria-label="Main">
          <a href="#/prices" className="btn btn-ghost" style={{ color: "var(--ink)", fontWeight: 600 }}>Prices</a>
          <a href="#/foods" className="btn btn-ghost" style={{ color: "var(--ink)", fontWeight: 600 }}>Foods</a>
          <button type="button" className="btn btn-soft" onClick={() => setAdjust(true)}>Adjust</button>
          <a href="#/settings" className="chip-x" aria-label="Settings" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3A404A" strokeWidth="1.75" strokeLinecap="round"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></svg></a>
        </nav>
      </header>

      <h1 className="sr-only">Your week</h1>
      <StorageWarning />
      {/* Status strip: always visible, whichever view is open. */}
      {status === "error" && <div className="row small" role="alert" style={{ padding: "8px 12px", borderRadius: 12, background: "var(--warn-soft)" }}><span style={{ flex: 1 }}>Couldn't update your week{s.error ? `: ${s.error}` : ""}. Showing the last plan.</span><button type="button" className="link-btn" onClick={() => s.replan(false)}>Try again</button></div>}
      {(status === "planning" || status === "refining") && <span className="row small muted" role="status"><span className="spinner" aria-hidden="true" />Fine-tuning your week…</span>}
      {(changeText || s.history.length > 0) && (
        // Undo stays available while there's history, not only right after a change (audit round 3, R5).
        <div className="row" style={{ paddingLeft: 12, borderRadius: 12, background: "var(--surface)" }}>
          <span className="small" style={{ flex: 1, color: "var(--text-2)" }}>{changeText ?? "Undo goes back to your previous plan."}</span>
          <button type="button" className="link-btn" style={{ padding: "0 14px" }} onClick={s.undo} disabled={!s.history.length}>Undo</button>
        </div>
      )}

      {/* One view per decision: is this week right (Week), what do I buy (Shop), how and when do I eat it (Eat). */}
      <div className="seg" role="tablist" aria-label="Your week" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        <button type="button" role="tab" aria-selected={tab === "week"} onClick={() => setTab("week")}>Week</button>
        <button type="button" role="tab" aria-selected={tab === "shop"} onClick={() => setTab("shop")}>Shop</button>
        <button type="button" role="tab" aria-selected={tab === "eat"} onClick={() => setTab("eat")}>Eat</button>
      </div>

      {tab === "week" && (
        <div className="stack-lg" role="tabpanel" aria-label="Week">
          <section aria-label="At a glance" className="stack">
            {/* Headline (SPEC v0.5): what the targets cost. The budget is a ceiling, not the headline. */}
            <p className="num" style={{ margin: 0, fontSize: 22, lineHeight: 1.25, fontWeight: 600, letterSpacing: "-0.01em" }}>
              {bp.targetsMet === bp.targetsCounted ? `Meets all ${bp.targetsCounted} targets` : `Meets ${bp.targetsMet} of ${bp.targetsCounted} targets`} for <span style={{ fontSize: 28, fontWeight: 700 }}>{money(spend)}</span>/{per}
            </p>
            <RangeBar value={spend} target={bp.budget} short={left < -0.005} label={`Spending ${money(spend)} of a ${money(bp.budget)} budget`} />
            <span className="small num" style={{ color: "var(--text-2)" }}>{left >= -0.005 ? `${money(Math.max(0, left))} under your ${money(bp.budget)} budget` : `${money(-left)} over your ${money(bp.budget)} budget`}</span>
            {kept > 0.005 && (
              <span className="small num" style={{ color: "var(--text-2)" }}>
                {money(bp.totals.cost)} eaten this {per} · <b style={{ fontWeight: 600, color: "var(--ink)" }}>{money(kept)}</b> stays in your pantry for later
              </span>
            )}
            {spoil > 0.25 && <span className="small muted num">Includes ≈ {money(spoil)} of packages you may not finish before they spoil. Freeze extras, or pick a smaller size.</span>}
            {bp.tripsPerWeek === 2 && (() => {
              // First trip (SPEC §5.9) is the checkout total, so it gets the same weight as the budget line (SPEC v0.5).
              const first = bp.totals.firstTripCost ?? bp.totals.checkoutCost;
              const mid = bp.items.reduce((a, i) => a + (i.firstTripCost ?? 0), 0);
              const over = first > bp.budget + 0.005;
              return <span className={`small num ${over ? "warn-line" : ""}`} style={over ? undefined : { color: "var(--text-2)" }}>First trip ≈ <b style={{ fontWeight: 600, color: "var(--ink)" }}>{money(first)}</b> at checkout{over ? " (over budget)" : ""}{mid > 0 ? ` · mid-week top-up ≈ ${money(mid)}` : ""}</span>;
            })()}
            {persons.length > 1 && <span className="small num" style={{ color: "var(--text-2)" }}>For {persons.length} people · {targets.kcalBasket.toLocaleString("en-US")} kcal/day ({persons.map((x) => `${x.label} ${x.kcal.toLocaleString("en-US")}`).join(" · ")})</span>}
            {status === "ready" && bp.status === "approximate" && <span className="small muted">Approximate: we couldn't fully tailor this plan.</span>}
            {picksMode && (
              <div className="stack" role="region" aria-label="Your picks" style={{ gap: 4 }}>
                <span className="small" style={{ color: "var(--text-2)" }}><b style={{ color: "var(--ink)" }}>Built from your {profile.picks!.foodIds.length} picks</b>{" · "}<a href="#/picks">Edit picks</a>{" · "}
                  <button type="button" className="link-btn small" style={{ padding: 0, minHeight: 0, display: "inline" }} onClick={() => s.updateProfile({ picks: { ...profile.picks!, only: false } })}>Let Kirby choose instead</button>
                </span>
              </div>
            )}
          </section>

          <section aria-label="Next step" className="stack" style={{ gap: 8 }}>
            {next ? ideaCard(next, true) : (
              <div className="stack" style={{ gap: 6, padding: "12px 14px", borderRadius: 14, background: "var(--accent-soft)" }}>
                <span style={{ fontSize: 16, fontWeight: 600 }}>Your list is ready</span>
                <span className="small" style={{ color: "var(--text-2)" }}>Nothing to change this {per}. <button type="button" className="link-btn small" style={{ padding: 0, minHeight: 0, display: "inline" }} onClick={() => setTab("shop")}>See what to buy</button></span>
              </div>
            )}
            {moreIdeas.length > 0 && (
              <>
                <button type="button" className="link-btn small" aria-expanded={moreOpen} style={{ alignSelf: "flex-start", padding: 0, minHeight: 32 }} onClick={() => setMoreOpen(!moreOpen)}>{moreOpen ? "Fewer ideas" : `More ideas (${moreIdeas.length})`}</button>
                {moreOpen && <div className="stack" style={{ gap: 0 }}>{moreIdeas.map((x) => ideaCard(x, false))}</div>}
              </>
            )}
          </section>

          {weekNotes.length > 0 && (
            <section aria-label="Good to know" className="stack" style={{ gap: 0 }}>
              <span className="field">Good to know</span>
              {weekNotes.map((a, i) => (
                <AlertBlock key={`${a.id}-${i}`} a={a} isOpen={open === a.id + i} onToggle={() => setOpen(open === a.id + i ? null : a.id + i)} onTradeoffs={() => setOpen(null)} />
              ))}
            </section>
          )}

          <section aria-label="Nutrition" className="stack" style={{ gap: 8 }}>
            <button type="button" className="row" aria-expanded={nutriOpen} onClick={() => setNutriOpen(!nutriOpen)} style={{ minHeight: 52, padding: "0 14px", border: 0, borderRadius: 12, background: "var(--surface)", cursor: "pointer" }}>
              <Icon name={short.length || overRows.length ? "targets" : "check"} color={short.length || overRows.length ? "#C26A12" : "#1E6B45"} />
              <span style={{ flex: 1, textAlign: "left", fontSize: 15, fontWeight: 600 }}>{nutritionLine}</span>
              <Icon name="chev" style={{ transform: nutriOpen ? "rotate(180deg)" : undefined }} />
            </button>
            {nutriOpen && (
              <div className="stack-lg">
                <div className="grid3">
                  <div className="ring-btn" aria-label={`Targets: ${bp.targetsMet} of ${bp.targetsCounted} met`}>
                    <SegmentedRing met={bp.targetsMet} total={bp.targetsCounted} label={`${bp.targetsMet} of ${bp.targetsCounted} targets met`} />
                    <span className="xsmall muted">of {bp.targetsCounted} targets</span>
                  </div>
                  <div className="ring-btn" aria-label={`Protein ${Math.round(bp.totals.proteinG)} of ${Math.round(targets.proteinG)} grams; ${proteinPerDollar.toFixed(0)} grams per dollar`}>
                    <Ring value={bp.totals.proteinG} max={targets.proteinG} center={String(Math.round(bp.totals.proteinG))} short={proteinRow?.status === "short"} label={`${Math.round(bp.totals.proteinG)} grams protein`} />
                    <span className="xsmall muted" style={{ textAlign: "center", lineHeight: 1.3 }}>g protein<br />{proteinPerDollar.toFixed(0)} g per $</span>
                  </div>
                  {/* Plants: a plain count unless the user opted in to the 30-plants target (SPEC v0.5). */}
                  <button type="button" className="ring-btn" onClick={() => setPlantsOpen(true)} aria-label={targets.plantsTarget > 0 ? `Plants: ${bp.plantsCount} of ${targets.plantsTarget} this week` : `${bp.plantsCount} different plants this week`}>
                    <Ring value={bp.plantsCount} max={targets.plantsTarget > 0 ? targets.plantsTarget : Math.max(1, bp.plantsCount)} center={String(bp.plantsCount)} short={targets.plantsTarget > 0 && bp.plantsCount < targets.plantsTarget} label={`${bp.plantsCount} plants`} />
                    <span className="xsmall muted">{targets.plantsTarget > 0 ? `of ${targets.plantsTarget} plants` : "plants"}</span>
                  </button>
                </div>
                <div className="stack" style={{ gap: 6 }}>
                  <MacroBar p={pK} c={cK} f={fK} label={`Macros: protein ${Math.round(bp.totals.proteinG)} g, carbs ${Math.round(bp.totals.carbG)} g, fat ${Math.round(bp.totals.fatG)} g`} />
                  <span className="small num" style={{ color: "var(--text-2)" }}>P {Math.round(bp.totals.proteinG)} g · C {Math.round(bp.totals.carbG)} g · F {Math.round(bp.totals.fatG)} g · {Math.round(bp.totals.kcal).toLocaleString("en-US")} of {targets.kcalBasket.toLocaleString("en-US")} kcal/day</span>
                </div>
                <span className="xsmall muted" style={{ fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase" }}>Needs attention · daily average</span>
                {short.length === 0 && nearLimits.length === 0 && overRows.length === 0 && <p className="small muted">Nothing needs attention: every target is met and nothing is near a limit.</p>}
                {short.map((c) => <NutrientRow key={c.nutrient} c={c} />)}
                {nearLimits.map((c) => <NutrientRow key={c.nutrient} c={c} limit />)}
                {overRows.filter((c) => !nearLimits.includes(c)).map((c) => <NutrientRow key={c.nutrient} c={c} limit />)}
                {costs.length > 0 && (
                  <div className="stack" style={{ gap: 8 }}>
                    <span className="xsmall muted" style={{ fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase" }}>What your targets cost · per week</span>
                    {costs.slice(0, 6).map((c) => (
                      <div key={c.nutrient} className="stack" style={{ gap: 4 }}>
                        <span className="between small"><span style={{ fontWeight: 500 }}>{costLabel(c)}</span><span className="num" style={{ color: "var(--text-2)" }}>+{money(c.perWeek)}</span></span>
                        <span aria-hidden="true" style={{ display: "block", height: 6, borderRadius: 3, background: "var(--surface)" }}><span style={{ display: "block", height: 6, borderRadius: 3, width: `${Math.max(4, (100 * c.perWeek) / costs[0]!.perWeek)}%`, background: "var(--accent)" }} /></span>
                      </div>
                    ))}
                    <span className="xsmall muted">How much cheaper the lowest-cost diet from your allowed foods would be without each target. Protein compares your level with the RDA ({proteinRate(0.8, profile.units ?? "us")}).</span>
                  </div>
                )}
                <button type="button" className="row" aria-expanded={metOpen} onClick={() => setMetOpen(!metOpen)} style={{ minHeight: 52, padding: "0 14px", border: 0, borderRadius: 12, background: "var(--surface)", cursor: "pointer" }}>
                  <Icon name="check" color="#1E6B45" />
                  <span style={{ flex: 1, textAlign: "left", fontSize: 15, fontWeight: 600 }}>Show each target ({met.length} met)</span>
                  <Icon name="chev" style={{ transform: metOpen ? "rotate(180deg)" : undefined }} />
                </button>
                {metOpen && met.map((c) => <NutrientRow key={c.nutrient} c={c} />)}
                {metOpen && okLimits.map((c) => <NutrientRow key={c.nutrient} c={c} limit />)}
                <span className="xsmall muted">Tick = your target · hatched = above the safe upper limit · Targets: National Academies DRIs.</span>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === "shop" && (
        <div className="stack-lg" role="tabpanel" aria-label="Shopping list">
          <div className="between" style={{ gap: 8 }}>
            {hasKitchen ? <div style={{ flex: 1 }}><Seg label="Group the list" value={view} onChange={setView} options={[{ value: "aisle", label: "By aisle" }, { value: "meal", label: "By meal" }]} /></div> : <span />}
            <button type="button" className="chip-x" aria-label="Share shopping list" onClick={share}><Icon name="share" color="#14181F" /></button>
          </div>
          {shared && <p className="small muted" role="status" style={{ whiteSpace: "pre-wrap" }}>{shared}</p>}
          {profile.allergens.length > 0 && <p className="small" style={{ color: "var(--text-2)" }}>Check labels for “may contain” warnings.</p>}
          {twoTrips && midweek.length > 0 && <p className="small" style={{ color: "var(--text-2)" }}>Two trips: fresh items marked “each trip” are bought half now and half mid-week. Everything else is bought on the first trip.</p>}
          {sections.map(({ key, label, icon, items }) => (
            <div key={key}>
              {sectionHead(icon, label, <span className="small muted num">{money(items.reduce((t, i) => t + i.checkoutCost, 0))}</span>)}
              {items.map((i) => row(i, (
                <>
                  <span className="num small" style={{ textAlign: "right", color: "var(--text-2)" }}>{buyFor(i)}</span>
                  <span className="num" style={{ minWidth: 52, textAlign: "right", fontSize: 15 }}>{money(i.checkoutCost)}</span>
                </>
              )))}
            </div>
          ))}
          <p className="xsmall muted">
            Prices: {priceLabel ?? "your prices"}{userPriced > 0 ? ` · ${userPriced} at your prices` : ""}. <a href="#/prices">Add your prices</a>
          </p>
        </div>
      )}

      {tab === "eat" && (
        <div className="stack-lg" role="tabpanel" aria-label="How to eat it">
          {eatFirstItems.length > 0 && (
            <div className="stack" role="note" aria-label="Eat first" style={{ gap: 4, padding: "10px 12px", borderRadius: 12, background: "var(--surface)" }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>Eat first{twoTrips ? " after each trip" : ""}</span>
              <span className="small" style={{ color: "var(--text-2)" }}>{eatFirstItems.map((i) => `${listLabel(foods.get(i.foodId)!)} within ${i.useWithinDays} day${i.useWithinDays === 1 ? "" : "s"}${i.freezeTip ? " (or freeze part on day 1)" : ""}`).join(" · ")}</span>
            </div>
          )}
          {shortMeals.length > 0 && (
            <p className="small" role="note" style={{ color: "var(--text-2)" }}>
              Light on {shortMeals.map((c) => c.label).join("; ")} this week: your budget or food choices left less room. Adjust lets you change the meals this list covers.
            </p>
          )}
          {(pairings.length > 0 || eatNotes.length > 0) && (
            <div className="stack" role="region" aria-label="Tips" style={{ gap: 0 }}>
              <span className="field">Tips</span>
              {pairings.map((x) => ideaCard({ key: `${x.kind}-${x.foodId}`, title: x.title, body: tipBody(x), action: { label: actionLabel(profile, x), run: () => apply(x) } }, false))}
              {eatNotes.map((a, i) => (
                <AlertBlock key={`${a.id}-${i}`} a={a} isOpen={open === a.id + i} onToggle={() => setOpen(open === a.id + i ? null : a.id + i)} onTradeoffs={() => setTab("week")} />
              ))}
            </div>
          )}
          {mealSections.map(({ key, label, icon, items }) => (
            <div key={key}>
              {sectionHead(icon, label)}
              {items.map((i) => row(i, <span className="num small" style={{ textAlign: "right", color: "var(--text-2)" }}>{qtyFor(i)}{bp.weeks > 1 ? "" : " this week"}</span>))}
            </div>
          ))}
        </div>
      )}

      <p className="footer-note">General nutrition information, not medical advice. If you're pregnant, have a medical condition or take medication, check with a clinician. <a href="#/settings">Settings</a></p>

      {plantsOpen && (
        <Sheet title={`${bp.plantsCount} plants this week`} onClose={() => setPlantsOpen(false)}>
          <p className="small" style={{ color: "var(--text-2)" }}>Eating more kinds of plants is associated with a more diverse gut microbiome (McDonald et al. 2018, observational).</p>
          <div className="chips">{bp.plants.map((k) => <span key={k} className="chip chip-soft" style={{ paddingRight: 14 }}>{k.replace(/-/g, " ")}</span>)}</div>
          <span className="row xsmall muted"><EvidencePips grade="emerging" /></span>
        </Sheet>
      )}
      {adjust && <Adjust onClose={() => setAdjust(false)} />}
    </div>
  );
}

/** "Protein (your level vs the RDA)" or the nutrient's label. */
function costLabel(c: { nutrient: NutrientId; vsRda?: boolean }): string {
  return c.vsRda ? "Protein above the RDA" : NUTRIENT_LABEL[c.nutrient];
}

function AlertRow({ id, open, onToggle, severity, title, word, children }: { id: string; open: boolean; onToggle: (id: string) => void; severity: "warning" | "caution" | "info"; title: string; word: string; children: React.ReactNode }) {
  return (
    <div style={{ borderTop: "1px solid var(--line-2)" }}>
      <button type="button" className="alert-row" aria-expanded={open} onClick={() => onToggle(id)}>
        <SeverityMarker severity={severity} />
        <span style={{ flex: 1, fontSize: 15, fontWeight: 600 }}>{title}</span>
        <span className="xsmall" style={{ fontWeight: 600, color: severity === "warning" ? "var(--short-ink)" : "var(--muted)" }}>{word}</span>
        <Icon name="chev" size={18} style={{ transform: open ? "rotate(180deg)" : undefined }} />
      </button>
      {open && <div className="stack" style={{ gap: 10, padding: "0 0 16px 24px" }}>{children}</div>}
    </div>
  );
}

const WORD: Record<string, string> = { warning: "Needs action", caution: "Near limit", info: "Note" };

function AlertBlock({ a, isOpen, onToggle, onTradeoffs }: { a: FiredAlert; isOpen: boolean; onToggle: () => void; onTradeoffs: () => void }) {
  const citations = useKirby((s) => s.data!.reference.citations);
  const hasTradeoffs = useKirby((s) => s.tradeoffs.length > 0);
  const pending = useKirby((s) => s.tradeoffsPending);
  const src = sourceLine(a.citationIds, citations);
  return (
    <AlertRow id={a.id} open={isOpen} onToggle={onToggle} severity={a.severity} title={a.title} word={a.enforced ? "Handled" : WORD[a.severity]!}>
      {a.children ? (
        <ul className="stack" style={{ margin: 0, paddingLeft: 16, gap: 8 }}>
          {a.children.map((c) => <li key={c.id} className="small" style={{ color: "var(--text-2)", lineHeight: 1.45 }}><b style={{ fontWeight: 600, color: "var(--ink)" }}>{c.title}.</b> {c.message}</li>)}
        </ul>
      ) : (
        <span className="small" style={{ color: "var(--text-2)", lineHeight: 1.45 }}>{a.message}</span>
      )}
      <div className="between">
        {src ? <span className="row xsmall muted" style={{ gap: 6, flexWrap: "wrap" }}>{src.text}{a.category !== "scope" && src.verified && <EvidencePips grade={src.grade} />}{!src.verified && <span className="badge badge-warn">source not yet verified</span>}</span> : <span />}
        {a.action?.op === "showTradeoffs" && hasTradeoffs && <button type="button" className="btn btn-dark" style={{ fontSize: 13, whiteSpace: "nowrap" }} onClick={onTradeoffs}>Trade-offs</button>}
        {a.action?.op === "showTradeoffs" && !hasTradeoffs && pending && <span className="row xsmall muted"><span className="spinner" aria-hidden="true" />Finding trade-offs…</span>}
      </div>
    </AlertRow>
  );
}

function NutrientRow({ c, limit }: { c: CoverageRow; limit?: boolean }) {
  const label = NUTRIENT_LABEL[c.nutrient];
  const short = c.status === "short" || c.status === "below_ai";
  const text = limit
    ? `${formatAmount(c.nutrient, c.amount)} · ${c.status === "over" ? "above the" : "max"} ${formatAmount(c.nutrient, c.target.max!)}${c.status === "over" ? " upper limit" : ""}`
    : c.status === "covered_by_supplement"
      ? "covered by your supplement (not counted)"
      : `${formatAmount(c.nutrient, c.amount).replace(/ [^ ]+$/, "")} / ${formatAmount(c.nutrient, c.target.min ?? 0)}${c.status === "below_ai" ? " · below the AI" : ""}`;
  const dose = c.target.supplementDose;
  return (
    <div className="stack" style={{ gap: 6 }}>
      <span className="between small"><span style={{ fontWeight: 500 }}>{label}</span><span className="num" style={{ color: "var(--text-2)" }}>{text}</span></span>
      {dose ? <span className="xsmall muted num">Includes {formatAmount(c.nutrient, dose)} from your supplement{c.target.supplementOverUl ? " (on its own above the upper limit)" : ""}</span> : null}
      {c.status !== "covered_by_supplement" && (limit ? <RangeBar value={c.amount} max={c.target.max} label={`${label} ${text}`} /> : <RangeBar value={c.amount} target={c.target.min} short={short} label={`${label} ${text}`} />)}
    </div>
  );
}

function Adjust({ onClose }: { onClose: () => void }) {
  const s = useKirby();
  const p = s.profile!;
  // Overrides are the primary person's own, so show their own calculated values (round 2 audit P1).
  const t = useMemo(() => personTargets(p, s.data!.reference.dri), [p, s.data]);
  const household = (p.members ?? []).length > 0;
  const weeks = 1; // weekly plans only (SPEC v0.5)
  const maxBudget = 300 * weeks;
  const upd = (patch: Parameters<typeof s.updateProfile>[0]) => s.updateProfile(patch);
  return (
    <Sheet title="Adjust" onClose={onClose}>
      <div className="between small"><span className="num">{money(s.blueprint?.totals.checkoutCost ?? 0)} of {money(p.budget.amount)}</span><span className="muted">{s.blueprint?.targetsMet} of {s.blueprint?.targetsCounted} targets</span></div>
      <label className="stack" style={{ gap: 2 }}>
        <span className="between small"><span style={{ fontWeight: 500 }}>Budget</span><span className="num">{money(p.budget.amount)} / {PERIOD_LABEL[p.budget.period]}</span></span>
        <input type="range" min={20 * weeks} max={maxBudget} step={5} value={Math.min(maxBudget, p.budget.amount)} onChange={(e) => upd({ budget: { ...p.budget, amount: Number(e.target.value) } })} />
      </label>
      <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        <button type="button" className="btn btn-soft" onClick={() => { s.changeItUp(); onClose(); }} disabled={s.status === "planning" || s.status === "refining"}>Change it up</button>
        {s.variation && <button type="button" className="link-btn" onClick={() => { s.backToUsual(); onClose(); }}>Back to my usual plan</button>}
        <a href="#/picks" className="btn btn-ghost" onClick={onClose}>{p.picks?.only ? "Edit my picks" : "Pick your own foods"}</a>
      </div>
      <MealsChoice value={p.meals} onChange={(v) => upd({ meals: v })} />
      <ShoppingFields value={p.shopping ?? DEFAULT_SHOPPING} onChange={(v) => upd({ shopping: v })} />
      <FormPrefsEditor value={p.formPrefs} onChange={(v) => upd({ formPrefs: v })} pattern={p.eatingPattern} />
      {p.supplements.length > 0 && (
        <details className="stack" style={{ gap: 8 }}>
          <summary className="field" style={{ cursor: "pointer", minHeight: 44, display: "flex", alignItems: "center" }}>Supplement doses</summary>
          <SupplementDoses supplements={p.supplements} doses={p.supplementDoses} onChange={(v) => upd({ supplementDoses: v })} upperLimits={Object.fromEntries(t.nutrients.filter((n) => n.max !== undefined).map((n) => [n.nutrient, n.max!]))} />
        </details>
      )}
      <div className="grid2">
        <OverrideField label={household ? "Your calories / day" : "Calories / day"} value={p.overrides?.kcal} computed={t.kcalTotal} min={1000} max={6000} unit="kcal" onCommit={(v) => upd({ overrides: { ...p.overrides, kcal: v } })} />
        <OverrideField label={household ? "Your protein g / day" : "Protein g / day"} value={p.overrides?.proteinGPerDay} computed={t.proteinG} min={20} max={400} unit="g" onCommit={(v) => upd({ overrides: { ...p.overrides, proteinGPerDay: v } })} />
      </div>
      {(p.overrides?.kcal || p.overrides?.proteinGPerDay) && <button type="button" className="link-btn" onClick={() => upd({ overrides: { ...p.overrides, kcal: undefined, proteinGPerDay: undefined } })}>Use calculated targets</button>}
      <span className="xsmall muted">{proteinRate(t.proteinG / p.weightKg, p.units ?? "us")}</span>
      <label className="field">Calories from outside this list (meals out, shakes) per day
        <OverrideInput value={p.kcalOutsideBasket || undefined} placeholder="0" min={0} max={3000} unit="kcal" label="Calories from outside this list" onCommit={(v) => upd({ kcalOutsideBasket: v ?? 0 })} />
      </label>
      <label className="stack" style={{ gap: 2 }}>
        <span className="between small"><span style={{ fontWeight: 500 }}>Carbs vs fat</span><span className="muted">{PRESETS.find((x) => x.id === p.macro.presetId)?.label}</span></span>
        <input type="range" min={0.225} max={0.825} step={0.025} value={p.macro.carbShareOfRemainder} onChange={(e) => { const v = Number(e.target.value); upd({ macro: { presetId: PRESETS.reduce((a, b) => (Math.abs(b.share - v) < Math.abs(a.share - v) ? b : a)).id, carbShareOfRemainder: v } }); }} />
      </label>
      <BudgetModeChoice value={p.budgetMode} onChange={(v) => upd({ budgetMode: v })} />
      <PlantsGoalToggle value={p.plantsGoal} onChange={(v) => upd({ plantsGoal: v })} />
      <a href="#/start/1" className="btn btn-ghost" onClick={onClose}>Edit my answers</a>
    </Sheet>
  );
}

/**
 * Empty unless the user sets a value; the calculated value is the placeholder. Each change rebuilds the plan, so the
 * entry is saved when the person leaves the field or presses Enter, not per keystroke. An out-of-range entry is
 * explained and not saved; it is never clamped to a different number than the one typed.
 */
function OverrideInput({ value, placeholder, min, max, unit, label, onCommit }: { value?: number; placeholder: string; min: number; max: number; unit: string; label: string; onCommit: (v: number | undefined) => void }) {
  const [entry, setEntry] = useState<number | undefined>(value);
  const [bad, setBad] = useState(false);
  // Outside changes ("Use calculated targets") replace the entry.
  useEffect(() => { setEntry(value); setBad(false); }, [value]);
  const errId = useId();
  const commit = () => {
    if (entry === undefined) return value !== undefined && onCommit(undefined);
    if (entry < min || entry > max) return setBad(true);
    if (entry !== value) onCommit(entry);
  };
  return (
    <>
      <NumberField className="input" aria-label={label} placeholder={placeholder} value={value} onValue={(v) => { setEntry(v); if (bad && (v === undefined || (v >= min && v <= max))) setBad(false); }}
        onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()} aria-invalid={bad || undefined} aria-describedby={bad ? errId : undefined} />
      {bad && <span id={errId} className="error" role="alert">Enter {min.toLocaleString("en-US")}–{max.toLocaleString("en-US")} {unit}, or leave it empty.</span>}
    </>
  );
}

function OverrideField({ label, value, computed, min, max, unit, onCommit }: { label: string; value?: number; computed: number; min: number; max: number; unit: string; onCommit: (v: number | undefined) => void }) {
  return (
    <label className="field">
      {label}
      <OverrideInput value={value} placeholder={String(computed)} min={min} max={max} unit={unit} label={label} onCommit={onCommit} />
    </label>
  );
}
