import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { create } from "zustand";
import { ALLERGENS, type Allergen } from "../data/schema";
import { Icon, MacroBar, Seg } from "../components/visuals";
import { NumberField } from "../components/NumberField";
import { computeTargets, defaultProfile, personTargets, PROTEIN_G_PER_KG, suggestedProteinLevel } from "../engine/targets";
import type { BudgetMode, MacroPresetId, Profile, ProteinLevel, SupplementKind } from "../engine/types";
import { useKirby } from "../store/store";
import { kg2lb, lb2kg, proteinRate } from "./format";
import { go } from "./router";
import { HouseholdEditor, ShoppingFields } from "./Household";
import { DEFAULT_SHOPPING } from "../engine/storage";
import { FEATURES } from "../features";
import { FormPrefsEditor } from "./FormPrefs";
import { allowedFoods } from "../engine/optimize";
import { SupplementDoses } from "./SupplementDoses";
import { acknowledge, sceneFoodIds, tourLabel, visibleTourScenes, type TourScene } from "./foodTour";
import { CuisineQuestion, cuisineOptions, ListPreview, RhythmQuestion } from "./Cuisines";

/**
 * Draft profile while onboarding. Age, sex, height, weight and activity start empty: they're required entries, never
 * a stand-in person (journey audit P1). The draft survives a reload (sessionStorage).
 */
type Draft = Profile & { activitySet: boolean; sexSet: boolean; units: "us" | "metric"; heightFt: number; heightIn: number; weightLb: number; foodPath?: "tour" | "surprise" };

const DRAFT_KEY = "kirby.draft.v1";
const blankDraft = (): Draft => ({
  ...defaultProfile({ ageYears: 0, sex: "female", activity: "light", proteinLevel: "standard" }),
  activitySet: false,
  sexSet: false,
  units: "us",
  heightFt: 0,
  heightIn: 0,
  weightLb: 0,
});
const initial = (): Draft => {
  try {
    const raw = typeof sessionStorage !== "undefined" ? sessionStorage.getItem(DRAFT_KEY) : null;
    if (raw) return { ...blankDraft(), ...(JSON.parse(raw) as Partial<Draft>) };
  } catch {
    /* private mode or bad JSON: start fresh */
  }
  return blankDraft();
};
const saveDraft = (d: Draft) => {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  } catch {
    /* ignore */
  }
};

