/**
 * Eat as you go (SPEC §5.19): the Kitchen tab's Today section and its sheets. Log by food and amount from the pantry,
 * build a meal from one food, round out a short day, and, when the pantry can't cover the rest of the week, new daily
 * amounts and the smallest top-up shop. Single-adult profiles only, for now.
 */
import { useEffect, useMemo, useState } from "react";
import { Sheet } from "../components/visuals";
import type { Food } from "../data/schema";
import { NUTRIENT_LABEL } from "../engine/labels";
import { useKirby } from "../store/store";
import {
  buildMeal, customToFood, dayTargets, mealSize, pantryDay, roundOutToday, stockLeft, today, topUp, totalOf, weekCheck,
  type MealContext, type MealOption, type Macros, type Shortfall, type TopUp, type WeekCheck,
} from "./asyougo";
import { isoDay, money, shortName } from "./format";
import { loadPairings, type Pairings } from "./pairings";
import { ensureSolver } from "./solver";
import { kitchenUnits, stepGrams, unitCount, unitText } from "./units";

/** An amount in the food's first kitchen unit ("2 cups cooked", "3 large eggs", "6 tbsp"), as the picker shows it. */
const amt = (f: Food, g: number) => unitText(g, kitchenUnits(f)[0]!);
const n = (v: number) => Math.round(v).toLocaleString("en-US");
const nutrientName = (s: Shortfall) => (s.nutrient === "energy" ? "calories" : NUTRIENT_LABEL[s.nutrient].toLowerCase());

/** Everything the eat-as-you-go screens need, or null when there's no pantry yet (or a household). */
function useEat() {
  const { data, pantry, targets, profile, blueprint, userPrices } = useKirby();
  const day = isoDay();
  const [pairings, setPairings] = useState<Pairings | null>(null);
  useEffect(() => { void loadPairings().then(setPairings); }, []);
  return useMemo(() => {
    if (!data || !pantry || !targets || !profile || (profile.members?.length ?? 0) > 0) return null;
    const foods = new Map(data.foods.map((f) => [f.id, f]));
    for (const c of pantry.custom) foods.set(c.id, customToFood(c, data.foods[0]!));
    const ctx: MealContext = { pantry, day, foods, targets, profile, pairings, dishes: data.dishes ? { dishes: data.dishes.dishes, pantry: data.dishes.pantry } : null };
    const perDay = new Map((blueprint?.items ?? []).map((i) => [i.foodId, i.gramsPerDay]));
    return { ctx, foods, perDay, weekFoods: (blueprint?.items ?? []).map((i) => i.foodId), userPrices };
  }, [data, pantry, targets, profile, blueprint, userPrices, day, pairings]);
}

/** A typical amount of a food: a meal's share of its daily amount, or a serving. */
function usualGrams(f: Food, perDay: ReadonlyMap<string, number>, mealsPerDay: number, wholeDay: boolean): number {
  const d = perDay.get(f.id);
  const g = d ? (wholeDay ? d : d / mealsPerDay) : f.caps.minServingG;
  // Snap to the food's first kitchen unit, so what's shown ("¾ cup") is what's logged.
  const u = kitchenUnits(f)[0]!;
  return u.id === "g" ? Math.max(1, Math.round(g)) : Math.max(u.step, unitCount(g, u)) * u.grams;
}

function Meter({ label, value, target, unit }: { label: string; value: number; target: number; unit: string }) {
  const pct = Math.min(100, target > 0 ? (value / target) * 100 : 0);
  return (
    <div className="stack" style={{ gap: 4 }}>
      <div className="between small"><span>{label}</span><span className="num">{n(value)} of {n(target)}{unit}</span></div>
      <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={Math.round(target)} aria-valuenow={Math.round(value)}><span className="fill" style={{ width: `${pct}%`, background: pct >= 97 ? "var(--ok, #16a34a)" : "var(--ink)" }} /></div>
    </div>
  );
}

const macroLine = (m: Macros) => `${n(m.proteinG)} g protein · ${n(m.kcal)} kcal`;

