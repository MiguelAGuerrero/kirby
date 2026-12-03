/**
 * Dish screens (SPEC §2.4, §5.14): the Week card and its sheet, Food detail's "Goes into", Kitchen's "use in" and the
 * List's pantry kit. Dishes are names plus ingredient roles: no recipe text, no steps, never a day. All of it hides
 * when the dish data didn't load.
 */
import { useMemo, useState } from "react";
import type { CuisineId } from "../data/schema";
import { Icon, Sheet } from "../components/visuals";
import { priceTable } from "../engine/optimize";
import type { DishMatches, MatchedDish } from "../engine/dishes";
import { activePrices } from "../store/persist";
import { useKirby } from "../store/store";
import { addCostLabel, dishesForFood, dishNamesSummary, dishPantryLines, dishRoleLines, foodShortName, kitFor, MAX_DISHES_SHOWN, nearMissGroups, pantryNameFor, priceRange, weekDishes, type DishInputs } from "./dishes";

/** The week's dish matches (null without dish data or a plan). */
export function useWeekDishes(): DishMatches | null {
  const data = useKirby((s) => s.data);
  const profile = useKirby((s) => s.profile);
  const bp = useKirby((s) => s.blueprint);
  const userPrices = useKirby((s) => s.userPrices);
  return useMemo(() => {
    if (!data?.dishes || !profile || !bp) return null;
    const prices = priceTable(data.foods, activePrices(userPrices));
    return matchDishesSafe(() => ({ dishes: data.dishes, foods: data.foods, profile, items: bp.items, prices }));
  }, [data, profile, bp, userPrices]);
}

function matchDishesSafe(inputs: () => DishInputs): DishMatches | null {
  try {
    return weekDishes(inputs());
  } catch {
    return null; // a dish-data problem must never break the Week tab
  }
}

const DishIcon = ({ size = 22, color = "currentColor" }: { size?: number; color?: string }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
    <path d="M3 12h18a9 9 0 0 1-18 0z" />
    <path d="M8 8.5c0-1.2 1-1.5 1-2.7M12 8.5c0-1.2 1-1.5 1-2.7M16 8.5c0-1.2 1-1.5 1-2.7" />
  </svg>
);

/** Week dashboard card: "Dish ideas" with a count and the first few names; opens the dishes sheet. */
export function DishesCard() {
  const matches = useWeekDishes();
  const [open, setOpen] = useState(false);
  if (!matches) return null;
  const shown = matches.complete.slice(0, MAX_DISHES_SHOWN);
  const groups = nearMissGroups(matches.nearMisses, 1);
  if (!shown.length && !groups.length) return null;
  const count = Math.min(matches.complete.length, MAX_DISHES_SHOWN);
  const title = shown.length ? `${count}${matches.complete.length > MAX_DISHES_SHOWN ? "+" : ""} dish idea${count === 1 ? "" : "s"} from your list` : "Dish ideas";
  const sub = shown.length ? dishNamesSummary(shown.map((m) => m.displayName)) : `One food away: ${dishNamesSummary(groups[0]!.dishes, 2)}`;
  return (
    <>
      <button type="button" className="dish-card" onClick={() => setOpen(true)} aria-label={`${title}: ${sub}. See dishes`}>
        <span className="dish-icon"><DishIcon /></span>
        <span className="stack" style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <span className="eyebrow muted">Dishes</span>
          <span style={{ fontSize: 15, fontWeight: 700 }}>{title}</span>
          <span className="small" style={{ color: "var(--text-2)" }}>{sub}</span>
        </span>
        <Icon name="chev" size={18} style={{ transform: "rotate(-90deg)" }} />
      </button>
      {open && <DishesSheet matches={matches} onClose={() => setOpen(false)} />}
    </>
  );
}

