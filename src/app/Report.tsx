import { useEffect, useId, useMemo, useState } from "react";
import type { NutrientId, TemplateGroupId } from "../data/schema";
import { ordinaryCap } from "../engine/amounts";
import { EvidencePips, Icon, MacroBar, RangeBar, SeverityMarker, Sheet } from "../components/visuals";
import { NumberField } from "../components/NumberField";
import { NUTRIENT_LABEL, formatAmount } from "../engine/labels";
import type { CoverageRow, Profile } from "../engine/types";
import { aboutYourList, leftOut } from "../engine/knowhow";
import { allowedFoods, priceTable } from "../engine/optimize";
import { activePrices } from "../store/persist";
import { evaluateAlerts, groupAlerts, type FiredAlert } from "../rules/alerts";
import { useKirby } from "../store/store";
import { defaultSourcesLabel, money, PERIOD_LABEL, proteinRate, shortName, sourceLine } from "./format";
import { BudgetModeChoice, PlantsGoalToggle, PRESETS } from "./Stepper";
import { StorageWarning } from "./Settings";
import { personTargets } from "../engine/targets";
import { ShoppingFields } from "./Household";
import { FormPrefsEditor } from "./FormPrefs";
import { SupplementDoses } from "./SupplementDoses";
import { DEFAULT_SHOPPING } from "../engine/storage";
import { kitchenDay } from "../store/trip";
import { go } from "./router";
import { isoDay } from "./format";
import { DishesCard } from "./Dishes";
import { DailyGuideCard } from "./DailyGuide";
import { pantryReserveFor } from "./dishes";

type WeekSheet = "adjust" | "nutrients" | "plants" | "tradeoffs" | "notes" | null;

