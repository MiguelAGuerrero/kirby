import { useEffect, useMemo, useState } from "react";
import { create } from "zustand";
import { ALLERGENS, type Allergen } from "../data/schema";
import { Icon, MacroBar, Seg } from "../components/visuals";
import { computeTargets, defaultProfile, personTargets, PROTEIN_G_PER_KG } from "../engine/targets";
import type { MacroPresetId, Priority, Profile, ProteinLevel, SupplementKind } from "../engine/types";
import { useKirby } from "../store/store";
import { kg2lb, lb2kg, shortName } from "./format";
import { go } from "./router";
import { HouseholdEditor, ShoppingFields } from "./Household";
import { DEFAULT_SHOPPING } from "../engine/storage";
import { FEATURES } from "../features";
import { FormPrefsEditor } from "./FormPrefs";
import { SupplementDoses } from "./SupplementDoses";

/** Draft profile while onboarding. `activity` starts unset: it's a required tap (SPEC §2.1). */
type Draft = Profile & { activitySet: boolean; heightFt: number; heightIn: number; weightLb: number };

const initial = (): Draft => ({
  ...defaultProfile({ ageYears: 30, sex: "female", activity: "light", proteinLevel: "standard" }),
  activitySet: false,
  heightFt: 5,
  heightIn: 6,
  weightLb: 154,
});

export const useDraft = create<{ d: Draft; set: (p: Partial<Draft>) => void; reset: () => void }>((set) => ({
  d: initial(),
  set: (p) => set((s) => ({ d: { ...s.d, ...p } })),
  reset: () => set({ d: initial() }),
}));

export const PRESETS: Array<{ id: MacroPresetId; label: string; share: number }> = [
  { id: "low_carb", label: "Low carb", share: 0.3 },
  { id: "lower_carb", label: "Lower", share: 0.45 },
  { id: "balanced", label: "Balanced", share: 0.6 },
  { id: "higher_carb", label: "Higher", share: 0.75 },
];

const ALLERGEN_LABEL: Record<Allergen, string> = { milk: "Milk", egg: "Eggs", fish: "Fish", shellfish: "Shellfish", tree_nut: "Tree nuts", peanut: "Peanuts", wheat: "Wheat", soy: "Soy", sesame: "Sesame" };
const SUPPLEMENTS: Array<{ id: SupplementKind; label: string }> = [
  { id: "b12", label: "B12" }, { id: "vit_d", label: "Vitamin D" }, { id: "prenatal", label: "Prenatal" }, { id: "calcium", label: "Calcium" },
  { id: "fish_oil", label: "Fish or algae oil" }, { id: "multivitamin", label: "Multivitamin" }, { id: "iron", label: "Iron" },
];
export const PRIORITY_LABEL: Record<Priority, string> = { protein: "Protein", micros: "Vitamins & minerals", budget: "Staying under budget", variety: "Plant variety" };
const BANDS = [
  { label: "Under $40", amount: 35 }, { label: "$40–60", amount: 50 }, { label: "$60–80", amount: 70 }, { label: "$80–110", amount: 95 }, { label: "$110+", amount: 130 },
];

