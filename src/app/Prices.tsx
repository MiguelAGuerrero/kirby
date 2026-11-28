import { useMemo, useState } from "react";
import type { NutrientId } from "../data/schema";
import { PriceDot, Sheet } from "../components/visuals";
import { allowedFoods, priceTable } from "../engine/optimize";
import type { UserPriceSource } from "../engine/types";
import { useKirby } from "../store/store";
import { money } from "./format";

const RANK: Array<{ id: NutrientId; label: string; unit: string }> = [
  { id: "protein_g", label: "g protein per $", unit: "g" },
  { id: "fiber_g", label: "g fiber per $", unit: "g" },
  { id: "calcium_mg", label: "mg calcium per $", unit: "mg" },
  { id: "energy_kcal", label: "kcal per $", unit: "kcal" },
];
const STALE_DAYS = 90;

export function Prices() {
  const s = useKirby();
  const data = s.data!;
  const p = s.profile!;
  const [rank, setRank] = useState<NutrientId>("protein_g");
  const [editing, setEditing] = useState<string | null>(null);
  const prices = useMemo(() => priceTable(data.foods, s.userPrices), [data.foods, s.userPrices]);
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
  const today = Date.now();
  const stale = (u: UserPriceSource) => today - new Date(u.observedDate).getTime() > STALE_DAYS * 86400e3;
  const plantTop = ranking.slice(0, 3).some((x) => x.f.proteinQuality === "plant");

  return (
    <div className="screen">
      <a href="#/report" className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back to your week</a>
      <div className="stack" style={{ gap: 4 }}>
        <h1 style={{ fontSize: 26 }}>My prices</h1>
        <p className="small muted">Saved on this device. Unpriced foods use national average estimates.</p>
      </div>

      {first.length > 0 && (
        <section className="stack" aria-label="Price these first" style={{ gap: 6 }}>
          <div className="between" style={{ alignItems: "baseline" }}><h2 style={{ fontSize: 16 }}>Price these first</h2><span className="xsmall muted">{Math.round(firstShare * 100)}% of your cost</span></div>
          {first.map((i) => {
            const share = i.cost / (total || 1);
            return (
              <div key={i.foodId} className="row" style={{ minHeight: 44 }}>
                <span style={{ width: 140, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={data.foods.find((f) => f.id === i.foodId)!.name}>{data.foods.find((f) => f.id === i.foodId)!.name}</span>
                <span className="row" style={{ flex: 1, gap: 6 }} role="img" aria-label={`${Math.round(share * 100)}% of your cost`}>
                  <span style={{ width: `${Math.max(4, share * 400)}px`, maxWidth: 120, height: 10, borderRadius: 3, background: "var(--text-2)" }} />
                  <span className="xsmall muted num">{Math.round(share * 100)}%</span>
                </span>
                <button type="button" className="btn" style={{ fontSize: 13 }} onClick={() => setEditing(i.foodId)}>Add</button>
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
          const mine = s.userPrices.find((u) => u.id === pr.sourceId);
          return (
            <div key={f.id} className="stack" style={{ gap: 4, padding: "6px 0" }}>
              <span className="row small" style={{ gap: 6, flexWrap: "wrap" }}>
                <PriceDot mine={pr.source === "user"} />
                <span style={{ fontWeight: 500, fontSize: 14 }}>{f.name}</span>
                <span className="muted">{mine ? `${mine.storeLabel} · ` : ""}{money(pr.packagePrice)}/{f.purchaseUnits.find((u) => u.grams === pr.packageGrams)?.label}</span>
                {mine?.temporary && <span className="badge badge-ok">Sale</span>}
                {mine && stale(mine) && <span className="badge badge-warn">Over 90 days old</span>}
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
          {s.userPrices.map((u) => (
            <div key={u.id} className="list-row">
              <span style={{ flex: 1, fontSize: 14 }}>{data.foods.find((f) => f.id === u.foodId)?.name ?? u.foodId} · {u.storeLabel || "store"} · {money(u.amount)}/{u.unitLabel}{!u.available ? " · unavailable" : ""}</span>
              <button type="button" className="btn" style={{ fontSize: 13 }} onClick={() => s.setPrices(s.userPrices.filter((x) => x.id !== u.id))}>Remove</button>
            </div>
          ))}
        </section>
      )}

      <div style={{ marginTop: "auto" }}>
        <button type="button" className="btn btn-primary" onClick={() => setEditing(bp?.items[0]?.foodId ?? data.foods[0]!.id)}>Add a price</button>
      </div>
      {editing && <AddPrice foodId={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function AddPrice({ foodId, onClose }: { foodId: string; onClose: () => void }) {
  const s = useKirby();
  const foods = s.data!.foods;
  const [id, setId] = useState(foodId);
  const f = foods.find((x) => x.id === id)!;
  const [unit, setUnit] = useState(f.purchaseUnits[0]!.label);
  const [amount, setAmount] = useState("");
  const [store, setStore] = useState("");
  const [sale, setSale] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const u = f.purchaseUnits.find((x) => x.label === unit) ?? f.purchaseUnits[0]!;
  const val = Number(amount.replace(/[$,]/g, ""));
  const perGram = val > 0 ? val / u.grams / (1 - f.refusePct / 100) : 0;
  const def = priceTable([f])!.get(f.id)!;
  const yours = perGram ? f.per100g.protein_g / 100 / perGram : 0;
  const avg = f.per100g.protein_g / 100 / def.perGram;
  const save = () => {
    if (!(val > 0) || val > 1000) {
      setErr("Enter a price between $0.01 and $1,000.");
      return;
    }
    s.setPrices([...s.userPrices, { id: `u${Date.now()}`, foodId: id, storeLabel: store.trim().slice(0, 40), amount: Math.round(val * 100) / 100, unitLabel: u.label, source: "user", observedDate: new Date().toISOString().slice(0, 10), available: true, ...(sale ? { temporary: true } : {}) }]);
    onClose();
  };
  return (
    <Sheet title="Add a price" onClose={onClose}>
      <label className="field">Food
        <select className="input" value={id} onChange={(e) => { setId(e.target.value); setUnit(foods.find((x) => x.id === e.target.value)!.purchaseUnits[0]!.label); }}>
          {foods.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      </label>
      <div className="grid2">
        <label className="field">Price<input className="input" inputMode="decimal" placeholder="$0.00" value={amount} onChange={(e) => { setAmount(e.target.value); setErr(null); }} aria-invalid={Boolean(err)} /></label>
        <label className="field">Per
          <select className="input" value={unit} onChange={(e) => setUnit(e.target.value)}>{f.purchaseUnits.map((x) => <option key={x.label} value={x.label}>{x.label}</option>)}</select>
        </label>
      </div>
      {err && <span className="error" role="alert">{err}</span>}
      <label className="field">Store<input className="input" placeholder="e.g. Discount store" value={store} onChange={(e) => setStore(e.target.value)} maxLength={40} /></label>
      <label className="row" style={{ minHeight: 44, fontSize: 15 }}><input type="checkbox" checked={sale} onChange={(e) => setSale(e.target.checked)} style={{ width: 20, height: 20 }} />Sale price (temporary)</label>
      {yours > 0 && f.per100g.protein_g > 1 && (
        <div className="stack" role="img" aria-label={`${Math.round(yours)} grams of protein per dollar, versus ${Math.round(avg)} at the national average`} style={{ gap: 6 }}>
          <span className="row small"><span className="muted" style={{ width: 56 }}>Yours</span><span style={{ width: Math.min(180, (yours / Math.max(yours, avg)) * 160), height: 10, borderRadius: 3, background: "#1E6B45" }} /><b>{Math.round(yours)} g/$</b></span>
          <span className="row small"><span className="muted" style={{ width: 56 }}>Avg</span><span style={{ width: Math.min(180, (avg / Math.max(yours, avg)) * 160), height: 10, borderRadius: 3, background: "#B9BFB5" }} /><span className="muted">{Math.round(avg)} g/$</span></span>
        </div>
      )}
      <button type="button" className="btn btn-primary" onClick={save}>Save and update my week</button>
    </Sheet>
  );
}
