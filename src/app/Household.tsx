/**
 * Household editor (SPEC §5.10) and shopping settings (SPEC §5.9). Used by the stepper, Settings and Adjust.
 */
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Seg } from "../components/visuals";
import { MIN_MEMBER_AGE } from "../engine/targets";
import type { HouseholdMember, Profile, Shopping } from "../engine/types";
import { kg2lb, lb2kg } from "./format";
import { sanitizeNumber } from "../components/NumberField";

const ACTIVITY_OPTIONS: Array<{ value: Profile["activity"]; label: string }> = [
  { value: "sedentary", label: "Mostly sitting" },
  { value: "light", label: "Light" },
  { value: "moderate", label: "Moderate" },
  { value: "very", label: "Very active" },
  { value: "extra", label: "Extra" },
];

interface MemberDraft {
  id: string;
  label: string;
  age: string;
  sex: "female" | "male";
  ft: string;
  inch: string;
  lb: string;
  activity: Profile["activity"];
  lifeStage: Profile["lifeStage"];
  trimester?: 1 | 2 | 3;
  couldBecomePregnant: boolean;
}

const blank = (n: number): MemberDraft => ({ id: `m${Date.now().toString(36)}${n}`, label: "", age: "", sex: "female", ft: "", inch: "", lb: "", activity: "light", lifeStage: "none", couldBecomePregnant: false });

function toDraft(m: HouseholdMember): MemberDraft {
  const inches = m.heightCm / 2.54;
  return { id: m.id, label: m.label, age: String(m.ageYears), sex: m.sex, ft: String(Math.floor(inches / 12)), inch: String(Math.round(inches % 12)), lb: String(Math.round(kg2lb(m.weightKg))), activity: m.activity, lifeStage: m.lifeStage, couldBecomePregnant: m.couldBecomePregnant === true, ...(m.trimester ? { trimester: m.trimester } : {}) };
}

type MemberField = "age" | "weight" | "height";
interface DraftError { field: MemberField; msg: string }

/** Returns the member, or the first problem: which field, and how to fix it. */
function fromDraft(d: MemberDraft, n: number): HouseholdMember | DraftError {
  const age = Number(d.age), ft = Number(d.ft), inch = Number(d.inch || 0), lb = Number(d.lb);
  if (!(age >= MIN_MEMBER_AGE)) return { field: "age", msg: age > 0 ? "Kirby doesn't plan for children under 4 yet. Their needs (textures, whole milk, choking risks) aren't modelled." : "Enter their age." };
  if (age > 120) return { field: "age", msg: "Enter an age of 120 or less." };
  if (!(lb >= 27 && lb <= 700)) return { field: "weight", msg: "Enter a weight from 27 to 700 lb." };
  const cm = (ft * 12 + inch) * 2.54;
  // Same bounds as saved-data validation (src/store/profile.ts), so a saved person is never dropped on reload.
  if (!(inch >= 0 && inch < 12)) return { field: "height", msg: "Enter inches from 0 to 11." };
  if (!(ft >= 2 && ft <= 8) || cm < 80 || cm > 250) return { field: "height", msg: "Enter a height from 2 ft 8 in to 8 ft 2 in." };
  const adultWoman = age >= 18 && d.sex === "female";
  const lifeStage = adultWoman ? d.lifeStage : "none";
  return {
    id: d.id,
    label: d.label.trim() || (age < 18 ? `Child ${n}` : `Adult ${n}`),
    ageYears: age,
    sex: d.sex,
    heightCm: Math.round((ft * 12 + inch) * 2.54),
    weightKg: Math.round(lb2kg(lb) * 10) / 10,
    activity: d.activity,
    lifeStage,
    ...(lifeStage === "pregnant" ? { trimester: d.trimester ?? 2 } : {}),
    couldBecomePregnant: adultWoman && lifeStage === "none" && d.couldBecomePregnant,
    goal: "maintain",
    proteinLevel: "standard",
    supplements: [],
  };
}

