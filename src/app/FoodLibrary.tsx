import { useState } from "react";
import { Icon } from "../components/visuals";
import { requestWhyNot } from "../engine/client";
import type { WhyNot } from "../engine/explain";
import { useKirby } from "../store/store";

export function FoodLibrary() {
  const s = useKirby();
  const data = s.data!;
  const p = s.profile!;
  const [q, setQ] = useState("");
  const [why, setWhy] = useState<Record<string, WhyNot | "loading">>({});
  const inWeek = new Set(s.blueprint?.items.map((i) => i.foodId));
  const list = data.foods.filter((f) => f.name.toLowerCase().includes(q.toLowerCase()));
  const ask = async (id: string) => {
    setWhy((w) => ({ ...w, [id]: "loading" }));
    const r = await requestWhyNot(p, s.userPrices, id, s.variation ?? undefined); // explain the plan the user sees
    setWhy((w) => ({ ...w, [id]: r }));
  };
  const allow = (id: string) => s.updateProfile({ likedFoods: [...p.likedFoods.filter((l) => l.foodId !== id), { foodId: id, locked: true }], bannedFoodIds: p.bannedFoodIds.filter((b) => b !== id), excludeFoodIds: p.excludeFoodIds.filter((b) => b !== id) });

  return (
    <div className="screen">
      <a href="#/report" className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back to your week</a>
      <h1 style={{ fontSize: 26 }}>Foods</h1>
      <input className="input" type="search" placeholder="Search foods" aria-label="Search foods" value={q} onChange={(e) => setQ(e.target.value)} />
      <div>
        {list.map((f) => {
          const w = why[f.id];
          const isIn = inWeek.has(f.id);
          return (
            <div key={f.id} style={{ borderTop: "1px solid var(--line-2)", padding: "8px 0" }}>
              <div className="row" style={{ minHeight: 44 }}>
                <Icon name={f.group} />
                <span style={{ flex: 1, fontSize: 15 }}>{isIn ? <a href={`#/food/${encodeURIComponent(f.id)}`}>{f.name}</a> : f.name}</span>
                {isIn ? <span className="badge badge-ok">In your week</span> : <button type="button" className="btn" style={{ fontSize: 13 }} onClick={() => ask(f.id)} disabled={w === "loading"}>Why not?</button>}
              </div>
              {w && w !== "loading" && (
                <div className="between small" style={{ paddingLeft: 30, gap: 8 }} role="status">
                  <span style={{ color: "var(--text-2)" }}>{w.message}</span>
                  {(w.reason === "cheaper_alternatives" || w.reason === "fits" || w.reason === "banned" || w.reason === "excluded" || w.reason === "cap") && <button type="button" className="link-btn" onClick={() => allow(f.id)}>Include it</button>}
                </div>
              )}
              {w === "loading" && <span className="row small muted" style={{ paddingLeft: 30 }}><span className="spinner" aria-hidden="true" />Checking…</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
