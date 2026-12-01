/**
 * Assumed supplement doses (SPEC §5.13): shows the typical label amount Kirby assumes for each supplement the user
 * takes, and lets them edit it to match their label. Vitamin D can be entered in IU or µg (US labels use both),
 * and a dose at or above the day's upper limit is called out right away (journey audit P0).
 */
import { useEffect, useRef, useState } from "react";
import { NumberField } from "../components/NumberField";
import type { NutrientId } from "../data/schema";
import { NUTRIENT_LABEL, formatAmount, unitOf } from "../engine/labels";
import { DEFAULT_DOSES, SUPPLEMENT_LABEL, doseOf } from "../engine/supplements";
import type { Profile, SupplementKind } from "../engine/types";

type Doses = Profile["supplementDoses"];
const IU_PER_UG_VIT_D = 40;

/** "25 µg (1,000 IU)" for vitamin D; "250 µg (mcg)" style elsewhere is too noisy, so µg alone. */
function doseText(n: NutrientId, v: number): string {
  if (n === "vit_d_ug") return `${formatAmount(n, v)} (${Math.round(v * IU_PER_UG_VIT_D).toLocaleString("en-US")} IU)`;
  return formatAmount(n, v);
}

export function SupplementDoses({ supplements, doses, onChange, upperLimits }: { supplements: SupplementKind[]; doses: Doses; onChange: (d: Doses) => void; upperLimits?: Partial<Record<NutrientId, number>> }) {
  const [editing, setEditing] = useState<SupplementKind | null>(null);
  const [vitDUnit, setVitDUnit] = useState<"ug" | "iu">("iu");
  if (!supplements.length) return null;
  const p = { supplementDoses: doses };
  const setDose = (kind: SupplementKind, n: NutrientId, v: number | undefined) => {
    const row = { ...(doses?.[kind] ?? {}) };
    if (v === undefined || v === DEFAULT_DOSES[kind][n]) delete row[n];
    else row[n] = v;
    onChange({ ...(doses ?? {}), [kind]: row });
  };
  // Total supplement amount per nutrient across everything taken, to compare with the upper limit.
  const totals: Partial<Record<NutrientId, number>> = {};
  for (const k of supplements) for (const [n, v] of Object.entries(doseOf(p, k)) as Array<[NutrientId, number]>) totals[n] = (totals[n] ?? 0) + v;
  const overUl = (Object.entries(totals) as Array<[NutrientId, number]>).filter(([n, v]) => upperLimits?.[n] !== undefined && v >= upperLimits[n]!);
  return (
    <div className="stack" style={{ gap: 8 }}>
      <span className="small muted">Kirby counts a typical label dose for each. Check your label and edit if yours differs.</span>
      {overUl.map(([n, v]) => (
        <p key={n} className="small warn-line" role="alert">
          Supplements alone give {doseText(n, v)} of {NUTRIENT_LABEL[n]}, at or above the {doseText(n, upperLimits![n]!)} daily upper limit. If this wasn't prescribed, check the label.
        </p>
      ))}
      {supplements.map((kind) => {
        const d = doseOf(p, kind);
        const entries = Object.entries(d) as Array<[NutrientId, number]>;
        const shown = entries.filter(([n]) => n !== "folate_ug" || !d.folic_acid_ug).slice(0, 4);
        return (
          <div key={kind} className="stack" style={{ gap: 6, padding: "8px 12px", borderRadius: 12, background: "var(--surface)" }}>
            <span className="between small" style={{ gap: 8 }}>
              <span><strong>{SUPPLEMENT_LABEL[kind]}</strong> <span className="muted">{shown.map(([n, v]) => `${doseText(n, v)} ${NUTRIENT_LABEL[n]}`).join(" · ")}{entries.length > shown.length ? " …" : ""}</span></span>
              <button type="button" className="link-btn" aria-expanded={editing === kind} onClick={() => setEditing(editing === kind ? null : kind)}>{editing === kind ? "Done" : "Edit"}</button>
            </span>
            {editing === kind && (
              <div className="grid2" role="group" aria-label={`${SUPPLEMENT_LABEL[kind]} amounts per day`}>
                {entries.map(([n, v]) => {
                  const iu = n === "vit_d_ug" && vitDUnit === "iu";
                  const unit = iu ? "IU" : unitOf(n) === "µg" ? "µg (mcg)" : unitOf(n);
                  return (
                    <label key={`${n}-${iu}`} className="field" style={{ fontSize: 13 }}>{NUTRIENT_LABEL[n]} ({unit})
                      <DoseInput value={iu ? Math.round(v * IU_PER_UG_VIT_D) : v} onCommit={(x) => setDose(kind, n, x === undefined ? undefined : iu ? x / IU_PER_UG_VIT_D : x)} />
                      {n === "vit_d_ug" && (
                        <button type="button" className="link-btn" style={{ alignSelf: "flex-start", fontSize: 12 }} onClick={() => setVitDUnit(vitDUnit === "iu" ? "ug" : "iu")}>Enter in {vitDUnit === "iu" ? "µg (mcg)" : "IU"} instead</button>
                      )}
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * One dose amount. Saved when the person leaves the field or presses Enter (each change can rebuild the plan), and an
 * emptied field goes back to the typical label dose.
 */
function DoseInput({ value, onCommit }: { value: number; onCommit: (v: number | undefined) => void }) {
  const entry = useRef<number | undefined>(value);
  const [shown, setShown] = useState(0); // bumped to redraw the typical dose after the field is emptied
  useEffect(() => { entry.current = value; }, [value, shown]);
  const commit = () => {
    if (entry.current === undefined) {
      onCommit(undefined);
      setShown((n) => n + 1);
    } else if (entry.current !== value) onCommit(entry.current);
  };
  return <NumberField key={shown} className="input" decimals={2} value={value} onValue={(v) => (entry.current = v)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()} />;
}