export function describeMember(m: HouseholdMember): string {
  const stage = m.lifeStage === "pregnant" ? " · pregnant" : m.lifeStage === "breastfeeding" ? " · nursing" : "";
  return `${m.ageYears} y · ${m.sex === "female" ? "F" : "M"} · ${Math.round(kg2lb(m.weightKg))} lb${stage}`;
}

export function HouseholdEditor({ members, onChange }: { members: HouseholdMember[]; onChange: (m: HouseholdMember[]) => void }) {
  const [editing, setEditing] = useState<MemberDraft | null>(null);
  const [error, setError] = useState<DraftError | null>(null);
  const save = () => {
    if (!editing) return;
    const idx = members.findIndex((m) => m.id === editing.id);
    const r = fromDraft(editing, idx >= 0 ? idx + 2 : members.length + 2);
    if ("msg" in r) return setError(r);
    onChange(idx >= 0 ? members.map((m) => (m.id === r.id ? r : m)) : [...members, r]);
    setEditing(null);
    setError(null);
  };
  const e = editing;
  const formRef = useRef<HTMLFieldSetElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  // Move focus into the form when it opens, and back to "Add a person" when it closes (round 2 audit P2).
  useEffect(() => {
    if (editing && !wasEditing.current) formRef.current?.querySelector<HTMLInputElement>("input")?.focus();
    if (!editing && wasEditing.current) addRef.current?.focus();
    wasEditing.current = editing !== null;
  }, [editing]);
  const set = (p: Partial<MemberDraft>) => {
    if (!e) return;
    const next = { ...e, ...p };
    setEditing(next);
    // Once an error shows, it follows the answers: it updates or clears as soon as they change, not only on Save.
    if (error) {
      const r = fromDraft(next, 0);
      setError("msg" in r ? r : null);
    }
  };
  // Number boxes: numeric keyboard, only digits (and a decimal point for weight), and marked when they hold the error.
  const num = (key: "age" | "lb" | "ft" | "inch", field: MemberField, decimals = 0) => ({
    type: "text",
    inputMode: decimals ? ("decimal" as const) : ("numeric" as const),
    autoComplete: "off",
    value: e?.[key] ?? "",
    onChange: (ev: ChangeEvent<HTMLInputElement>) => set({ [key]: sanitizeNumber(ev.target.value, decimals) }),
    ...(error?.field === field ? { "aria-invalid": true, "aria-describedby": "member-error" } : {}),
  });
  return (
    <div className="stack" style={{ gap: 8 }}>
      {members.length > 0 && (
        <ul className="list" aria-label="Household members">
          {members.map((m) => (
            <li key={m.id} className="between" style={{ minHeight: 44 }}>
              <span><strong>{m.label}</strong> <span className="small muted">{describeMember(m)}</span></span>
              <span className="row" style={{ gap: 4 }}>
                <button type="button" className="btn btn-ghost" onClick={() => { setEditing(toDraft(m)); setError(null); }} aria-label={`Edit ${m.label}`}>Edit</button>
                <button type="button" className="btn btn-ghost" onClick={() => onChange(members.filter((x) => x.id !== m.id))} aria-label={`Remove ${m.label}`}>Remove</button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {e ? (
        <fieldset ref={formRef} className="card stack" style={{ gap: 10 }} aria-label="Person details">
          <label className="field">Name or label (optional)
            <input className="input" value={e.label} maxLength={40} onChange={(ev) => set({ label: ev.target.value })} placeholder="e.g. Partner, Maya" />
          </label>
          <div className="grid2">
            <label className="field">Their age
              <input className="input" {...num("age", "age")} />
            </label>
            <label className="field">Their weight
              <span className="input-wrap"><input aria-label="Their weight in pounds" {...num("lb", "weight", 1)} /><span className="small muted">lb</span></span>
            </label>
          </div>
          <span className="field">Their height</span>
          <div className="grid2">
            <span className="input-wrap"><input aria-label="Their height, feet" {...num("ft", "height")} /><span className="small muted">ft</span></span>
            <span className="input-wrap"><input aria-label="Their height, inches" placeholder="0–11" {...num("inch", "height")} /><span className="small muted">in</span></span>
          </div>
          <Seg label="Their sex" value={e.sex} options={[{ value: "male", label: "Male" }, { value: "female", label: "Female" }]} onChange={(v) => set({ sex: v, ...(v === "male" ? { lifeStage: "none" } : {}) })} />
          <label className="field">Their activity
            <select className="input" value={e.activity} onChange={(ev) => set({ activity: ev.target.value as Profile["activity"] })}>
              {ACTIVITY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
          {e.sex === "female" && Number(e.age) >= 18 && (
            <>
              <Seg label="Their life stage" value={e.lifeStage} options={[{ value: "none", label: "Neither" }, { value: "pregnant", label: "Pregnant" }, { value: "breastfeeding", label: "Nursing" }]} onChange={(v) => set({ lifeStage: v, ...(v === "pregnant" ? { trimester: e.trimester ?? 2 } : {}) })} />
              {e.lifeStage === "pregnant" && (
                <Seg label="Their trimester" value={String(e.trimester ?? 2) as "1" | "2" | "3"} options={[{ value: "1", label: "1st tri." }, { value: "2", label: "2nd tri." }, { value: "3", label: "3rd tri." }]} onChange={(v) => set({ trimester: Number(v) as 1 | 2 | 3 })} />
              )}
              {e.lifeStage === "none" && Number(e.age) <= 50 && (
                <label className="row small" style={{ minHeight: 44 }}>
                  <input type="checkbox" checked={e.couldBecomePregnant} onChange={(ev) => set({ couldBecomePregnant: ev.target.checked })} style={{ width: 20, height: 20 }} />
                  Could become pregnant (applies FDA/EPA fish limits)
                </label>
              )}
            </>
          )}
          {Number(e.age) > 0 && Number(e.age) < 18 && <p className="small muted">Children get age-based reference values and never a calorie deficit.</p>}
          {error && <p id="member-error" className="error" role="alert">{error.msg}</p>}
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="btn btn-primary" onClick={save}>Save person</button>
            <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setError(null); }}>Cancel</button>
          </div>
        </fieldset>
      ) : (
        members.length < 11 && <button ref={addRef} type="button" className="btn" onClick={() => setEditing(blank(members.length))}>Add a person</button>
      )}
    </div>
  );
}

export function ShoppingFields({ value, onChange }: { value: Shopping; onChange: (s: Shopping) => void }) {
  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="stack" style={{ gap: 6 }}>
        <span className="field">How often do you shop?</span>
        <Seg label="Shopping trips" value={String(value.tripsPerWeek) as "1" | "2"} options={[{ value: "1", label: "Once a week" }, { value: "2", label: "Twice a week" }]} onChange={(v) => onChange({ ...value, tripsPerWeek: Number(v) as 1 | 2 })} />
        <span className="small muted">{value.tripsPerWeek === 2 ? "Fresh food is split into a mid-week top-up, so less of it goes bad." : "Short-lived foods are kept to what you can eat before they spoil."}</span>
      </div>
      <div className="stack" style={{ gap: 6 }}>
        <span className="field">Do you have a freezer?</span>
        <Seg label="Freezer" value={value.freezer ? "yes" : "no"} options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} onChange={(v) => onChange({ ...value, freezer: v === "yes" })} />
      </div>
      <div className="stack" style={{ gap: 6 }}>
        <span className="field">Buy in bulk?</span>
        <Seg label="Buy in bulk" value={value.bulk ? "yes" : "no"} options={[{ value: "no", label: "Regular sizes" }, { value: "yes", label: "Include bulk" }]} onChange={(v) => onChange({ ...value, bulk: v === "yes" })} />
        <span className="small muted">{value.bulk ? "Warehouse sizes (60 eggs, 20-lb rice) are considered when they work out cheaper. They cost more up front and need storage space." : "Regular grocery sizes only."}</span>
      </div>
    </div>
  );
}