export const useDraft = create<{ d: Draft; set: (p: Partial<Draft>) => void; reset: () => void }>((set) => ({
  d: initial(),
  set: (p) => set((s) => { const d = { ...s.d, ...p }; saveDraft(d); return { d }; }),
  reset: () => {
    try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
    set({ d: blankDraft() });
  },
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
const BANDS = [
  { label: "Under $40", amount: 35, lo: 0, hi: 40 }, { label: "$40–60", amount: 50, lo: 40, hi: 60 }, { label: "$60–80", amount: 70, lo: 60, hi: 80 },
  { label: "$80–110", amount: 95, lo: 80, hi: 110 }, { label: "$110+", amount: 130, lo: 110, hi: Infinity },
];

function Progress({ step }: { step: number }) {
  return (
    <div className="progress" role="progressbar" aria-label="Onboarding progress" aria-valuemin={1} aria-valuemax={5} aria-valuenow={step} aria-valuetext={`Step ${step} of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= step ? "on" : ""} />
      ))}
    </div>
  );
}

function toProfile(d: Draft): Profile {
  const { activitySet: _a, sexSet: _s, foodPath: _f, heightFt, heightIn, weightLb, ...p } = d;
  return { ...p, heightCm: Math.round((heightFt * 12 + heightIn) * 2.54), weightKg: Math.round(lb2kg(weightLb) * 10) / 10, goal: p.lifeStage !== "none" && p.goal === "lose" ? "maintain" : p.goal };
}

/** Whole feet and inches, carrying a rounded 12 in into the feet (5 ft 11.6 in reads 6 ft 0 in, not 5 ft 12 in).
 *  Switching from cm only applies this in that case, so other heights keep their exact value and read back the same cm. */
function usHeight(totalInches: number): { heightFt: number; heightIn: number } {
  const ft = Math.floor(totalInches / 12), inch = Math.round(totalInches - ft * 12);
  return inch === 12 ? { heightFt: ft + 1, heightIn: 0 } : { heightFt: ft, heightIn: inch };
}

function fromProfile(p: Profile): Draft {
  const units = p.units ?? "us";
  const inches = p.heightCm / 2.54;
  // Metric keeps the exact conversion so the saved kg and cm read back unchanged; lb · ft shows whole numbers.
  const size = units === "metric"
    ? { heightFt: Math.floor(inches / 12), heightIn: inches % 12, weightLb: kg2lb(p.weightKg) }
    : { ...usHeight(inches), weightLb: Math.round(kg2lb(p.weightKg)) };
  return { ...p, activitySet: true, sexSet: true, units, ...size };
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
  const errors = step1Errors(d);
  // Everything a plan depends on is re-checked at the end, so deep links can't skip step 1 (frontend audit P1).
  const step1Valid = Object.keys(errors).length === 0;
  const budgetError = budgetErrorFor(d);
  const [touched, setTouched] = useState(false);
  // The under-18 screen appears only on submit, never while a number is being typed (journey audit P0).
  const [stoppedAsMinor, setStoppedAsMinor] = useState(false);
  const [budgetTouched, setBudgetTouched] = useState(false);
  // Which card of the food tour step 4 is on. Leaving forward parks it on the last card so Back from step 5 lands there.
  const [foodCard, setFoodCard] = useState(0);
  const inTour = s === 4 && foodCard > 0;
  const tourPos = s === 4 ? foodCard : 0;
  // Each step announces itself: focus moves to its heading and the page title changes (journey audit P1).
  useEffect(() => {
    document.title = `Step ${s} of 5 · Kirby`;
    document.getElementById("step-title")?.focus();
    return () => { document.title = "Kirby"; };
  }, [s, stoppedAsMinor, tourPos]);

  if (stoppedAsMinor && s === 1) {
    return (
      <div className="screen">
        <a href="#/" className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back</a>
        <h1 id="step-title" tabIndex={-1}>Kirby is built for adults</h1>
        <p className="lede">For younger people, a pediatrician or registered dietitian is the right guide. Kirby won't make a plan for anyone under 18.</p>
        <button type="button" className="btn" onClick={() => { set({ ageYears: 0 }); setStoppedAsMinor(false); setTouched(false); setTimeout(() => document.getElementById("age")?.focus(), 0); }}>Change my age</button>
      </div>
    );
  }

  const next = () => {
    if (s === 1) {
      setTouched(true);
      if (minor) return setStoppedAsMinor(true);
      if (!step1Valid) return;
    }
    if (s === 5 && budgetError) return setBudgetTouched(true);
    if (s === 3) setFoodCard(0);
    if (s === 4) setFoodCard(Number.MAX_SAFE_INTEGER);
    if (s < 5) go(`start/${s + 1}`);
    else if (!step1Valid) {
      setTouched(true);
      go("start/1", { replace: true });
    } else {
      finish(toProfile(d));
      useDraft.getState().reset();
      go("report", { replace: true });
    }
  };

  return (
    <div className="screen">
      <div className="stack" style={{ gap: 6 }}>
        {inTour
          ? <button type="button" className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }} onClick={() => setFoodCard(d.foodPath === "surprise" && foodCard >= 2 ? 1 : foodCard - 1)}>Back</button>
          : <a href={back} className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back</a>}
        <Progress step={s} />
      </div>
      {s === 1 && <StepAbout d={d} set={set} errors={errors} submitted={touched} />}
      {s === 1 && touched && !step1Valid && <p className="error" role="alert">Fix the {Object.keys(errors).length === 1 ? "highlighted answer" : `${Object.keys(errors).length} highlighted answers`} to continue.</p>}
      {s === 2 && <StepGoal d={d} set={set} dri={data.reference.dri} />}
      {s === 3 && <StepEat d={d} set={set} dri={data.reference.dri} />}
      {s === 4 && <StepFoods d={d} set={set} card={foodCard} setCard={setFoodCard} onDone={next} />}
      {s === 5 && <StepBudget d={d} set={set} error={budgetError} submitted={budgetTouched} />}
      {s !== 4 && <div className="stack" style={{ marginTop: "auto", gap: 4 }}>
        <button type="button" className="btn btn-primary" onClick={next}>
          {s === 5 ? "Build my week" : "Continue"}
        </button>
        {s === 1 && <p className="small muted" style={{ textAlign: "center" }}>You can change any answer later</p>}
      </div>}
    </div>
  );
}

type StepProps = { d: Draft; set: (p: Partial<Draft>) => void };
type Step1Field = "age" | "weight" | "height" | "sex" | "activity";

/** One message per field, so each input can be marked and described (journey audit P1). */
function step1Errors(d: Draft): Partial<Record<Step1Field, string>> {
  const e: Partial<Record<Step1Field, string>> = {};
  if (!(d.ageYears > 0)) e.age = "Enter your age.";
  else if (d.ageYears > 120) e.age = "Enter an age of 120 or less.";
  // Ranges are checked in the units shown, so the numbers in each message are exactly the ones accepted.
  const inches = d.heightFt * 12 + d.heightIn;
  if (d.units === "metric") {
    const kg = round1(lb2kg(d.weightLb)), cm = Math.round(inches * 2.54);
    if (!(kg >= 27 && kg <= 318)) e.weight = "Enter a weight between 27 and 318 kg.";
    if (!(cm >= 91 && cm <= 244)) e.height = "Enter a height between 91 and 244 cm.";
  } else {
    if (!(d.weightLb >= 60 && d.weightLb <= 700)) e.weight = "Enter a weight between 60 and 700 lb.";
    if (d.heightIn >= 12) e.height = "Enter inches from 0 to 11.";
    else if (!(inches >= 36 && inches <= 96 && d.heightIn >= 0)) e.height = "Enter a height between 3 ft and 8 ft.";
  }
  if (!d.sexSet) e.sex = "Choose one to continue.";
  if (!d.activitySet) e.activity = "Choose an activity level to continue.";
  return e;
}

/** Budget floor: about $10 a week buys too little food for any plan to mean anything (journey audit P0). */
export const MIN_WEEKLY_BUDGET = 10;
function budgetErrorFor(d: Draft): string | null {
  return d.budget.amount >= MIN_WEEKLY_BUDGET ? null : `Enter a budget of at least $${MIN_WEEKLY_BUDGET} for a week.`;
}

const errId = (f: string) => `err-${f}`;
/** One decimal, so a weight typed in kg or carried over from the other unit reads cleanly. */
const round1 = (v: number) => Math.round(v * 10) / 10;
const FieldError = ({ f, msg }: { f: string; msg?: string }) => (msg ? <span id={errId(f)} className="error">{msg}</span> : null);

/** Whether a field has an entry yet: empty fields aren't flagged until Continue, so nobody is scolded mid-form. */
const entered: Record<Step1Field, (d: Draft) => boolean> = {
  age: (d) => d.ageYears > 0,
  weight: (d) => d.weightLb > 0,
  height: (d) => d.heightFt > 0 || d.heightIn > 0,
  sex: () => false,
  activity: () => false,
};

function StepAbout({ d, set, errors: all, submitted }: StepProps & { errors: Partial<Record<Step1Field, string>>; submitted: boolean }) {
  // Each answer is checked when the person leaves its field (if they entered something) and everything is checked on
  // Continue. Errors are computed live, so one disappears as soon as the answer is fixed.
  const [left, setLeft] = useState<ReadonlySet<Step1Field>>(new Set());
  // Leaving an empty field doesn't count, so the first keystroke after that doesn't show an error either.
  const leave = (f: Step1Field) => () => entered[f](d) && setLeft((s) => (s.has(f) ? s : new Set(s).add(f)));
  const errors = submitted ? all : (Object.fromEntries(Object.entries(all).filter(([f]) => left.has(f as Step1Field) && entered[f as Step1Field](d))) as typeof all);
  const female = d.sex === "female";
  const fertileAge = female && d.ageYears >= 18 && d.ageYears <= 50;
  const metric = d.units === "metric";
  const inv = (f: Step1Field) => (errors[f] ? { "aria-invalid": true, "aria-describedby": errId(f) } : {});
  const cm = Math.round((d.heightFt * 12 + d.heightIn) * 2.54);
  return (
    <>
      <h1 id="step-title" tabIndex={-1}>About you</h1>
      <Seg label="Units" value={d.units} options={[{ value: "us", label: "lb · ft" }, { value: "metric", label: "kg · cm" }]} onChange={(v) => set({ units: v, ...(v === "us" && Math.round(d.heightIn) === 12 ? usHeight(d.heightFt * 12 + d.heightIn) : {}) })} />
      <div className="grid2">
        {/* Errors sit outside the <label> so they don't become part of the field's name; aria-describedby links them. */}
        <div className="stack" style={{ gap: 4 }}>
          <label className="field">Age
            <NumberField id="age" className="input" placeholder="Years" onBlur={leave("age")} value={d.ageYears || undefined} onValue={(v) => set({ ageYears: v ?? 0 })} {...inv("age")} />
          </label>
          <FieldError f="age" msg={errors.age} />
        </div>
        <div className="stack" style={{ gap: 4 }}>
        <label className="field">Weight
          {metric ? (
            <span className="input-wrap"><NumberField decimals={1} aria-label="Weight in kilograms" placeholder="kg" onBlur={leave("weight")} value={d.weightLb ? round1(lb2kg(d.weightLb)) : undefined} onValue={(v) => set({ weightLb: v ? kg2lb(v) : 0 })} {...inv("weight")} /><span className="small muted">kg</span></span>
          ) : (
            <span className="input-wrap"><NumberField decimals={1} aria-label="Weight in pounds" placeholder="lb" onBlur={leave("weight")} value={d.weightLb ? round1(d.weightLb) : undefined} onValue={(v) => set({ weightLb: v ?? 0 })} {...inv("weight")} /><span className="small muted">lb</span></span>
          )}
        </label>
        <FieldError f="weight" msg={errors.weight} />
        </div>
      </div>
      <div className="stack" style={{ gap: 6 }}>
        <span className="field">Height</span>
        {metric ? (
          <span className="input-wrap"><NumberField aria-label="Height in centimeters" placeholder="cm" onBlur={leave("height")} value={cm || undefined} onValue={(v) => { const inches = (v ?? 0) / 2.54; set({ heightFt: Math.floor(inches / 12), heightIn: inches % 12 }); }} {...inv("height")} /><span className="small muted">cm</span></span>
        ) : (
          <div className="grid2">
            <span className="input-wrap"><NumberField aria-label="Height, feet" placeholder="ft" onBlur={leave("height")} value={d.heightFt || undefined} onValue={(v) => set({ heightFt: v ?? 0 })} {...inv("height")} /><span className="small muted">ft</span></span>
            <span className="input-wrap"><NumberField aria-label="Height, inches" placeholder="0–11" onBlur={leave("height")} value={Math.round(d.heightIn) || undefined} onValue={(v) => set({ heightIn: v ?? 0 })} {...inv("height")} /><span className="small muted">in</span></span>
          </div>
        )}
        <FieldError f="height" msg={errors.height} />
      </div>
      <div className="stack" style={{ gap: 6 }}>
        <span className="field">Sex (for reference values)</span>
        <Seg label="Sex" value={d.sexSet ? d.sex : ("" as Profile["sex"])} options={[{ value: "male", label: "Male" }, { value: "female", label: "Female" }]} onChange={(v) => set({ sex: v, sexSet: true, ...(v === "male" ? { lifeStage: "none", couldBecomePregnant: false } : {}) })} />
        <FieldError f="sex" msg={errors.sex} />
      </div>
      <label className="field">Activity
        <select className="input" value={d.activitySet ? d.activity : ""} onChange={(e) => set({ activity: e.target.value as Profile["activity"], activitySet: true })} {...inv("activity")}>
          <option value="" disabled>Choose your activity level</option>
          <option value="sedentary">Mostly sitting</option>
          <option value="light">Light (walking, 1–2 workouts a week)</option>
          <option value="moderate">Moderate (training 3–5 days a week)</option>
          <option value="very">Very active (training 6–7 days a week)</option>
          <option value="extra">Extra (physical job plus training)</option>
        </select>
      </label>
      <FieldError f="activity" msg={errors.activity} />
      {female && (
        <div className="stack" style={{ gap: 6 }}>
          <span className="field">Pregnant or breastfeeding?</span>
          <Seg label="Life stage" value={d.lifeStage} options={[{ value: "none", label: "Neither" }, { value: "pregnant", label: "Pregnant" }, { value: "breastfeeding", label: "Nursing" }]} onChange={(v) => set({ lifeStage: v, trimester: v === "pregnant" ? d.trimester ?? 2 : undefined, ...(v !== "none" && d.goal === "lose" ? { goal: "maintain" as const, proteinLevel: suggestedProteinLevel("maintain", d.training) } : {}) })} />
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

/**
 * An optional target with a valid range. Partial entries (the "1" on the way to "1500") are kept on screen but not
 * saved; an entry that ends up outside the range says so instead of being silently ignored.
 */
function RangedTarget({ label, hint, min, max, unit, decimals = 0, value, placeholder, onValue, style }: { label: string; hint?: string; min: number; max: number; unit: string; decimals?: number; value: number | undefined; placeholder: string; onValue: (v: number | undefined) => void; style?: CSSProperties }) {
  const [outOfRange, setOutOfRange] = useState(false);
  const [blurred, setBlurred] = useState(false);
  const id = `range-${label.replace(/\W+/g, "-").toLowerCase()}`;
  const showError = outOfRange && blurred;
  return (
    <label className="field" style={style}>{label}
      <NumberField className="input" decimals={decimals} placeholder={placeholder} value={value}
        onValue={(v) => { const ok = v !== undefined && v >= min && v <= max; setOutOfRange(v !== undefined && !ok); setBlurred(false); onValue(ok ? v : undefined); }}
        onBlur={() => setBlurred(true)} aria-invalid={showError || undefined} aria-describedby={showError || hint ? `${id}-hint` : undefined} />
      {showError
        ? <span id={`${id}-hint`} className="error">Enter {min.toLocaleString("en-US")}–{max.toLocaleString("en-US")} {unit}, or leave it empty.</span>
        : hint ? <span id={`${id}-hint`} className="small muted">{hint}</span> : null}
    </label>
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
      <h1 id="step-title" tabIndex={-1}>Your goal</h1>
      <div className="stack" role="group" aria-label="Goal">
        {goals.map((g) => (
          <button key={g.id} type="button" className="choice" aria-pressed={d.goal === g.id} onClick={() => set({ goal: g.id, proteinLevel: suggestedProteinLevel(g.id, d.training) })}>
            <span style={{ fontSize: 16, fontWeight: 600 }}>{g.label}</span>
            {d.goal === g.id ? <Icon name="check" color="#1E6B45" /> : <span className="small muted">{g.note}</span>}
          </button>
        ))}
      </div>
      <div className="stack" style={{ gap: 6 }}>
        <span className="field">Training</span>
        <Seg label="Training" value={d.training} options={[{ value: "none", label: "None" }, { value: "endurance", label: "Cardio" }, { value: "strength", label: "Strength" }, { value: "mixed", label: "Mixed" }]} onChange={(v) => set({ training: v, proteinLevel: suggestedProteinLevel(d.goal, v) })} />
        {(d.training === "endurance" || d.training === "mixed") && (
          <RangedTarget label="Training hours per week" hint="Optional · up to 30. Training energy is added on top of your activity level." min={0} max={30} unit="hours" decimals={1} placeholder="Hours"
            value={d.trainingHoursPerWeek} onValue={(v) => set({ trainingHoursPerWeek: v })} />
        )}
      </div>
      <div className="panel stack" style={{ gap: 12 }}>
        <div className="grid2">
          <div className="stack" style={{ gap: 2 }}><span className="num" style={{ fontSize: 26, fontWeight: 700 }}>{t.kcalTotal.toLocaleString("en-US")}</span><span className="small muted">kcal / day</span></div>
          <div className="stack" style={{ gap: 2 }}><span className="num" style={{ fontSize: 26, fontWeight: 700 }}>{t.proteinG} g</span><span className="small muted">protein · {proteinRate(t.proteinG / toProfile(d).weightKg, d.units)}</span></div>
        </div>
        {editing && (
          <div className="grid2">
            <RangedTarget label="Calories" hint="Optional · 1,000–6,000 kcal" min={1000} max={6000} unit="kcal" value={d.overrides?.kcal} placeholder={String(t.kcalTotal)} onValue={(v) => set({ overrides: { ...d.overrides, kcal: v } })} />
            <RangedTarget label="Protein (g/day)" hint="Optional · 20–400 g" min={20} max={400} unit="g" value={d.overrides?.proteinGPerDay} placeholder={String(t.proteinG)} onValue={(v) => set({ overrides: { ...d.overrides, proteinGPerDay: v } })} />
          </div>
        )}
        <details className="small muted">
          <summary style={{ minHeight: 44, display: "flex", alignItems: "center", cursor: "pointer" }}>How we got this</summary>
          <ul style={{ margin: "4px 0 0", paddingLeft: 18, lineHeight: 1.5 }}>{t.notes.map((n) => <li key={n}>{n}</li>)}</ul>
        </details>
        {(d.overrides?.kcal || d.overrides?.proteinGPerDay) && !editing && (
          <span className="row small" style={{ gap: 8 }}>
            <span className="badge">Custom target</span>
            <span className="muted">{[d.overrides?.kcal ? `${d.overrides.kcal.toLocaleString("en-US")} kcal` : "", d.overrides?.proteinGPerDay ? `${d.overrides.proteinGPerDay} g protein` : ""].filter(Boolean).join(" · ")}; goal and activity changes won't move it.</span>
            <button type="button" className="link-btn" onClick={() => set({ overrides: { ...d.overrides, kcal: undefined, proteinGPerDay: undefined } })}>Reset</button>
          </span>
        )}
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
      <h1 id="step-title" tabIndex={-1}>How you eat</h1>
      <div className="stack" style={{ gap: 6 }}>
        <span className="field">Protein</span>
        {d.managesCondition ? (
          // Scope mode uses the RDA unless a clinician-set target is entered (SPEC §2.1; journey audit P0).
          <p className="small" style={{ color: "var(--text-2)" }}>Standard ({proteinRate(0.8, d.units)}), because you manage a health condition. If your clinician gave you a protein target, enter it below.</p>
        ) : (
          <Seg label="Protein level" value={d.overrides?.proteinGPerDay ? ("custom" as ProteinLevel) : d.proteinLevel} onChange={(v) => set({ proteinLevel: v, overrides: { ...d.overrides, proteinGPerDay: undefined } })}
            options={levels.map((l) => ({ value: l.id, label: <span className="stack" style={{ gap: 1, alignItems: "center" }}><span style={{ fontSize: 13 }}>{l.label}</span><span className="xsmall">{proteinRate(PROTEIN_G_PER_KG[l.id], d.units)}</span></span> }))} />
        )}
        <RangedTarget label="Or a fixed amount (g/day)" style={{ fontSize: 14 }} min={20} max={400} unit="g" placeholder="Optional" value={d.overrides?.proteinGPerDay} onValue={(v) => set({ overrides: { ...d.overrides, proteinGPerDay: v } })}
          hint={d.overrides?.proteinGPerDay ? "Custom target in use. Choosing a level above replaces it." : "Optional · 20–400 g"} />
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

function StepFoods({ d, set, card, setCard, onDone }: StepProps & { card: number; setCard: (n: number) => void; onDone: () => void }) {
  const foods = useKirby((s) => s.data!.foods);
  // "Foods you like" and the tour only offer foods your pattern, allergies and exclusions allow (journey audit P1).
  const allowedIds = new Set(allowedFoods(toProfile(d), foods).map((f) => f.id));
  // A food kept out by a "No" is still shown on its own card, so the person can change their mind.
  // Liking a food can allow it (deli meats are left out unless liked, SPEC §5.15), so offer what liking would unlock.
  const likingAll = foods.map((f) => ({ foodId: f.id, locked: false }));
  const offered = new Set(allowedFoods(toProfile({ ...d, excludeFoodIds: [], likedFoods: likingAll }), foods).map((f) => f.id));
  const likeableIds = new Set(allowedFoods(toProfile({ ...d, likedFoods: likingAll }), foods).map((f) => f.id));
  const tour = useMemo(() => visibleTourScenes(offered), [d.eatingPattern, d.allergens, d.excludeGroups, d.bannedFoodIds, foods]); // eslint-disable-line react-hooks/exhaustive-deps
  const last = tour.length + 2; // 0 = allergies, 1 = the fork, 2…n + 1 = the tour, n + 2 = wrap-up
  const surprise = d.foodPath === "surprise";
  const i = Math.min(card, last);
  useEffect(() => { if (i !== card) setCard(i); }, [i, card, setCard]);
  const toLast = () => setCard(last);
  // "Surprise me" starts from a clean slate: nothing liked, so Kirby chooses from everything that fits.
  const fromFork = () => {
    if (surprise) { set({ likedFoods: [] }); toLast(); } else setCard(2);
  };
  const inScene = i >= 2 && i < last;
  const sceneIds = inScene ? sceneFoodIds(tour[i - 2]!) : [];
  const touched = sceneIds.some((id) => d.likedFoods.some((l) => l.foodId === id) || d.excludeFoodIds.includes(id));
  const footer = (
    <div className="stack" style={{ marginTop: "auto", gap: 4 }}>
      <button type="button" className="btn btn-primary" onClick={i === last ? onDone : i === 1 ? fromFork : () => setCard(i + 1)}>{inScene && !touched ? "Nothing here, next" : inScene ? "Next" : "Continue"}</button>
      {inScene && <button type="button" className="btn btn-ghost" onClick={toLast}>Let Kirby pick the rest</button>}
    </div>
  );
  if (i === 0) return <><StepAllergies d={d} set={set} />{footer}</>;
  if (i === 1) return <><StepFork d={d} set={set} scenes={tour.length} />{footer}</>;
  if (i === last) return <><StepFoodsExtras d={d} set={set} allowedIds={allowedIds} likeableIds={likeableIds} surprise={surprise} />{footer}</>;
  const before = i > 2 ? sceneFoodIds(tour[i - 3]!) : null;
  const ack = before ? acknowledge(before.filter((id) => d.likedFoods.some((l) => l.foodId === id)).length, i) : null;
  return <><TourStep key={tour[i - 2]!.id} scene={tour[i - 2]!} n={i - 1} of={tour.length} ack={ack} d={d} set={set} />{footer}</>;
}

function StepAllergies({ d, set }: StepProps) {
  const dishes = useKirby((s) => s.data!.dishes);
  const foods = useKirby((s) => s.data!.foods);
  const draftProfile = useMemo(() => toProfile(d), [d]);
  const cuisines = useMemo(() => cuisineOptions(dishes), [dishes]);
  const toggleAllergen = (a: Allergen) => set({ allergens: d.allergens.includes(a) ? d.allergens.filter((x) => x !== a) : [...d.allergens, a] });
  return (
    <>
      <h1 id="step-title" tabIndex={-1}>First, is there anything you can't eat?</h1>
      <p className="lede">Tap any allergies. Kirby will keep those foods out of every plan. If none, just continue.</p>
      <div className="chips" role="group" aria-label="Allergies">
        {ALLERGENS.map((a) => <button key={a} type="button" className="chip" aria-pressed={d.allergens.includes(a)} onClick={() => toggleAllergen(a)}>{ALLERGEN_LABEL[a]}</button>)}
      </div>
      <CuisineQuestion value={d.cuisines} onChange={(v) => set({ cuisines: v })} options={cuisines} anythingHint={dishes?.anything.hint} />
      <RhythmQuestion value={d.eatingRhythm} onChange={(v) => set({ eatingRhythm: v })} />
      <ListPreview profile={draftProfile} foods={foods} dishes={dishes} />
    </>
  );
}

/** The fork after allergies: be walked through the foods by category, or let Kirby choose. */
function StepFork({ d, set, scenes }: StepProps & { scenes: number }) {
  const path = d.foodPath ?? "tour";
  const opt = (id: "tour" | "surprise", title: string, tag: string | null, text: string) => (
    <button type="button" className="choice" style={{ flexDirection: "column", alignItems: "flex-start", gap: 4, padding: "14px 16px", height: "auto" }} aria-pressed={path === id} onClick={() => set({ foodPath: id })}>
      <span style={{ fontWeight: 700, fontSize: 16 }}>{title}{tag && <span className="badge-ok" style={{ marginLeft: 8, fontSize: 11, padding: "2px 8px", borderRadius: 999 }}>{tag}</span>}</span>
      <span className="small muted">{text}</span>
    </button>
  );
  return (
    <>
      <div className="stack" style={{ gap: 6 }}>
        <h1 id="step-title" tabIndex={-1}>How should we pick your foods?</h1>
        <p className="lede">You can change any food later.</p>
      </div>
      <div className="stack" role="group" aria-label="How to pick foods">
        {opt("tour", "Walk me through it", `${scenes} quick question${scenes === 1 ? "" : "s"}`, "Kirby walks through your day, from breakfast to snacks. You tap the foods you actually eat.")}
        {opt("surprise", "Surprise me", null, "Kirby picks a varied, budget-friendly mix from foods that fit your eating pattern and allergies. Swap anything later.")}
      </div>
      <p className="small muted">Prefer to search? You can add or block specific foods at the end of either path.</p>
    </>
  );
}

/** One scene of the food conversation: Kirby says a line, asks a question, and the person taps the foods that fit. */
function TourStep({ scene, n, of, ack, d, set }: { scene: TourScene; n: number; of: number; ack: string | null; d: Draft; set: (p: Partial<Draft>) => void }) {
  const [never, setNever] = useState(false);
  const liked = d.likedFoods.map((l) => l.foodId);
  const tap = (id: string) => {
    if (never) {
      const out = d.excludeFoodIds.includes(id);
      set({ excludeFoodIds: out ? d.excludeFoodIds.filter((x) => x !== id) : [...d.excludeFoodIds, id], likedFoods: d.likedFoods.filter((l) => l.foodId !== id) });
    } else {
      // Tapping a food that was ruled out brings it back as liked.
      set({ excludeFoodIds: d.excludeFoodIds.filter((x) => x !== id), likedFoods: liked.includes(id) ? d.likedFoods.filter((l) => l.foodId !== id) : [...d.likedFoods, { foodId: id, locked: false }] });
    }
  };
  const ids = sceneFoodIds(scene);
  const picked = ids.filter((id) => liked.includes(id)).length;
  const blocked = ids.filter((id) => d.excludeFoodIds.includes(id)).length;
  return (
    <>
      <div className="stack" style={{ gap: 6 }}>
        <div className="tour-bar" role="progressbar" aria-label="Food conversation progress" aria-valuemin={0} aria-valuemax={of} aria-valuenow={n} aria-valuetext={`Question ${n} of ${of}`}><span style={{ width: `${(n / of) * 100}%` }} /></div>
        <span className="small muted">{scene.topic} · {n} of {of}</span>
      </div>
      <div className="stack">
        <p className="kirby-say">{ack ? `${ack} ` : ""}{scene.say}</p>
        <h1 id="step-title" tabIndex={-1}>{scene.question}</h1>
      </div>
      <div className="stack-lg">
        <div className="seg-row" role="group" aria-label="What are you tapping?">
          <button type="button" className="chip" aria-pressed={!never} onClick={() => setNever(false)}>I eat these</button>
          <button type="button" className="chip" aria-pressed={never} onClick={() => setNever(true)}>I never eat these</button>
        </div>
        <p className="small muted">{never ? "Tap anything you'd never want in your week." : "Tap everything that's a regular. Skip anything you don't eat."}</p>
        {never && d.excludeFoodIds.length >= 3 && <p className="small muted" role="status">Heads up: the more foods you rule out, the fewer ways Kirby has to hit your targets, so your week can cost more.</p>}
        {scene.sections.map((sec) => (
          <div key={sec.title ?? "all"} className="stack">
            {sec.title && <span className="field">{sec.title}</span>}
            <div className="tour-grid" role="group" aria-label={sec.title ?? scene.topic}>
              {sec.foods.map((f) => {
                const out = d.excludeFoodIds.includes(f.id);
                return (
                  <button key={f.id} type="button" className={`tour-card${out ? " out" : ""}`} aria-pressed={out || liked.includes(f.id)} aria-label={`${f.label}${f.note ? `, ${f.note}` : ""}${out ? ", never" : ""}`} onClick={() => tap(f.id)}>
                    <span className="tour-label">{f.label}</span>
                    {f.note && <span className="tour-note">{f.note}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <span className="small muted" aria-live="polite">{picked + blocked === 0 ? "Nothing picked yet. That's fine, Kirby will fill in." : [picked ? `${picked} picked` : "", blocked ? `${blocked} ruled out` : ""].filter(Boolean).join(" · ")}</span>
      </div>
    </>
  );
}

/** What the conversation added up to: liked foods, what's left to Kirby, and what's kept out. */
function TourRecap({ d, allowedIds, surprise }: { d: Draft; allowedIds: ReadonlySet<string>; surprise: boolean }) {
  const foods = useKirby((s) => s.data!.foods);
  const liked = d.likedFoods.filter((l) => allowedIds.has(l.foodId)).length;
  const names = d.excludeFoodIds.map((id) => tourLabel(id) ?? foods.find((f) => f.id === id)?.name.split(",")[0] ?? id);
  const out = names.length <= 3 ? names.join(", ") : `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`;
  return (
    <section className="recap" aria-label="Your foods so far">
      <div className="row recap-row"><span>Liked foods</span><span className="muted">{surprise || liked === 0 ? "None picked" : `${liked} picked`}</span></div>
      <div className="row recap-row"><span>Left to Kirby</span><span className="muted">everything else that fits</span></div>
      <div className="row recap-row"><span>Kept out</span><span className="muted">{names.length ? out : "Nothing"}</span></div>
    </section>
  );
}

function StepFoodsExtras({ d, set, allowedIds, likeableIds, surprise }: StepProps & { allowedIds: ReadonlySet<string>; likeableIds: ReadonlySet<string>; surprise: boolean }) {
  const foods = useKirby((s) => s.data!.foods);
  const [q, setQ] = useState("");
  const [likeQ, setLikeQ] = useState("");
  const match = (text: string, exclude: string[], pool = foods) => (text.length < 2 ? [] : pool.filter((f) => f.name.toLowerCase().includes(text.toLowerCase()) && !exclude.includes(f.id)).slice(0, 5));
  const dri = useKirby((s) => s.data!.reference.dri);
  const upperLimits = useMemo(() => Object.fromEntries(personTargets(toProfile(d), dri).nutrients.filter((n) => n.max !== undefined).map((n) => [n.nutrient, n.max!])), [d, dri]);
  const likeable = foods.filter((f) => likeableIds.has(f.id));
  const noMatch = (text: string, n: number) => (text.length >= 2 && n === 0 ? <p className="small muted">No match. Try a shorter word.</p> : null);
  // Chips keep the form ("Tomatoes, canned"): short names made different foods look alike (journey audit P1).
  const name = (id: string) => { const n = foods.find((f) => f.id === id)?.name ?? id; const parts = n.split(","); return parts.length > 1 ? `${parts[0]},${parts[1]}` : n; };
  return (
    <>
      <h1 id="step-title" tabIndex={-1}>{surprise ? "Anything to add or keep out?" : "Anything we missed?"}</h1>
      <p className="lede">{surprise ? "Kirby will choose for you. Add a food you love, or keep one out." : "Here's what Kirby will lean on. Add another food, keep something out, or lock a favorite so it's always in your week."}</p>
      <TourRecap d={d} allowedIds={allowedIds} surprise={surprise} />
      <div className="stack">
        <label className="field" htmlFor="exclude">Never include</label>
        <input id="exclude" className="input" type="search" placeholder="Search foods" value={q} onChange={(e) => setQ(e.target.value)} />
        {match(q, d.excludeFoodIds).map((f) => <button key={f.id} type="button" className="list-row btn-ghost" style={{ border: 0, borderTop: "1px solid var(--line-2)", background: "none", textAlign: "left", cursor: "pointer" }} onClick={() => { set({ excludeFoodIds: [...d.excludeFoodIds, f.id], likedFoods: d.likedFoods.filter((l) => l.foodId !== f.id) }); setQ(""); }}>+ {f.name}</button>)}
        {noMatch(q, match(q, d.excludeFoodIds).length)}
        <div className="chips">
          {d.excludeFoodIds.map((id) => <span key={id} className="chip chip-soft">{name(id)}<button type="button" className="chip-x" aria-label={`Remove ${name(id)}`} onClick={() => set({ excludeFoodIds: d.excludeFoodIds.filter((x) => x !== id) })}>×</button></span>)}
        </div>
      </div>
      <div className="stack">
        <label className="field" htmlFor="like">Foods you like</label>
        <input id="like" className="input" type="search" placeholder="Search foods" value={likeQ} onChange={(e) => setLikeQ(e.target.value)} />
        {noMatch(likeQ, match(likeQ, d.likedFoods.map((l) => l.foodId), likeable).length)}
        {match(likeQ, d.likedFoods.map((l) => l.foodId), likeable).map((f) => <button key={f.id} type="button" className="list-row" style={{ border: 0, borderTop: "1px solid var(--line-2)", background: "none", textAlign: "left", cursor: "pointer" }} onClick={() => { set({ likedFoods: [...d.likedFoods, { foodId: f.id, locked: false }] }); setLikeQ(""); }}>+ {f.name}</button>)}
        <div className="chips">
          {d.likedFoods.filter((l) => allowedIds.has(l.foodId)).map((l) => (
            <span key={l.foodId} className="chip" style={{ paddingRight: 0, borderColor: l.locked ? "var(--accent)" : "var(--line)", background: l.locked ? "var(--accent-soft)" : "#fff", fontWeight: l.locked ? 600 : 400 }}>
              {name(l.foodId)}
              <button type="button" className="chip-x" aria-pressed={l.locked} aria-label={`${l.locked ? "Unlock" : "Lock"} ${name(l.foodId)}`} onClick={() => set({ likedFoods: d.likedFoods.map((x) => (x.foodId === l.foodId ? { ...x, locked: !x.locked } : x)) })}>
                <Icon name="lock" size={16} color={l.locked ? "#1E6B45" : "#59606B"} />
              </button>
              <button type="button" className="chip-x" aria-label={`Remove ${name(l.foodId)}`} onClick={() => set({ likedFoods: d.likedFoods.filter((x) => x.foodId !== l.foodId) })}>×</button>
            </span>
          ))}
        </div>
        <span className="small muted">Lock = always include</span>
      </div>
      <FormPrefsEditor value={d.formPrefs} onChange={(v) => set({ formPrefs: v })} pattern={d.eatingPattern} />
      <div className="stack">
        <span className="field">I already take…</span>
        <div className="chips" role="group" aria-label="Supplements">
          {SUPPLEMENTS.map((s) => <button key={s.id} type="button" className="chip" aria-pressed={d.supplements.includes(s.id)} onClick={() => set({ supplements: d.supplements.includes(s.id) ? d.supplements.filter((x) => x !== s.id) : [...d.supplements, s.id] })}>{s.label}</button>)}
        </div>
        <SupplementDoses supplements={d.supplements} doses={d.supplementDoses} onChange={(v) => set({ supplementDoses: v })} upperLimits={upperLimits} />
      </div>
    </>
  );
}

/** How hard to save (SPEC v0.5): replaces the 4-item priority ranking. Nutrition always comes before cost. */
export function BudgetModeChoice({ value, onChange }: { value: BudgetMode | undefined; onChange: (v: BudgetMode) => void }) {
  const mode = value ?? "balanced";
  return (
    <div className="stack" style={{ gap: 6 }}>
      <Seg label="How to spend" value={mode} options={[{ value: "balanced", label: "Balanced basket" }, { value: "cheapest", label: "Cheapest week" }]} onChange={onChange} />
      <span className="xsmall muted">{mode === "cheapest" ? "The lowest cost that meets your targets, even if the basket is plainer." : "Meets your targets first, then may spend up to a quarter more than the cheapest week on fruit, vegetables and varied protein."}</span>
    </div>
  );
}

/** The opt-in 30-plants target (graded emerging): off by default, so it never adds cost unasked. */
export function PlantsGoalToggle({ value, onChange }: { value: boolean | undefined; onChange: (v: boolean) => void }) {
  return (
    <label className="row small" style={{ minHeight: 44, gap: 10 }}>
      <input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} style={{ width: 20, height: 20 }} />
      <span style={{ flex: 1 }}>Aim for 30 different plants a week<span className="xsmall muted" style={{ display: "block" }}>Linked to a more varied gut microbiome (early evidence). Can cost more.</span></span>
    </label>
  );
}

function StepBudget({ d, set, error: budgetError, submitted }: StepProps & { error: string | null; submitted: boolean }) {
  const [left, setLeft] = useState(false);
  const error = submitted || (left && d.budget.amount > 0) ? budgetError : null;
  // Plans are weekly only (SPEC v0.5).
  const weeks = 1;
  const perWeek = d.budget.amount;
  return (
    <>
      <h1 id="step-title" tabIndex={-1}>Budget</h1>
      <div className="stack" style={{ gap: 10 }}>
        <span className="field">Grocery budget per week</span>
        <div className="chips" role="group" aria-label="Budget band">
          {/* A chip shows as chosen whenever the amount falls in its range, not only at its preset (journey audit P2). */}
          {BANDS.map((b) => <button key={b.label} type="button" className="chip" aria-pressed={perWeek >= b.lo && perWeek < b.hi} onClick={() => set({ budget: { ...d.budget, amount: b.amount * weeks } })}>{b.label}{weeks > 1 ? " /wk" : ""}</button>)}
        </div>
        <label className="field" htmlFor="budget">Or an exact amount</label>
        <span className="input-wrap" style={{ height: 56 }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: "var(--muted)" }}>$</span>
          <NumberField id="budget" decimals={2} onBlur={() => setLeft(true)} value={d.budget.amount || undefined} onValue={(v) => set({ budget: { ...d.budget, amount: Math.max(0, v ?? 0) } })} style={{ fontSize: 22, fontWeight: 700 }} aria-invalid={error ? true : undefined} aria-describedby={error ? "err-budget" : "budget-hint"} />
        </span>
        {error ? <span id="err-budget" className="error" role="alert">{error}</span> : <span id="budget-hint" className="small muted">At least ${MIN_WEEKLY_BUDGET} a week.</span>}
      </div>
      <ShoppingFields value={d.shopping ?? DEFAULT_SHOPPING} onChange={(v) => set({ shopping: v })} />
      <BudgetModeChoice value={d.budgetMode} onChange={(v) => set({ budgetMode: v })} />
      <PlantsGoalToggle value={d.plantsGoal} onChange={(v) => set({ plantsGoal: v })} />
      <p className="small muted">Using national average prices. Add yours anytime.</p>
    </>
  );
}
