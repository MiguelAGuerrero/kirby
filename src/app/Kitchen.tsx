import { useMemo } from "react";
import { Pack } from "../components/Pack";
import type { Food } from "../data/schema";
import { formOf } from "../engine/forms";
import { DEFAULT_SHOPPING, storageOf } from "../engine/storage";
import { useKirby } from "../store/store";
import { kitchenDay } from "../store/trip";
import { isoDay, shortName } from "./format";
import { packKind } from "./pack";
import { TabHeader } from "./Shell";
import { useUseIn } from "./Dishes";
import { TodaySection } from "./EatAsYouGo";
import { PortionLine } from "./Portion";

type Stage = "counter" | "fridge" | "frozen";
const STAGE_LABEL: Record<Stage, string> = { counter: "Counter", fridge: "Fridge", frozen: "Freezer" };
const DAYS = [1, 2, 3, 4, 5, 6, 7];

/** Days an opened can keeps in the fridge: high-acid foods (fruit, tomatoes) 5–7, everything else 3–4 (USDA FoodKeeper). */
export function openedDays(f: Food): [number, number] {
  return f.group === "fruit" || /tomato/i.test(f.name) ? [5, 7] : [3, 4];
}

const keeps = (days: number) => (days >= 365 ? `${Math.round(days / 365)}+ year${days >= 730 ? "s" : ""}` : days >= 60 ? `about ${Math.round(days / 30)} months` : `about ${Math.round(days)} days`);
const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
};

