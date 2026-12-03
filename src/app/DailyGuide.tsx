/**
 * "Each day" (SPEC §5.18): the Week tab card and its sheet. The week as one day, in kitchen units, with protein,
 * calories, carbs and fat added up. A reference, not a menu: no days, no meals.
 */
import { useMemo, useState } from "react";
import { Sheet } from "../components/visuals";
import { useKirby } from "../store/store";
import { dailyGuide, type DailyGuide, type Macros } from "./daily";
import { shortName } from "./format";

const n = (v: number) => Math.round(v).toLocaleString("en-US");

export function useDailyGuide(): DailyGuide | null {
  const data = useKirby((s) => s.data);
  const bp = useKirby((s) => s.blueprint);
  const t = useKirby((s) => s.targets);
  return useMemo(() => {
    if (!data || !bp || !t) return null;
    return dailyGuide(bp.items, new Map(data.foods.map((f) => [f.id, f])), t);
  }, [data, bp, t]);
}

const macroLine = (m: Macros) => `${n(m.proteinG)} g protein · ${n(m.kcal)} kcal · ${n(m.carbG)} g carbs · ${n(m.fatG)} g fat`;

/** Week card: "Each day: 200 g protein · 3,250 kcal", opens the sheet. */
export function DailyGuideCard() {
  const g = useDailyGuide();
  const [open, setOpen] = useState(false);
  if (!g || !g.daily.length) return null;
  const sub = `${n(g.dailyTotals.proteinG)} g protein · ${n(g.dailyTotals.kcal)} kcal from ${g.daily.length} foods`;
  return (
    <>
      <button type="button" className="dish-card" onClick={() => setOpen(true)} aria-label={`Each day: ${sub}. See daily amounts`}>
        <span className="stack" style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <span className="eyebrow muted">Each day</span>
          <span style={{ fontSize: 15, fontWeight: 700 }}>Your week as one day</span>
          <span className="small" style={{ color: "var(--text-2)" }}>{sub}</span>
        </span>
      </button>
      {open && <DailyGuideSheet g={g} onClose={() => setOpen(false)} />}
    </>
  );
}

export function DailyGuideSheet({ g, onClose }: { g: DailyGuide; onClose: () => void }) {
  const t = g.targets;
  const household = useKirby((s) => (s.profile?.members?.length ?? 0) > 0);
  // Protein is reached by daily foods once the full solve has run; calories too for "same every day" (SPEC §5.18).
  const reaches = [g.dailyTotals.proteinG >= 0.97 * t.proteinG ? "protein" : "", g.dailyTotals.kcal >= 0.95 * t.kcal ? "calories" : ""].filter(Boolean);
  return (
    <Sheet title="Each day" onClose={onClose}>
      <div className="stack-lg" role="region" aria-label="Each day">
        <p className="small" style={{ color: "var(--text-2)", lineHeight: 1.45 }}>
          Eat about this much of each food every day{household ? " (for your household)" : ""}{reaches.length ? ` and every day reaches your ${reaches.join(" and ")}` : ""}. Arrange it into meals however you like.
        </p>
        <table className="small" style={{ width: "100%", borderCollapse: "collapse" }} aria-label="Daily amounts">
          <thead>
            <tr className="xsmall muted" style={{ textAlign: "left" }}><th scope="col">Food</th><th scope="col">A day</th><th scope="col" style={{ textAlign: "right", paddingLeft: 8 }}>Protein</th><th scope="col" style={{ textAlign: "right", paddingLeft: 12 }}>kcal</th></tr>
          </thead>
          <tbody>
            {g.daily.map((r) => (
              <tr key={r.food.id} style={{ borderTop: "1px solid var(--line-2)" }}>
                <td style={{ padding: "6px 0" }}>{shortName(r.food.name)}</td>
                <td style={{ paddingLeft: 8 }}>{r.amount}</td>
                <td className="num" style={{ textAlign: "right", paddingLeft: 8 }}>{r.proteinG >= 0.5 ? `${n(r.proteinG)} g` : "–"}</td>
                <td className="num" style={{ textAlign: "right", paddingLeft: 12 }}>{n(r.kcal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <section className="stack" style={{ gap: 4 }} aria-label="Every day gets">
          <span className="small"><b>Every day gets:</b> {macroLine(g.dailyTotals)}</span>
          <span className="xsmall muted">Your targets: at least {n(t.proteinG)} g protein · {n(t.kcal)} kcal · {n(t.carbG[0])}–{n(t.carbG[1])} g carbs · {n(t.fatG[0])}–{n(t.fatG[1])} g fat</span>
        </section>
        {g.occasional.length > 0 && (
          <section className="stack" style={{ gap: 4 }} aria-label="A few times a week">
            <h3 className="eyebrow muted">A few times a week</h3>
            {g.occasional.map((o) => (
              <span key={o.food.id} className="small">{shortName(o.food.name)}: about {o.servingsPerWeek} serving{o.servingsPerWeek === 1 ? "" : "s"} a week ({n(o.servingG)} g each)</span>
            ))}
            <span className="xsmall muted">These are extra on the days you eat them. With them, the daily average is {macroLine(g.averageTotals)}.</span>
          </section>
        )}
      </div>
    </Sheet>
  );
}
