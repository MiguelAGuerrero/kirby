import { useEffect, useMemo, useRef, useState } from "react";
import { Pack } from "../components/Pack";
import { priceTable } from "../engine/optimize";
import { normalizeBarcode, ScanError, startScanner, type Scanner } from "../scan/barcode";
import { ALLERGENS, NUTRIENTS, type Allergen, type Food } from "../data/schema";
import { formatAmount, NUTRIENT_LABEL } from "../engine/labels";
import { buildCustomFood } from "../scan/custom";
import { labelIsPlannable, lookupProduct, matchFoods, similarFoods, sizeLabel, sizeToGrams, type PackageSize, type ScannedProduct, type SizeUnit } from "../scan/lookup";
import { knownStores } from "./storeSheet";
import { useKirby } from "../store/store";
import { GROUP_WORD, isoDay, matchesFood, money, parsePrice, shortName } from "./format";
import { packFor, packKind } from "./pack";
import { backHref, go, goBack } from "./router";
import { ScanIcon } from "./Shell";

const UNITS: SizeUnit[] = ["oz", "lb", "g", "ct"];
const G_PER_OZ = 28.3495;
type Step = "camera" | "details" | "picker" | "label";
const ALLERGEN_WORD: Record<Allergen, string> = { milk: "Milk", egg: "Egg", fish: "Fish", shellfish: "Shellfish", tree_nut: "Tree nuts", peanut: "Peanuts", wheat: "Wheat", soy: "Soy", sesame: "Sesame" };
/** How the barcode lookup went: found on Open Food Facts, not listed there, or unreachable (offline). */
type Lookup = "found" | "missing" | "offline" | "none";

const Close = () => <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>;
const BackArrow = () => <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>;

/**
 * Scan a package (#/scan, or #/scan/<foodId> from a food's page): read the barcode, check the details, save.
 * The real package size is a custom entry, the price is typed and optional, and only the barcode number is sent out.
 */
