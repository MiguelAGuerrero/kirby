import { useRef, useState } from "react";
import { useKirby } from "../store/store";
import { go } from "./router";
import { useDraft } from "./Stepper";
import { HouseholdEditor } from "./Household";
import { FEATURES } from "../features";

export function Settings() {
  const s = useKirby();
  const data = s.data!;
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const cites = data.reference.citations;
  const verified = cites.filter((c) => c.verified).length;

  const exportFile = () => {
    const blob = new Blob([s.exportJson()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `kirby-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const importFile = async (f: File) => {
    try {
      s.importJson(await f.text());
      setMsg("Imported. Your week is being rebuilt.");
    } catch {
      setMsg("That file isn't a Kirby export.");
    }
  };

  return (
    <div className="screen">
      <a href={s.onboarded ? "#/report" : "#/"} className="btn btn-ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>Back</a>
      <h1 style={{ fontSize: 26 }}>Settings</h1>
      {FEATURES.household && s.profile && (
        <section className="stack" aria-label="Household">
          <h2 style={{ fontSize: 16 }}>Household</h2>
          <p className="small muted">Everyone here shares one basket. Your allergies, eating pattern and foods to avoid apply to all of them.</p>
          <HouseholdEditor members={s.profile.members ?? []} onChange={(m) => s.updateProfile({ members: m })} />
        </section>
      )}
      <section className="stack" aria-label="Your data">
        <h2 style={{ fontSize: 16 }}>Your data</h2>
        <p className="small muted">Everything stays on this device. Browsers can clear site data, so export a backup now and then.</p>
        <div className="grid2">
          <button type="button" className="btn" onClick={exportFile} disabled={!s.profile}>Export backup</button>
          <button type="button" className="btn" onClick={() => file.current?.click()}>Import backup</button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} aria-label="Import backup file" />
        {msg && <p className="small" role="status">{msg}</p>}
        <button type="button" className="btn" onClick={async () => { if (window.confirm("Erase your profile and prices from this device?")) { await s.reset(); useDraft.getState().reset(); go(""); } }}>Erase everything</button>
      </section>
      <section className="stack" aria-label="About the data">
        <h2 style={{ fontSize: 16 }}>About the data</h2>
        <p className="small muted" style={{ lineHeight: 1.5 }}>{data.foods.length} foods from USDA FoodData Central. Default prices are national-average estimates. Units are US customary. {cites.length} sources cited, {verified} checked against the original.</p>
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
