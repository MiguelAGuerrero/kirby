/**
 * "What do you like to cook and eat?" (SPEC §5.14; docs/research/cuisine-preferences.md §3–4). A culinary preference,
 * never nationality, heritage or location. Multi-select chips; "Anything" is the default and is stored as `cuisines: []`.
 * Used by the stepper (Step 4) and Settings, with the list preview (SPEC §5.17). Picks only favor familiar foods; they
 * never steer toward dishes.
 */
import { useMemo } from "react";
import type { CuisineId, DishesFile, Food } from "../data/schema";
import { familiarFoodCounts } from "../engine/cuisine";
import { allowedFoods } from "../engine/optimize";
import type { Profile } from "../engine/types";
import { usualPreview, type MealSlot } from "../engine/usual";
import { shortName } from "./format";

export const CUISINE_QUESTION = "What do you like to cook and eat?";

export interface CuisineOption {
  id: CuisineId;
  label: string;
  hint: string;
}

/** Chip options from the dish data, in chip order (geographic, west to east). None when the dish layer is missing. */
export function cuisineOptions(dishes: DishesFile | null | undefined): CuisineOption[] {
  if (!dishes) return [];
  return [...dishes.cuisines].sort((a, b) => a.order - b.order).map(({ id, label, hint }) => ({ id, label, hint }));
}

/**
 * Anything is exclusive (§3.4): tapping a cuisine unpresses Anything, tapping Anything clears the cuisines, and
 * unpressing the last cuisine presses Anything again (an empty list is Anything). Order follows the chips.
 */
export function toggleCuisine(selected: readonly CuisineId[], id: CuisineId | "anything", order: readonly CuisineId[]): CuisineId[] {
  if (id === "anything") return [];
  const next = selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
  const rank = (x: CuisineId) => { const i = order.indexOf(x); return i < 0 ? order.length : i; };
  return [...next].sort((a, b) => rank(a) - rank(b));
}

/** "Anything", or the picked labels in chip order ("Italian, Chinese"). */
export function cuisineSummary(selected: readonly CuisineId[] | undefined, options: readonly CuisineOption[]): string {
  const picked = options.filter((o) => selected?.includes(o.id));
  return picked.length ? picked.map((o) => o.label).join(", ") : "Anything";
}

function Chip({ label, hint, pressed, onClick }: { label: string; hint: string; pressed: boolean; onClick: () => void }) {
  return (
    <button type="button" className="chip chip-2line" aria-pressed={pressed} aria-label={`${label}: ${hint}`} title={hint} onClick={onClick}>
      <span className="chip-label">{label}</span>
      <span className="chip-hint xsmall">{hint}</span>
    </button>
  );
}

/** The chip group. Renders nothing when the dish data didn't load (no dish layer, so nothing to favor). */
export function CuisineChips({ value, onChange, options, anythingHint = "no preference" }: { value: readonly CuisineId[] | undefined; onChange: (v: CuisineId[]) => void; options: readonly CuisineOption[]; anythingHint?: string }) {
  if (!options.length) return null;
  const selected = value ?? [];
  const order = options.map((o) => o.id);
  return (
    <div className="chips-2col" role="group" aria-label={CUISINE_QUESTION}>
      <Chip label="Anything" hint={anythingHint} pressed={selected.length === 0} onClick={() => onChange(toggleCuisine(selected, "anything", order))} />
      {options.map((o) => <Chip key={o.id} label={o.label} hint={o.hint} pressed={selected.includes(o.id)} onClick={() => onChange(toggleCuisine(selected, o.id, order))} />)}
    </div>
  );
}

const SLOT_LABEL: Record<MealSlot, string> = { breakfast: "Breakfast", meals: "Lunch and dinner", snacks: "Snacks" };

/**
 * "Your list starts from foods like these" (SPEC §5.17): the familiar pool the solve tries first, grouped by where
 * people eat them, so the person knows what to expect before the list exists. A preview of the pool, not the plan.
 */
export function ListPreview({ profile, foods, dishes }: { profile: Profile; foods: Food[]; dishes: DishesFile | null | undefined }) {
  const preview = useMemo(() => {
    const p = usualPreview(allowedFoods(profile, foods), dishes ?? undefined, familiarFoodCounts(profile, foods, dishes ?? undefined), 8, profile.eatingPattern);
    // One name per grocery item (three kinds of mushrooms read as one).
    const names = (fs: Food[]) => [...new Set(fs.map((f) => shortName(f.name)))].slice(0, 6);
    return (Object.keys(SLOT_LABEL) as MealSlot[]).map((slot) => ({ slot, names: names(p[slot]) })).filter((r) => r.names.length);
  }, [profile, foods, dishes]);
  if (!preview.length) return null;
  return (
    <section className="stack" style={{ gap: 4 }} aria-label="Your list starts from foods like these">
      <span className="small">Your list starts from foods like these</span>
      {preview.map(({ slot, names }) => (
        <span key={slot} className="small muted"><strong>{SLOT_LABEL[slot]}:</strong> {names.join(", ")}</span>
      ))}
      <span className="xsmall muted">Foods most people eat, and foods your picks use. Others come in only when a nutrient or your budget needs them.</span>
    </section>
  );
}

export const RHYTHM_QUESTION = "Do you eat the same things every day, or like variety?";
const RHYTHM_OPTIONS = [
  { id: "same", label: "Same things most days", hint: "a short list, eaten daily" },
  { id: "variety", label: "I like variety", hint: "more foods, some a few times a week" },
] as const;

/** "Same things most days" or "I like variety" (Settings summary). */
export const rhythmSummary = (v: Profile["eatingRhythm"]) => (v === "same" ? RHYTHM_OPTIONS[0].label : RHYTHM_OPTIONS[1].label);

/**
 * Eating rhythm (SPEC §5.18). "Same": calories and protein come from foods eaten every day, with a few extras, and
 * the list can be short. "Variety" (the default, stored as absent): more foods, some eaten a few times a week. Either
 * way, protein is reached by foods eaten daily.
 */
export function RhythmQuestion({ value, onChange }: { value: Profile["eatingRhythm"]; onChange: (v: "same" | "variety") => void }) {
  const current = value ?? "variety";
  return (
    <div className="stack" style={{ gap: 6 }}>
      <span className="field">{RHYTHM_QUESTION}</span>
      <div className="chips-2col" role="group" aria-label={RHYTHM_QUESTION}>
        {RHYTHM_OPTIONS.map((o) => <Chip key={o.id} label={o.label} hint={o.hint} pressed={current === o.id} onClick={() => onChange(o.id)} />)}
      </div>
    </div>
  );
}

/** Question, helper line and chips, as Step 4 and Settings show them. */
export function CuisineQuestion(props: Parameters<typeof CuisineChips>[0]) {
  if (!props.options.length) return null;
  return (
    <div className="stack" style={{ gap: 6 }}>
      <span className="field">{CUISINE_QUESTION}</span>
      <span className="small muted">Pick any. We'll favor everyday foods these cuisines use.</span>
      <CuisineChips {...props} />
    </div>
  );
}