function Progress({ step }: { step: number }) {
  return (
    <div className="progress" role="progressbar" aria-valuemin={1} aria-valuemax={5} aria-valuenow={step} aria-valuetext={`Step ${step} of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= step ? "on" : ""} />
      ))}
    </div>
  );
}

function toProfile(d: Draft): Profile {
  const { activitySet: _a, heightFt, heightIn, weightLb, ...p } = d;
  return { ...p, heightCm: Math.round((heightFt * 12 + heightIn) * 2.54), weightKg: Math.round(lb2kg(weightLb) * 10) / 10, goal: p.lifeStage !== "none" && p.goal === "lose" ? "maintain" : p.goal };
}

function fromProfile(p: Profile): Draft {
  const inches = p.heightCm / 2.54;
  return { ...p, activitySet: true, heightFt: Math.floor(inches / 12), heightIn: Math.round(inches % 12), weightLb: Math.round(kg2lb(p.weightKg)) };
}

export function Stepper({ step }: { step: number }) {
  const { d, set } = useDraft();
  const data = useKirby((s) => s.data)!;
  const finish = useKirby((s) => s.finishOnboarding);
  const existing = useKirby((s) => s.profile);
  const [seeded, setSeeded] = useState(false);
  useEffect(() => {
    if (existing && !seeded) {
      useDraft.setState({ d: fromProfile(existing) });
      setSeeded(true);
    }
  }, [existing, seeded]);
  const s = Math.min(5, Math.max(1, step || 1));
  const back = s === 1 ? "#/" : `#/start/${s - 1}`;
  const minor = d.ageYears > 0 && d.ageYears < 18;
  // Everything a plan depends on is re-checked at the end, so deep links can't skip step 1 (frontend audit P1).
  const step1Valid = d.ageYears >= 18 && d.ageYears <= 120 && d.weightLb >= 60 && d.weightLb <= 700 && d.heightFt >= 3 && d.heightFt <= 8 && d.heightIn >= 0 && d.heightIn < 12 && d.activitySet;
  const [touched, setTouched] = useState(false);

  if (minor && s === 1 && touched) {
    return (
      <div className="screen">
        <a href="#/" className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back</a>
        <h1>Kirby is built for adults</h1>
        <p className="lede">For younger people, a pediatrician or registered dietitian is the right guide. Kirby won't make a plan for anyone under 18.</p>
        <button type="button" className="btn" onClick={() => { set({ ageYears: 0 }); setTouched(false); }}>Change my age</button>
      </div>
    );
  }

  const next = () => {
    if (s === 1) {
      setTouched(true);
      if (minor || !step1Valid) return;
    }
    if (s < 5) go(`start/${s + 1}`);
    else if (!step1Valid) {
      setTouched(true);
      go("start/1", { replace: true });
    } else {
      finish(toProfile(d));
      go("report", { replace: true });
    }
  };

  return (
    <div className="screen">
      <div className="stack" style={{ gap: 6 }}>
        <a href={back} className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back</a>
        <Progress step={s} />
      </div>
      {s === 1 && <StepAbout d={d} set={set} showErrors={touched} />}
      {s === 1 && touched && !minor && !step1Valid && d.activitySet && <p className="error" role="alert">Check your age (18+), height and weight.</p>}
      {s === 2 && <StepGoal d={d} set={set} dri={data.reference.dri} />}
      {s === 3 && <StepEat d={d} set={set} dri={data.reference.dri} />}
      {s === 4 && <StepFoods d={d} set={set} />}
      {s === 5 && <StepBudget d={d} set={set} />}
      <div className="stack" style={{ marginTop: "auto", gap: 4 }}>
        <button type="button" className="btn btn-primary" onClick={next}>
          {s === 5 ? "Build my week" : "Continue"}
        </button>
        {s === 4 && <button type="button" className="btn btn-ghost" onClick={next}>Skip</button>}
        {s === 1 && <p className="small muted" style={{ textAlign: "center" }}>You can change any answer later</p>}
      </div>
    </div>
  );
}

type StepProps = { d: Draft; set: (p: Partial<Draft>) => void };

function StepAbout({ d, set, showErrors }: StepProps & { showErrors: boolean }) {
  const female = d.sex === "female";
  const fertileAge = female && d.ageYears >= 18 && d.ageYears <= 50;
  return (
    <>
      <h1>About you</h1>
      <div className="grid2">
        <label className="field">Age
          <input className="input" type="number" inputMode="numeric" min={18} max={110} value={d.ageYears || ""} onChange={(e) => set({ ageYears: Number(e.target.value) })} />
        </label>
        <label className="field">Weight
          <span className="input-wrap"><input type="number" inputMode="decimal" min={60} max={700} aria-label="Weight in pounds" value={d.weightLb || ""} onChange={(e) => set({ weightLb: Number(e.target.value) })} /><span className="small muted">lb</span></span>
        </label>
      </div>
      <div className="stack" style={{ gap: 6 }}>
        <span className="field">Height</span>
        <div className="grid2">
          <span className="input-wrap"><input type="number" inputMode="numeric" min={3} max={8} aria-label="Height, feet" value={d.heightFt || ""} onChange={(e) => set({ heightFt: Number(e.target.value) })} /><span className="small muted">ft</span></span>
          <span className="input-wrap"><input type="number" inputMode="numeric" min={0} max={11} aria-label="Height, inches" value={d.heightIn} onChange={(e) => set({ heightIn: Number(e.target.value) })} /><span className="small muted">in</span></span>
        </div>
      </div>
      <div className="stack" style={{ gap: 6 }}>
        <span className="field">Sex (for reference values)</span>
        <Seg label="Sex" value={d.sex} options={[{ value: "male", label: "Male" }, { value: "female", label: "Female" }]} onChange={(v) => set({ sex: v, ...(v === "male" ? { lifeStage: "none", couldBecomePregnant: false } : {}) })} />
      </div>
      <label className="field">Activity
        <select className="input" value={d.activitySet ? d.activity : ""} onChange={(e) => set({ activity: e.target.value as Profile["activity"], activitySet: true })} aria-invalid={showErrors && !d.activitySet}>
          <option value="" disabled>Choose your activity level</option>
          <option value="sedentary">Mostly sitting</option>
          <option value="light">Light (walking, 1–2 workouts a week)</option>
          <option value="moderate">Moderate (training 3–5 days a week)</option>
          <option value="very">Very active (training 6–7 days a week)</option>
          <option value="extra">Extra (physical job plus training)</option>
        </select>
        {showErrors && !d.activitySet && <span className="error">Choose an activity level to continue.</span>}
      </label>
      {female && (
        <div className="stack" style={{ gap: 6 }}>
          <span className="field">Pregnant or breastfeeding?</span>
          <Seg label="Life stage" value={d.lifeStage} options={[{ value: "none", label: "Neither" }, { value: "pregnant", label: "Pregnant" }, { value: "breastfeeding", label: "Nursing" }]} onChange={(v) => set({ lifeStage: v, trimester: v === "pregnant" ? d.trimester ?? 2 : undefined })} />
          {d.lifeStage === "pregnant" && (
            <Seg label="Trimester" value={String(d.trimester ?? 2) as "1" | "2" | "3"} options={[{ value: "1", label: "1st tri." }, { value: "2", label: "2nd tri." }, { value: "3", label: "3rd tri." }]} onChange={(v) => set({ trimester: Number(v) as 1 | 2 | 3 })} />
          )}
          {d.lifeStage === "none" && fertileAge && (
            <label className="row small" style={{ minHeight: 44 }}>
              <input type="checkbox" checked={d.couldBecomePregnant ?? false} onChange={(e) => set({ couldBecomePregnant: e.target.checked })} style={{ width: 20, height: 20 }} />
              I could become pregnant (applies FDA/EPA fish limits)
            </label>
          )}
          <span className="small muted">Adjusts targets and food-safety alerts.</span>
        </div>
      )}
      <div className="stack" style={{ gap: 6 }}>
        <span className="field">Do you manage a health condition with diet or medication?</span>
        <Seg label="Health condition" value={d.managesCondition ? "yes" : "no"} options={[{ value: "no", label: "No" }, { value: "yes", label: "Yes" }]} onChange={(v) => set({ managesCondition: v === "yes" })} />
        {d.managesCondition && (
          <p className="small" style={{ lineHeight: 1.45, color: "var(--text-2)" }}>
            Kirby can't account for health conditions or medications, such as diabetes, kidney disease or blood thinners. It will build a general healthy basket using standard reference values. Please check it with your clinician or a registered dietitian.
          </p>
        )}
      </div>
      {FEATURES.household && <HouseholdStep d={d} set={set} />}
    </>
  );
}

function HouseholdStep({ d, set }: StepProps) {
  const members = d.members ?? [];
  const [others, setOthers] = useState(members.length > 0);
  return (
    <div className="stack" style={{ gap: 6 }}>
      <span className="field">Who are you shopping for?</span>
      <Seg label="Household" value={others ? "others" : "me"} options={[{ value: "me", label: "Just me" }, { value: "others", label: "Me and others" }]} onChange={(v) => { setOthers(v === "others"); if (v === "me") set({ members: [] }); }} />
      {others && (
        <>
          <span className="small muted">Everyone shares one basket. Eating pattern, allergies and foods to avoid apply to the whole household.</span>
          <HouseholdEditor members={members} onChange={(m) => set({ members: m })} />
        </>
      )}
    </div>
  );
}

function StepGoal({ d, set, dri }: StepProps & { dri: Parameters<typeof computeTargets>[1] }) {
  const t = useMemo(() => personTargets(toProfile(d), dri), [d, dri]); // your own targets (household totals come later)
  const [editing, setEditing] = useState(false);
  const pregnant = d.lifeStage !== "none";
  const goals: Array<{ id: Profile["goal"]; label: string; note: string }> = [
    ...(pregnant ? [] : [{ id: "lose" as const, label: "Lose fat", note: "−15% kcal" }]),
    { id: "maintain", label: "Maintain", note: "" },
    { id: "gain", label: "Build muscle", note: "+10% kcal" },
  ];
  return (
    <>
      <h1>Your goal</h1>
      <div className="stack" role="group" aria-label="Goal">
        {goals.map((g) => (
          <button key={g.id} type="button" className="choice" aria-pressed={d.goal === g.id} onClick={() => set({ goal: g.id })}>
            <span style={{ fontSize: 16, fontWeight: 600 }}>{g.label}</span>
            {d.goal === g.id ? <Icon name="check" color="#1E6B45" /> : <span className="small muted">{g.note}</span>}
          </button>
        ))}
      </div>
      <div className="stack" style={{ gap: 6 }}>
        <span className="field">Training</span>
        <Seg label="Training" value={d.training} options={[{ value: "none", label: "None" }, { value: "endurance", label: "Cardio" }, { value: "strength", label: "Strength" }, { value: "mixed", label: "Mixed" }]} onChange={(v) => set({ training: v, proteinLevel: v === "none" ? "standard" : v === "endurance" ? "active" : "high" })} />
        {(d.training === "endurance" || d.training === "mixed") && (
          <label className="field">Training hours per week
            <input className="input" type="number" min={0} max={40} value={d.trainingHoursPerWeek ?? ""} onChange={(e) => set({ trainingHoursPerWeek: Number(e.target.value) })} />
          </label>
        )}
      </div>
      <div className="panel stack" style={{ gap: 12 }}>
        <div className="grid2">
          <div className="stack" style={{ gap: 2 }}><span className="num" style={{ fontSize: 26, fontWeight: 700 }}>{t.kcalTotal.toLocaleString("en-US")}</span><span className="small muted">kcal / day</span></div>
          <div className="stack" style={{ gap: 2 }}><span className="num" style={{ fontSize: 26, fontWeight: 700 }}>{t.proteinG} g</span><span className="small muted">protein · {(t.proteinG / toProfile(d).weightKg).toFixed(1)} g/kg</span></div>
        </div>
        {editing && (
          <div className="grid2">
            <label className="field">Calories<input className="input" type="number" value={d.overrides?.kcal ?? ""} placeholder={String(t.kcalTotal)} onChange={(e) => set({ overrides: { ...d.overrides, kcal: Number(e.target.value) || undefined } })} /></label>
            <label className="field">Protein (g/day)<input className="input" type="number" value={d.overrides?.proteinGPerDay ?? ""} placeholder={String(t.proteinG)} onChange={(e) => set({ overrides: { ...d.overrides, proteinGPerDay: Number(e.target.value) || undefined } })} /></label>
          </div>
        )}
        <details className="small muted">
          <summary style={{ minHeight: 44, display: "flex", alignItems: "center", cursor: "pointer" }}>How we got this</summary>
          <ul style={{ margin: "4px 0 0", paddingLeft: 18, lineHeight: 1.5 }}>{t.notes.map((n) => <li key={n}>{n}</li>)}</ul>
        </details>
        <button type="button" className="btn" onClick={() => setEditing(!editing)} style={{ alignSelf: "flex-end" }}>{editing ? "Done" : "Edit targets"}</button>
      </div>
    </>
  );
}

function StepEat({ d, set, dri }: StepProps & { dri: Parameters<typeof computeTargets>[1] }) {
  const t = useMemo(() => personTargets(toProfile(d), dri), [d, dri]); // your own targets (household totals come later)
  const kcal = t.kcalBasket;
  const pG = t.proteinG;
  const cG = Math.round((t.carbPct * kcal) / 4);
  const fG = Math.round((t.fatPct * kcal) / 9);
  const share = d.macro.carbShareOfRemainder;
  const min = 0.225, max = 0.825;
  const r = 1 - (pG * 4) / kcal;
  const lo = Math.max(0.45 / r, 1 - 0.35 / r);
  const hi = Math.min(0.65 / r, 1 - 0.2 / r);
  const pos = (v: number) => ((Math.min(max, Math.max(min, v)) - min) / (max - min)) * 100;
  const outside = share < lo || share > hi;
  const levels: Array<{ id: ProteinLevel; label: string }> = [{ id: "standard", label: "Standard" }, { id: "active", label: "Active" }, { id: "high", label: "High" }, { id: "very_high", label: "Very high" }];
  return (
    <>
      <h1>How you eat</h1>
      <div className="stack" style={{ gap: 6 }}>
        <span className="field">Protein</span>
        <Seg label="Protein level" value={d.proteinLevel} onChange={(v) => set({ proteinLevel: v, overrides: { ...d.overrides, proteinGPerDay: undefined } })}
          options={levels.map((l) => ({ value: l.id, label: <span className="stack" style={{ gap: 1, alignItems: "center" }}><span style={{ fontSize: 13 }}>{l.label}</span><span className="xsmall">{PROTEIN_G_PER_KG[l.id]} g/kg · {(PROTEIN_G_PER_KG[l.id] / 2.20462).toFixed(2)} g/lb</span></span> }))} />
      </div>
      <div className="card stack-lg">
        <span className="field">Your day · {kcal.toLocaleString("en-US")} kcal</span>
        <MacroBar p={pG * 4} c={cG * 4} f={fG * 9} label={`Protein ${pG} g, carbs ${cG} g, fat ${fG} g`} />
        <div className="grid3 num" aria-hidden="true">
          <span className="stack" style={{ gap: 2 }}><span className="xsmall muted">Protein</span><b>{pG} g</b></span>
          <span className="stack" style={{ gap: 2 }}><span className="xsmall muted">Carbs</span><b>{cG} g</b></span>
          <span className="stack" style={{ gap: 2 }}><span className="xsmall muted">Fat</span><b>{fG} g</b></span>
        </div>
        <div>
          <div className="range-k">
            <div className="track" aria-hidden="true" />
            <div className="band" aria-hidden="true" style={{ left: `${pos(lo)}%`, width: `${Math.max(0, pos(hi) - pos(lo))}%` }} />
            <input type="range" min={min} max={max} step={0.025} value={share} aria-label="Carbs versus fat" aria-valuetext={`${Math.round(share * 100)}% of non-protein calories from carbs`}
              onChange={(e) => set({ macro: { presetId: PRESETS.reduce((a, b) => (Math.abs(b.share - Number(e.target.value)) < Math.abs(a.share - Number(e.target.value)) ? b : a)).id, carbShareOfRemainder: Number(e.target.value) } })} />
          </div>
          <div className="grid3" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }} role="group" aria-label="Presets">
            {PRESETS.map((p) => (
              <button key={p.id} type="button" className="btn btn-ghost" aria-pressed={Math.abs(share - p.share) < 0.01} style={{ fontWeight: Math.abs(share - p.share) < 0.01 ? 700 : 400, color: "var(--ink)", fontSize: 13, padding: 0 }} onClick={() => set({ macro: { presetId: p.id, carbShareOfRemainder: p.share } })}>{p.label}</button>
            ))}
          </div>
          <span className="row xsmall muted"><span style={{ width: 16, height: 8, borderRadius: 2, background: "var(--band)" }} />Typical range (AMDR)</span>
        </div>
        {outside && <p className="small" style={{ color: "var(--text-2)" }}>Outside the typical range for carbs and fat (AMDR). Kirby will still work toward your fiber and nutrient targets and show you anything it can't meet.</p>}
      </div>
      <div className="stack" style={{ gap: 6 }}>
        <span className="field">Eating pattern</span>
        <div className="chips" role="group" aria-label="Eating pattern">
          {(["omnivore", "pescatarian", "vegetarian", "vegan"] as const).map((p) => (
            <button key={p} type="button" className="chip" aria-pressed={d.eatingPattern === p} onClick={() => set({ eatingPattern: p })}>{p === "omnivore" ? "Everything" : p[0]!.toUpperCase() + p.slice(1)}</button>
          ))}
        </div>
      </div>
    </>
  );
}

function StepFoods({ d, set }: StepProps) {
  const foods = useKirby((s) => s.data!.foods);
  const [q, setQ] = useState("");
  const [likeQ, setLikeQ] = useState("");
  const match = (text: string, exclude: string[]) => (text.length < 2 ? [] : foods.filter((f) => f.name.toLowerCase().includes(text.toLowerCase()) && !exclude.includes(f.id)).slice(0, 5));
  const toggleAllergen = (a: Allergen) => set({ allergens: d.allergens.includes(a) ? d.allergens.filter((x) => x !== a) : [...d.allergens, a] });
  const name = (id: string) => shortName(foods.find((f) => f.id === id)?.name ?? id);
  return (
    <>
      <h1>Your foods</h1>
      <div className="stack">
        <span className="field">Allergies</span>
        <div className="chips" role="group" aria-label="Allergies">
          {ALLERGENS.map((a) => <button key={a} type="button" className="chip" aria-pressed={d.allergens.includes(a)} onClick={() => toggleAllergen(a)}>{ALLERGEN_LABEL[a]}</button>)}
        </div>
      </div>
      <div className="stack">
        <label className="field" htmlFor="exclude">Never include</label>
        <input id="exclude" className="input" type="search" placeholder="Search foods" value={q} onChange={(e) => setQ(e.target.value)} />
        {match(q, d.excludeFoodIds).map((f) => <button key={f.id} type="button" className="list-row btn-ghost" style={{ border: 0, borderTop: "1px solid var(--line-2)", background: "none", textAlign: "left", cursor: "pointer" }} onClick={() => { set({ excludeFoodIds: [...d.excludeFoodIds, f.id] }); setQ(""); }}>+ {f.name}</button>)}
        <div className="chips">
          {d.excludeFoodIds.map((id) => <span key={id} className="chip chip-soft">{name(id)}<button type="button" className="chip-x" aria-label={`Remove ${name(id)}`} onClick={() => set({ excludeFoodIds: d.excludeFoodIds.filter((x) => x !== id) })}>×</button></span>)}
        </div>
      </div>
      <div className="stack">
        <label className="field" htmlFor="like">Foods you like</label>
        <input id="like" className="input" type="search" placeholder="Search foods" value={likeQ} onChange={(e) => setLikeQ(e.target.value)} />
        {match(likeQ, d.likedFoods.map((l) => l.foodId)).map((f) => <button key={f.id} type="button" className="list-row" style={{ border: 0, borderTop: "1px solid var(--line-2)", background: "none", textAlign: "left", cursor: "pointer" }} onClick={() => { set({ likedFoods: [...d.likedFoods, { foodId: f.id, locked: false }] }); setLikeQ(""); }}>+ {f.name}</button>)}
        <div className="chips">
          {d.likedFoods.map((l) => (
            <span key={l.foodId} className="chip" style={{ paddingRight: 0, borderColor: l.locked ? "var(--accent)" : "var(--line)", background: l.locked ? "var(--accent-soft)" : "#fff", fontWeight: l.locked ? 600 : 400 }}>
              {name(l.foodId)}
              <button type="button" className="chip-x" aria-pressed={l.locked} aria-label={`${l.locked ? "Unlock" : "Lock"} ${name(l.foodId)}`} onClick={() => set({ likedFoods: d.likedFoods.map((x) => (x.foodId === l.foodId ? { ...x, locked: !x.locked } : x)) })}>
                <Icon name="lock" size={16} color={l.locked ? "#1E6B45" : "#59606B"} />
              </button>
            </span>
          ))}
        </div>
        <span className="small muted">Lock = always include</span>
      </div>
      <FormPrefsEditor value={d.formPrefs} onChange={(v) => set({ formPrefs: v })} />
      <div className="stack">
        <span className="field">I already take…</span>
        <div className="chips" role="group" aria-label="Supplements">
          {SUPPLEMENTS.map((s) => <button key={s.id} type="button" className="chip" aria-pressed={d.supplements.includes(s.id)} onClick={() => set({ supplements: d.supplements.includes(s.id) ? d.supplements.filter((x) => x !== s.id) : [...d.supplements, s.id] })}>{s.label}</button>)}
        </div>
        <SupplementDoses supplements={d.supplements} doses={d.supplementDoses} onChange={(v) => set({ supplementDoses: v })} />
      </div>
    </>
  );
}

export function PriorityList({ value, onChange }: { value: Priority[]; onChange: (v: Priority[]) => void }) {
  const icon: Record<Priority, "protein" | "targets" | "budget" | "plants"> = { protein: "protein", micros: "targets", budget: "budget", variety: "plants" };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= value.length) return;
    const o = [...value];
    [o[i], o[j]] = [o[j]!, o[i]!];
    onChange(o);
  };
  return (
    <ol style={{ margin: 0, padding: 0, listStyle: "none" }} className="stack">
      {value.map((p, i) => (
        <li key={p} className="row" style={{ minHeight: 52, padding: "0 4px 0 12px", border: "1px solid var(--line)", borderRadius: 12 }}>
          <span className="num" style={{ width: 18, fontWeight: 700, color: "var(--accent)" }}>{i + 1}</span>
          <Icon name={icon[p]} />
          <span style={{ flex: 1, fontSize: 15 }}>{PRIORITY_LABEL[p]}</span>
          <button type="button" className="chip-x" aria-label={`Move ${PRIORITY_LABEL[p]} up`} onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
          <button type="button" className="chip-x" aria-label={`Move ${PRIORITY_LABEL[p]} down`} onClick={() => move(i, 1)} disabled={i === value.length - 1}>↓</button>
        </li>
      ))}
    </ol>
  );
}

