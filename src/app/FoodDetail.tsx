import { useMemo, useState } from "react";
import { Pack } from "../components/Pack";
import { packFor, packLabel } from "./pack";
import { PriceSheet } from "./Prices";
import { ScanIcon } from "./Shell";
import { EvidencePips, Icon, PriceDot } from "../components/visuals";
import { whyIncluded } from "../engine/explain";
import { formatAmount, NUTRIENT_LABEL } from "../engine/labels";
import { NUTRIENTS } from "../data/schema";
import { priceTable } from "../engine/optimize";
import { substitutesMap } from "../engine/matrix";
import { activePrices } from "../store/persist";
import { useKirby } from "../store/store";
import { defaultPriceLabel, exclusionReason, money, shortName, swapBasis, swapDelta, unitPrices } from "./format";
import { backHref, goBack } from "./router";

export function FoodDetail({ foodId }: { foodId: string }) {
  const s = useKirby();
  const data = s.data!;
  const f = data.foods.find((x) => x.id === foodId);
  const bp = s.blueprint;
  const p = s.profile;
  const item = bp?.items.find((i) => i.foodId === foodId);
  const [pricing, setPricing] = useState(false);
  const live = useMemo(() => activePrices(s.userPrices), [s.userPrices]);
  const prices = useMemo(() => priceTable(data.foods, live), [data.foods, live]);
  if (!f || !p) return <div className="screen"><a href={backHref()} className="btn btn-ghost">Back</a><p>Food not found.</p></div>;

  const reasons = bp ? whyIncluded(foodId, bp, data.foods) : [];
  const locked = p.likedFoods.some((l) => l.foodId === foodId && l.locked);
  const pr = prices.get(foodId)!;
  const excluded = exclusionReason(p, f);
  // Lock can't override an allergy or eating pattern (audit P1).
  const lockBlocked = excluded?.kind === "allergen" || excluded?.kind === "pattern" || excluded?.kind === "safety";
  const banned = excluded?.kind === "banned";
  const mine = live.filter((u) => u.foodId === foodId && u.available);
  const used = mine.find((u) => u.id === pr.sourceId);
  const unitOf = (grams: number) => f.purchaseUnits.find((u) => u.grams === grams)?.label ?? pr.label ?? "unit";
  const priceLine = used
    ? `${mine.length > 1 ? `Cheapest of your ${mine.length} prices` : "Your price"}${used.storeLabel ? `: ${used.storeLabel},` : ":"} ${money(pr.packagePrice)} per ${unitOf(pr.packageGrams)}`
    : f.custom
      ? `${money(pr.packagePrice)} per ${unitOf(pr.packageGrams)} · ${f.custom.priceBorrowed ? `estimated from ${shortName(data.foods.find((x) => x.id === f.custom!.likeId)?.name ?? "a similar food").toLowerCase()}'s US average. Add your price to make it exact` : `your price${f.defaultPrice.source !== "your price" ? ` at ${f.defaultPrice.source}` : ""}`}`
      : `${money(pr.packagePrice)} per ${unitOf(pr.packageGrams)} · ${defaultPriceLabel(f.defaultPrice)}`;
  const basis = swapBasis(f);
  const subsIds = data.matrix ? substitutesMap(data.matrix).get(foodId) ?? [] : data.foods.filter((g) => g.group === f.group && g.id !== f.id).slice(0, 3).map((g) => g.id);
  const subs = subsIds.map((id) => data.foods.find((g) => g.id === id)).filter((g): g is NonNullable<typeof g> => Boolean(g) && g!.tags.patternOk.includes(p.eatingPattern) && !g!.tags.allergens.some((a) => p.allergens.includes(a)));
  const grams = item?.gramsPeriod ?? f.caps.minServingG * 7;
  const notes: Array<{ text: string; source: string; grade?: "strong" | "moderate" }> = [];
  if (f.tags.fishMercury === "best") notes.push({ text: "Low mercury · 2–3 servings a week", source: "FDA/EPA Advice about Eating Fish · “Best choice”", grade: "strong" });
  if (f.tags.fishMercury === "good") notes.push({ text: "Kept to 1 serving a week (mercury)", source: "FDA/EPA Advice about Eating Fish · “Good choice”", grade: "strong" });
  if (f.tags.liver) notes.push({ text: "Kept to small portions (vitamin A)", source: "NIH ODS Vitamin A", grade: "strong" });
  if (f.tags.fortified?.length) notes.push({ text: `Choose a fortified version (${f.tags.fortified.map((n) => NUTRIENT_LABEL[n]).join(", ")})`, source: "How it works: the generic name includes the label attribute that matters" });
  if (f.tags.crossContactCommon?.some((a) => p.allergens.includes(a))) notes.push({ text: "Often processed with your allergens: check the label", source: "FDA FALCPA labeling", grade: "strong" });

  const unban = () => s.updateProfile({ bannedFoodIds: p.bannedFoodIds.filter((b) => b !== foodId) });
  const setLocked = (v: boolean) => s.updateProfile({ likedFoods: [...p.likedFoods.filter((l) => l.foodId !== foodId), ...(v ? [{ foodId, locked: true }] : [])] });
  const ban = () => {
    s.updateProfile({ bannedFoodIds: [...new Set([...p.bannedFoodIds, foodId])], likedFoods: p.likedFoods.filter((l) => l.foodId !== foodId) });
    goBack();
  };
  const use = (subId: string) => {
    s.updateProfile({ bannedFoodIds: [...new Set([...p.bannedFoodIds, foodId])], likedFoods: [...p.likedFoods.filter((l) => l.foodId !== foodId && l.foodId !== subId), { foodId: subId, locked: true }] });
    goBack();
  };
  const pack = item ? packFor(f, item, pr) : null;
  const own = f.custom;
  const likeFood = own?.likeId ? data.foods.find((x) => x.id === own.likeId) : undefined;
  const unknown = own ? NUTRIENTS.filter((n) => !own.known.includes(n)) : [];
  const per = own?.servingG ?? 100;
  const inPackage = own?.servingG ? pr.packageGrams / own.servingG : null;
  const servingLine = own?.servingG && inPackage
    ? `${money(pr.perGram * own.servingG)} per serving · about ${Math.round(inPackage * 10) / 10} servings in a ${unitOf(pr.packageGrams)} package${own.servings && Math.abs(own.servings - inPackage) > 0.6 ? ` (the label says ${own.servings})` : ""}`
    : null;
  const remove = () => {
    s.removeFood(foodId);
    s.setToast({ text: `Removed: ${shortName(f.name)}` });
    goBack();
  };

  return (
    <div className="screen">
      <a href={backHref()} className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back</a>
      <div className="stack">
        <div className="row"><Icon name={f.group} size={28} /><h1 style={{ fontSize: 26 }}>{f.name}</h1></div>
        {item ? <p style={{ fontSize: 15 }}><b>{item.displayQty}</b> {bp!.period === "weekly" ? "a week" : `per ${bp!.period === "biweekly" ? "2 weeks" : "month"}`} · {money(item.cost)} · about {Math.round(item.gramsPerDay)} g a day</p> : <p className="muted">Not in your week right now.</p>}
        {excluded && (
          <p className="panel small" role="note" style={{ background: "var(--warn-soft)", color: "var(--short-ink)", lineHeight: 1.45 }}>
            <b>Kirby can't use this food: {excluded.text.toLowerCase()}.</b>{" "}
            {excluded.kind === "banned" ? "Unban it to let your week include it again." : excluded.kind === "excluded" ? <>Allow it again in <a href="#/settings">Settings</a>.</> : excluded.kind === "group" ? "Change this in your food preferences." : "Locking can't override this."}
          </p>
        )}
        {item && pack && (
          <div className="row panel" style={{ gap: 14, background: "var(--surface)" }}>
            <Pack info={pack} large />
            <span className="stack" style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <span className="xsmall muted">Buy</span>
              <span style={{ fontSize: 16, fontWeight: 600 }}>{item.packs?.length ? `${item.packs.map((k) => `${k.count} × ${k.label}`).join(" + ")}${bp!.tripsPerWeek === 2 ? " per trip" : ""}` : item.buyQty ?? packLabel(pack)}</span>
            </span>
          </div>
        )}
        <p className="small num" style={{ color: "var(--text-2)" }}>{unitPrices(f, pr.perGram)}</p>
        {servingLine && <p className="small num" style={{ color: "var(--text-2)" }}>{servingLine}</p>}
        {storageLine(f) && <p className="small muted">{storageLine(f)}</p>}
        <p className="row small muted" style={{ gap: 6, flexWrap: "wrap" }}><PriceDot mine={pr.source === "user"} /><span>{priceLine}</span></p>
        <div className="grid2">
          <button type="button" className="btn" onClick={() => setPricing(true)}>Add your price</button>
          <a href={`#/scan/${encodeURIComponent(foodId)}`} className="btn" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8 }}><ScanIcon size={18} />Scan the package</a>
        </div>
      </div>

      {own && (
        <section className="stack" aria-label="Its nutrition label" style={{ gap: 8 }}>
          <h2 style={{ fontSize: 16 }}>From its nutrition label</h2>
          <p className="small muted" style={{ lineHeight: 1.45 }}>{[own.brand, own.code ? `barcode ${own.code}` : "", own.source === "photo" ? "label read from your photo" : own.source === "typed" ? "label typed in" : "label from Open Food Facts"].filter(Boolean).join(" · ")}. {likeFood ? `Food group, serving size and shelf life are borrowed from ${likeFood.name.toLowerCase()}.` : "It doesn't count toward a food group."}</p>
          <div className="card-b" style={{ gap: 0, padding: "10px 14px" }}>
            <span className="xsmall muted" style={{ paddingBottom: 6 }}>Per {own.servingG ? own.servingText ?? `${own.servingG} g` : "100 g"}</span>
            {own.known.map((n) => (
              <div key={n} className="between small" style={{ padding: "6px 0", borderTop: "1px solid var(--line-2)" }}>
                <span>{NUTRIENT_LABEL[n]}</span>
                <span className="num">{formatAmount(n, (f.per100g[n] * per) / 100)}</span>
              </div>
            ))}
          </div>
          {unknown.length > 0 && (
            <p className="panel small" role="note" style={{ background: "var(--warn-soft)", color: "var(--short-ink)", lineHeight: 1.45 }}>
              <b>{unknown.length} nutrients aren't on the label, so Kirby counts them as zero for this food:</b> {unknown.map((n) => NUTRIENT_LABEL[n].toLowerCase()).join(", ")}. Your week may get more of these than it shows{unknown.some((n) => n === "sodium_mg" || n === "satfat_g" || n === "added_sugar_g") ? ", including ones Kirby limits" : ""}.
            </p>
          )}
          <button type="button" className="btn" style={{ alignSelf: "flex-start", color: "var(--short-ink)" }} onClick={remove}>Remove this food</button>
        </section>
      )}

      {reasons.length > 0 && (
        <section className="stack" aria-label="Why it's here">
          <h2 style={{ fontSize: 16 }}>Why it's here</h2>
          {reasons.map((r) => (
            <div key={r.nutrient} className="stack" style={{ gap: 5 }} role="img" aria-label={`${Math.round(r.share * 100)}% of your ${NUTRIENT_LABEL[r.nutrient]}`}>
              <span className="between small"><span>{NUTRIENT_LABEL[r.nutrient]}</span><span className="num" style={{ color: "var(--text-2)" }}>{Math.round(r.share * 100)}%</span></span>
              <span className="bar" style={{ display: "block" }}><span className="fill" style={{ width: `${Math.round(r.share * 100)}%`, background: "#1E6B45" }} /></span>
            </div>
          ))}
          <span className="xsmall muted">Share of each nutrient in your week that comes from {shortName(f.name).toLowerCase()}.</span>
        </section>
      )}

      {notes.map((n) => (
        <details key={n.text} style={{ borderTop: "1px solid var(--line-2)", borderBottom: "1px solid var(--line-2)" }}>
          <summary className="row" style={{ minHeight: 52, cursor: "pointer", fontSize: 14 }}>{n.text}</summary>
          <span className="row xsmall muted" style={{ paddingBottom: 12, gap: 6 }}>{n.source} <EvidencePips grade={n.grade} /></span>
        </details>
      ))}

      <div className="grid2" role="group" aria-label="Actions">
        <button type="button" className="btn" aria-pressed={locked} disabled={lockBlocked || banned} title={lockBlocked ? excluded!.text : undefined} style={locked ? { borderColor: "var(--accent)", borderWidth: 2, background: "var(--accent-soft)", color: "var(--accent)" } : undefined} onClick={() => setLocked(!locked)}>{locked ? "Locked" : "Lock"}</button>
        {banned ? <button type="button" className="btn" onClick={unban}>Unban</button> : <button type="button" className="btn" onClick={ban}>Ban</button>}
      </div>

      {subs.length > 0 && (
        <section aria-label="Swap for">
          <h2 style={{ fontSize: 16, marginBottom: 6 }}>Swap for</h2>
          {subs.map((g) => {
            const delta = swapDelta(f, pr.perGram, g, prices.get(g.id)!.perGram, grams);
            return (
              <div key={g.id} className="list-row" style={{ minHeight: 56 }}>
                <a href={`#/food/${encodeURIComponent(g.id)}`} style={{ flex: 1, fontSize: 15, color: "inherit" }}>{g.name}</a>
                <span className="num small" style={{ color: "var(--text-2)" }}>{delta === null ? `no ${basis.label}` : `${delta >= 0 ? "+" : "−"}${money(Math.abs(delta))}`}</span>
                <button type="button" className="btn" style={{ fontSize: 13 }} aria-label={`Use ${g.name} instead`} onClick={() => use(g.id)}>Use</button>
              </div>
            );
          })}
          <span className="xsmall muted">Cost change for the same {basis.label} as {item ? "your week's" : "a week of"} {shortName(f.name).toLowerCase()}. Kirby re-balances the week after a swap.</span>
        </section>
      )}
      {pricing && <PriceSheet foodId={foodId} onClose={() => setPricing(false)} />}
    </div>
  );
}

function storageLine(f: import("../data/schema").Food): string | null {
  const p = f.perishability;
  const where = p.storage ?? (p.shelfDays < 30 ? "fridge" : "pantry");
  const keeps = p.shelfDays >= 365 ? `${Math.round(p.shelfDays / 365)}+ year${p.shelfDays >= 730 ? "s" : ""}` : p.shelfDays >= 60 ? `${Math.round(p.shelfDays / 30)} months` : `${p.shelfDays} day${p.shelfDays === 1 ? "" : "s"}`;
  const freeze = where !== "freezer" && p.freezable ? " · freezes well" : "";
  const fromFoodKeeper = f.provenance.some((x) => x.sourceId === "fsis.foodkeeper");
  return `Keeps about ${keeps} in the ${where}${freeze} (${fromFoodKeeper ? "USDA FoodKeeper, shortest time" : "Kirby estimate"}).`;
}