/** Kitchen → Today: what's been eaten, whether the week still holds, and the ways to log. */
export function TodaySection() {
  const e = useEat();
  const s = useKirby();
  const household = useKirby((x) => (x.profile?.members?.length ?? 0) > 0 && x.pantry !== null);
  const [check, setCheck] = useState<WeekCheck | null>(null);
  const [sheet, setSheet] = useState<null | "log" | "build" | "round" | "recalc" | "stock">(null);
  useEffect(() => {
    if (!e) return;
    let live = true;
    void ensureSolver().then(() => weekCheck(e.ctx.pantry, e.ctx.day, e.foods, e.ctx.targets)).then((r) => { if (live) setCheck(r); }).catch(() => undefined);
    return () => { live = false; };
  }, [e]);
  if (household) return <p className="small muted">Eat as you go is for one person for now: Kirby can't yet tell whose meal a log is in a shared kitchen.</p>;
  if (!e) return null;
  const { ctx, foods } = e;
  const td = today(ctx.pantry, ctx.day, foods, ctx.targets);
  const d = dayTargets(ctx.targets);
  const { day, daysLeft } = pantryDay(ctx.pantry, ctx.day);
  const logs = ctx.pantry.logs.filter((l) => l.day === ctx.day);
  const offList = ctx.pantry.offList.filter((o) => o.day === ctx.day);
  return (
    <section aria-label="Today" className="stack" style={{ gap: 10 }}>
      <div className="between" style={{ alignItems: "baseline", gap: 8 }}>
        <h2>Today</h2>
        <span className="small muted">Day {day} of {ctx.pantry.days} · {daysLeft === 1 ? "last day" : `${daysLeft} days left`}</span>
      </div>
      <Meter label="Protein" value={td.eaten.proteinG} target={d.proteinG} unit=" g" />
      <Meter label="Calories" value={td.eaten.kcal} target={d.kcal} unit=" kcal" />
      {check && (
        <p className="small" role="status" style={{ color: check.verdict === "trust" ? "var(--text-2)" : "var(--short-ink)", lineHeight: 1.45 }}>
          {check.verdict === "trust"
            ? "Your kitchen still covers the rest of the week. Eat how you like."
            : `Your kitchen can't cover the rest of the week: short on ${check.short.slice(0, 3).map(nutrientName).join(", ") || "your targets"}.`}
        </p>
      )}
      <div className="chips">
        <button type="button" className="btn btn-dark" onClick={() => setSheet("log")}>Log food</button>
        <button type="button" className="btn" onClick={() => setSheet("build")}>Build a meal</button>
        {logs.length > 0 && td.mealsLeft <= 1 && td.short && check?.verdict === "trust" && <button type="button" className="btn" onClick={() => setSheet("round")}>Round out today</button>}
        {check?.verdict === "recalculate" && <button type="button" className="btn btn-primary" onClick={() => setSheet("recalc")}>What to do</button>}
      </div>
      {logs.length > 0 && (
        <div className="stack" style={{ gap: 0 }} aria-label="Eaten today">
          {logs.map((l) => {
            const f = foods.get(l.foodId);
            return (
              <div key={l.id} className="between small" style={{ borderTop: "1px solid var(--line-2)", padding: "4px 0" }}>
                <span>{l.meal ? `Meal ${l.meal} · ` : ""}{f ? `${shortName(f.name)}, ${amt(f, l.grams)}` : l.foodId}</span>
                <button type="button" className="chip-x" aria-label={`Remove ${f ? shortName(f.name) : "log"}`} onClick={() => s.removeLog(l.id)}>×</button>
              </div>
            );
          })}
        </div>
      )}
      <div className="between small" style={{ gap: 8, flexWrap: "wrap" }}>
        <div className="chips" role="group" aria-label="Meals a day" style={{ alignItems: "center" }}>
          <span className="muted">Meals a day</span>
          {[2, 3, 4, 5].map((k) => <button key={k} type="button" className="chip" style={{ minHeight: 36, padding: "0 12px" }} aria-pressed={ctx.pantry.mealsPerDay === k} onClick={() => s.setMealsPerDay(k)}>{k}</button>)}
        </div>
        <button type="button" className="btn" style={{ fontSize: 13 }} onClick={() => setSheet("stock")}>What you bought</button>
      </div>
      {offList.length > 0 && <p className="xsmall muted">Not counted: {offList.map((o) => o.name).join(", ")}. Add a food to your pantry with its label to count it.</p>}
      {sheet === "log" && <LogSheet e={e} onClose={() => setSheet(null)} />}
      {sheet === "build" && <BuildMealSheet e={e} onClose={() => setSheet(null)} />}
      {sheet === "round" && <RoundOutSheet e={e} onClose={() => setSheet(null)} />}
      {sheet === "stock" && <StockSheet e={e} onClose={() => setSheet(null)} />}
      {sheet === "recalc" && check && <RecalcSheet e={e} check={check} onClose={() => setSheet(null)} />}
    </section>
  );
}