/** The Kitchen tab: after the trip, what to eat first, what changes once it's opened, and what to freeze. */
export function Kitchen() {
  const s = useKirby();
  const { trip, data, profile } = s;
  const foods = useMemo(() => new Map(data!.foods.map((f) => [f.id, f])), [data]);
  const planItems = useMemo(() => new Map((s.blueprint?.items ?? []).map((i) => [i.foodId, i])), [s.blueprint]);
  const shortLived = useMemo(() => trip.bought.filter((b) => b.useWithinDays !== undefined && b.useWithinDays < 7).map((b) => b.foodId), [trip.bought]);
  const useIn = useUseIn(shortLived);
  if (!trip.shoppedAt)
    return (
      <>
        <TabHeader title="Kitchen" />
        <div className="panel-scroll">
          <div className="empty">
            <span className="empty-icon"><svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#3a404a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="2" /><path d="M6 9.5h12" /><path d="M9 5.5v2M9 12.5v3" /></svg></span>
            <h2>Your kitchen fills in after you shop</h2>
            <p>Tap Done shopping on your list. Kirby then counts freshness from that day and tells you what to eat first.</p>
            <a href="#/list" className="btn btn-primary" style={{ height: 48, padding: "0 20px" }}>Open the list</a>
          </div>
        </div>
      </>
    );

  const freezer = (profile?.shopping ?? DEFAULT_SHOPPING).freezer;
  const today = kitchenDay(trip.shoppedAt, isoDay());
  const bought = trip.bought.flatMap((b) => (foods.has(b.foodId) ? [{ ...b, f: foods.get(b.foodId)! }] : []));
  const first = bought.filter((b) => b.useWithinDays !== undefined && b.useWithinDays < 7).sort((a, b) => a.useWithinDays! - b.useWithinDays!);
  const rest = bought.filter((b) => !first.includes(b));
  const cans = bought.filter((b) => formOf(b.f) === "canned" || b.f.purchaseUnits.some((u) => packKind(b.f, u) === "can"));
  const freeze = bought.filter((b) => freezer && b.f.perishability.freezable && storageOf(b.f) !== "freezer" && b.f.perishability.shelfDays < 30);
  const seg = (from: number, to: number, stage: Stage, label: string) => ({ stage, label, left: `${((from - 1) / 7) * 100}%`, width: `calc(${((to - from + 1) / 7) * 100}% - 2px)` });

  return (
    <>
      <TabHeader title="Kitchen" />
      <div className="panel-scroll">
        <div className="kitchen">
          <TodaySection />
          <section aria-label="Eat first" className="stack" style={{ gap: 10 }}>
            <div className="between" style={{ alignItems: "baseline", gap: 8 }}>
              <h2>Eat first</h2>
              <span className="small muted">Day {Math.min(today, 99)} since you shopped</span>
            </div>
            {first.length === 0 ? (
              <p className="small" style={{ color: "var(--text-2)" }}>Nothing from this trip needs eating in a hurry.</p>
            ) : (
              <div className="stack" style={{ gap: 6 }}>
                <div className="tl-row" aria-hidden="true">
                  <span className="tl-name" />
                  <div className="tl-days">{DAYS.map((n) => <span key={n} className={n === today ? "today" : ""}>{n}</span>)}</div>
                </div>
                {first.map((b) => {
                  const n = Math.max(1, Math.floor(b.useWithinDays!));
                  const stage: Stage = storageOf(b.f) === "pantry" ? "counter" : "fridge";
                  const canFreeze = freezer && b.f.perishability.freezable === true;
                  const segs = [seg(1, n, stage, `${STAGE_LABEL[stage].toLowerCase()} · by day ${n}`), ...(canFreeze && n < 7 ? [seg(n + 1, 7, "frozen", "freeze the rest")] : [])];
                  const dishes = useIn.get(b.foodId);
                  return (
                    <div key={b.foodId} className="stack" style={{ gap: 2 }}>
                      <div className="tl-row" role="img" aria-label={`${shortName(b.f.name)}: ${STAGE_LABEL[stage].toLowerCase()} until day ${n}${canFreeze ? ", then freeze what is left" : ""}`}>
                        <span className="tl-name">{shortName(b.f.name)}</span>
                        <div className="tl-track">{segs.map((x) => <span key={x.stage} className={`tl-seg ${x.stage}`} style={{ left: x.left, width: x.width }}>{x.label}</span>)}</div>
                      </div>
                      {dishes && <span className="xsmall muted" style={{ paddingLeft: 86 }}>Use in: {dishes.join(", ")}</span>}
                      {planItems.get(b.foodId) && <PortionLine item={planItems.get(b.foodId)!} period={s.blueprint!.period} indent={86} />}
                    </div>
                  );
                })}
                <div className="legend small" style={{ paddingLeft: 86 }}>
                  {(["counter", "fridge", "frozen"] as Stage[]).map((k) => <span key={k}><i className={`tl-seg ${k}`} style={{ position: "static" }} />{STAGE_LABEL[k]}</span>)}
                </div>
              </div>
            )}
            {rest.length > 0 && <p className="small muted">Good all week: {rest.slice(0, 8).map((b) => shortName(b.f.name).toLowerCase()).join(", ")}{rest.length > 8 ? ` and ${rest.length - 8} more` : ""}.</p>}
          </section>

          {cans.length > 0 && (
            <section aria-label="Once opened" className="stack" style={{ gap: 0 }}>
              <h2 style={{ marginBottom: 6 }}>Once opened</h2>
              {cans.map((b) => {
                const [lo, hi] = openedDays(b.f);
                const opened = trip.opened[b.foodId];
                return (
                  <div key={b.foodId} className="k-row">
                    <Pack info={{ kind: "can", count: 1, size: "" }} />
                    <span className="stack" style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <span style={{ fontSize: 15, fontWeight: 600 }}>{shortName(b.f.name)}</span>
                      <span className="small" style={{ color: opened ? "var(--short-ink)" : "var(--muted)" }}>{opened ? `Opened · in the fridge, use by ${addDays(opened, lo)}` : `Unopened: keeps ${keeps(b.f.perishability.shelfDays)} · ${lo}–${hi} days in the fridge once opened`}</span>
                    </span>
                    <button type="button" className={`btn ${opened ? "" : "btn-dark"}`} style={{ fontSize: 13, flex: "none" }} aria-pressed={Boolean(opened)} aria-label={opened ? `Undo: ${shortName(b.f.name)} opened` : `I opened ${shortName(b.f.name)}`} onClick={() => s.setOpened(b.foodId, !opened)}>{opened ? "Undo" : "I opened it"}</button>
                  </div>
                );
              })}
            </section>
          )}

          {freeze.length > 0 && (
            <section aria-label="Keep it longer" className="stack" style={{ gap: 10 }}>
              <h2>Keep it longer</h2>
              {freeze.map((b) => (
                <div key={b.foodId} className="card-b" style={{ gap: 6, padding: 14 }}>
                  <div className="between" style={{ gap: 8 }}>
                    <span style={{ fontSize: 15, fontWeight: 700 }}>{shortName(b.f.name)}</span>
                    <span className="tl-seg frozen" style={{ position: "static", height: "auto", padding: "4px 9px", borderRadius: 999 }}>Freezes well</span>
                  </div>
                  <span className="small" style={{ color: "var(--text-2)", lineHeight: 1.45 }}>Freeze what you won't eat within {Math.round(b.f.perishability.shelfDays)} day{b.f.perishability.shelfDays === 1 ? "" : "s"}{b.f.perishability.freezerDays ? `. Frozen, it keeps ${keeps(b.f.perishability.freezerDays)}` : ""}.</span>
                </div>
              ))}
            </section>
          )}
          <p className="xsmall muted">Keeping times: USDA FoodKeeper, shortest time, with Kirby estimates where it has none. When in doubt, go by the date on the package.</p>
        </div>
      </div>
    </>
  );
}
