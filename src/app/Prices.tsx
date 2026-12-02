import { useMemo, useRef, useState } from "react";
import type { NutrientId } from "../data/schema";
import { PriceDot, Sheet } from "../components/visuals";
import { allowedFoods, priceTable } from "../engine/optimize";
import type { UserPriceSource } from "../engine/types";
import { activePrices, isPriceActive } from "../store/persist";
import { useKirby } from "../store/store";
import { daysSince, isoDay, listLabel, listText, matchesFood, money, parsePrice } from "./format";
import { FoodName } from "../components/FoodName";
import { go, useRoute } from "./router";

const RANK: Array<{ id: NutrientId; label: string; unit: string }> = [
  { id: "protein_g", label: "g protein per $", unit: "g" },
  { id: "fiber_g", label: "g fiber per $", unit: "g" },
  { id: "calcium_mg", label: "mg calcium per $", unit: "mg" },
  { id: "energy_kcal", label: "kcal per $", unit: "kcal" },
];
const STALE_DAYS = 90;
/** Sale prices count for a week unless the user says otherwise. */
const SALE_DAYS = 7;
/** A price this many times the default per edible gram gets a non-blocking "check the price" note. */
const CHECK_FACTOR = 5;

const shortDate = (iso: string) => {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) });
};

/** Badges shown on every saved price: date, Sale (until), expired, stale, unavailable (audit P1). */
export function PriceBadges({ u }: { u: UserPriceSource }) {
  const expired = !isPriceActive(u);
  return (
    <>
      <span className="xsmall muted">{shortDate(u.observedDate)}</span>
      {u.temporary && !expired && <span className="badge badge-ok">Sale{u.validUntil ? ` until ${shortDate(u.validUntil)}` : ""}</span>}
      {expired && <span className="badge badge-warn">Sale ended</span>}
      {!expired && daysSince(u.observedDate) > STALE_DAYS && <span className="badge badge-warn">Over 90 days old</span>}
      {!u.available && <span className="badge badge-warn">Unavailable</span>}
    </>
  );
}