type Eat = NonNullable<ReturnType<typeof useEat>>;

/** Pantry foods with something left, in list order, then label entries. */
function pantryRows(e: Eat): Array<{ food: Food; left: number }> {
  const left = stockLeft(e.ctx.pantry);
  return [...left].flatMap(([id, g]) => { const f = e.foods.get(id); return f && g > 0 ? [{ food: f, left: g }] : []; });
}

function MealPicker({ meal, setMeal, perDay }: { meal: number | null; setMeal: (m: number | null) => void; perDay: number }) {
  return (
    <div className="chips" role="group" aria-label="Which meal">
      {Array.from({ length: perDay }, (_, i) => i + 1).map((m) => <button key={m} type="button" className="chip" aria-pressed={meal === m} onClick={() => setMeal(m)}>Meal {m}</button>)}
      <button type="button" className="chip" aria-pressed={meal === null} onClick={() => setMeal(null)}>Whole day</button>
    </div>
  );
}

/**
 * An amount in kitchen units: − "1¾ cups cooked" +, the food's units to pick from (cups, pieces, oz, tbsp, grams),
 * and "Usual" back to the starting amount. Grams, protein and calories underneath.
 */
function Amount({ food, grams, usual, onChange }: { food: Food; grams: number; usual: number; onChange: (g: number) => void }) {
  const units = useMemo(() => kitchenUnits(food), [food]);
  const [ui, setUi] = useState(0);
  const u = units[Math.min(ui, units.length - 1)]!;
  const name = shortName(food.name);
  return (
    <div className="stack" style={{ gap: 6 }}>
      <div className="chips" style={{ alignItems: "center" }}>
        <button type="button" className="chip" style={{ width: 44, justifyContent: "center", padding: 0 }} aria-label={`Less ${name}`} onClick={() => onChange(stepGrams(grams, u, -1))}>−</button>
        <span className="num" style={{ minWidth: 110, textAlign: "center", fontWeight: 600 }} aria-live="polite" aria-label={`${name} amount`}>{unitText(grams, u)}</span>
        <button type="button" className="chip" style={{ width: 44, justifyContent: "center", padding: 0 }} aria-label={`More ${name}`} onClick={() => onChange(stepGrams(grams, u, 1))}>+</button>
        {Math.round(usual) !== Math.round(grams) && <button type="button" className="chip" onClick={() => onChange(usual)}>Usual</button>}
      </div>
      {units.length > 1 && (
        <div className="chips" role="group" aria-label={`Measure ${name} in`}>
          {units.map((x, k) => <button key={x.id} type="button" className="chip" style={{ minHeight: 36, fontSize: 13 }} aria-pressed={k === ui} onClick={() => { setUi(k); if (x.id !== "g") onChange(Math.max(x.step, unitCount(grams, x)) * x.grams); }}>{x.many}</button>)}
        </div>
      )}
      <span className="xsmall muted">{grams > 0 ? `${Math.round(grams)} g · ${macroLine(totalOf([{ foodId: food.id, grams }], new Map([[food.id, food]])))}` : ""}</span>
    </div>
  );
}

