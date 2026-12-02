import { useMemo } from "react";
import { useKirby } from "../store/store";
import { listLabel } from "./format";
import { Icon, SegmentedRing } from "../components/visuals";
import { decodeSet } from "../engine/matrix";

export function Welcome() {
  const data = useKirby((s) => s.data)!;
  // Sample: the 2,000 kcal omnivore Balanced cell (SPEC §2.1), first 5 foods of its richest variant.
  const sample = useMemo(() => {
    const m = data.matrix;
    if (!m) return null;
    const cell = m.cells.find((c) => c[0] === "omnivore" && c[1] === "standard" && c[2] === 2000 && c[4] === "balanced" && c[3] === 1) ?? m.cells.find((c) => c[0] === "omnivore");
    const v = cell?.[6].find((x) => x[0] === "full") ?? cell?.[6][0];
    if (!cell || !v) return null;
    const ids = decodeSet(m.sets[v[1]]!).map((i) => m.foodIds[i]!);
    const all = ids.map((id) => data.foods.find((f) => f.id === id)).filter(Boolean);
    // Show a representative mix (one food per group first), not five protein foods (journey audit P2).
    const seen = new Set<string>();
    const foods = [...all.filter((f) => !seen.has(f!.group) && seen.add(f!.group)), ...all.filter((f) => !seen.has(f!.id + "*"))].filter((f, i, arr) => arr.indexOf(f) === i);
    return { foods, cost: v[2], count: ids.length, plants: new Set(foods.map((f) => f!.tags.plantKey).filter(Boolean)).size, allMet: v[5], hei: v[3] };
  }, [data]);

  return (
    <div className="screen" style={{ paddingTop: 28, gap: 24 }}>
      <span className="wordmark" style={{ fontSize: 22 }}>kirby</span>
      <div className="stack" style={{ gap: 12 }}>
        <h1 className="hero">The grocery list that does the nutrition math.</h1>
        <p className="lede">Set your goals and budget. Get the cheapest week of groceries that hits them, every rule sourced.</p>
      </div>
      {sample && (
        <section className="card stack" aria-label="Sample week" style={{ gap: 12 }}>
          <span className="small muted" style={{ fontWeight: 600 }}>Sample week</span>
          <div className="row" style={{ gap: 14 }}>
            {sample.allMet ? <SegmentedRing met={24} total={24} size={44} label="Meets every nutrient target" /> : <Icon name="targets" size={32} />}
            <div className="stack" style={{ flex: 1, gap: 4 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>{sample.allMet ? "Meets every target" : "Meets most targets"}</span>
              <span className="small muted num">≈ ${Math.round(sample.cost)} a week at national average prices</span>
            </div>
          </div>
          <div>
            {sample.foods.slice(0, 5).map((f) => (
              <div key={f!.id} className="list-row" style={{ minHeight: 40, fontSize: 15 }}>
                <Icon name={f!.group} />
                <span style={{ flex: 1 }}>{listLabel(f!)}</span>
              </div>
            ))}
            <div className="small muted" style={{ paddingTop: 8, borderTop: "1px solid var(--line-2)" }}>
              + {sample.count - 5} more foods · {sample.plants} plants
            </div>
          </div>
        </section>
      )}
      <div className="stack" style={{ marginTop: "auto", gap: 12 }}>
        <a href="#/start/1" className="btn btn-primary">Get started</a>
        <p className="small muted" style={{ textAlign: "center" }}>About 2 minutes · No account · Stays on your device</p>
        <p className="xsmall muted" style={{ textAlign: "center" }}>General nutrition information, not medical advice.</p>
      </div>
    </div>
  );
}
