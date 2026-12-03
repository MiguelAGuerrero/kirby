import { useMemo, useState } from "react";
import { FOOD_GROUPS, type FoodGroup } from "../data/schema";
import { Icon } from "../components/visuals";
import { requestWhyNot } from "../engine/client";
import type { WhyNot } from "../engine/explain";
import { allowedFoods, priceTable } from "../engine/optimize";
import { activePrices } from "../store/persist";
import { useKirby } from "../store/store";
import { exclusionReason, matchesFood, money } from "./format";
import { ScanLink, TabHeader } from "./Shell";

const GROUP_LABEL: Record<FoodGroup, string> = { protein: "Meat, fish & eggs", dairy: "Dairy", grain: "Grains", vegetable: "Vegetables", fruit: "Fruit", legume: "Beans & lentils", "nut-seed": "Nuts & seeds", "fat-oil": "Oils", other: "Other" };
type View = "all" | "week" | "locked" | "banned" | "scanned" | "value" | "excluded";

/** The Foods tab: every food Kirby knows, with the filters that used to be separate screens (locked, banned, best value, scanned). */
export function FoodLibrary() {
  const s = useKirby();
  const data = s.data!;
  const p = s.profile;
  const [q, setQ] = useState("");
  const [view, setView] = useState<View>("all");
  const [group, setGroup] = useState<FoodGroup | null>(null);
  const [why, setWhy] = useState<Record<string, WhyNot | "loading" | "included">>({});
  const prices = useMemo(() => priceTable(data.foods, activePrices(s.userPrices)), [data.foods, s.userPrices]);
  if (!p) return null;

  const inWeek = new Set(s.blueprint?.items.map((i) => i.foodId));
  const lockedIds = new Set(p.likedFoods.filter((l) => l.locked).map((l) => l.foodId));
  const bannedIds = new Set(p.bannedFoodIds);
  const scans = s.trip.scans;
  const rows = data.foods.map((f) => ({ f, isIn: inWeek.has(f.id), ex: exclusionReason(p, f) }));
  const pass = (r: (typeof rows)[number]) => view === "all" || (view === "week" ? r.isIn : view === "locked" ? lockedIds.has(r.f.id) : view === "banned" ? bannedIds.has(r.f.id) : r.ex !== null);
  const list = view === "value" || view === "scanned" ? [] : rows.filter((r) => matchesFood(r.f.name, q) && (!group || r.f.group === group) && pass(r));
  const groups = FOOD_GROUPS.filter((g) => data.foods.some((f) => f.group === g));
  // Best value: protein per dollar at the prices in use, among foods the person can eat.
  const ranking = view !== "value" ? [] : allowedFoods(p, data.foods)
    .map((f) => ({ f, v: f.per100g.protein_g / 100 / prices.get(f.id)!.perGram }))
    .filter((x) => x.v > 0 && Number.isFinite(x.v) && matchesFood(x.f.name, q))
    .sort((a, b) => b.v - a.v)
    .slice(0, 12);
  const shownScans = view !== "scanned" ? [] : scans.filter((x) => matchesFood(x.name, q));

  const ask = async (id: string) => {
    setWhy((w) => ({ ...w, [id]: "loading" }));
    const r = await requestWhyNot(p, s.userPrices, id, s.variation ?? undefined, s.seed ?? undefined); // explain the plan the user sees
    setWhy((w) => ({ ...w, [id]: r }));
  };
  // "Include it" undoes what keeps the food out: a ban is lifted (not turned into a lock), a "never include" is
  // cleared, and a food that's merely priced out is locked in (audit P1).
  const allow = (id: string, reason: WhyNot["reason"] | "banned" | "excluded") => {
    if (reason === "banned") s.updateProfile({ bannedFoodIds: p.bannedFoodIds.filter((b) => b !== id) });
    else if (reason === "excluded") s.updateProfile({ excludeFoodIds: p.excludeFoodIds.filter((b) => b !== id) });
    else s.updateProfile({ likedFoods: [...p.likedFoods.filter((l) => l.foodId !== id), { foodId: id, locked: true }] });
    setWhy((w) => ({ ...w, [id]: "included" }));
  };
  const unlock = (id: string) => s.updateProfile({ likedFoods: p.likedFoods.map((l) => (l.foodId === id ? { ...l, locked: false } : l)) });
  const chip = (pressed: boolean, label: string, on: () => void) => (
    <button key={label} type="button" className="chip" aria-pressed={pressed} style={pressed ? { borderColor: "var(--ink)", background: "var(--ink)", color: "#fff", fontWeight: 600 } : undefined} onClick={on}>{label}</button>
  );
  const pick = (v: View) => () => { setView(view === v ? "all" : v); if (v === "value" || v === "scanned") setGroup(null); };
  const empty = view === "locked" ? "Nothing locked. Open a food and tap Lock to always include it."
    : view === "banned" ? "Nothing banned. Open a food and tap Ban to keep it out of your week."
    : view === "scanned" ? "Nothing scanned yet. Tap the barcode button at the top to add a package."
    : null;
  const nothing = view === "value" ? ranking.length === 0 : view === "scanned" ? shownScans.length === 0 : list.length === 0;

  return (
    <>
      <TabHeader title="Foods"><ScanLink /></TabHeader>
      <div className="pinned" style={{ paddingLeft: 0, paddingRight: 0 }}>
        <input className="input" style={{ margin: "0 20px", width: "auto" }} type="search" placeholder="Search foods" aria-label="Search foods" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="chips chips-scroll" role="group" aria-label="Filter foods">
          {chip(view === "all" && !group, "All", () => { setView("all"); setGroup(null); })}
          {chip(view === "week", "In my week", pick("week"))}
          {chip(view === "locked", `Locked · ${lockedIds.size}`, pick("locked"))}
          {chip(view === "banned", `Banned · ${bannedIds.size}`, pick("banned"))}
          {chip(view === "scanned", `Scanned · ${scans.length}`, pick("scanned"))}
          {chip(view === "value", "Best value", pick("value"))}
          {chip(view === "excluded", "Excluded", pick("excluded"))}
          {groups.map((g) => chip(group === g, GROUP_LABEL[g], () => { setGroup(group === g ? null : g); if (view === "value" || view === "scanned") setView("all"); }))}
        </div>
      </div>
      <div className="panel-scroll">
        <div className="foods-body">
          {nothing && (
            <p className="small muted" role="status" style={{ padding: "12px 0" }}>
              {q ? `No foods match “${q}”${group || view !== "all" ? " with these filters" : ""}. Try a shorter or different word.` : empty ?? `No foods here${group || view !== "all" ? " with these filters" : ""}.`}
            </p>
          )}
          {view === "value" && ranking.length > 0 && (
            <section aria-label="Best value">
              <p className="xsmall muted" style={{ padding: "10px 0 4px" }}>Most protein per dollar, at your prices where you've added them and national averages otherwise.</p>
              {ranking.map(({ f, v }) => (
                <a key={f.id} href={`#/food/${encodeURIComponent(f.id)}`} className="list-row" style={{ minHeight: 52, color: "var(--ink)" }}>
                  <span style={{ flex: 1, fontSize: 15 }}>{f.name}</span>
                  <span className="small num" style={{ color: "var(--text-2)" }}><b style={{ color: "var(--ink)" }}>{Math.round(v)}</b> g protein per $</span>
                </a>
              ))}
            </section>
          )}
          {view === "scanned" && shownScans.length > 0 && (
            <section aria-label="Scanned packages">
              {shownScans.map((x) => (
                <div key={x.id} className="list-row" style={{ minHeight: 60, gap: 10 }}>
                  <span className="stack" style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    {x.foodId ? <a href={`#/food/${encodeURIComponent(x.foodId)}`} style={{ fontSize: 15, color: "var(--ink)" }}>{x.name}</a> : <span style={{ fontSize: 15 }}>{x.name}</span>}
                    <span className="small muted num">{[x.foodId ? "" : "New item", x.brand, x.sizeLabel, x.price ? money(x.price) : "no price yet", x.store].filter(Boolean).join(" · ")}</span>
                  </span>
                  <button type="button" className="btn" style={{ fontSize: 13 }} aria-label={`Remove scan of ${x.name}`} onClick={() => s.removeScan(x.id)}>Remove</button>
                </div>
              ))}
            </section>
          )}
          {list.map(({ f, isIn, ex }) => {
            const w = why[f.id];
            const canInclude = ex ? ex.kind === "banned" || ex.kind === "excluded" || ex.kind === "default_off" : w && typeof w === "object" && (w.reason === "cheaper_alternatives" || w.reason === "fits" || w.reason === "cap");
            const locked = lockedIds.has(f.id);
            return (
              <div key={f.id} style={{ borderBottom: "1px solid var(--line-2)", padding: "6px 0" }}>
                <div className="row" style={{ minHeight: 44 }}>
                  <Icon name={f.group} />
                  <a href={`#/food/${encodeURIComponent(f.id)}`} style={{ flex: 1, fontSize: 15, color: "var(--ink)", textDecoration: ex?.kind === "banned" ? "line-through" : "none" }}>{f.name}</a>
                  {locked && <span className="badge" style={{ background: "var(--ink)", color: "#fff" }}>Locked</span>}
                  {view === "locked" && <button type="button" className="btn" style={{ fontSize: 13 }} aria-label={`Unlock ${f.name}`} onClick={() => unlock(f.id)}>Unlock</button>}
                  {isIn ? (
                    !locked && <span className="badge badge-ok">In your week</span>
                  ) : ex ? (
                    <span className="badge badge-warn">{ex.text}</span>
                  ) : (
                    w !== "included" && <button type="button" className="btn" style={{ fontSize: 13 }} aria-label={`Why isn't ${f.name} in my week?`} onClick={() => ask(f.id)} disabled={w === "loading"}>Why not?</button>
                  )}
                </div>
                {w === "included" ? (
                  <span className="row small" role="status" style={{ paddingLeft: 30, color: "var(--accent)" }}>Included. Your week is updating.</span>
                ) : (
                  ((w && w !== "loading") || (ex && canInclude)) && (
                    <div className="between small" style={{ paddingLeft: 30, gap: 8 }} role="status">
                      <span style={{ color: "var(--text-2)" }}>{w && w !== "loading" ? w.message : ""}</span>
                      {canInclude && <button type="button" className="link-btn" aria-label={ex?.kind === "banned" ? `Unban ${f.name}` : `Include ${f.name}`} onClick={() => allow(f.id, ex ? (ex.kind as "banned" | "excluded") : (w as WhyNot).reason)}>{ex?.kind === "banned" ? "Unban it" : "Include it"}</button>}
                    </div>
                  )
                )}
                {w === "loading" && <span className="row small muted" style={{ paddingLeft: 30 }}><span className="spinner" aria-hidden="true" />Checking…</span>}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