/** The Week tab: a dashboard of three cards (what next, what it costs, whether it's enough). */
export function Report() {
  const s = useKirby();
  const { blueprint: bp, targets, profile, data, status, tradeoffs, causes, change, variation, costs, trip } = s;
  const [sheet, setSheet] = useState<WeekSheet>(null);
  const [open, setOpen] = useState<string | null>("first");
  const [metOpen, setMetOpen] = useState(false);
  const foods = useMemo(() => new Map(data!.foods.map((f) => [f.id, f])), [data]);

  const livePrices = useMemo(() => priceTable(data!.foods, activePrices(s.userPrices)), [data, s.userPrices]);
  const alerts = useMemo(() => {
    if (!bp || !profile || !targets) return [];
    const causeMsgs = Object.fromEntries(Object.entries(causes).map(([k, v]) => [k, v!.message])) as Partial<Record<NutrientId, string>>;
    return groupAlerts(evaluateAlerts({ profile, blueprint: bp, targets, foods, causes: causeMsgs, usualGroups: data?.reference.usualGroups }), profile.eatingPattern);
  }, [bp, profile, targets, foods, causes, data?.reference.usualGroups]);

  // Pantry sodium the plan keeps inside the sodium limit (SPEC §5.14): only when cuisines are picked, like the optimizer.
  const pantrySodium = useMemo(() => {
    if (!bp || !profile || !data) return null;
    // Prefer what the optimizer actually reserved; fall back to the same estimate for plans cached before it existed.
    const est = bp.pantrySodium ? null : pantryReserve(data.dishes, profile, data.foods, bp.coverage.find((c) => c.nutrient === "sodium_mg")?.target.max);
    const r = bp.pantrySodium ? { sodiumMgPerDay: bp.pantrySodium.mgPerDay, capped: bp.pantrySodium.capped } : est ? { sodiumMgPerDay: est.sodiumMgPerDay, capped: est.capped } : null;
    return r && r.sodiumMgPerDay > 0 ? `≈ ${Math.round(r.sodiumMgPerDay).toLocaleString("en-US")} mg/day from your pantry kit (estimated)${r.capped ? ", capped at half the limit" : ""}. Kirby keeps room for it under the limit.` : null;
  }, [bp, profile, data]);

  if (!bp || !profile || !targets) return null;

  const per = PERIOD_LABEL[bp.period];
  // Which national averages the plan leans on (BLS monthly averages, USDA ERS in current dollars, Kirby estimates).
  const priceLabel = defaultSourcesLabel(bp.items.filter((i) => i.priceSource === "default").map((i) => foods.get(i.foodId)?.defaultPrice?.source ?? "estimate"));
  // Spoilage is real money and counts against the budget (SPEC §5.9).
  const spoil = bp.totals.spoilageCost ?? 0;
  const spend = bp.totals.cost + spoil;
  const left = bp.budget - spend;
  const persons = targets.household?.persons ?? [];
  const proteinPerDollar = bp.totals.cost > 0 ? (bp.totals.proteinG * bp.weeks * 7) / (bp.totals.cost + (bp.totals.spoilageCost ?? 0)) : 0;
  const counted = bp.coverage.filter((c) => c.target.counted);
  const short = counted.filter((c) => c.status === "short" || c.status === "below_ai");
  const limits = bp.coverage.filter((c) => c.target.max !== undefined && c.target.min === undefined);
  const nearLimits = limits.filter((c) => c.amount >= 0.8 * c.target.max!);
  const okLimits = limits.filter((c) => c.amount < 0.8 * c.target.max!);
  // Over an upper limit is never "met" (audit round 3, R9): it goes to Needs attention.
  const overRows = bp.coverage.filter((c) => c.status === "over");
  const met = counted.filter((c) => !short.includes(c) && c.status !== "over");
  const about = aboutYourList(bp, targets, profile, foods);
  const pK = bp.totals.proteinG * 4, cK = bp.totals.carbG * 4, fK = bp.totals.fatG * 9;
  // Trip-bound items spoil rather than carry over, so they aren't "lasting past this week" (round 2 audit P2).
  const carryover = Math.max(0, bp.items.filter((i) => i.spoilageCost === undefined).reduce((a, i) => a + i.checkoutCost - i.cost, 0));
  const first = bp.totals.firstTripCost ?? bp.totals.checkoutCost;
  const midweek = bp.tripsPerWeek === 2 ? bp.items.reduce((a, i) => a + (i.firstTripCost ?? 0), 0) : 0;
  const firstOver = first > bp.budget + 0.005;
  const showFirst = Math.abs(first - spend) > 0.5 || bp.tripsPerWeek === 2;

  // Names in the change strip: the short name, plus the next part when two foods share it ("Pasta, whole-wheat").
  const changeName = (id: string, ids: string[]) => {
    const n = foods.get(id)?.name ?? id;
    const sn = shortName(n);
    return ids.some((o) => o !== id && shortName(foods.get(o)?.name ?? o) === sn) ? n.split(",").slice(0, 2).join(",") : sn;
  };
  const signed = (v: number, fmt: (x: number) => string) => `${v >= 0 ? "+" : "−"}${fmt(Math.abs(v))}`;
  const variationText = variation && change
    ? `${change.added.length} new food${change.added.length === 1 ? "" : "s"} · ${bp.items.length - change.added.length} kept · ${change.costDelta >= 0 ? "+" : "−"}${money(Math.abs(change.costDelta))} · ${bp.targetsMet}/${bp.targetsCounted} targets`
    : null;
  const changeText = variationText ?? (change && (change.added.length || change.removed.length || Math.abs(change.costDelta) > 0.01)
    ? [change.removed.length ? `− ${change.removed.slice(0, 2).map((id) => changeName(id, [...change.removed, ...change.added])).join(", ")}` : "", change.added.length ? `+ ${change.added.slice(0, 2).map((id) => changeName(id, [...change.removed, ...change.added])).join(", ")}` : "", Math.abs(change.costDelta) >= 0.005 ? `${signed(change.costDelta, money)}/week` : "", change.targetsDelta ? `${signed(change.targetsDelta, String)} target${Math.abs(change.targetsDelta) > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ")
    : null);

  // A decision is needed when the budget can't cover every target and there are options to pick from.
  const decision = tradeoffs.length > 0 && short.length > 0;
  const decisionTitle = spend >= 0.95 * bp.budget ? `${money(bp.budget)} can't cover ${short.length} target${short.length === 1 ? "" : "s"}` : `${short.length} target${short.length === 1 ? "" : "s"} fall${short.length === 1 ? "s" : ""} short`;
  const warnings = alerts.filter((a) => a.severity === "warning" && !a.enforced).length;
  const sodiumRow = bp.coverage.find((c) => c.nutrient === "sodium_mg");
  const sodiumNote = pantrySodium ? <span className="xsmall muted num">{pantrySodium}</span> : null;
  const metText = bp.targetsMet === bp.targetsCounted ? `All ${bp.targetsCounted} targets met` : `${bp.targetsMet} of ${bp.targetsCounted} targets met`;

  // Card 1: the next thing to do. Before the trip it's the list; after it, what to eat first.
  const day = trip.shoppedAt ? kitchenDay(trip.shoppedAt, isoDay()) : 1;
  const eatFirst = trip.bought.filter((b) => b.useWithinDays !== undefined && foods.has(b.foodId)).sort((a, b) => a.useWithinDays! - b.useWithinDays!);
  const stillFresh = eatFirst.filter((b) => b.useWithinDays! >= day);
  const costStage = bp.stages.find((st) => st.name === "cost");
  const cheapestWeek = costStage && Number.isFinite(costStage.objective) ? costStage.objective * 7 : undefined;
  const cheapestLeaves = profile.budgetMode === "cheapest" && bp.roundOut ? leftOut(bp.roundOut, allowedFoods(profile, data!.foods), (id) => livePrices.get(id)?.perGram) : [];
  const showCheapest = !(profile.budgetMode === "cheapest" || cheapestWeek === undefined || cheapestWeek <= 0 || spend - cheapestWeek * bp.weeks < 2);

  return (
    <div className="panel-scroll">
      <div className="dash" role="region" aria-label="At a glance">
        <h1 className="sr-only">Your week</h1>
        <StorageWarning />

        {decision && (
          <button type="button" className="banner" onClick={() => setSheet("tradeoffs")}>
            <SeverityMarker severity="warning" />
            <span className="stack" style={{ flex: 1, gap: 1 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{decisionTitle}</span>
              <span className="small" style={{ color: "#6b3a0a" }}>See your options</span>
            </span>
            <Icon name="chev" size={18} color="#8a4304" style={{ transform: "rotate(-90deg)" }} />
          </button>
        )}

        {!trip.done ? (
          <a href="#/list" className="next-card">
            <span className="next-icon" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6h11M9 12h11M9 18h11" /><path d="M3.5 6l1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17" /></svg></span>
            <span className="stack" style={{ flex: 1, gap: 3 }}>
              <span className="eyebrow">Next</span>
              <span className="next-title">Shop your list</span>
              <span className="small num">{bp.items.length} items · about {money(first)} at checkout{trip.checked.length ? ` · ${trip.checked.filter((id) => bp.items.some((i) => i.foodId === id)).length} in cart` : ""}</span>
            </span>
            <Icon name="chev" size={20} color="#fff" style={{ transform: "rotate(-90deg)" }} />
          </a>
        ) : (
          <a href="#/kitchen" className="next-card">
            <span className="next-icon" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3 2" /></svg></span>
            <span className="stack" style={{ flex: 1, gap: 3 }}>
              <span className="eyebrow">{stillFresh.length ? "Eat first" : "In your kitchen"}</span>
              <span className="next-title">{stillFresh.length ? `${shortName(foods.get(stillFresh[0]!.foodId)!.name)}, by day ${stillFresh[0]!.useWithinDays}` : eatFirst.length ? "Everything else keeps" : "Nothing needs eating soon"}</span>
              <span className="small num">{stillFresh[1] ? `Then ${shortName(foods.get(stillFresh[1].foodId)!.name).toLowerCase()}. ` : ""}Today is day {day}.</span>
            </span>
            <Icon name="chev" size={20} color="#fff" style={{ transform: "rotate(-90deg)" }} />
          </a>
        )}

        <section aria-label="Cost" className="card-b">
          <div className="between" style={{ alignItems: "baseline" }}>
            <h2 className="eyebrow muted">Cost</h2>
            <span className="small num" style={{ color: left >= -0.005 ? "var(--text-2)" : "var(--short-ink)" }}>{left >= -0.005 ? `${money(Math.max(0, left))} under ${money(bp.budget)}` : `${money(-left)} over ${money(bp.budget)}`}</span>
          </div>
          <p className="big-num num">{money(spend)}<span>/{per}</span></p>
          <RangeBar value={spend} target={bp.budget} short={left < -0.005} label={`Spending ${money(spend)} of a ${money(bp.budget)} budget`} />
          {decision && (
            <button type="button" className="inline-warn" onClick={() => setSheet("tradeoffs")}>
              <span style={{ flex: 1 }}>{decisionTitle}</span>
              <Icon name="chev" size={16} color="#6b3a0a" style={{ transform: "rotate(-90deg)" }} />
            </button>
          )}
          {showFirst && (
            <div className="stack card-sep" style={{ gap: 8 }}>
              <span className="between small"><span style={{ fontWeight: 600 }}>First trip at checkout{firstOver ? " (over budget)" : ""}</span><span className={`num ${firstOver ? "warn-line" : ""}`}>≈ {money(first)}</span></span>
              {carryover > 0.5 && bp.tripsPerWeek === 1 && (
                <>
                  <div role="img" aria-label={`Of ${money(first)} at checkout, ${money(first - carryover)} is used this ${per} and ${money(carryover)} lasts past it`} className="split">
                    <span style={{ flex: Math.max(1, first - carryover), background: "var(--accent)" }} />
                    <span style={{ flex: carryover, background: "var(--band)" }} />
                  </div>
                  <span className="legend small num">
                    <span><i style={{ background: "var(--accent)" }} />{money(first - carryover)} used this {per}</span>
                    <span><i style={{ background: "var(--band)" }} />{money(carryover)} lasts past it</span>
                  </span>
                </>
              )}
              {midweek > 0 && <span className="small num" style={{ color: "var(--text-2)" }}>Mid-week top-up ≈ {money(midweek)}{carryover > 0.5 ? ` · ${money(carryover)} lasts past this ${per}` : ""}</span>}
            </div>
          )}
          {spoil > 0.25 && <span className="small muted num">Includes ≈ {money(spoil)} of packages you may not finish before they spoil. Freeze extras, or pick a smaller size.</span>}
          {persons.length > 1 && <span className="small num" style={{ color: "var(--text-2)" }}>For {persons.length} people · {targets.kcalBasket.toLocaleString("en-US")} kcal/day ({persons.map((x) => `${x.label} ${x.kcal.toLocaleString("en-US")}`).join(" · ")})</span>}
          {showCheapest && (
            // "Balanced basket" may spend up to 25% above the minimum; say what the strict cheapest week would cost (SPEC v0.5).
            <div className="between card-sep" style={{ gap: 8, minHeight: 44 }}>
              <span className="small num" style={{ color: "var(--text-2)" }}>The cheapest week with the same targets is about {money(cheapestWeek!)}.</span>
              <button type="button" className="btn" style={{ fontSize: 13, flex: "none" }} aria-label="Switch to Cheapest week" onClick={() => s.updateProfile({ budgetMode: "cheapest" })}>Switch</button>
            </div>
          )}
          {cheapestLeaves.length > 0 && (
            // Cheapest week (SPEC §5.15): what Balanced would round out, with an estimated cost. On tap only.
            <details className="card-sep">
              <summary className="row small" style={{ minHeight: 44, cursor: "pointer" }}>What the cheapest week leaves out · about +{money(cheapestLeaves.reduce((a, l) => a + l.perWeek, 0))}/week</summary>
              <div className="stack" style={{ gap: 10, paddingBottom: 8 }}>
                {cheapestLeaves.map((l) => (
                  <div key={l.id} className="stack" style={{ gap: 2 }}>
                    <span className="between small"><span style={{ fontWeight: 600 }}>{l.title}</span><span className="num" style={{ color: "var(--text-2)" }}>≈ +{money(l.perWeek)}</span></span>
                    <span className="xsmall muted">{l.why} {l.short}.</span>
                  </div>
                ))}
                <div className="between" style={{ gap: 8 }}>
                  <span className="xsmall muted">Estimates. Every nutrient target is still met.</span>
                  <button type="button" className="btn" style={{ fontSize: 13, flex: "none" }} aria-label="Switch to Balanced basket" onClick={() => s.updateProfile({ budgetMode: "balanced" })}>Switch to Balanced</button>
                </div>
              </div>
            </details>
          )}
          {costs[0] && <button type="button" className="link-btn small" style={{ alignSelf: "flex-start", padding: 0, minHeight: 32, textAlign: "left" }} onClick={() => setSheet("nutrients")}>Biggest cost driver: {costLabel(costs[0])} (≈ +{money(costs[0].perWeek)}/week)</button>}
          {priceLabel && <a href="#/settings" className="xsmall muted">Prices: {priceLabel}</a>}
        </section>

        <section aria-label="Nutrition" className="card-b">
          <div className="between" style={{ alignItems: "baseline" }}>
            <h2 className="eyebrow muted">Nutrition</h2>
            <span className="small" style={{ fontWeight: 600, color: short.length ? "var(--short-ink)" : "var(--accent-ink)" }}>{metText}</span>
          </div>
          <button type="button" className="tiles" onClick={() => setSheet("nutrients")} aria-label={`Targets: ${bp.targetsMet} of ${bp.targetsCounted} met${short.length ? `; ${short.map((c) => NUTRIENT_LABEL[c.nutrient]).join(", ")} need attention` : ""}. See all nutrients`}>
            {counted.map((c) => <span key={c.nutrient} style={{ background: short.includes(c) || c.status === "over" ? "var(--short)" : "var(--band)" }} />)}
          </button>
          {short.length > 0 && <span className="row small"><span style={{ flex: "none", width: 12, height: 12, borderRadius: 3, background: "var(--short)" }} /><span style={{ flex: 1, fontWeight: 600 }}>{short.slice(0, 3).map((c) => NUTRIENT_LABEL[c.nutrient]).join(", ")}{short.length > 3 ? ` and ${short.length - 3} more` : ""} {short.length === 1 ? "falls" : "fall"} short</span></span>}
          <div className="stack card-sep" style={{ gap: 6 }}>
            <MacroBar p={pK} c={cK} f={fK} label={`Macros: protein ${Math.round(bp.totals.proteinG)} g, carbs ${Math.round(bp.totals.carbG)} g, fat ${Math.round(bp.totals.fatG)} g`} />
            <span className="small num" style={{ color: "var(--text-2)" }}>P {Math.round(bp.totals.proteinG)} g · C {Math.round(bp.totals.carbG)} g · F {Math.round(bp.totals.fatG)} g · {Math.round(bp.totals.kcal).toLocaleString("en-US")} of {targets.kcalBasket.toLocaleString("en-US")} kcal/day</span>
            <span className="small num" style={{ color: "var(--text-2)" }}>{Math.round(bp.totals.proteinG)} of {Math.round(targets.proteinG)} g protein · {proteinPerDollar.toFixed(0)} g per dollar</span>
          </div>
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            {/* Plants: a plain count unless the user opted in to the 30-plants target (SPEC v0.5). */}
            <button type="button" className="pill" onClick={() => setSheet("plants")} aria-label={targets.plantsTarget > 0 ? `Plants: ${bp.plantsCount} of ${targets.plantsTarget} this week` : `${bp.plantsCount} different plants this week`}>
              <Icon name="plants" size={16} color="#14482f" />
              {targets.plantsTarget > 0 ? `${bp.plantsCount} of ${targets.plantsTarget} plants` : `${bp.plantsCount} different plants`}
            </button>
            {alerts.length > 0 && (
              <button type="button" className={`pill ${warnings ? "pill-warn" : "pill-plain"}`} onClick={() => setSheet("notes")}>
                <SeverityMarker severity={warnings ? "warning" : "info"} />
                {alerts.length} note{alerts.length === 1 ? "" : "s"} on this week
              </button>
            )}
          </div>
        </section>

        <DailyGuideCard />
        <DishesCard />

        <div className="grid2">
          <button type="button" className="btn btn-dark" style={{ height: 48 }} onClick={() => setSheet("adjust")}>Adjust</button>
          <button type="button" className="btn btn-soft" style={{ height: 48 }} onClick={s.changeItUp} disabled={status === "planning" || status === "refining"}>Change it up</button>
        </div>
        <button type="button" className="link-btn" style={{ alignSelf: "flex-start" }} onClick={s.shuffle} disabled={status === "planning" || status === "refining"}>Shuffle: surprise me with a new mix</button>
        {variation && <button type="button" className="link-btn" style={{ alignSelf: "flex-start" }} onClick={s.backToUsual}>Back to my usual plan</button>}
        {status === "error" && <div className="row small" role="alert" style={{ padding: "8px 12px", borderRadius: 12, background: "var(--warn-soft)" }}><span style={{ flex: 1 }}>Couldn't update your week{s.error ? `: ${s.error}` : ""}. Showing the last plan.</span><button type="button" className="link-btn" onClick={() => s.replan(false)}>Try again</button></div>}
        {(status === "planning" || status === "refining") && <span className="row small muted" role="status"><span className="spinner" aria-hidden="true" />Fine-tuning your week…</span>}
        {status === "ready" && bp.status === "approximate" && <span className="small muted">Approximate: we couldn't fully tailor this plan.</span>}
        {(changeText || s.history.length > 0) && (
          // Undo stays available while there's history, not only right after a change (audit round 3, R5).
          <div className="row" style={{ paddingLeft: 12, borderRadius: 12, background: "var(--surface)" }}>
            <span className="small" style={{ flex: 1, color: "var(--text-2)" }}>{changeText ?? "Undo goes back to your previous plan."}</span>
            <button type="button" className="link-btn" style={{ padding: "0 14px" }} onClick={s.undo} disabled={!s.history.length}>Undo</button>
          </div>
        )}
        {trip.done && <button type="button" className="btn" onClick={() => { s.newList(); go("list"); }}>Start next week's list</button>}

        <p className="footer-note">General nutrition information, not medical advice. If you're pregnant, have a medical condition or take medication, check with a clinician.</p>
      </div>

      {sheet === "tradeoffs" && (
        <Sheet title="Your options" onClose={() => setSheet(null)}>
          <p style={{ fontSize: 17, fontWeight: 700 }}>{decisionTitle}</p>
          <p className="small" style={{ color: "var(--text-2)" }}>Pick one. You can change it later.</p>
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
                  {selected && <span className="small" style={{ paddingLeft: 28, color: "var(--text-2)" }}>{o.mode === "stretch" ? `${o.cost > bp.budget ? `+${money(o.cost - bp.budget)} over budget. ` : ""}${o.addedFoods.length ? `Adds ${o.addedFoods.slice(0, 3).map((id) => shortName(foods.get(id)?.name ?? id).toLowerCase()).join(", ")}.` : ""}` : o.short.length ? `${o.short.map((n) => NUTRIENT_LABEL[n]).join(", ")} ${o.short.length === 1 ? "falls" : "fall"} short.` : "Every target met."}{o.mode === "balanced" ? ` No target below ${Math.round(o.minPct * 100)}%.` : ""}</span>}
                </label>
              );
            })}
          </div>
        </Sheet>
      )}

      {sheet === "notes" && (
        <Sheet title="Heads up" onClose={() => setSheet(null)}>
          <section aria-label="Heads up" className="stack" style={{ gap: 0 }}>
            {alerts.map((a, i) => (
              <AlertBlock key={`${a.id}-${i}`} a={a} isOpen={open === a.id + i || (open === "first" && i === 0)} onToggle={() => setOpen(open === a.id + i ? null : a.id + i)} onTradeoffs={() => setSheet("tradeoffs")} />
            ))}
          </section>
        </Sheet>
      )}

      {sheet === "nutrients" && (
        <Sheet title="Nutrients" onClose={() => setSheet(null)}>
          <div className="stack-lg" role="region" aria-label="Nutrients">
            <span className="xsmall muted" style={{ fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase" }}>Needs attention · daily average</span>
            {short.length === 0 && nearLimits.length === 0 && overRows.length === 0 && <p className="small muted">Nothing needs attention: every target is met and nothing is near a limit.</p>}
            {short.map((c) => <NutrientRow key={c.nutrient} c={c} />)}
            {nearLimits.map((c) => <NutrientRow key={c.nutrient} c={c} limit note={c.nutrient === "sodium_mg" ? sodiumNote : null} />)}
            {overRows.filter((c) => !nearLimits.includes(c)).map((c) => <NutrientRow key={c.nutrient} c={c} limit note={c.nutrient === "sodium_mg" ? sodiumNote : null} />)}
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
              <span style={{ flex: 1, textAlign: "left", fontSize: 15, fontWeight: 600 }}>{met.length} targets met</span>
              <Icon name="chev" style={{ transform: metOpen ? "rotate(180deg)" : undefined }} />
            </button>
            {metOpen && met.map((c) => <NutrientRow key={c.nutrient} c={c} />)}
            {metOpen && okLimits.map((c) => <NutrientRow key={c.nutrient} c={c} limit note={c.nutrient === "sodium_mg" ? sodiumNote : null} />)}
            {!metOpen && pantrySodium && sodiumRow && okLimits.includes(sodiumRow) && <span className="xsmall muted num">Sodium: {pantrySodium}</span>}
            <span className="xsmall muted">Tick = your target · hatched = above the safe upper limit · Targets: National Academies DRIs.</span>
            {about.length > 0 && (
              <details className="stack" style={{ gap: 10, borderTop: "1px solid var(--line-2)", paddingTop: 4 }}>
                <summary className="row" style={{ minHeight: 52, cursor: "pointer", fontSize: 15, fontWeight: 600 }}>About your list · what Kirby took care of</summary>
                {about.map((l) => (
                  <div key={l.id} className="stack" style={{ gap: 2, marginBottom: 12 }}>
                    <span className="small" style={{ fontWeight: 600 }}>{l.title}</span>
                    <span className="small" style={{ color: "var(--text-2)", lineHeight: 1.45 }}>{l.text}</span>
                  </div>
                ))}
                <span className="xsmall muted">Kirby applies these while building your list, in both budget modes. Tap a food to see the ones that shaped it.</span>
              </details>
            )}
          </div>
        </Sheet>
      )}

      {sheet === "plants" && (
        <Sheet title={`${bp.plantsCount} plants this week`} onClose={() => setSheet(null)}>
          <p className="small" style={{ color: "var(--text-2)" }}>Eating more kinds of plants is associated with a more diverse gut microbiome (McDonald et al. 2018, observational).</p>
          <div className="chips">{bp.plants.map((k) => <span key={k} className="chip chip-soft" style={{ paddingRight: 14 }}>{k.replace(/-/g, " ")}</span>)}</div>
          <span className="row xsmall muted"><EvidencePips grade="emerging" /></span>
        </Sheet>
      )}
      {sheet === "adjust" && <Adjust onClose={() => setSheet(null)} />}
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
  const profile = useKirby((s) => s.profile);
  const updateProfile = useKirby((s) => s.updateProfile);
  const src = sourceLine(a.citationIds, citations);
  const supplement = a.action?.op === "addSupplement" ? (a.action.arg as Profile["supplements"][number]) : undefined;
  const usualGroups = useKirby((s) => s.data?.reference.usualGroups);
  const group = a.action?.op === "amountChoice" ? (a.action.arg as TemplateGroupId) : undefined;
  const ordinary = () => {
    if (!profile || !group || !usualGroups) return;
    const cap = ordinaryCap(group, usualGroups, profile.eatingPattern);
    if (cap !== null) updateProfile({ amountCaps: { ...profile.amountCaps, [group]: cap } });
  };
  const keep = () => profile && group && updateProfile({ largeAmountsOk: [...new Set([...(profile.largeAmountsOk ?? []), group])] });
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
        {group && profile && (
          <span className="row" style={{ gap: 6 }}>
            <button type="button" className="btn" style={{ fontSize: 13, whiteSpace: "nowrap" }} onClick={keep}>Keep it</button>
            <button type="button" className="btn btn-dark" style={{ fontSize: 13, whiteSpace: "nowrap" }} onClick={ordinary}>Use ordinary amounts</button>
          </span>
        )}
        {supplement && profile && !profile.supplements.includes(supplement) && <button type="button" className="btn" style={{ fontSize: 13, whiteSpace: "nowrap" }} onClick={() => updateProfile({ supplements: [...profile.supplements, supplement] })}>{a.action!.label}</button>}
      </div>
    </AlertRow>
  );
}

/** The pantry sodium reserve for the Nutrients sheet; never throws (a dish-data problem must not break the sheet). */
function pantryReserve(...args: Parameters<typeof pantryReserveFor>) {
  try {
    return pantryReserveFor(...args);
  } catch {
    return null;
  }
}

function NutrientRow({ c, limit, note }: { c: CoverageRow; limit?: boolean; note?: React.ReactNode }) {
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
      {!limit && c.totalAmount !== undefined && c.status !== "covered_by_supplement" ? <span className="xsmall muted num">Counts what you absorb ({formatAmount(c.nutrient, c.totalAmount)} in the food)</span> : null}
      {!limit && c.target.ruleIds.includes("iron.meat_fish_ramp") ? <span className="xsmall muted">Target raised: less meat or fish means less iron absorbed from plants</span> : null}
      {note}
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
      <div className="between small"><span className="num">{money((s.blueprint?.totals.cost ?? 0) + (s.blueprint?.totals.spoilageCost ?? 0))} of {money(p.budget.amount)}</span><span className="muted">{s.blueprint?.targetsMet} of {s.blueprint?.targetsCounted} targets</span></div>
      <label className="stack" style={{ gap: 2 }}>
        <span className="between small"><span style={{ fontWeight: 500 }}>Budget</span><span className="num">{money(p.budget.amount)} / {PERIOD_LABEL[p.budget.period]}</span></span>
        <input type="range" min={20 * weeks} max={maxBudget} step={5} value={Math.min(maxBudget, p.budget.amount)} onChange={(e) => upd({ budget: { ...p.budget, amount: Number(e.target.value) } })} />
      </label>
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
      {/* Only when cuisines are picked: "Anything" has no lean (SPEC §5.14; research doc §4.5). */}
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