export function Scan({ foodId: forFood }: { foodId?: string }) {
  const s = useKirby();
  const data = s.data!;
  const { trip, blueprint: bp } = s;
  const foods = data.foods;
  const preset = forFood && foods.some((f) => f.id === forFood) ? forFood : null;
  const [step, setStep] = useState<Step>("camera");
  const [code, setCode] = useState<string | null>(null);
  const [lookup, setLookup] = useState<Lookup>("none");
  const [busy, setBusy] = useState(false);
  const [product, setProduct] = useState<ScannedProduct | null>(null);
  const [foodId, setFoodId] = useState<string | null>(preset);
  const [newName, setNewName] = useState("");
  const [isNew, setIsNew] = useState(false);
  /** The product is being added as a food of its own, from its nutrition label. */
  const [own, setOwn] = useState(false);
  const [likeId, setLikeId] = useState<string | null>(null);
  const [allergens, setAllergens] = useState<Allergen[]>([]);
  const [amount, setAmount] = useState("");
  const [unit, setUnit] = useState<SizeUnit>("oz");
  const [count, setCount] = useState(1);
  const [price, setPrice] = useState("");
  const [store, setStore] = useState(trip.lastStore);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const defaults = useMemo(() => priceTable(foods), [foods]);
  const stores = useMemo(() => knownStores(s.userPrices), [s.userPrices]);

  const food = isNew || own ? null : foods.find((f) => f.id === foodId) ?? null;
  const like = own ? foods.find((f) => f.id === likeId) ?? null : null;
  /** The label says enough to plan with, and the product isn't already one of the person's own foods. */
  const canOwn = !preset && labelIsPlannable(product?.nutrition) && !food?.custom;
  const pickLike = (id: string | null, base: Allergen[] = allergens) => {
    setLikeId(id);
    // Borrowing from a food brings its allergens: a missed one is worse than one to untick.
    setAllergens([...new Set([...base, ...(foods.find((f) => f.id === id)?.tags.allergens ?? [])])]);
  };
  const startOwn = () => {
    // Coming from a matched food, that food is the one it's most like.
    if (food && !food.custom) pickLike(food.id);
    setOwn(true);
    setIsNew(false);
    setStep("label");
  };
  const item = food ? bp?.items.find((i) => i.foodId === food.id) : undefined;
  const onList = Boolean(item) && !trip.done;

  const applySize = (size: PackageSize | undefined) => {
    if (!size) return;
    setAmount(String(size.amount));
    setUnit(size.unit);
  };

  /** A barcode was read or typed: look it up, then go to the details, or ask what it is. */
  const onCode = async (c: string) => {
    setCode(c);
    setBusy(true);
    const remembered = trip.barcodes[c];
    let found: ScannedProduct | null = null;
    let how: Lookup = "missing";
    try {
      found = await lookupProduct(c);
      if (found) how = "found";
    } catch {
      how = "offline";
    }
    setBusy(false);
    setLookup(how);
    setProduct(found);
    applySize(found?.size);
    const known = remembered?.foodId && foods.some((f) => f.id === remembered.foodId) ? remembered.foodId : undefined;
    const match = preset ?? known ?? (found ? matchFoods(found, foods)[0]?.id : undefined) ?? null;
    setOwn(false);
    if (found) {
      setNewName(found.name);
      // Scanned-label foods aren't offered as the food to borrow from: borrow from Kirby's own.
      pickLike(similarFoods(found, foods.filter((f) => !f.custom))[0]?.id ?? null, found.allergens ?? []);
    }
    if (match) {
      setFoodId(match);
      setIsNew(false);
      setStep("details");
    } else if (found && labelIsPlannable(found.nutrition)) {
      // Not one of Kirby's foods, but its label is there: bring the label up.
      setOwn(true);
      setIsNew(false);
      setStep("label");
    } else if (remembered && remembered.foodId === null) {
      setIsNew(true);
      setNewName(remembered.name);
      setStep("details");
    } else setStep("picker");
  };

  const close = () => (window.history.length > 1 ? window.history.back() : goBack());

  if (step === "camera") return <Camera busy={busy} onCode={onCode} onClose={close} onSkip={preset ? () => { setLookup("none"); setStep("details"); } : undefined} />;

  const title = (name: string, onBack: () => void) => (
    <header className="tab-head" style={{ paddingLeft: 8 }}>
      <div className="row" style={{ gap: 4 }}>
        <button type="button" className="icon-btn" aria-label="Back" style={{ color: "var(--ink)" }} onClick={onBack}><BackArrow /></button>
        <h1 style={{ fontSize: 20 }}>{name}</h1>
      </div>
      <a href={backHref()} className="icon-btn" aria-label="Close"><Close /></a>
    </header>
  );

  if (step === "picker") {
    const pick = (id: string) => { setFoodId(id); setIsNew(false); setOwn(false); setStep("details"); setQ(""); };
    const likely = product ? [...matchFoods(product, foods), ...similarFoods(product, foods)].filter((f, i, a) => a.indexOf(f) === i).slice(0, 5) : [];
    // With no barcode match to go on, the foods still to buy are the best guess. They are listed as that, not as likely matches.
    const left = likely.length ? [] : (bp?.items ?? []).filter((i) => !trip.checked.includes(i.foodId)).map((i) => foods.find((f) => f.id === i.foodId)!).filter(Boolean).slice(0, 6);
    const rows = q.trim() ? foods.filter((f) => matchesFood(f.name, q)).slice(0, 8) : likely.length ? likely : left;
    const heading = q.trim() ? "Matches" : likely.length ? "Closest foods" : "Still on your list";
    return (
      <div className="screen" style={{ paddingTop: 0, gap: 18 }}>
        <div style={{ margin: "0 -20px" }}>{title("What is it?", () => setStep(own ? "label" : foodId || isNew ? "details" : "camera"))}</div>
        {lookup !== "found" && lookup !== "none" && (
          <div className="panel stack" role="status" style={{ gap: 4, background: "var(--warn-soft)", border: "1px solid #e8c9a3" }}>
            <b style={{ fontSize: 15, fontWeight: 600 }}>{lookup === "offline" ? "Kirby couldn't look this barcode up" : "Kirby hasn't seen this barcode"}</b>
            <span className="small" style={{ color: "#6b3a0a", lineHeight: 1.45 }}>{lookup === "offline" ? "You may be offline. Say what it is and carry on; the details are yours to fill in." : `${code} isn't in Open Food Facts yet. Say what it is once and this phone remembers it.`}</span>
          </div>
        )}
        {lookup === "found" && product && <p className="small" style={{ color: "var(--text-2)" }}>Found <b>{product.name || `barcode ${code}`}</b>{product.brand ? ` (${product.brand})` : ""}. {canOwn ? "Plan with its own nutrition label, or count it as one of Kirby's foods." : "Kirby isn't sure which food it counts as."}</p>}
        {canOwn && (
          <section className="card-b" aria-label="Its own food" style={{ gap: 8, padding: 14 }}>
            <b style={{ fontSize: 15, fontWeight: 600 }}>Its own food</b>
            <span className="small muted" style={{ lineHeight: 1.45 }}>Kirby plans with this product's own nutrition label instead of a generic food's.</span>
            <button type="button" className="btn btn-dark" style={{ height: 48 }} onClick={startOwn}>Use its nutrition label</button>
          </section>
        )}
        <input className="input" type="search" placeholder="Search foods" aria-label="Find the food it counts as" value={q} onChange={(e) => setQ(e.target.value)} />
        <section aria-label="Foods">
          <h2 style={{ fontSize: 14, marginBottom: 4 }}>{heading}</h2>
          {rows.map((f) => (
            <button key={f.id} type="button" className="list-row" style={{ width: "100%", minHeight: 56, border: 0, borderTop: "1px solid var(--line-2)", background: "transparent", textAlign: "left", cursor: "pointer" }} onClick={() => pick(f.id)}>
              <span className="stack" style={{ flex: 1, gap: 2 }}>
                <span style={{ fontSize: 15 }}>{f.name}</span>
                <span className="small muted">{bp?.items.some((i) => i.foodId === f.id) ? "On your list" : "Not on this week's list"}</span>
              </span>
              <span aria-hidden="true">›</span>
            </button>
          ))}
          {rows.length === 0 && <p className="small muted" role="status">{q.trim() ? "No foods match. Save it as a new item below." : "Search for the food it counts as, or save it as a new item below."}</p>}
        </section>
        {!canOwn && <section className="card-b" aria-label="Something else" style={{ gap: 8, padding: 14 }}>
          <label className="field" style={{ fontSize: 15, fontWeight: 600 }}>Something else
            <span className="row" style={{ gap: 8 }}>
              <input className="input" style={{ flex: 1, minWidth: 0 }} placeholder="Name it" maxLength={80} value={newName} onChange={(e) => setNewName(e.target.value)} />
              <button type="button" className="btn btn-dark" style={{ height: 48, flex: "none" }} disabled={!newName.trim()} onClick={() => { setIsNew(true); setStep("details"); }}>Add new</button>
            </span>
          </label>
          <span className="small muted" style={{ lineHeight: 1.45 }}>{lookup === "found" ? "Open Food Facts has no usable nutrition label for this product, so Kirby can't plan with it as its own food. " : ""}New items are kept for reference with their size and price. Kirby can't plan with one until it's matched to a food.</span>
        </section>}
      </div>
    );
  }

  // ---- Its nutrition label ----
  if (step === "label" && product?.nutrition) {
    const label = product.nutrition;
    const listed = NUTRIENTS.filter((n) => label.per100g[n] !== undefined);
    const missing = NUTRIENTS.filter((n) => label.per100g[n] === undefined);
    const per = label.servingG ?? 100;
    const groups = new Map<string, Food[]>();
    for (const f of foods) if (!f.custom) groups.set(f.group, [...(groups.get(f.group) ?? []), f]);
    return (
      <div className="screen" style={{ paddingTop: 0, gap: 20 }}>
        <div style={{ margin: "0 -20px" }}>{title("Its nutrition label", () => setStep("camera"))}</div>
        <label className="field">Name
          <input className="input" maxLength={80} value={newName} onChange={(e) => setNewName(e.target.value)} />
          <span className="small muted" style={{ fontWeight: 400 }}>{[product.brand, `barcode ${code}`, "from Open Food Facts"].filter(Boolean).join(" · ")}</span>
        </label>

        <section className="card-b" aria-label="Nutrition label" style={{ gap: 0, padding: "12px 14px" }}>
          <div className="between" style={{ paddingBottom: 8, borderBottom: "2px solid var(--ink)" }}>
            <b style={{ fontSize: 16 }}>Nutrition facts</b>
            <span className="small muted">per {label.servingG ? label.servingText ?? `${label.servingG} g` : "100 g"}</span>
          </div>
          {listed.map((n) => (
            <div key={n} className="between small" style={{ padding: "7px 0", borderBottom: "1px solid var(--line-2)" }}>
              <span>{NUTRIENT_LABEL[n]}</span>
              <span className="num">{formatAmount(n, (label.per100g[n]! * per) / 100)}</span>
            </div>
          ))}
          <p className="small" style={{ margin: "10px 0 0", lineHeight: 1.45, color: "var(--text-2)" }}>
            The label lists {listed.length} of the {NUTRIENTS.length} nutrients Kirby tracks. {missing.length > 0 && <>Kirby doesn't know the rest for this product and <b>counts them as zero</b>: {missing.map((n) => NUTRIENT_LABEL[n].toLowerCase()).join(", ")}.</>}
          </p>
          <p className="xsmall muted" style={{ margin: "6px 0 0", lineHeight: 1.45 }}>Open Food Facts is filled in by volunteers. Check these against the package.</p>
        </section>

        <label className="field">Most like
          <select className="input" value={likeId ?? ""} onChange={(e) => pickLike(e.target.value || null)}>
            <option value="">Nothing Kirby has</option>
            {[...groups].map(([g, list]) => (
              <optgroup key={g} label={GROUP_WORD[g as Food["group"]].replace(/^./, (c) => c.toUpperCase())}>{list.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</optgroup>
            ))}
          </select>
          <span className="small muted" style={{ fontWeight: 400, lineHeight: 1.45 }}>{like ? `Kirby borrows ${shortName(like.name).toLowerCase()}'s food group, serving size and shelf life. Its nutrients are not borrowed.` : "Without one, it counts toward your nutrients but not toward any food group, and Kirby assumes it keeps for a month."}</span>
        </label>

        <div className="stack" style={{ gap: 6 }}>
          <span className="small" style={{ fontWeight: 600, color: "var(--text-2)" }}>Contains</span>
          <div role="group" aria-label="Allergens it contains" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {ALLERGENS.map((a) => <button key={a} type="button" className="chip" aria-pressed={allergens.includes(a)} onClick={() => setAllergens(allergens.includes(a) ? allergens.filter((x) => x !== a) : [...allergens, a])}>{ALLERGEN_WORD[a]}</button>)}
          </div>
          <span className="small muted" style={{ lineHeight: 1.45 }}>Check these against the package: the lookup can miss one. Kirby keeps this food out of the week of anyone allergic to what's selected.</span>
        </div>

        <div style={{ position: "sticky", bottom: 0, background: "#fff", padding: "10px 0", marginTop: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
          <button type="button" className="btn btn-primary" style={{ width: "100%", height: 52 }} disabled={!newName.trim()} onClick={() => setStep("details")}>Next: size and price</button>
          <button type="button" className="link-btn" onClick={() => setStep("picker")}>Count it as one of Kirby's foods instead</button>
        </div>
      </div>
    );
  }

  // ---- Check the details ----
  const amt = Number(amount.replace(",", "."));
  const sizeOk = /^\d+([.,]\d+)?$/.test(amount.trim()) && amt > 0 && amt < 100000;
  const size: PackageSize | null = sizeOk ? { amount: amt, unit } : null;
  const grams = size ? sizeToGrams(size, food ?? like ?? undefined) : null;
  const val = price.trim() ? parsePrice(price) : null;
  const priceOk = val !== null && val >= 0.01 && val <= 1000;
  const def = food ? defaults.get(food.id)! : null;
  const planned = food && item ? packFor(food, item, def ?? undefined) : null;
  const kind = planned && planned.kind !== "weight" && planned.kind !== "whole" ? planned.kind : food ? packKind(food, { label: "package", kind: "package" }) : "container";
  const name = isNew || own ? newName.trim() || "New item" : food?.name ?? "";
  const units = UNITS.includes(unit) ? UNITS : [...UNITS, unit];
  const perOz = grams && priceOk ? val / (grams / G_PER_OZ) : null;
  const avgPerOz = def && grams ? (def.packagePrice / def.packageGrams) * G_PER_OZ : null;
  const sizeNote = !sizeOk ? "Enter the size printed on the package."
    : own ? (grams === null ? "Enter the size as a weight (oz, lb or g) so Kirby can plan with it." : "Kirby plans with packages of this size.")
    : food && grams === null ? "Kirby can't turn this size into a weight for this food, so the price is kept for reference and not used in your plan."
    : item && onList ? `Your list planned ${item.buyQty ?? item.displayQty}. Kirby will use ${sizeLabel(size!)} for this one, and updates your week when you tap Done shopping.`
    : "Saved with the item, so its unit price stays right.";
  const priceNote = perOz !== null
    ? `${money(perOz)} per oz${avgPerOz ? ` · the national average is ${money(avgPerOz)} per oz` : ""}`
    : own ? (like ? `Leave it empty and Kirby uses ${shortName(like.name).toLowerCase()}'s national average per ounce until you add one.` : "Kirby needs the price to plan with this food.")
    : "Leave it empty to keep the national average. You can add it later.";

  const save = () => {
    if (!size) return setErr("Enter the package size as a number, like 28.");
    if (price.trim() && !priceOk) return setErr("Enter a price in dollars and cents, like 3.49, or leave it empty.");
    const id = `${Date.now().toString(36)}${Math.round(Math.random() * 1e6).toString(36)}`;
    const label = sizeLabel(size);
    let made: Food | null = null;
    if (own && product) {
      if (!grams) return setErr("Enter the size as a weight (oz, lb or g) so Kirby can plan with this food.");
      if (!priceOk && !like) return setErr("Enter the price so Kirby can plan with this food.");
      made = buildCustomFood({ product, name, like, allergens, sizeLabel: label, grams: Math.round(grams * 10) / 10, ...(priceOk ? { price: Math.round(val * 100) / 100 } : {}), store, date: isoDay(), takenIds: foods.map((f) => f.id) });
      if (!made) return setErr("Kirby couldn't make a food from this label.");
    }
    s.saveScan({
      id,
      ...(code ? { code } : {}),
      foodId: made?.id ?? food?.id ?? null,
      name,
      ...(product?.brand ? { brand: product.brand.slice(0, 80) } : {}),
      sizeLabel: label,
      ...(grams ? { grams: Math.round(grams * 10) / 10 } : {}),
      count,
      ...(priceOk ? { price: Math.round(val * 100) / 100 } : {}),
      store: store.trim().slice(0, 40),
      date: isoDay(),
      ...(made ? { newFood: true } : {}),
    }, made ?? undefined);
    s.setToast({ text: made ? `Added to your foods: ${shortName(name)}. Your week is updating.` : `Saved: ${shortName(name)}, ${label}`, scanId: id });
    if (onList) go("list");
    else goBack();
  };

  return (
    <div className="screen" style={{ paddingTop: 0, gap: 20 }}>
      <div style={{ margin: "0 -20px" }}>{title("Check the details", () => setStep(own ? "label" : "camera"))}</div>
      <div className="row panel" style={{ gap: 12, background: "var(--surface)" }}>
        <span style={{ flex: "none", width: 44, height: 44, borderRadius: 10, background: "#fff", border: "1px solid var(--line)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-2)" }}><ScanIcon /></span>
        <span className="stack" style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <span style={{ fontSize: 16, fontWeight: 600 }}>{product?.name || (code ? `Barcode ${code}` : name)}</span>
          {(product?.brand || product?.quantityText) && <span className="small" style={{ color: "var(--text-2)" }}>{[product.brand, product.quantityText].filter(Boolean).join(" · ")}</span>}
          <span className="xsmall muted">{lookup === "found" ? `Barcode ${code} · details from Open Food Facts` : lookup === "missing" ? "Not in Open Food Facts yet · remembered on this phone once you save" : lookup === "offline" ? "Couldn't reach Open Food Facts · fill in the details yourself" : "No barcode · entered by hand"}</span>
        </span>
      </div>

      <div className="stack" style={{ gap: 6 }}>
        <span className="small" style={{ fontWeight: 600, color: "var(--text-2)" }}>Counts as</span>
        <div className="row" style={{ gap: 12 }}>
          <Pack info={{ kind, count, size: size ? sizeLabel(size) : "" }} />
          <span className="stack" style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <span style={{ fontSize: 16, fontWeight: 600 }}>{name}</span>
            <span className="small muted">{own ? `Its own food · ${product?.nutrition ? Object.keys(product.nutrition.per100g).length : 0} nutrients from its label` : isNew ? "New item · kept for reference" : item && !trip.done ? "On your list this week" : "Not on this week's list · kept for reference"}</span>
          </span>
          <button type="button" className="btn" style={{ flex: "none" }} onClick={() => setStep(own ? "label" : "picker")}>Change</button>
        </div>
        {canOwn && !own && <button type="button" className="link-btn" style={{ alignSelf: "flex-start", textAlign: "left" }} onClick={startOwn}>Use this product's own nutrition label instead</button>}
      </div>

      <div className="stack" style={{ gap: 6 }}>
        <label htmlFor="scan-size" className="small" style={{ fontWeight: 600, color: "var(--text-2)" }}>Package size, as printed</label>
        <div className="row" style={{ gap: 8 }}>
          <input id="scan-size" className="input num" style={{ flex: 1, minWidth: 0 }} inputMode="decimal" placeholder="Size" value={amount} onChange={(e) => { setAmount(e.target.value); setErr(null); }} aria-invalid={!sizeOk && Boolean(err)} />
          <div className="unit-seg" role="group" aria-label="Unit">
            {units.map((u) => <button key={u} type="button" aria-pressed={u === unit} onClick={() => setUnit(u)}>{u}</button>)}
          </div>
        </div>
        <span className="small" style={{ lineHeight: 1.45, color: sizeOk ? "var(--muted)" : "var(--short-ink)" }}>{sizeNote}</span>
      </div>

      <div className="between" style={{ gap: 12 }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>How many</span>
        <div className="stepper">
          <button type="button" aria-label="One fewer" onClick={() => setCount(Math.max(1, count - 1))}>−</button>
          <span className="num" aria-live="polite">{count}</span>
          <button type="button" aria-label="One more" onClick={() => setCount(Math.min(99, count + 1))}>+</button>
        </div>
      </div>

      <div className="stack" style={{ gap: 6 }}>
        <label htmlFor="scan-price" className="small" style={{ fontWeight: 600, color: "var(--text-2)" }}>Price for one, from the shelf tag{own && !like ? "" : " (optional)"}</label>
        <input id="scan-price" className="input num" inputMode="decimal" placeholder={own ? "$" : "$ — use the national average"} value={price} onChange={(e) => { setPrice(e.target.value); setErr(null); }} />
        <span className="small muted" style={{ lineHeight: 1.45 }}>{priceNote}</span>
      </div>

      <label className="field">Store
        <input className="input" list="scan-stores" placeholder="e.g. Aldi, Kroger on Main St" maxLength={40} value={store} onChange={(e) => setStore(e.target.value)} />
        <datalist id="scan-stores">{stores.map((x) => <option key={x} value={x} />)}</datalist>
        <span className="small muted" style={{ fontWeight: 400 }}>Kept for the next scan.</span>
      </label>

      {err && <span className="error" role="alert">{err}</span>}
      <div style={{ position: "sticky", bottom: 0, background: "#fff", padding: "10px 0", marginTop: "auto" }}>
        <button type="button" className="btn btn-primary" style={{ width: "100%", height: 52 }} onClick={save}>{own ? "Add to my foods" : onList ? "Save and check off" : "Save for reference"}</button>
      </div>
    </div>
  );
}

/** Step 1: the camera. Reads a barcode on its own; typing the number is always available. */
function Camera({ busy, onCode, onClose, onSkip }: { busy: boolean; onCode: (code: string) => void; onClose: () => void; onSkip?: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const scanner = useRef<Scanner | null>(null);
  const handler = useRef(onCode);
  handler.current = onCode;
  const [problem, setProblem] = useState<string | null>(null);
  const [torch, setTorch] = useState<boolean | null>(null);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);

  useEffect(() => {
    let stopped = false;
    let seen = false;
    startScanner(video.current!, (c) => {
      if (seen) return;
      seen = true;
      handler.current(c);
    }).then((sc) => {
      if (stopped) return sc.stop();
      scanner.current = sc;
      setTorch(sc.torch ? false : null);
    }).catch((e: unknown) => {
      const kind = e instanceof ScanError ? e.kind : "unsupported";
      setProblem(kind === "denied" ? "Kirby isn't allowed to use the camera. Allow it in your browser's site settings, or type the number under the barcode." : kind === "no-camera" ? "No camera was found. Type the number under the barcode instead." : "This browser can't scan barcodes. Type the number under the barcode instead.");
      setTyping(true);
    });
    return () => {
      stopped = true;
      scanner.current?.stop();
      scanner.current = null;
    };
  }, []);

  const submit = () => {
    const c = normalizeBarcode(text);
    if (!c) return setBad(true);
    onCode(c);
  };
  const flip = async () => {
    const next = !torch;
    try {
      await scanner.current?.setTorch(next);
      setTorch(next);
    } catch {
      setTorch(null);
    }
  };

  return (
    <div className="scan-cam" role="dialog" aria-label="Scan a barcode">
      <video ref={video} playsInline muted aria-hidden="true" />
      <header className="tab-head" style={{ paddingLeft: 8 }}>
        <div className="row" style={{ gap: 4 }}>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><Close /></button>
          <h1 style={{ fontSize: 18 }}>Scan a barcode</h1>
        </div>
        {torch !== null && <button type="button" className="icon-btn" aria-label="Flashlight" aria-pressed={torch} style={{ background: torch ? "#fff" : "rgba(255,255,255,0.12)", color: torch ? "#14181f" : "#fff" }} onClick={flip}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3h8v4l-2 3v10a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V10L8 7z" /><path d="M8 7h8" /></svg></button>}
      </header>
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, padding: "0 28px" }}>
        {!problem && <div className="scan-frame" aria-hidden="true"><i /><i /><i /><i /></div>}
        <p role="status" style={{ margin: 0, fontSize: 16, lineHeight: 1.45, textAlign: "center" }}>{busy ? "Looking it up…" : problem ?? "Hold the barcode inside the frame. Kirby reads it on its own."}</p>
      </div>
      <div style={{ padding: "12px 20px", paddingBottom: "max(24px, env(safe-area-inset-bottom))", display: "flex", flexDirection: "column", gap: 12, background: typing ? "#0d1014" : undefined }}>
        {typing ? (
          <>
            <label className="field" style={{ color: "#fff" }}>Number under the barcode
              <span style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: 8 }}>
                <input className="input num" style={{ width: "100%", minWidth: 0, color: "var(--ink)" }} inputMode="numeric" autoComplete="off" placeholder="12 or 13 digits" value={text} onChange={(e) => { setText(e.target.value); setBad(false); }} onKeyDown={(e) => e.key === "Enter" && submit()} aria-invalid={bad} />
                <button type="button" className="btn btn-primary" style={{ height: 48, width: "auto", padding: "0 18px" }} onClick={submit} disabled={busy}>Look up</button>
              </span>
            </label>
            {bad && <span role="alert" style={{ fontSize: 13, color: "#f2d48a" }}>That isn't a complete barcode number. Check the digits and try again.</span>}
          </>
        ) : (
          <button type="button" className="btn" style={{ height: 48, background: "transparent", borderColor: "rgba(255,255,255,0.4)", color: "#fff" }} onClick={() => setTyping(true)}>Type the number instead</button>
        )}
        {onSkip && <button type="button" className="link-btn" style={{ color: "#fff" }} onClick={onSkip}>No barcode? Enter the size and price by hand</button>}
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.45, color: "#c9cfd6", textAlign: "center" }}>Kirby looks the barcode up on Open Food Facts. Only the barcode number leaves your phone.</p>
      </div>
    </div>
  );
}
