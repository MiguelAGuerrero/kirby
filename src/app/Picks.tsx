import { useState } from "react";
import { FoodName } from "../components/FoodName";
import { mealsOf, SECTION_LABEL, SECTION_ORDER, sectionOf } from "../engine/meals";
import { allowedFoods } from "../engine/optimize";
import { useKirby } from "../store/store";
import { listLabel, matchesFood } from "./format";
import { go } from "./router";

/**
 * Pick your foods (SPEC §5.16): choose what you want this week, grouped by meal, then see whether those foods alone
 * meet your targets. The report then shows what's missing and what to add.
 */
export function Picks() {
  const s = useKirby();
  const data = s.data!;
  const p = s.profile;
  const [ids, setIds] = useState<string[]>(() => p?.picks?.foodIds ?? s.blueprint?.items.map((i) => i.foodId) ?? []);
  const [q, setQ] = useState("");
  if (!p) return <div className="screen"><a href="#/" className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back</a><p>Set up your week first.</p></div>;

  const meals = mealsOf(p);
  const allowed = allowedFoods(p, data.foods).filter((f) => matchesFood(`${f.name} ${listLabel(f)}`, q));
  const toggle = (id: string) => setIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const save = (only: boolean) => {
    s.updateProfile({ picks: { foodIds: ids, only: only && ids.length > 0 } });
    go("report");
  };

  return (
    <div className="screen">
      <a href="#/report" className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back to your week</a>
      <h1 style={{ fontSize: 26 }}>Pick your foods</h1>
      <p className="small" style={{ color: "var(--text-2)" }}>Choose what you want this week. Kirby builds the week from these alone, shows which targets and meals they cover, and suggests what to add.</p>
      <input className="input" type="search" placeholder="Search foods" aria-label="Search foods" value={q} onChange={(e) => setQ(e.target.value)} />
      <span className="small muted" role="status">{ids.length} picked</span>
      {SECTION_ORDER.map((sec) => {
        const fs = allowed.filter((f) => sectionOf(f, meals) === sec);
        if (!fs.length) return null;
        return (
          <div key={sec} className="stack" style={{ gap: 6 }}>
            <span className="field" id={`pick-${sec}`}>{SECTION_LABEL[sec]}</span>
            <div className="chips" role="group" aria-labelledby={`pick-${sec}`}>
              {fs.map((f) => (
                <button key={f.id} type="button" className="chip" aria-pressed={ids.includes(f.id)} onClick={() => toggle(f.id)}><FoodName food={f} /></button>
              ))}
            </div>
          </div>
        );
      })}
      <div className="stack" style={{ gap: 8, position: "sticky", bottom: 0, background: "#fff", paddingBlock: 12 }}>
        <button type="button" className="btn btn-primary" disabled={ids.length === 0} onClick={() => save(true)}>Check my picks</button>
        <button type="button" className="btn btn-ghost" onClick={() => save(false)}>Let Kirby choose</button>
      </div>
    </div>
  );
}
