import { useEffect, type ReactNode } from "react";
import { useKirby } from "../store/store";
import { Report } from "./Report";
import { ShoppingList } from "./List";
import { Kitchen } from "./Kitchen";
import { FoodLibrary } from "./FoodLibrary";
import type { TabId } from "./router";
import { reloadApp, reloadOnce } from "./updates";

export function ScanIcon({ size = 22 }: { size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3" /><path d="M8 9v6M11 9v6M13.5 9v6M16 9v6" /></svg>;
}

/** A tab's header: its title (the wordmark on Week), the tab's own actions, then Settings. */
export function TabHeader({ title, children }: { title?: string; children?: ReactNode }) {
  return (
    <header className="tab-head">
      {title ? <h1>{title}</h1> : <span className="wordmark">kirby</span>}
      <div className="row" style={{ gap: 2 }}>
        {children}
        <a href="#/settings" className="icon-btn" aria-label="Settings"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.900l2.1 2.100M17 17l2.1 2.100M4.9 19.100L7 17M17 7l2.1-2.1" /></svg></a>
      </div>
    </header>
  );
}

export const ScanLink = ({ foodId }: { foodId?: string }) => <a href={foodId ? `#/scan/${encodeURIComponent(foodId)}` : "#/scan"} className="icon-btn" aria-label="Scan a barcode" style={{ color: "var(--ink)" }}><ScanIcon /></a>;

const ICONS: Record<TabId, ReactNode> = {
  report: <><rect x="3.5" y="3.5" width="7" height="9" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="5" rx="1.5" /><rect x="13.5" y="11.5" width="7" height="9" rx="1.5" /><rect x="3.5" y="15.5" width="7" height="5" rx="1.5" /></>,
  list: <><path d="M9 6h11M9 12h11M9 18h11" /><path d="M3.5 6l1.2 1.200L7 5M3.5 12l1.2 1.200L7 11M3.5 18l1.2 1.200L7 17" /></>,
  kitchen: <><rect x="6" y="2.5" width="12" height="19" rx="2" /><path d="M6 9.500h12" /><path d="M9 5.500v2M9 12.500v3" /></>,
  foods: <><path d="M12 7c-1.5-1.6-4.5-1.8-6 .2-2 2.6-.6 8.8 2.2 11.6 1.3 1.3 2.4 1 3.8.4 1.4.6 2.5.9 3.8-.4 2.8-2.8 4.2-9 2.2-11.6-1.5-2-4.5-1.8-6-.2z" /><path d="M12 7c0-2 1-3.5 3-4" /></>,
};
const LABEL: Record<TabId, string> = { report: "Week", list: "List", kitchen: "Kitchen", foods: "Foods" };

/**
 * The app's frame once there is a plan: four tabs that follow the week (plan, shop, keep, browse). Every tab stays
 * mounted, so switching back finds its scroll position, search text and open sections as they were left.
 */
export function Shell({ tab, covered }: { tab: TabId; covered: boolean }) {
  const s = useKirby();
  const ready = Boolean(s.blueprint && s.profile && s.targets);
  const stale = s.status === "error" && s.errorStale;
  // The planner couldn't start, almost always because the app was updated while it was open: a reload fixes it, so do it once without asking.
  useEffect(() => { if (stale) reloadOnce(); }, [stale]);
  const toGo = s.blueprint && !s.trip.done ? s.blueprint.items.filter((i) => !s.trip.checked.includes(i.foodId)).length : 0;
  const panel = (id: TabId, body: ReactNode) => (
    <section key={id} className={`tab-panel${tab === id ? "" : " off"}`} aria-hidden={tab !== id || undefined}>{body}</section>
  );
  return (
    <div className={`shell${covered ? " covered" : ""}`} aria-hidden={covered || undefined}>
      {!ready ? (
        <div className="screen" style={{ justifyContent: "center", alignItems: "center", gap: 12 }} aria-busy="true">
          {s.status === "error" ? (
            <>
              <h1>{stale ? "Kirby needs a reload" : "Something went wrong"}</h1>
              <p className="muted" style={{ textAlign: "center" }}>{stale ? "Part of the app didn't load, most likely because it was updated while it was open. Your week and prices are saved on this device." : s.error}</p>
              {stale
                ? <button type="button" className="btn btn-primary" onClick={reloadApp}>Reload Kirby</button>
                : <>
                    <button type="button" className="btn" onClick={() => s.replan(false)}>Try again</button>
                    <button type="button" className="btn btn-ghost" onClick={reloadApp}>Reload Kirby</button>
                  </>}
            </>
          ) : (
            <>
              <span className="spinner" role="status" aria-label="Building your week" />
              <p className="muted">Building your week…</p>
            </>
          )}
        </div>
      ) : (
        <div className="panels">
          {panel("report", <><TabHeader /><Report /></>)}
          {panel("list", <ShoppingList />)}
          {panel("kitchen", <Kitchen />)}
          {panel("foods", <FoodLibrary />)}
          {s.toast && !covered && (
            <div className="toast" role="status" style={{ bottom: tab === "list" ? 80 : 12 }}>
              <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.toast.text}</span>
              {s.toast.scanId && <button type="button" onClick={() => { s.removeScan(s.toast!.scanId!); s.setToast(null); }}>Undo</button>}
              <button type="button" aria-label="Dismiss" onClick={() => s.setToast(null)}>✕</button>
            </div>
          )}
        </div>
      )}
      <nav className="tabbar" aria-label="Main">
        {(Object.keys(LABEL) as TabId[]).map((id) => (
          <a key={id} href={`#/${id}`} aria-current={tab === id ? "page" : undefined}>
            <span className="tab-pill">
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONS[id]}</svg>
              {id === "list" && tab !== "list" && toGo > 0 && <span className="tab-badge num" aria-label={`${toGo} left to buy`}>{toGo}</span>}
            </span>
            {LABEL[id]}
          </a>
        ))}
      </nav>
    </div>
  );
}