/** What was bought, line by line: change an amount when you bought more or less, or remove a food. */
function StockSheet({ e, onClose }: { e: Eat; onClose: () => void }) {
  const s = useKirby();
  const [open, setOpen] = useState<string | null>(null);
  const left = stockLeft(e.ctx.pantry);
  const rows = Object.entries(e.ctx.pantry.stock).flatMap(([id, g]) => { const f = e.foods.get(id); return f ? [{ food: f, bought: g, left: left.get(id) ?? 0 }] : []; });
  return (
    <Sheet title="What you bought" onClose={onClose}>
      <div className="stack-lg">
        <p className="small" style={{ color: "var(--text-2)", lineHeight: 1.45 }}>Kirby starts from your list. Change any line you bought more or less of, and the week check follows.</p>
        <div className="stack" style={{ gap: 0 }} role="list" aria-label="Bought">
          {rows.map(({ food, bought, left: l }) => (
            <div key={food.id} role="listitem" className="stack" style={{ gap: 6, borderTop: "1px solid var(--line-2)", padding: "8px 0" }}>
              <div className="between">
                <button type="button" style={{ background: "none", border: 0, padding: 0, textAlign: "left", cursor: "pointer", minHeight: 44, flex: 1 }} aria-expanded={open === food.id} onClick={() => setOpen(open === food.id ? null : food.id)}>
                  <span style={{ fontWeight: 600 }}>{shortName(food.name)}</span>
                  <span className="xsmall muted" style={{ display: "block" }}>{amt(food, bought)} bought · {amt(food, l)} left</span>
                </button>
                <button type="button" className="chip-x" aria-label={`Remove ${shortName(food.name)}`} onClick={() => s.setStock(food.id, 0)}>×</button>
              </div>
              {open === food.id && <Amount food={food} grams={bought} usual={bought} onChange={(g) => s.setStock(food.id, g)} />}
            </div>
          ))}
        </div>
      </div>
    </Sheet>
  );
}

function LogSheet({ e, onClose }: { e: Eat; onClose: () => void }) {
  const s = useKirby();
  const td = today(e.ctx.pantry, e.ctx.day, e.foods, e.ctx.targets);
  const [meal, setMeal] = useState<number | null>(Math.min(e.ctx.pantry.mealsPerDay, td.mealsLogged + 1));
  const [open, setOpen] = useState<string | null>(null);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [offList, setOffList] = useState(false);
  const rows = pantryRows(e);
  const count = Object.values(picked).filter((g) => g > 0).length;
  if (offList) return <OffListSheet e={e} meal={meal} onClose={onClose} />;
  return (
    <Sheet title="Log food" onClose={onClose}>
      <div className="stack-lg">
        <MealPicker meal={meal} setMeal={setMeal} perDay={e.ctx.pantry.mealsPerDay} />
        <div className="stack" style={{ gap: 0 }} role="list" aria-label="Your pantry">
          {rows.map(({ food, left }) => {
            const g = picked[food.id];
            const usual = usualGrams(food, e.perDay, e.ctx.pantry.mealsPerDay, meal === null);
            return (
              <div key={food.id} role="listitem" className="stack" style={{ gap: 6, borderTop: "1px solid var(--line-2)", padding: "8px 0" }}>
                <button type="button" className="between" style={{ background: "none", border: 0, padding: 0, textAlign: "left", cursor: "pointer", minHeight: 44 }} aria-expanded={open === food.id} onClick={() => { setOpen(open === food.id ? null : food.id); if (g === undefined) setPicked({ ...picked, [food.id]: usual }); }}>
                  <span style={{ fontWeight: 600 }}>{shortName(food.name)}{g ? ` · ${amt(food, g)}` : ""}</span>
                  <span className="xsmall muted">{amt(food, left)} left</span>
                </button>
                {open === food.id && <Amount food={food} grams={g ?? usual} usual={usual} onChange={(v) => setPicked({ ...picked, [food.id]: v })} />}
              </div>
            );
          })}
        </div>
        <button type="button" className="btn" onClick={() => setOffList(true)}>Something not on your list</button>
        <button type="button" className="btn btn-primary" disabled={!count} onClick={() => { s.logFoods(Object.entries(picked).map(([foodId, grams]) => ({ foodId, grams })), e.ctx.day, meal); onClose(); }}>{count ? `Log ${count} food${count === 1 ? "" : "s"}` : "Pick a food"}</button>
      </div>
    </Sheet>
  );
}

const LABEL_FIELDS = [
  ["servingG", "Serving size (g)"], ["kcal", "Calories"], ["proteinG", "Protein (g)"], ["carbG", "Carbs (g)"], ["fatG", "Fat (g)"], ["fiberG", "Fiber (g)"], ["sodiumMg", "Sodium (mg)"],
] as const;

