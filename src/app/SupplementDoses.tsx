/**
 * Assumed supplement doses (SPEC §5.13): shows the typical label amount Kirby assumes for each supplement the user
 * takes, and lets them edit it to match their label.
 */
import { useState } from "react";
import type { NutrientId } from "../data/schema";
import { NUTRIENT_LABEL, formatAmount, unitOf } from "../engine/labels";
import { DEFAULT_DOSES, SUPPLEMENT_LABEL, doseOf } from "../engine/supplements";
import type { Profile, SupplementKind } from "../engine/types";

type Doses = Profile["supplementDoses"];

export function SupplementDoses({ supplements, doses, onChange }: { supplements: SupplementKind[]; doses: Doses; onChange: (d: Doses) => void }) {
  const [editing, setEditing] = useState<SupplementKind | null>(null);
  if (!supplements.length) return null;
  const p = { supplementDoses: doses };
  const setDose = (kind: SupplementKind, n: NutrientId, v: number | undefined) => {
    const row = { ...(doses?.[kind] ?? {}) };
    if (v === undefined || v === DEFAULT_DOSES[kind][n]) delete row[n];
    else row[n] = v;
    onChange({ ...(doses ?? {}), [kind]: row });
  };
  return (
    <div className="stack" style={{ gap: 8 }}>
      <span className="small muted">Kirby counts a typical label dose for each. Check your label and edit if yours differs.</span>
      {supplements.map((kind) => {
        const d = doseOf(p, kind);
        const entries = Object.entries(d) as Array<[NutrientId, number]>;
        const shown = entries.filter(([n]) => n !== "folate_ug" || !d.folic_acid_ug).slice(0, 4);
        return (
          <div key={kind} className="stack" style={{ gap: 6, padding: "8px 12px", borderRadius: 12, background: "var(--surface)" }}>
            <span className="between small">
              <span><strong>{SUPPLEMENT_LABEL[kind]}</strong> <span className="muted">{shown.map(([n, v]) => `${formatAmount(n, v)} ${NUTRIENT_LABEL[n].toLowerCase()}`).join(" · ")}{entries.length > shown.length ? " …" : ""}</span></span>
              <button type="button" className="link-btn" aria-expanded={editing === kind} onClick={() => setEditing(editing === kind ? null : kind)}>{editing === kind ? "Done" : "Edit"}</button>
            </span>
            {editing === kind && (
              <div className="grid2" role="group" aria-label={`${SUPPLEMENT_LABEL[kind]} amounts per day`}>
                {entries.map(([n, v]) => (
                  <label key={n} className="field" style={{ fontSize: 13 }}>{NUTRIENT_LABEL[n]} ({unitOf(n)})
                    <input className="input" type="number" inputMode="decimal" min={0} step="any" defaultValue={v} onBlur={(e) => { const x = Number(e.target.value); setDose(kind, n, e.target.value === "" || !Number.isFinite(x) || x < 0 ? undefined : x); }} />
                  </label>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