export function Prices() {
  const s = useKirby();
  const data = s.data!;
  const p = s.profile;
  const route = useRoute();
  const [rank, setRank] = useState<NutrientId>("protein_g");
  const [sheet, setSheet] = useState<{ foodId: string; edit?: UserPriceSource } | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const live = useMemo(() => activePrices(s.userPrices), [s.userPrices]);
  const prices = useMemo(() => priceTable(data.foods, live), [data.foods, live]);
  // "Add your price" on a food's page links here as #/prices/<foodId> (audit P1).
  const routeFood = route[0] === "prices" && route[1] && data.foods.some((f) => f.id === route[1]) ? route[1] : null;
  const open = sheet ?? (routeFood ? { foodId: routeFood } : null);
  // Before onboarding there is no profile: the app redirects; render nothing that needs one (audit P0).
  if (!p) return <div className="screen"><a href="#/" className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back</a><p>Set up your week first, then add your prices.</p></div>;

  const name = (id: string) => { const f = data.foods.find((x) => x.id === id); return f ? listText(f) : id; };
  const bp = s.blueprint;
  const total = bp?.totals.cost ?? 0;
  const first = (bp?.items ?? []).filter((i) => i.priceSource === "default").slice(0, 4);
  const firstShare = first.reduce((t, i) => t + i.cost, 0) / (total || 1);
  const allowed = allowedFoods(p, data.foods);
  const ranking = allowed
    .map((f) => ({ f, v: (f.per100g[rank] / 100) / prices.get(f.id)!.perGram }))
    .filter((x) => x.v > 0 && Number.isFinite(x.v))
    .sort((a, b) => b.v - a.v)
    .slice(0, 8);
  const top = ranking[0]?.v ?? 1;
  const plantTop = ranking.slice(0, 3).some((x) => x.f.proteinQuality === "plant");
  const close = () => {
    setSheet(null);
    if (routeFood) go("prices", { replace: true });
  };
  const remove = (u: UserPriceSource, idx: number) => {
    s.setPrices(s.userPrices.filter((x) => x.id !== u.id));
    // Keep focus in the list instead of dropping it on <body> (audit P2).
    setTimeout(() => {
      const btns = listRef.current?.querySelectorAll<HTMLButtonElement>("button[data-remove]");
      (btns?.length ? btns[Math.min(idx, btns.length - 1)] : addRef.current)?.focus();
    }, 0);
  };

  return (
    <div className="screen">
      <a href="#/report" className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back to your week</a>
      <div className="stack" style={{ gap: 4 }}>
        <h1 style={{ fontSize: 26 }}>My prices</h1>
        <p className="small muted">Saved on this device. Unpriced foods use national averages: monthly BLS average prices for staples like eggs, milk, chicken and bread, USDA averages of advertised supermarket prices for yogurt, cottage cheese, chicken thighs and ground turkey, USDA ERS prices in current dollars for most fruit, vegetables and beans, and Kirby estimates for the rest.</p>
      </div>

      {first.length > 0 && (
        <section className="stack" aria-label="Price these first" style={{ gap: 6 }}>
          <div className="between" style={{ alignItems: "baseline" }}><h2 style={{ fontSize: 16 }}>Price these first</h2><span className="xsmall muted">{Math.round(firstShare * 100)}% of your cost</span></div>
          {first.map((i) => {
            const share = i.cost / (total || 1);
            return (
              <div key={i.foodId} className="row" style={{ minHeight: 44 }}>
                <span style={{ width: 140, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={name(i.foodId)}>{name(i.foodId)}</span>
                <span className="row" style={{ flex: 1, gap: 6 }} role="img" aria-label={`${Math.round(share * 100)}% of your cost`}>
                  <span style={{ width: `${Math.max(4, share * 400)}px`, maxWidth: 120, height: 10, borderRadius: 3, background: "var(--text-2)" }} />
                  <span className="xsmall muted num">{Math.round(share * 100)}%</span>
                </span>
                <button type="button" className="btn" style={{ fontSize: 13 }} aria-label={`Add your price for ${name(i.foodId)}`} onClick={() => setSheet({ foodId: i.foodId })}>Add</button>
              </div>
            );
          })}
        </section>
      )}

      <section className="stack" aria-label="Best value" style={{ gap: 4 }}>
        <div className="between">
          <h2 style={{ fontSize: 16 }}>Best value</h2>
          <label className="small muted"><span className="sr-only">Rank by</span>
            <select className="input" style={{ height: 44, fontSize: 13, width: "auto" }} value={rank} onChange={(e) => setRank(e.target.value as NutrientId)}>
              {RANK.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
          </label>
        </div>
        {ranking.map(({ f, v }) => {
          const pr = prices.get(f.id)!;
          const mine = live.find((u) => u.id === pr.sourceId);
          return (
            <div key={f.id} className="stack" style={{ gap: 4, padding: "6px 0" }}>
              <span className="row small" style={{ gap: 6, flexWrap: "wrap" }}>
                <PriceDot mine={pr.source === "user"} />
                <a href={`#/food/${encodeURIComponent(f.id)}`} style={{ fontWeight: 500, fontSize: 14, color: "inherit" }}><FoodName food={f} /></a>
                <span className="muted">{mine?.storeLabel ? `${mine.storeLabel} · ` : ""}{money(pr.packagePrice)}/{f.purchaseUnits.find((u) => u.grams === pr.packageGrams)?.label}</span>
                {mine && <PriceBadges u={mine} />}
              </span>
              <span className="row" style={{ gap: 8, paddingLeft: 14 }} role="img" aria-label={`${Math.round(v)} ${RANK.find((r) => r.id === rank)!.label}`}>
                <span style={{ width: `${Math.max(4, (v / top) * 150)}px`, height: 12, borderRadius: 3, background: "#1E6B45" }} />
                <b className="num" style={{ fontSize: 14 }}>{Math.round(v)}</b>
              </span>
            </div>
          );
        })}
        {rank === "protein_g" && plantTop && <p className="xsmall muted" style={{ lineHeight: 1.45 }}>Plant proteins score lower on protein quality (DIAAS); a mix of beans and grains over the day covers it.</p>}
      </section>

      {s.userPrices.length > 0 && (
        <section aria-label="Your prices">
          <h2 style={{ fontSize: 16, marginBottom: 6 }}>Your prices</h2>
          <div ref={listRef}>
            {s.userPrices.map((u, idx) => {
              const label = `${name(u.foodId)}${u.storeLabel ? ` at ${u.storeLabel}` : ""}`;
              return (
                <div key={u.id} className="list-row" style={{ flexWrap: "wrap", padding: "6px 0" }}>
                  <span className="stack" style={{ flex: 1, gap: 2, minWidth: 0 }}>
                    <span style={{ fontSize: 14 }}>{name(u.foodId)} · {money(u.amount)}/{u.unitLabel}{u.storeLabel ? ` · ${u.storeLabel}` : ""}</span>
                    <span className="row" style={{ gap: 6, flexWrap: "wrap" }}><PriceBadges u={u} /></span>
                  </span>
                  <button type="button" className="btn" style={{ fontSize: 13 }} aria-label={`Edit price for ${label}`} onClick={() => setSheet({ foodId: u.foodId, edit: u })}>Edit</button>
                  <button type="button" className="btn" style={{ fontSize: 13 }} data-remove aria-label={`Remove price for ${label}`} onClick={() => remove(u, idx)}>Remove</button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="stack" style={{ marginTop: "auto", gap: 8 }}>
        <a href="#/prices/sheet" className="btn">Price a whole store at once</a>
        <button ref={addRef} type="button" className="btn btn-primary" onClick={() => setSheet({ foodId: bp?.items[0]?.foodId ?? data.foods[0]!.id })}>Add a price</button>
      </div>
      {open && <PriceSheet key={`${open.foodId}-${open.edit?.id ?? "new"}`} foodId={open.foodId} edit={open.edit} onClose={close} />}
    </div>
  );
}

export function PriceSheet({ foodId, edit, onClose }: { foodId: string; edit?: UserPriceSource; onClose: () => void }) {
  const s = useKirby();
  const foods = s.data!.foods;
  const [id, setId] = useState(foodId);
  const f = foods.find((x) => x.id === id) ?? foods[0]!;
  const [q, setQ] = useState("");
  const [unit, setUnit] = useState(edit?.unitLabel ?? f.purchaseUnits[0]!.label);
  const [amount, setAmount] = useState(edit ? edit.amount.toFixed(2) : "");
  const [store, setStore] = useState(edit?.storeLabel ?? "");
  const [date, setDate] = useState(edit?.observedDate ?? isoDay());
  const [available, setAvailable] = useState(edit?.available ?? true);
  const [sale, setSale] = useState(edit?.temporary ?? false);
  const [until, setUntil] = useState(edit?.validUntil ?? isoDay(SALE_DAYS));
  const [err, setErr] = useState<string | null>(null);
  const matches = foods.filter((x) => matchesFood(`${x.name} ${listLabel(x)}`, q));
  const options = matches.some((x) => x.id === id) ? matches : [f, ...matches];
  const pick = (next: string) => {
    setId(next);
    setUnit(foods.find((x) => x.id === next)!.purchaseUnits[0]!.label);
  };
  const u = f.purchaseUnits.find((x) => x.label === unit) ?? f.purchaseUnits[0]!;
  const val = parsePrice(amount);
  const perGram = val && val > 0 ? val / u.grams / (1 - f.refusePct / 100) : 0;
  const def = priceTable([f]).get(f.id)!;
  const yours = perGram ? f.per100g.protein_g / 100 / perGram : 0;
  const avg = f.per100g.protein_g / 100 / def.perGram;
  const high = perGram > CHECK_FACTOR * def.perGram;
  const save = () => {
    if (val === null) {
      setErr("Enter a price in dollars and cents, like 3.49.");
      return;
    }
    if (val < 0.01 || val > 1000) {
      setErr("Enter a price between $0.01 and $1,000.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setErr("Enter the date you saw this price.");
      return;
    }
    if (sale && !(/^\d{4}-\d{2}-\d{2}$/.test(until) && until >= date)) {
      setErr("The sale's last day can't be before the date you saw it.");
      return;
    }
    const row: UserPriceSource = {
      id: edit?.id ?? `u${Date.now()}`,
      foodId: id,
      storeLabel: store.trim().slice(0, 40),
      amount: Math.round(val * 100) / 100,
      unitLabel: u.label,
      source: "user",
      observedDate: date,
      available,
      ...(sale ? { temporary: true, validUntil: until } : {}),
    };
    s.setPrices(edit ? s.userPrices.map((x) => (x.id === edit.id ? row : x)) : [...s.userPrices, row]);
    onClose();
  };
  return (
    <Sheet title={edit ? "Edit price" : "Add a price"} onClose={onClose}>
      {!edit && <label className="field">Find a food<input className="input" type="search" placeholder="e.g. milk, lentils" value={q} onChange={(e) => {
        const next = e.target.value;
        setQ(next);
        const m = foods.filter((x) => matchesFood(`${x.name} ${listLabel(x)}`, next));
        if (m.length && !m.some((x) => x.id === id)) pick(m[0]!.id);
      }} /></label>}
      <label className="field">Food
        <select className="input" aria-label="Food" value={id} disabled={Boolean(edit)} onChange={(e) => pick(e.target.value)}>
          {options.map((x) => <option key={x.id} value={x.id}>{listText(x)}</option>)}
        </select>
      </label>
      {!edit && q && !matches.length && <span className="small muted" role="status">No foods match “{q}”.</span>}
      <div className="grid2">
        <label className="field">Price<input className="input" inputMode="decimal" placeholder="$0.00" value={amount} onChange={(e) => { setAmount(e.target.value); setErr(null); }} aria-invalid={Boolean(err)} /></label>
        <label className="field">Per
          <select className="input" aria-label="Per" value={u.label} onChange={(e) => setUnit(e.target.value)}>{f.purchaseUnits.map((x) => <option key={x.label} value={x.label}>{x.label}</option>)}</select>
        </label>
      </div>
      {err && <span className="error" role="alert">{err}</span>}
      {!err && high && <span className="small warn-line" role="status">Check the price: that's more than {CHECK_FACTOR}× the national average ({money(def.packagePrice)} per {f.purchaseUnits.find((x) => x.grams === def.packageGrams)?.label ?? "unit"}). You can still save it.</span>}
      <label className="field">Store<input className="input" placeholder="e.g. Discount store" value={store} onChange={(e) => setStore(e.target.value)} maxLength={40} /></label>
      <label className="field">Date seen<input className="input" type="date" value={date} max={isoDay()} onChange={(e) => { setDate(e.target.value); setErr(null); }} /></label>
      <label className="row" style={{ minHeight: 44, fontSize: 15 }}><input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} style={{ width: 20, height: 20 }} />Available now (uncheck if sold out)</label>
      <label className="row" style={{ minHeight: 44, fontSize: 15 }}><input type="checkbox" checked={sale} onChange={(e) => setSale(e.target.checked)} style={{ width: 20, height: 20 }} />Sale price (temporary)</label>
      {sale && <label className="field">Sale ends (last day)<input className="input" type="date" value={until} min={date} onChange={(e) => { setUntil(e.target.value); setErr(null); }} /></label>}
      {yours > 0 && f.per100g.protein_g > 1 && (
        <div className="stack" role="img" aria-label={`${Math.round(yours)} grams of protein per dollar, versus ${Math.round(avg)} at Kirby's US average estimate`} style={{ gap: 6 }}>
          <span className="row small"><span className="muted" style={{ width: 56 }}>Yours</span><span style={{ width: Math.min(180, (yours / Math.max(yours, avg)) * 160), height: 10, borderRadius: 3, background: "#1E6B45" }} /><b>{Math.round(yours)} g/$</b></span>
          <span className="row small"><span className="muted" style={{ width: 56 }}>Avg</span><span style={{ width: Math.min(180, (avg / Math.max(yours, avg)) * 160), height: 10, borderRadius: 3, background: "#B9BFB5" }} /><span className="muted">{Math.round(avg)} g/$</span></span>
        </div>
      )}
      <button type="button" className="btn btn-primary" onClick={save}>{edit ? "Save changes and update my week" : "Save and update my week"}</button>
    </Sheet>
  );
}