/** Food from outside the list: named and not counted, or added to the pantry in full from its label. */
function OffListSheet({ e, meal, onClose }: { e: Eat; meal: number | null; onClose: () => void }) {
  const s = useKirby();
  const [name, setName] = useState("");
  const [add, setAdd] = useState(false);
  const [label, setLabel] = useState<Record<string, string>>({});
  const [eaten, setEaten] = useState("1");
  const [bought, setBought] = useState("1");
  const num = (k: string) => Number(label[k]);
  const complete = LABEL_FIELDS.every(([k]) => label[k] !== undefined && label[k] !== "" && Number.isFinite(num(k)) && num(k) >= 0) && num("servingG") > 0 && Number(eaten) > 0 && Number(bought) >= Number(eaten);
  const save = () => {
    if (!name.trim()) return;
    if (!add) { s.noteOffList(name.trim(), e.ctx.day); onClose(); return; }
    const servingG = num("servingG");
    const id = s.addCustomFood({ name: name.trim(), servingG, perServing: { kcal: num("kcal"), proteinG: num("proteinG"), carbG: num("carbG"), fatG: num("fatG"), fiberG: num("fiberG"), sodiumMg: num("sodiumMg") } }, Number(bought));
    s.logFoods([{ foodId: id, grams: servingG * Number(eaten) }], e.ctx.day, meal);
    onClose();
  };
  return (
    <Sheet title="Not on your list" onClose={onClose}>
      <div className="stack-lg">
        <label className="field">What was it?<input className="input" value={name} onChange={(ev) => setName(ev.target.value)} maxLength={120} /></label>
        <label className="between small" style={{ gap: 8 }}><span>Add it to your pantry with its label, so it counts</span><input type="checkbox" checked={add} onChange={(ev) => setAdd(ev.target.checked)} /></label>
        {!add && <p className="small muted">Kirby won't count it: it doesn't guess at foods it doesn't know. Today's numbers will leave it out.</p>}
        {add && (
          <div className="stack" style={{ gap: 8 }}>
            <span className="small muted">From the Nutrition Facts label, per serving. All fields are needed.</span>
            {LABEL_FIELDS.map(([k, l]) => <label key={k} className="field">{l}<input className="input" type="number" inputMode="decimal" min={0} value={label[k] ?? ""} onChange={(ev) => setLabel({ ...label, [k]: ev.target.value })} /></label>)}
            <label className="field">Servings you ate<input className="input" type="number" inputMode="decimal" min={0} value={eaten} onChange={(ev) => setEaten(ev.target.value)} /></label>
            <label className="field">Servings you have (including those)<input className="input" type="number" inputMode="decimal" min={0} value={bought} onChange={(ev) => setBought(ev.target.value)} /></label>
          </div>
        )}
        <button type="button" className="btn btn-primary" disabled={!name.trim() || (add && !complete)} onClick={save}>{add ? "Add and log it" : "Note it"}</button>
      </div>
    </Sheet>
  );
}

/** Amounts of a suggested meal the person can change or drop before logging it. */
function MealEditor({ e, option, target, onLog }: { e: Eat; option: MealOption; target: Macros; onLog: (items: Array<{ foodId: string; grams: number }>) => void }) {
  const [items, setItems] = useState(option.items);
  const total = totalOf(items, e.foods);
  return (
    <div className="stack" style={{ gap: 8 }}>
      {items.map((i, k) => {
        const f = e.foods.get(i.foodId)!;
        return (
          <div key={i.foodId} className="stack" style={{ gap: 4, borderTop: "1px solid var(--line-2)", paddingTop: 6 }}>
            <div className="between"><span style={{ fontWeight: 600 }}>{shortName(f.name)}</span><button type="button" className="chip-x" aria-label={`Remove ${shortName(f.name)}`} onClick={() => setItems(items.filter((_, j) => j !== k))}>×</button></div>
            <Amount food={f} grams={i.grams} usual={option.items.find((o) => o.foodId === i.foodId)?.grams ?? i.grams} onChange={(g) => setItems(items.map((x, j) => (j === k ? { ...x, grams: g } : x)))} />
          </div>
        );
      })}
      <span className="small"><b>This meal:</b> {macroLine(total)} <span className="muted">(aim: {macroLine(target)})</span></span>
      <button type="button" className="btn btn-primary" disabled={!items.some((i) => i.grams > 0)} onClick={() => onLog(items)}>I ate this</button>
    </div>
  );
}

