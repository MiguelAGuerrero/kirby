/**
 * "What do you like to cook and eat?" (SPEC §5.14; docs/research/cuisine-preferences.md §3–4). A culinary preference,
 * never nationality, heritage or location. Multi-select chips; "Anything" is the default and is stored as `cuisines: []`.
 * Used by the stepper (Step 4) and Settings; the lean strength lives in the Adjust sheet.
 */
import type { CuisineId, DishesFile } from "../data/schema";
import type { Profile } from "../engine/types";
import { Seg } from "../components/visuals";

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

/** The chip group. Renders nothing when the dish data didn't load (no dish layer, so nothing to lean toward). */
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

/** Question, helper line and chips, as Step 4 and Settings show them. */
export function CuisineQuestion(props: Parameters<typeof CuisineChips>[0]) {
  if (!props.options.length) return null;
  return (
    <div className="stack" style={{ gap: 6 }}>
      <span className="field">{CUISINE_QUESTION}</span>
      <span className="small muted">Pick any. We'll lean your groceries toward dishes like these.</span>
      <CuisineChips {...props} />
    </div>
  );
}

const LEAN_HINT: Record<Profile["cuisineLean"], string> = {
  light: "Prefers foods your dishes use when they cost about the same.",
  moderate: "Also favors baskets that complete whole dishes.",
  strong: "Aims for at least 2 complete dishes, if your targets and budget allow.",
};

/** Adjust sheet (§4.5): how strongly the picked cuisines shape the basket. Nutrition and budget are never relaxed. */
export function CuisineLeanChoice({ value, onChange }: { value: Profile["cuisineLean"] | undefined; onChange: (v: Profile["cuisineLean"]) => void }) {
  const lean = value ?? "moderate";
  return (
    <div className="stack" style={{ gap: 6 }}>
      <span className="small" style={{ fontWeight: 500 }}>Lean toward my dishes</span>
      <Seg label="Lean toward my dishes" value={lean} options={[{ value: "light", label: "Lightly" }, { value: "moderate", label: "Moderately" }, { value: "strong", label: "Strongly" }]} onChange={onChange} />
      <span className="xsmall muted">{LEAN_HINT[lean]}</span>
    </div>
  );
}
