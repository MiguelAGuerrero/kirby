import { useMemo, useState } from "react";
import { Icon, PriceDot } from "../components/visuals";
import { Pack } from "../components/Pack";
import { FORM_LABEL } from "../engine/forms";
import { priceTable } from "../engine/optimize";
import { activePrices } from "../store/persist";
import { useKirby } from "../store/store";
import { money, shortName } from "./format";
import { displayGroup, GROUP_LABEL, GROUP_ORDER } from "./groups";
import { packFor, type PackInfo } from "./pack";
import { ScanIcon, ScanLink, TabHeader } from "./Shell";
import { go } from "./router";
import { PantryKitSection } from "./Dishes";
import { kitFor, kitShareText } from "./dishes";

/** The List tab: what to put in the cart, checked off as you go, then "Done shopping". */
export function ShoppingList() {
  const s = useKirby();
  const { blueprint, profile, data, trip } = s;
  const [shared, setShared] = useState<string | null>(null);
  const foods = useMemo(() => new Map(data!.foods.map((f) => [f.id, f])), [data]);
  const prices = useMemo(() => priceTable(data!.foods, activePrices(s.userPrices)), [data, s.userPrices]);
  if (!blueprint || !profile) return null;
  const bp = blueprint;

  const twoTrips = bp.tripsPerWeek === 2;
  const qtyFor = (i: (typeof bp.items)[number]) => (twoTrips && i.trips ? `${i.trips[0]!.displayQty} each trip` : i.displayQty);
  // What goes in the cart leads; the week's use follows when it differs (audit round 3, X3).
  const buyFor = (i: (typeof bp.items)[number]) => i.buyQty ?? qtyFor(i);
  const groups = GROUP_ORDER.map((g) => ({ g, items: bp.items.filter((i) => displayGroup(foods.get(i.foodId)!) === g) })).filter((x) => x.items.length);
  const midweek = twoTrips ? bp.items.filter((i) => i.trips) : [];
  // A package scanned on this trip replaces the planned one on its row: the real size, how many, and the typed price.
  const scanOf = (foodId: string) => (trip.checked.includes(foodId) ? trip.scans.find((x) => x.foodId === foodId && (!trip.shoppedAt || x.date >= trip.shoppedAt)) : undefined);
  const lineCost = (i: (typeof bp.items)[number]) => {
    const sc = scanOf(i.foodId);
    return sc?.price ? sc.price * sc.count : i.cost;
  };
  const inCart = bp.items.filter((i) => trip.checked.includes(i.foodId));
  const leftCost = bp.items.filter((i) => !trip.checked.includes(i.foodId)).reduce((a, i) => a + lineCost(i), 0);
  const allIn = inCart.length === bp.items.length;

  const eatFirst = bp.items.filter((i) => i.useWithinDays !== undefined).sort((a, b) => a.useWithinDays! - b.useWithinDays!);
  const shareText = groups.map(({ g, items }) => `${GROUP_LABEL[g].toUpperCase()}\n${items.map((i) => `- ${foods.get(i.foodId)!.name}: ${buyFor(i)}`).join("\n")}`).join("\n\n")
    + (midweek.length ? `\n\nMID-WEEK TOP-UP\n${midweek.map((i) => `- ${foods.get(i.foodId)!.name}: ${i.trips![1]!.displayQty}`).join("\n")}` : "")
    + (eatFirst.length ? `\n\nEAT FIRST: ${eatFirst.map((i) => `${shortName(foods.get(i.foodId)!.name)} (${i.useWithinDays} days)`).join(", ")}` : "")
    + (profile.allergens.length ? "\n\nCheck labels for 'may contain' warnings." : "")
    + kitBlock(data!.dishes, profile);
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Kirby shopping list", text: shareText });
      else {
        await navigator.clipboard.writeText(shareText);
        setShared("Copied to clipboard");
      }
    } catch {
      setShared(shareText);
    }
  };

  if (trip.done)
    return (
      <>
        <TabHeader title="Shopping list"><ScanLink /></TabHeader>
        <div className="panel-scroll">
          <div className="empty">
            <span className="empty-icon"><Icon name="check" size={32} color="#1E6B45" /></span>
            <h2>Shopping's done</h2>
            <p>Your kitchen is counting freshness from {trip.shoppedAt ? new Date(`${trip.shoppedAt}T00:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }) : "today"}. Start a new list when you plan the next trip.</p>
            <a href="#/kitchen" className="btn btn-primary" style={{ height: 48, padding: "0 20px" }}>Open Kitchen</a>
            <button type="button" className="btn" style={{ height: 48 }} onClick={s.newList}>Start a new list</button>
          </div>
        </div>
      </>
    );

  return (
    <>
      <TabHeader title="Shopping list">
        <ScanLink />
        <button type="button" className="icon-btn" aria-label="Share shopping list" style={{ color: "var(--ink)" }} onClick={share}><Icon name="share" color="#14181F" /></button>
      </TabHeader>
      <div className="pinned" role="status" aria-label="Cart progress">
        <div className="between small" style={{ alignItems: "baseline" }}>
          <span style={{ fontWeight: 600 }}>{inCart.length} of {bp.items.length} in cart</span>
          <span className="num" style={{ color: "var(--text-2)" }}>{allIn ? "All done" : `${money(leftCost)} to go`}</span>
        </div>
        <div className="bar" aria-hidden="true"><span className="fill" style={{ width: `${Math.round((100 * inCart.length) / Math.max(1, bp.items.length))}%`, background: "var(--accent)" }} /></div>
      </div>
      <div className="panel-scroll">
        <div className="list-body" role="region" aria-label="Groceries">
          {shared && <p className="small muted" role="status" style={{ whiteSpace: "pre-wrap" }}>{shared}</p>}
          {profile.allergens.length > 0 && <p className="small" style={{ color: "var(--text-2)" }}>Check labels for “may contain” warnings.</p>}
          {twoTrips && midweek.length > 0 && <p className="small" style={{ color: "var(--text-2)" }}>Two trips: fresh items marked “each trip” are bought half now and half mid-week. Everything else is bought on the first trip.</p>}
          {trip.pendingPrices.length > 0 && <p className="small" style={{ color: "var(--text-2)" }}>{trip.pendingPrices.length} price{trip.pendingPrices.length === 1 ? "" : "s"} from this trip will update your week when you tap Done shopping.</p>}
          {groups.map(({ g, items }) => (
            <section key={g} aria-label={GROUP_LABEL[g]}>
              <div className="row" style={{ paddingBottom: 4 }}>
                <span style={{ flex: 1, fontSize: 14, fontWeight: 700 }}>{GROUP_LABEL[g]}</span>
                <span className="small muted num">{money(items.reduce((t, i) => t + lineCost(i), 0))}</span>
              </div>
              {items.map((i) => {
                const f = foods.get(i.foodId)!;
                const on = trip.checked.includes(i.foodId);
                const locked = profile.likedFoods.some((l) => l.foodId === f.id && l.locked);
                const sc = scanOf(i.foodId);
                const planned = packFor(f, i, prices.get(f.id));
                const info: PackInfo = sc ? { kind: planned.kind === "weight" || planned.kind === "whole" ? "container" : planned.kind, count: sc.count, size: sc.sizeLabel } : planned;
                const uses = i.buyQty && i.buyQty !== qtyFor(i) ? `uses ${qtyFor(i)}${bp.weeks > 1 ? "" : " this week"}` : "";
                const sub = sc ? `${sc.count} × ${sc.sizeLabel}${sc.price ? ` · your price${sc.store ? ` · ${sc.store}` : ""}` : " · scanned"}` : [buyFor(i), uses].filter(Boolean).join(" · ");
                return (
                  <div key={i.foodId} className={`shop-row${on ? " in-cart" : ""}`}>
                    <label className="shop-check"><input type="checkbox" checked={on} onChange={() => s.toggleChecked(i.foodId)} aria-label={`In cart: ${f.name}`} /></label>
                    <a href={`#/food/${encodeURIComponent(i.foodId)}`} className="shop-main">
                      <Pack info={info} dim={on} />
                      <span className="stack" style={{ flex: 1, minWidth: 0, gap: 2 }}>
                        <span className="shop-name" data-food-name>{f.name}</span>
                        <span className="small muted">{sub}</span>
                        {i.avoidedForm && <span className="xsmall muted">{FORM_LABEL[i.avoidedForm]}, though you'd rather avoid it: needed for a target or much cheaper</span>}
                      </span>
                    </a>
                    {locked && <Icon name="lock" size={14} />}
                    <PriceDot mine={i.priceSource === "user" || Boolean(sc?.price)} />
                    <span className="num shop-cost">{money(lineCost(i))}</span>
                  </div>
                );
              })}
            </section>
          ))}
          <PantryKitSection />
          <span className="row xsmall muted" style={{ gap: 14 }}>
            <span className="row" style={{ gap: 5 }}><span className="pdot mine" />your price</span>
            <span className="row" style={{ gap: 5 }}><span className="pdot avg" />national avg</span>
            <span>Tap a food for swaps and prices.</span>
          </span>
        </div>
      </div>
      <div className="bottom-bar">
        <button type="button" className="btn" style={{ height: 48, flex: "none", gap: 8, display: "inline-flex", alignItems: "center" }} onClick={() => go("scan")}><ScanIcon size={20} />Scan</button>
        <button type="button" className={`btn ${allIn ? "btn-primary" : ""}`} style={{ height: 48, flex: 1 }} onClick={() => { s.doneShopping(); go("kitchen"); }}>Done shopping</button>
      </div>
    </>
  );
}

/** The pantry kit under its own heading in the shared list (one-time, not part of the week). */
function kitBlock(dishes: Parameters<typeof kitFor>[0], profile: Parameters<typeof kitFor>[1]): string {
  try {
    const text = kitShareText(kitFor(dishes, profile));
    return text ? `\n\n${text}` : "";
  } catch {
    return "";
  }
}