function BuildMealSheet({ e, onClose }: { e: Eat; onClose: () => void }) {
  const s = useKirby();
  const td = today(e.ctx.pantry, e.ctx.day, e.foods, e.ctx.targets);
  const size = mealSize(td);
  const [start, setStart] = useState<{ foodId: string; grams: number } | null>(null);
  const [options, setOptions] = useState<MealOption[] | null>(null);
  const [chosen, setChosen] = useState<MealOption | null>(null);
  const [busy, setBusy] = useState(false);
  const meal = Math.min(e.ctx.pantry.mealsPerDay, td.mealsLogged + 1);
  const build = async () => {
    if (!start) return;
    setBusy(true);
    await ensureSolver();
    // The day's first meal before 11 is breakfast; otherwise the starting food decides (SPEC §5.19).
    const style = td.mealsLogged === 0 && new Date().getHours() < 11 ? "breakfast" as const : undefined;
    setOptions(await buildMeal(start, { ...e.ctx, ...(style ? { style } : {}) }));
    setBusy(false);
  };
  const log = (items: Array<{ foodId: string; grams: number }>) => { s.logFoods(items, e.ctx.day, meal); onClose(); };
  return (
    <Sheet title="Build a meal" onClose={onClose}>
      <div className="stack-lg">
        <p className="small" style={{ color: "var(--text-2)", lineHeight: 1.45 }}>Start with one food. Kirby adds the rest from your kitchen to make meal {meal} about {macroLine(size)}, without using up what the rest of the week needs.</p>
        {chosen ? (
          <>
            <h3 style={{ fontSize: 16 }}>{chosen.dish ?? "Your meal"}</h3>
            <MealEditor e={e} option={chosen} target={size} onLog={log} />
            <button type="button" className="btn" onClick={() => setChosen(null)}>Back to ideas</button>
          </>
        ) : options ? (
          <div className="stack" style={{ gap: 10 }} role="list" aria-label="Meal ideas">
            {options.length === 0 && <p className="small">Nothing fits from what's left. Try another food or a smaller amount.</p>}
            {options.map((o, k) => (
              <button key={k} type="button" role="listitem" className="dish-card" style={{ textAlign: "left" }} onClick={() => setChosen(o)}>
                <span className="stack" style={{ gap: 2 }}>
                  <span style={{ fontWeight: 700 }}>{o.dish ?? "From your kitchen"}</span>
                  <span className="small">{o.items.map((i) => `${shortName(e.foods.get(i.foodId)!.name)} ${amt(e.foods.get(i.foodId)!, i.grams)}`).join(" · ")}</span>
                  <span className="xsmall muted">{macroLine(o.macros)}</span>
                </span>
              </button>
            ))}
            <button type="button" className="btn" onClick={() => { setOptions(null); }}>Start over</button>
          </div>
        ) : (
          <>
            <div className="stack" style={{ gap: 0 }} role="list" aria-label="Start with">
              {pantryRows(e).map(({ food, left }) => {
                const usual = usualGrams(food, e.perDay, e.ctx.pantry.mealsPerDay, false);
                const on = start?.foodId === food.id;
                return (
                  <div key={food.id} role="listitem" className="stack" style={{ gap: 6, borderTop: "1px solid var(--line-2)", padding: "8px 0" }}>
                    <button type="button" className="between" style={{ background: "none", border: 0, padding: 0, textAlign: "left", cursor: "pointer", minHeight: 44 }} aria-pressed={on} onClick={() => setStart(on ? null : { foodId: food.id, grams: Math.min(usual, left) })}>
                      <span style={{ fontWeight: on ? 700 : 600 }}>{shortName(food.name)}</span>
                      <span className="xsmall muted">{amt(food, left)} left</span>
                    </button>
                    {on && <Amount food={food} grams={start.grams} usual={usual} onChange={(g) => setStart({ foodId: food.id, grams: g })} />}
                  </div>
                );
              })}
            </div>
            <button type="button" className="btn btn-primary" disabled={!start || start.grams <= 0 || busy} onClick={() => void build()}>{busy ? "Building…" : "Build my meal"}</button>
          </>
        )}
      </div>
    </Sheet>
  );
}

function RoundOutSheet({ e, onClose }: { e: Eat; onClose: () => void }) {
  const s = useKirby();
  const td = today(e.ctx.pantry, e.ctx.day, e.foods, e.ctx.targets);
  const [option, setOption] = useState<MealOption | null | undefined>(undefined);
  useEffect(() => { void ensureSolver().then(() => roundOutToday(e.ctx)).then(setOption); }, [e]);
  return (
    <Sheet title="Round out today" onClose={onClose}>
      <div className="stack-lg">
        <p className="small" style={{ color: "var(--text-2)", lineHeight: 1.45 }}>Today still needs about {macroLine(td.left)}. From your kitchen, within what the rest of the week needs:</p>
        {option === undefined ? <p className="small muted">Working it out…</p> : option === null ? <p className="small">Nothing left in your kitchen fits today's gap without taking from the rest of the week.</p> : (
          <MealEditor e={e} option={option} target={td.left} onLog={(items) => { s.logFoods(items, e.ctx.day, Math.min(e.ctx.pantry.mealsPerDay, td.mealsLogged + 1)); onClose(); }} />
        )}
      </div>
    </Sheet>
  );
}

