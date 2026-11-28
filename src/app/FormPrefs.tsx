/**
 * Fresh / frozen / canned / dried preferences per food type (SPEC §5.12). Soft: "avoid" keeps a form out unless
 * it's needed for a target or much cheaper; "prefer" leans toward it when costs are close.
 */
import { FORM_LABEL, FORM_SCOPES } from "../engine/forms";
import type { FoodForm, FormPrefs, FormScope } from "../engine/types";
import type { EatingPattern } from "../data/schema";

const BEAN_LABEL: Partial<Record<FoodForm, string>> = { dried: "Dried (cook yourself)", canned: "Canned (ready to eat)" };
const SCOPES = Object.keys(FORM_SCOPES) as FormScope[];

export function countFormPrefs(v: FormPrefs | undefined): number {
  return SCOPES.reduce((a, s) => a + Object.keys(v?.[s] ?? {}).length, 0);
}

export function FormPrefsEditor({ value, onChange, pattern }: { value: FormPrefs | undefined; onChange: (v: FormPrefs) => void; pattern?: EatingPattern }) {
  // Only show food types this eating pattern can include (journey audit P2).
  const scopes = SCOPES.filter((sc) => sc !== "fish_meat" || pattern === undefined || pattern === "omnivore" || pattern === "pescatarian");
  const v = value ?? {};
  const toggle = (scope: FormScope, form: FoodForm, pref: "prefer" | "avoid") => {
    const row = { ...(v[scope] ?? {}) };
    if (row[form] === pref) delete row[form];
    else row[form] = pref; // choosing one side clears the other
    const next: FormPrefs = { ...v, [scope]: row };
    if (!Object.keys(row).length) delete next[scope];
    onChange(next);
  };
  const n = countFormPrefs(v);
  return (
    <details className="stack" style={{ gap: 10 }}>
      <summary className="field" style={{ cursor: "pointer", minHeight: 44, display: "flex", alignItems: "center" }}>
        Fresh, frozen or canned?{n ? ` (${n} set)` : " (optional)"}
      </summary>
      <p className="small muted">Kirby picks whatever form gives the most nutrition for the money. Tell it what you'd rather buy. “Avoid” keeps a form out unless it's needed for a target or much cheaper; “Prefer” leans toward it when prices are close.</p>
      {scopes.map((scope) => (
        <div key={scope} className="stack" style={{ gap: 6 }}>
          <span style={{ fontSize: 14, fontWeight: 700 }}>{scope === "fish_meat" && pattern === "pescatarian" ? "Fish" : FORM_SCOPES[scope].label}</span>
          {(["prefer", "avoid"] as const).map((pref) => (
            <div key={pref} className="row" style={{ gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <span className="small muted" style={{ width: 52 }}>{pref === "prefer" ? "Prefer" : "Avoid"}</span>
              <div className="chips" role="group" aria-label={`${FORM_SCOPES[scope].label}: ${pref}`}>
                {FORM_SCOPES[scope].forms.map((form) => (
                  <button key={form} type="button" className="chip" aria-pressed={v[scope]?.[form] === pref} onClick={() => toggle(scope, form, pref)}>
                    {scope === "beans" ? BEAN_LABEL[form] ?? FORM_LABEL[form] : FORM_LABEL[form]}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}
    </details>
  );
}