export function DishesSheet({ matches, onClose }: { matches: DishMatches; onClose: () => void }) {
  const s = useKirby();
  const data = s.data!;
  const p = s.profile!;
  const foods = useMemo(() => new Map(data.foods.map((f) => [f.id, f])), [data]);
  const foodName = foodShortName(foods);
  const pantryName = pantryNameFor(data.dishes, p);
  const cuisineLabel = useMemo(() => new Map<CuisineId, string>((data.dishes?.cuisines ?? []).map((c) => [c.id, c.label])), [data]);
  const shown = matches.complete.slice(0, MAX_DISHES_SHOWN);
  const more = matches.complete.length - shown.length;
  const groups = nearMissGroups(matches.nearMisses);
  const busy = s.status === "planning" || s.status === "refining";
  const anyStyled = shown.some((m) => m.styled);

  const addFood = (foodId: string) => s.updateProfile({ likedFoods: [...p.likedFoods.filter((l) => l.foodId !== foodId), { foodId, locked: true }] });
  const hide = (id: string) => s.updateProfile({ hiddenDishIds: [...new Set([...(p.hiddenDishIds ?? []), id])] });

  return (
    <Sheet title="Dish ideas" onClose={onClose}>
      <div className="stack-lg" role="region" aria-label="Dishes">
        <p className="small" style={{ color: "var(--text-2)", lineHeight: 1.45 }}>Ideas these groceries fit. Not a plan: your list is sized for the week's nutrition, not for any one dish. Cook them your way, whenever you like.{p.cuisines?.length ? "" : " Shown from every cuisine."}</p>
        {busy && <span className="row small muted" role="status"><span className="spinner" aria-hidden="true" />Updating your week…</span>}
        {shown.length === 0 && <p className="small muted">No complete dishes in this week's basket yet.</p>}
        {shown.length > 0 && (
          <ul className="dish-list" aria-label="Complete dishes">
            {shown.map((m) => <DishRow key={m.id} m={m} cuisine={cuisineLabel.get(m.cuisine) ?? m.cuisine} foodName={foodName} pantryName={pantryName} onHide={() => hide(m.id)} />)}
          </ul>
        )}
        {more > 0 && <span className="xsmall muted">And {more} more from the same groceries.</span>}

        {groups.length > 0 && (
          <section className="stack" style={{ gap: 8 }} aria-label="One food away">
            <h3 className="eyebrow muted">One food away</h3>
            {groups.map((g) => {
              const name = foodName(g.foodId);
              return (
                <div key={g.foodId} className="near-row">
                  <span className="small" style={{ flex: 1, lineHeight: 1.4 }}>Add <b>{name.toLowerCase()}</b> ({addCostLabel(g.costPerWeek)}) to also make: {dishNamesSummary(g.dishes, 3)}</span>
                  <button type="button" className="btn" style={{ fontSize: 13, flex: "none" }} disabled={busy} aria-label={`Add ${name} to your week`} onClick={() => addFood(g.foodId)}>Add</button>
                </div>
              );
            })}
            <span className="xsmall muted">Adding locks the food into your week and re-balances it. Undo on the Week tab takes it back.</span>
          </section>
        )}

        {matches.sides.length > 0 && (
          <p className="small" style={{ color: "var(--text-2)" }}><span style={{ fontWeight: 600 }}>Sides and snacks too:</span> {matches.sides.slice(0, 4).map((m) => m.displayName).join(", ")}</p>
        )}
        <span className="xsmall muted">{anyStyled ? "“-style” means a stand-in fills a role (spaghetti for egg noodles). " : ""}Pantry items marked <Icon name="check" size={11} color="#1E6B45" /> are ones you have. Your pantry kit is on the List tab.</span>
      </div>
    </Sheet>
  );
}

function DishRow({ m, cuisine, foodName, pantryName, onHide }: { m: MatchedDish; cuisine: string; foodName: (id: string) => string; pantryName: (id: string) => string; onHide: () => void }) {
  const roles = dishRoleLines(m, foodName);
  const pantry = dishPantryLines(m, pantryName);
  return (
    <li className="dish-row">
      <div className="between" style={{ alignItems: "flex-start" }}>
        <span className="stack" style={{ gap: 1, minWidth: 0 }}>
          <span style={{ fontSize: 15, fontWeight: 700 }}>{m.displayName}</span>
          <span className="xsmall muted">{cuisine}</span>
        </span>
        <button type="button" className="link-btn small" style={{ flex: "none", color: "var(--muted)", fontWeight: 500, padding: "0 4px" }} aria-label={`Hide ${m.displayName}`} onClick={onHide}>Hide</button>
      </div>
      <dl className="dish-roles">
        {roles.map((r) => (
          <div key={r.role}>
            <dt>{r.role}{r.optional ? " (optional)" : ""}</dt>
            <dd>{r.foods.join(", ")}</dd>
          </div>
        ))}
        {pantry.length > 0 && (
          <div>
            <dt>Pantry</dt>
            <dd>{pantry.map((x, i) => <span key={x.id}>{i > 0 ? ", " : ""}{x.owned && <Icon name="check" size={11} color="#1E6B45" style={{ marginRight: 2, verticalAlign: "-1px" }} />}<span className={x.owned ? "owned" : undefined}>{x.name}{x.owned ? <span className="sr-only"> (you have it)</span> : null}</span></span>)}</dd>
          </div>
        )}
      </dl>
    </li>
  );
}

/** Food detail: "Goes into: chili, dal, burrito bowl". */
export function GoesInto({ foodId }: { foodId: string }) {
  const data = useKirby((s) => s.data);
  const profile = useKirby((s) => s.profile);
  const matches = useWeekDishes();
  const names = useMemo(() => (data && profile ? safe(() => dishesForFood(foodId, { dishes: data.dishes, foods: data.foods, profile }, matches, 5)) : []), [foodId, data, profile, matches]);
  if (!names.length) return null;
  return <p className="small" style={{ color: "var(--text-2)" }}><span style={{ fontWeight: 600, color: "var(--ink)" }}>Goes into:</span> {names.join(", ")}</p>;
}

/** Kitchen "use in" names for a set of foods, keyed by food id (no days are assigned to dishes). */
export function useUseIn(foodIds: readonly string[]): Map<string, string[]> {
  const data = useKirby((s) => s.data);
  const profile = useKirby((s) => s.profile);
  const matches = useWeekDishes();
  const key = foodIds.join(",");
  return useMemo(() => {
    const out = new Map<string, string[]>();
    if (!data?.dishes || !profile) return out;
    for (const id of key ? key.split(",") : []) {
      const names = safe(() => dishesForFood(id, { dishes: data.dishes, foods: data.foods, profile }, matches, 2));
      if (names.length) out.set(id, names);
    }
    return out;
  }, [key, data, profile, matches]);
}

function safe<T>(f: () => T[]): T[] {
  try {
    return f();
  } catch {
    return [];
  }
}

const SodiumMark = () => (
  <span className="badge badge-warn" style={{ flex: "none" }}>High sodium</span>
);

/** List tab: the one-time pantry kit, collapsed by default, after the groceries. Not in the weekly total or cart progress. */
export function PantryKitSection() {
  const s = useKirby();
  const p = s.profile;
  const data = s.data;
  const [open, setOpen] = useState(false);
  const kit = useMemo(() => (data && p ? (() => { try { return kitFor(data.dishes, p); } catch { return null; } })() : null), [data, p]);
  if (!kit || !kit.items.length || !p) return null;
  const owned = new Set(p.pantryOwned ?? []);
  const toggle = (id: string) => s.updateProfile({ pantryOwned: owned.has(id) ? [...owned].filter((x) => x !== id) : [...owned, id] }, { replan: false, record: false });
  const have = kit.items.filter((i) => i.owned).length;
  const required = kit.items.filter((i) => !i.optional);
  const allOwned = required.every((i) => i.owned);
  return (
    <section aria-label="Pantry kit" className="kit">
      <button type="button" className="kit-head" aria-expanded={open} aria-controls="pantry-kit-items" onClick={() => setOpen(!open)}>
        <span className="stack" style={{ flex: 1, gap: 2, textAlign: "left" }}>
          <span style={{ fontSize: 14, fontWeight: 700 }}>Pantry kit · one-time</span>
          <span className="small muted num">{allOwned ? `You have all ${required.length} basics` : `${have} of ${kit.items.length} on hand · about ${priceRange(kit.cost)} for the rest (estimate)`}</span>
        </span>
        <Icon name="chev" size={18} style={{ transform: open ? "rotate(180deg)" : undefined }} />
      </button>
      {open && (
        <div id="pantry-kit-items" className="stack" style={{ gap: 0 }}>
          <p className="small" style={{ color: "var(--text-2)", lineHeight: 1.45, padding: "4px 0 10px" }}>
            Seasonings and sauces for {kit.basis === "anything" ? "everyday cooking" : "the cuisines you picked"}. Bought once and they last for months, so they're not in your weekly total. Tick what you already have.
          </p>
          {kit.items.map((i) => (
            <div key={i.id} className={`kit-row${i.owned ? " owned" : ""}`}>
              <label className="shop-check"><input type="checkbox" checked={i.owned} onChange={() => toggle(i.id)} aria-label={`I have this: ${i.name}`} /></label>
              <span className="stack" style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <span className="row" style={{ gap: 6, flexWrap: "wrap" }}>
                  <span className="kit-name">{i.name}</span>
                  {i.sodium === "high" && <SodiumMark />}
                  {i.optional && <span className="badge" style={{ background: "var(--chip)", color: "var(--text-2)" }}>optional</span>}
                </span>
                <span className="xsmall muted">{i.packageLabel}{i.replaces?.length ? ` · in place of ${i.replaces.map((x) => x.replace(/-/g, " ")).join(", ")}` : ""}{i.addedSugar ? " · has added sugar" : ""}</span>
                {i.checkLabel.length > 0 && <span className="xsmall" style={{ color: "var(--short-ink)" }}>Check the label for {i.checkLabel.join(", ")}</span>}
              </span>
              <span className="stack num small" style={{ flex: "none", gap: 0, color: i.owned ? "var(--muted)" : "var(--text-2)", textAlign: "right", whiteSpace: "nowrap" }}>{priceRange(i.price)}<span className="xsmall muted">est.</span></span>
            </div>
          ))}
          <div className="between small card-sep" style={{ marginTop: 4 }}>
            <span style={{ fontWeight: 600 }}>One-time cost of what you don't have</span>
            <span className="num" style={{ flex: "none", whiteSpace: "nowrap" }}>≈ {priceRange(kit.cost)}</span>
          </div>
          {kit.costWithOptional.hi > kit.cost.hi + 0.005 && <span className="xsmall muted num">With the optional items: ≈ {priceRange(kit.costWithOptional)}</span>}
          <span className="xsmall muted" style={{ paddingTop: 6 }}>Prices are rough estimates, not store prices.{p.cuisines?.length ? " Sodium from these items is estimated and kept inside your sodium limit." : ""}</span>
        </div>
      )}
    </section>
  );
}