function RecalcSheet({ e, check, onClose }: { e: Eat; check: WeekCheck; onClose: () => void }) {
  const s = useKirby();
  const [up, setUp] = useState<TopUp | null>(null);
  useEffect(() => { void ensureSolver().then(() => topUp(e.ctx.pantry, e.ctx.day, e.foods, e.ctx.targets, e.weekFoods, e.userPrices)).then(setUp); }, [e]);
  const rows = [...check.perDay].map(([id, g]) => ({ f: e.foods.get(id)!, g })).filter((r) => r.f).sort((a, b) => b.g * b.f.per100g.protein_g - a.g * a.f.per100g.protein_g);
  const bought = () => {
    if (!up) return;
    const left = e.ctx.pantry.stock;
    for (const i of up.items) s.setStock(i.foodId, (left[i.foodId] ?? 0) + i.grams);
    onClose();
  };
  return (
    <Sheet title="The rest of the week" onClose={onClose}>
      <div className="stack-lg">
        <p className="small" style={{ lineHeight: 1.45 }}>What's left in your kitchen can't reach your targets for the {check.daysLeft === 1 ? "rest of today" : `${check.daysLeft} days left`}:</p>
        <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
          {check.short.map((x) => <li key={x.nutrient}>{nutrientName(x)}: about {Math.round((x.have / x.need) * 100)}% of your target a day</li>)}
        </ul>
        <section className="stack" style={{ gap: 6 }} aria-label="Smallest top-up">
          <h3 className="eyebrow muted">Smallest top-up shop</h3>
          {!up ? <p className="small muted">Working it out…</p> : up.items.length === 0 ? <p className="small">More of this week's foods won't close the gap.</p> : (
            <>
              {up.items.map((i) => <span key={i.foodId} className="between small"><span>{shortName(e.foods.get(i.foodId)!.name)}: {i.packages} × {i.label}</span><span className="num">{money(i.cost)}</span></span>)}
              <span className="small"><b>About {money(up.cost)}</b> <span className="muted">on top of this week's list{up.stillShort.length ? `; still short on ${up.stillShort.map(nutrientName).join(", ")}` : ""}.</span></span>
              <button type="button" className="btn btn-primary" onClick={bought}>I bought these</button>
            </>
          )}
        </section>
        {rows.length > 0 && (
          <section className="stack" style={{ gap: 4 }} aria-label="Each day from now">
            <h3 className="eyebrow muted">Or, from what you have: each day from now</h3>
            {rows.map((r) => <span key={r.f.id} className="small">{shortName(r.f.name)}: {amt(r.f, r.g)}</span>)}
            <span className="xsmall muted">The closest your kitchen gets to your targets without shopping.</span>
          </section>
        )}
      </div>
    </Sheet>
  );
}
