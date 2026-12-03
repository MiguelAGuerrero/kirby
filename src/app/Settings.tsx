import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Sheet } from "../components/visuals";
import { CuisineQuestion, cuisineOptions, cuisineSummary, ListPreview, RhythmQuestion, rhythmSummary } from "./Cuisines";
import { useKirby } from "../store/store";
import { isMemoryOnly, MAX_IMPORT_BYTES, parseImport, subscribeStorage } from "../store/persist";
import { backHref, go } from "./router";
import { PriceSheet } from "./Prices";
import { Pack } from "../components/Pack";
import { packFor } from "./pack";
import { priceTable } from "../engine/optimize";
import { activePrices } from "../store/persist";
import { InstallCard } from "./Install";
import { useDraft } from "./Stepper";
import { HouseholdEditor } from "./Household";
import { FEATURES } from "../features";

/** Banner shown when IndexedDB is refused and Kirby is only keeping data in memory (audit P1). Placed on Settings and the Report. */
export function StorageWarning({ link = true }: { link?: boolean }) {
  const memoryOnly = useSyncExternalStore(subscribeStorage, isMemoryOnly, isMemoryOnly);
  if (!memoryOnly) return null;
  return (
    <p className="panel small" role="alert" style={{ background: "var(--warn-soft)", color: "var(--short-ink)", fontWeight: 600, lineHeight: 1.45 }}>
      This browser isn't letting Kirby save. Export a backup{link ? <> in <a href="#/settings">Settings</a></> : null} before you close this tab.
    </p>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function Settings() {
  const s = useKirby();
  const data = s.data!;
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [pricing, setPricing] = useState<string | null>(null);
  const [pending, setPending] = useState<{ text: string; summary: string; skipped: number } | null>(null);
  const cites = data.reference.citations;
  const verified = cites.filter((c) => c.verified).length;
  const p = s.profile;
  const name = (id: string) => data.foods.find((f) => f.id === id)?.name ?? id;
  const cuisines = useMemo(() => cuisineOptions(data.dishes), [data.dishes]);
  const [cooking, setCooking] = useState(false);

  const exportFile = () => {
    const blob = new Blob([s.exportJson()], { type: "application/json" });
    const a = document.createElement("a");
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = `kirby-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    // Some browsers start the download after click() returns; revoking at once can cancel it (audit P2).
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const chooseFile = async (f: File) => {
    setMsg(null);
    setPending(null);
    if (f.size > MAX_IMPORT_BYTES) {
      setMsg("This file is too large to be a Kirby backup.");
      return;
    }
    try {
      const text = await f.text();
      const { state, skippedPrices } = parseImport(text);
      const parts = [state.profile ? "your profile" : null, plural(state.userPrices.length, "price")].filter(Boolean).join(" and ");
      setPending({ text, summary: `Replace ${parts}?`, skipped: skippedPrices });
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "That file isn't a Kirby export.");
    }
  };
  const confirmImport = () => {
    if (!pending) return;
    try {
      s.importJson(pending.text);
      const skipped = pending.skipped ? ` ${plural(pending.skipped, "price")} in the file ${pending.skipped === 1 ? "wasn't" : "weren't"} valid and ${pending.skipped === 1 ? "was" : "were"} skipped.` : "";
      setMsg(`Imported.${useKirby.getState().onboarded ? " Your week is being rebuilt." : ""}${skipped}`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "That file isn't a Kirby export.");
    }
    setPending(null);
  };

  // Price these first: the unpriced foods that make up most of the week's cost.
  const bp = s.blueprint;
  const total = bp?.totals.cost || 1;
  const first = (bp?.items ?? []).filter((i) => i.priceSource === "default").slice(0, 4);
  const firstShare = first.reduce((t, i) => t + i.cost, 0) / total;
  const prices = priceTable(data.foods, activePrices(s.userPrices));

  return (
    <div className="screen">
      <a href={s.onboarded ? backHref() : "#/"} className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back</a>
      <h1 style={{ fontSize: 26 }}>Settings</h1>
      <StorageWarning link={false} />
      {FEATURES.household && p && (
        <section className="stack" aria-label="Household">
          <h2 style={{ fontSize: 16 }}>Household</h2>
          <p className="small muted">Everyone here shares one basket. Your allergies, eating pattern and foods to avoid apply to all of them.</p>
          <HouseholdEditor members={p.members ?? []} onChange={(m) => s.updateProfile({ members: m })} />
        </section>
      )}
      {p && (
        <section className="stack" aria-label="Your prices">
          <h2 style={{ fontSize: 18 }}>Your prices</h2>
          <p className="small" style={{ color: "var(--text-2)", lineHeight: 1.45 }}>Kirby uses national average prices until you add your own{first.length ? `. Pricing ${first.length === 1 ? "this one" : `these ${first.length}`} covers ${Math.round(firstShare * 100)}% of your week's cost.` : ". Every food in your week has your price."}</p>
          <div>
            {first.map((i) => {
              const f = data.foods.find((x) => x.id === i.foodId)!;
              const share = i.cost / total;
              return (
                <div key={i.foodId} className="k-row">
                  <Pack info={{ ...packFor(f, i, prices.get(f.id)), count: 1 }} />
                  <span className="stack" style={{ flex: 1, minWidth: 0, gap: 5 }}>
                    <span style={{ fontSize: 15, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name(i.foodId)}</span>
                    <span className="row" style={{ gap: 6 }} role="img" aria-label={`${Math.round(share * 100)}% of your cost`}>
                      <span style={{ width: Math.max(4, Math.min(120, share * 400)), height: 5, borderRadius: 3, background: "var(--text-2)" }} />
                      <span className="small muted num">{Math.round(share * 100)}% of your cost</span>
                    </span>
                  </span>
                  <button type="button" className="btn" style={{ fontSize: 14, flex: "none" }} aria-label={`Add your price for ${name(i.foodId)}`} onClick={() => setPricing(i.foodId)}>Add</button>
                </div>
              );
            })}
          </div>
          <a href="#/prices/sheet" className="nav-row"><span className="stack" style={{ flex: 1, gap: 2 }}><b>Price a whole store</b><span className="small muted">Go down the list once and enter every price</span></span><span aria-hidden="true">›</span></a>
          <a href="#/prices" className="nav-row"><span className="stack" style={{ flex: 1, gap: 2 }}><b>My prices</b><span className="small muted">{s.userPrices.length ? `${plural(s.userPrices.length, "price")} saved` : "None saved yet"} · where the averages come from</span></span><span aria-hidden="true">›</span></a>
          <a href="#/scan" className="nav-row"><span className="stack" style={{ flex: 1, gap: 2 }}><b>Scan a package</b><span className="small muted">Read a barcode, then save its real size and price</span></span><span aria-hidden="true">›</span></a>
        </section>
      )}
      {p && (
        <section className="stack" aria-label="Your answers">
          <h2 style={{ fontSize: 18 }}>Your answers</h2>
          <a href="#/start/1" className="nav-row"><span className="stack" style={{ flex: 1, gap: 2 }}><b>About you, goal and how you eat</b><span className="small muted">Redo the setup questions</span></span><span aria-hidden="true">›</span></a>
          {cuisines.length > 0 && (
            <button type="button" className="nav-row" style={{ width: "100%", border: 0, textAlign: "left", cursor: "pointer", font: "inherit" }} aria-haspopup="dialog" onClick={() => setCooking(true)}>
              <span className="stack" style={{ flex: 1, gap: 2 }}><b>What you like to cook</b><span className="small muted">{cuisineSummary(p.cuisines, cuisines)} · {rhythmSummary(p.eatingRhythm)}</span></span><span aria-hidden="true">›</span>
            </button>
          )}
          <a href="#/foods" className="nav-row"><span className="stack" style={{ flex: 1, gap: 2 }}><b>Locked and banned foods</b><span className="small muted">{plural((p.likedFoods ?? []).filter((l) => l.locked).length, "food")} locked · {p.bannedFoodIds.length} banned · review them in Foods</span></span><span aria-hidden="true">›</span></a>
        </section>
      )}
      <InstallCard />
      <section className="stack" aria-label="Your data">
        <h2 style={{ fontSize: 16 }}>Your data</h2>
        <p className="small muted">Everything stays on this device. Scanning a barcode sends only the barcode number to Open Food Facts to look the product up. Browsers can clear site data, so export a backup now and then.</p>
        <div className="grid2">
          <button type="button" className="btn" onClick={exportFile} disabled={!p}>Export backup</button>
          <button type="button" className="btn" onClick={() => file.current?.click()}>Import backup</button>
        </div>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = ""; // choosing the same file again still fires
            if (f) void chooseFile(f);
          }}
          aria-label="Import backup file"
        />
        {pending && (
          <div className="panel stack" role="group" aria-label="Confirm import">
            <p style={{ fontSize: 15, fontWeight: 600 }}>{pending.summary}</p>
            <p className="small muted">This replaces what's on this device.{pending.skipped ? ` ${plural(pending.skipped, "invalid price")} will be skipped.` : ""}</p>
            <div className="grid2">
              <button type="button" className="btn" onClick={() => setPending(null)}>Cancel</button>
              <button type="button" className="btn btn-dark" onClick={confirmImport}>Replace</button>
            </div>
          </div>
        )}
        {msg && <p className="small" role="status">{msg}</p>}
        <button type="button" className="btn" onClick={async () => { if (window.confirm("Erase your profile and prices from this device?")) { await s.reset(); useDraft.getState().reset(); go(""); } }}>Erase everything</button>
      </section>
      <section className="stack" aria-label="About the data">
        <h2 style={{ fontSize: 16 }}>About the data</h2>
        <p className="small muted" style={{ lineHeight: 1.5 }}>{data.foods.length} foods from USDA FoodData Central. Default prices are national averages: monthly BLS average prices for {data.foods.filter((f) => f.defaultPrice?.source === "bls").length} foods, USDA averages of advertised supermarket prices for {data.foods.filter((f) => f.defaultPrice?.source === "ams").length}, USDA ERS 2023 retail prices in current dollars (BLS CPI) for {data.foods.filter((f) => f.defaultPrice?.source === "ers").length} fruit, vegetable and bean foods, Kirby estimates for the rest. Units are US customary. {cites.length} sources cited, {verified} checked against the original.</p>
        <details className="small">
          <summary style={{ minHeight: 44, display: "flex", alignItems: "center", cursor: "pointer" }}>Sources</summary>
          <ul style={{ paddingLeft: 18, lineHeight: 1.5 }}>
            {cites.map((c) => <li key={c.id}>{c.url ? <a href={c.url} target="_blank" rel="noreferrer noopener">{c.title}</a> : c.title}{c.edition ? ` (${c.edition})` : ""} · {c.year}{c.verified ? "" : " · unverified"}</li>)}
          </ul>
        </details>
      </section>
      {pricing && <PriceSheet foodId={pricing} onClose={() => setPricing(null)} />}
      {cooking && p && (
        <Sheet title="What you like to cook" onClose={() => setCooking(false)}>
          {/* Each tap saves and re-solves, like the Adjust controls (research doc §4.3). */}
          <CuisineQuestion value={p.cuisines} onChange={(v) => s.updateProfile({ cuisines: v })} options={cuisines} anythingHint={data.dishes?.anything.hint} />
          <RhythmQuestion value={p.eatingRhythm} onChange={(v) => s.updateProfile({ eatingRhythm: v })} />
          <ListPreview profile={p} foods={data.foods} dishes={data.dishes} />
        </Sheet>
      )}
      <p className="footer-note">Kirby provides general nutrition information based on public guidelines and research. It is not medical advice and does not diagnose, treat, or replace a clinician. If you are pregnant or breastfeeding, have a medical condition, or take medication, talk to a qualified health professional before changing your diet.</p>
    </div>
  );
}
