import { useMemo, useState } from "react";
import type { Food } from "../data/schema";
import { allowedFoods } from "../engine/optimize";
import { useKirby } from "../store/store";
import { defaultPriceLabel, isoDay, listLabel, listText, matchesFood, money } from "./format";
import { FoodName } from "../components/FoodName";
import { go } from "./router";
import { applySheet, entriesFor, groupFoods, knownStores, type SheetEntry } from "./storeSheet";

/**
 * Store sheet (#/prices/sheet): name a store once, then type its prices down one list. Foods in the current week come
 * first, then foods whose default is only a Kirby estimate, then the rest. Saved on this device like any other price.
 */
export function StoreSheet() {
  const s = useKirby();
  const data = s.data!;
  const p = s.profile;
  const stores = useMemo(() => knownStores(s.userPrices), [s.userPrices]);
  const allowed = useMemo(() => (p ? allowedFoods(p, data.foods) : []), [p, data.foods]);
  const groups = useMemo(() => groupFoods(allowed, (s.blueprint?.items ?? []).map((i) => i.foodId)), [allowed, s.blueprint]);
  const [store, setStore] = useState(stores[0] ?? "");
  const [entries, setEntries] = useState<Record<string, SheetEntry>>(() => entriesFor(allowed, s.userPrices, stores[0] ?? ""));
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [storeErr, setStoreErr] = useState(false);
  if (!p) return <div className="screen"><a href="#/" className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back</a><p>Set up your week first, then add your prices.</p></div>;

  // Changing the store shows what is saved there, but keeps anything typed in this visit.
  const changeStore = (next: string) => {
    setStore(next);
    setStoreErr(false);
    const fresh = entriesFor(allowed, s.userPrices, next);
    setEntries((cur) => Object.fromEntries(Object.entries(fresh).map(([id, e]) => [id, touched.has(id) ? cur[id]! : e])));
  };
  const edit = (id: string, patch: Partial<SheetEntry>) => {
    setEntries((cur) => ({ ...cur, [id]: { ...cur[id]!, ...patch } }));
    setTouched((t) => new Set(t).add(id));
    setErrors((e) => {
      if (!e[id]) return e;
      const rest = { ...e };
      delete rest[id];
      return rest;
    });
  };
  const filled = Object.values(entries).filter((e) => e.text.trim()).length;
  const save = () => {
    if (!store.trim()) {
      setStoreErr(true);
      document.getElementById("sheet-store")?.focus();
      return;
    }
    const res = applySheet(s.userPrices, store, entries, isoDay());
    if (Object.keys(res.errors).length) {
      setErrors(res.errors);
      setQ(""); // show every row, so the first problem is reachable
      setTimeout(() => document.getElementById(`sheet-price-${Object.keys(res.errors)[0]}`)?.focus(), 0);
      return;
    }
    if (res.added + res.updated + res.removed > 0) s.setPrices(res.prices);
    go("prices");
  };

  const row = (f: Food) => {
    const e = entries[f.id];
    if (!e || !matchesFood(`${f.name} ${listLabel(f)}`, q)) return null;
    const def = f.defaultPrice;
    const err = errors[f.id];
    return (
      <div key={f.id} className="stack" style={{ gap: 2, padding: "6px 0", borderBottom: "1px solid var(--line, #E3E6DF)" }}>
        <div className="row" style={{ gap: 8, alignItems: "center" }}>
          <span className="stack" style={{ flex: 1, gap: 0, minWidth: 0 }}>
            <span style={{ fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={f.name}><FoodName food={f} /></span>
            <span className="xsmall muted" title={defaultPriceLabel(def)}>{def.source === "estimate" ? "Kirby estimate" : "US average"} {money(def.amount)}/{def.unitLabel}</span>
          </span>
          <input
            id={`sheet-price-${f.id}`}
            className="input"
            style={{ width: 84, height: 44, textAlign: "right" }}
            inputMode="decimal"
            placeholder="$"
            aria-label={`Price for ${listText(f)}`}
            aria-invalid={Boolean(err)}
            value={e.text}
            onChange={(ev) => edit(f.id, { text: ev.target.value })}
          />
          {f.purchaseUnits.length > 1 ? (
            <select className="input" style={{ width: 128, height: 44, fontSize: 13 }} aria-label={`Unit for ${listText(f)}`} value={e.unitLabel} onChange={(ev) => edit(f.id, { unitLabel: ev.target.value })}>
              {f.purchaseUnits.map((u) => <option key={u.label} value={u.label}>per {u.label}</option>)}
            </select>
          ) : (
            <span className="xsmall muted" style={{ width: 128 }}>per {e.unitLabel}</span>
          )}
        </div>
        {err && <span className="error" role="alert">{err}</span>}
      </div>
    );
  };
  const section = (title: string, hint: string, foods: Food[]) => {
    const rows = foods.map(row).filter(Boolean);
    if (!rows.length) return null;
    return (
      <section className="stack" aria-label={title} style={{ gap: 2 }}>
        <h2 style={{ fontSize: 16 }}>{title}</h2>
        <p className="xsmall muted">{hint}</p>
        {rows}
      </section>
    );
  };
  const sections = [
    section("In your week", "These set most of your cost, so price them first.", groups.plan),
    section("No published price yet", "Kirby only has its own estimate for these, so your price helps most.", groups.estimated),
    section("Everything else", "Priced from national averages. Add yours where your store differs.", groups.rest),
  ];

  return (
    <div className="screen">
      <a href="#/prices" className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back to my prices</a>
      <div className="stack" style={{ gap: 4 }}>
        <h1 style={{ fontSize: 26 }}>Price a store</h1>
        <p className="small muted">Name the store, then type the prices you see. Skip anything you don't buy there. Saved on this device only.</p>
      </div>
      <label className="field">Store
        <input id="sheet-store" className="input" list="sheet-stores" placeholder="e.g. Aldi, Kroger on Main St" maxLength={40} value={store} aria-invalid={storeErr} onChange={(e) => changeStore(e.target.value)} />
        <datalist id="sheet-stores">{stores.map((x) => <option key={x} value={x} />)}</datalist>
      </label>
      {storeErr && <span className="error" role="alert">Name the store these prices are from.</span>}
      <label className="field">Find a food<input className="input" type="search" placeholder="e.g. milk, lentils" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {sections}
      {q && sections.every((x) => !x) && <span className="small muted" role="status">No foods match “{q}”.</span>}
      <div style={{ position: "sticky", bottom: 0, background: "var(--surface, #fff)", padding: "10px 0", marginTop: "auto" }}>
        <button type="button" className="btn btn-primary" onClick={save}>{filled ? `Save ${filled} price${filled === 1 ? "" : "s"} and update my week` : "Save and update my week"}</button>
      </div>
    </div>
  );
}
