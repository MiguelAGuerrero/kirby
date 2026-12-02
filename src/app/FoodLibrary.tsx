import { useState } from "react";
import { FOOD_GROUPS, type FoodGroup } from "../data/schema";
import { Icon } from "../components/visuals";
import { requestWhyNot } from "../engine/client";
import type { WhyNot } from "../engine/explain";
import { useKirby } from "../store/store";
import { exclusionReason, listLabel, listText, matchesFood } from "./format";
import { FoodName } from "../components/FoodName";

const GROUP_LABEL: Record<FoodGroup, string> = { protein: "Meat, fish & eggs", dairy: "Dairy", grain: "Grains", vegetable: "Vegetables", fruit: "Fruit", legume: "Beans & lentils", "nut-seed": "Nuts & seeds", "fat-oil": "Oils", other: "Other" };
type View = "all" | "week" | "excluded";

export function FoodLibrary() {
  const s = useKirby();
  const data = s.data!;
  const p = s.profile;
  const [q, setQ] = useState("");
  const [view, setView] = useState<View>("all");
  const [group, setGroup] = useState<FoodGroup | null>(null);
  const [why, setWhy] = useState<Record<string, WhyNot | "loading" | "included">>({});
  if (!p) return <div className="screen"><a href="#/" className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back</a><p>Set up your week first.</p></div>;

  const inWeek = new Set(s.blueprint?.items.map((i) => i.foodId));
  const rows = data.foods.map((f) => ({ f, isIn: inWeek.has(f.id), ex: exclusionReason(p, f) }));
  const list = rows.filter((r) => matchesFood(`${r.f.name} ${listLabel(r.f)}`, q) && (!group || r.f.group === group) && (view === "all" || (view === "week" ? r.isIn : r.ex !== null)));
  const groups = FOOD_GROUPS.filter((g) => data.foods.some((f) => f.group === g));
  const ask = async (id: string) => {
    setWhy((w) => ({ ...w, [id]: "loading" }));
    const r = await requestWhyNot(p, s.userPrices, id, s.variation ?? undefined); // explain the plan the user sees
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
  const chip = (pressed: boolean, label: string, on: () => void) => (
    <button key={label} type="button" className="chip" aria-pressed={pressed} style={pressed ? { borderColor: "var(--accent)", background: "var(--accent-soft)", color: "var(--accent)", fontWeight: 600 } : undefined} onClick={on}>{label}</button>
  );

  return (
    <div className="screen">
      <a href="#/report" className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back to your week</a>
      <h1 style={{ fontSize: 26 }}>Foods</h1>
      <input className="input" type="search" placeholder="Search foods" aria-label="Search foods" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="chips" role="group" aria-label="Filter foods">
        {chip(view === "all" && !group, "All", () => { setView("all"); setGroup(null); })}
        {chip(view === "week", "In my week", () => setView(view === "week" ? "all" : "week"))}
        {chip(view === "excluded", "Excluded", () => setView(view === "excluded" ? "all" : "excluded"))}
        {groups.map((g) => chip(group === g, GROUP_LABEL[g], () => setGroup(group === g ? null : g)))}
      </div>
      <div>
        {list.length === 0 && (
          <p className="small muted" role="status" style={{ padding: "8px 0" }}>
            {q ? `No foods match “${q}”` : "No foods here"}{group || view !== "all" ? " with these filters" : ""}. {q ? "Try a shorter or different word." : ""}
          </p>
        )}
        {list.map(({ f, isIn, ex }) => {
          const w = why[f.id];
          const canInclude = ex ? ex.kind === "banned" || ex.kind === "excluded" : w && typeof w === "object" && (w.reason === "cheaper_alternatives" || w.reason === "fits" || w.reason === "cap");
          return (
            <div key={f.id} style={{ borderTop: "1px solid var(--line-2)", padding: "8px 0" }}>
              <div className="row" style={{ minHeight: 44 }}>
                <Icon name={f.group} />
                <a href={`#/food/${encodeURIComponent(f.id)}`} style={{ flex: 1, fontSize: 15, color: isIn ? undefined : "var(--ink)" }}><FoodName food={f} /></a>
                {isIn ? (
                  <span className="badge badge-ok">In your week</span>
                ) : ex ? (
                  <span className="badge badge-warn">{ex.text}</span>
                ) : (
                  w !== "included" && <button type="button" className="btn" style={{ fontSize: 13 }} aria-label={`Why isn't ${listText(f)} in my week?`} onClick={() => ask(f.id)} disabled={w === "loading"}>Why not?</button>
                )}
              </div>
              {w === "included" ? (
                <span className="row small" role="status" style={{ paddingLeft: 30, color: "var(--accent)" }}>Included. Your week is updating.</span>
              ) : (
                ((w && w !== "loading") || (ex && canInclude)) && (
                  <div className="between small" style={{ paddingLeft: 30, gap: 8 }} role="status">
                    <span style={{ color: "var(--text-2)" }}>{w && w !== "loading" ? w.message : ""}</span>
                    {canInclude && <button type="button" className="link-btn" aria-label={`Include ${listText(f)}`} onClick={() => allow(f.id, ex ? (ex.kind as "banned" | "excluded") : (w as WhyNot).reason)}>{ex?.kind === "banned" ? "Unban it" : "Include it"}</button>}
                  </div>
                )
              )}
              {w === "loading" && <span className="row small muted" style={{ paddingLeft: 30 }}><span className="spinner" aria-hidden="true" />Checking…</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
