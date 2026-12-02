import { useRef, useState, useSyncExternalStore } from "react";
import { useKirby } from "../store/store";
import { isMemoryOnly, MAX_IMPORT_BYTES, parseImport, subscribeStorage } from "../store/persist";
import { go } from "./router";
import { useDraft } from "./Stepper";
import { HouseholdEditor } from "./Household";
import { FEATURES } from "../features";
import { listText } from "./format";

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
  const [pending, setPending] = useState<{ text: string; summary: string; skipped: number } | null>(null);
  const cites = data.reference.citations;
  const verified = cites.filter((c) => c.verified).length;
  const p = s.profile;
  const name = (id: string) => { const f = data.foods.find((x) => x.id === id); return f ? listText(f) : id; };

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

  const banned = p?.bannedFoodIds ?? [];
  const locked = (p?.likedFoods ?? []).filter((l) => l.locked).map((l) => l.foodId);
  const never = p?.excludeFoodIds ?? [];
  const rows = [
    ...banned.map((id) => ({ id, kind: "Banned", action: "Unban", run: () => s.updateProfile({ bannedFoodIds: banned.filter((b) => b !== id) }) })),
    ...never.map((id) => ({ id, kind: "Never include", action: "Allow", run: () => s.updateProfile({ excludeFoodIds: never.filter((b) => b !== id) }) })),
    ...locked.map((id) => ({ id, kind: "Locked", action: "Unlock", run: () => s.updateProfile({ likedFoods: p!.likedFoods.map((l) => (l.foodId === id ? { ...l, locked: false } : l)) }) })),
  ];

  return (
    <div className="screen">
      <a href={s.onboarded ? "#/report" : "#/"} className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back</a>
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
        <section className="stack" aria-label="Foods you've banned or locked" style={{ gap: 4 }}>
          <h2 style={{ fontSize: 16 }}>Foods you've banned or locked</h2>
          {rows.length === 0 && <p className="small muted">None yet. Ban or lock a food from its page.</p>}
          {rows.map((r) => (
            <div key={`${r.kind}-${r.id}`} className="list-row">
              <span style={{ flex: 1, fontSize: 14 }}>
                <a href={`#/food/${encodeURIComponent(r.id)}`} style={{ color: "inherit" }}>{name(r.id)}</a> <span className={`badge ${r.kind === "Locked" ? "badge-ok" : "badge-warn"}`}>{r.kind}</span>
              </span>
              <button type="button" className="btn" style={{ fontSize: 13 }} aria-label={`${r.action} ${name(r.id)}`} onClick={r.run}>{r.action}</button>
            </div>
          ))}
        </section>
      )}
      <section className="stack" aria-label="Your data">
        <h2 style={{ fontSize: 16 }}>Your data</h2>
        <p className="small muted">Everything stays on this device. Browsers can clear site data, so export a backup now and then.</p>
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
      <p className="footer-note">Kirby provides general nutrition information based on public guidelines and research. It is not medical advice and does not diagnose, treat, or replace a clinician. If you are pregnant or breastfeeding, have a medical condition, or take medication, talk to a qualified health professional before changing your diet.</p>
    </div>
  );
}