function StepBudget({ d, set }: StepProps) {
  const weeks = d.budget.period === "weekly" ? 1 : d.budget.period === "biweekly" ? 2 : 4;
  return (
    <>
      <h1>Budget</h1>
      <div className="stack" style={{ gap: 10 }}>
        <span className="field">Grocery budget per {d.budget.period === "weekly" ? "week" : d.budget.period === "biweekly" ? "2 weeks" : "month"}</span>
        <div className="chips" role="group" aria-label="Budget band">
          {BANDS.map((b) => <button key={b.label} type="button" className="chip" aria-pressed={Math.abs(d.budget.amount / weeks - b.amount) < 1} onClick={() => set({ budget: { ...d.budget, amount: b.amount * weeks } })}>{b.label}{weeks > 1 ? " /wk" : ""}</button>)}
        </div>
        <label className="field" htmlFor="budget">Or an exact amount</label>
        <span className="input-wrap" style={{ height: 56 }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: "var(--muted)" }}>$</span>
          <input id="budget" type="number" inputMode="decimal" min={1} value={d.budget.amount || ""} onChange={(e) => set({ budget: { ...d.budget, amount: Math.max(0, Number(e.target.value)) } })} style={{ fontSize: 22, fontWeight: 700 }} />
        </span>
        <Seg label="Budget period" value={d.budget.period} options={[{ value: "weekly", label: "Weekly" }, { value: "biweekly", label: "2 weeks" }, { value: "monthly", label: "Monthly" }]}
          onChange={(v) => {
            const w = v === "weekly" ? 1 : v === "biweekly" ? 2 : 4;
            set({ budget: { period: v, amount: Math.round((d.budget.amount / weeks) * w) } });
          }} />
      </div>
      <ShoppingFields value={d.shopping ?? DEFAULT_SHOPPING} onChange={(v) => set({ shopping: v })} />
      <div className="stack">
        <span className="field">If money's tight, protect first</span>
        <PriorityList value={d.priorities} onChange={(v) => set({ priorities: v })} />
      </div>
      <p className="small muted">Using national average prices. Add yours anytime.</p>
    </>
  );
}
