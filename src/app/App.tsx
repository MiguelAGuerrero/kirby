import { lazy, Suspense, useEffect } from "react";
import { useKirby } from "../store/store";
import { useRoute, go, setLastTab, TABS, type TabId } from "./router";
import { Welcome } from "./Welcome";
import { Stepper } from "./Stepper";
import { FoodDetail } from "./FoodDetail";
import { Prices } from "./Prices";
import { StoreSheet } from "./StoreSheet";
import { Settings } from "./Settings";
import { Shell } from "./Shell";
import { ErrorBoundary } from "./ErrorBoundary";
import { UpdateNotice } from "./UpdateNotice";

// The scanner (camera, barcode reader) loads only when someone opens it.
const Scan = lazy(() => import("./Scan").then((m) => ({ default: m.Scan })));
const isTab = (r: string | undefined): r is TabId => (TABS as readonly string[]).includes(r ?? "");
let shownTab: TabId = "report";

export function App() {
  const init = useKirby((s) => s.init);
  const data = useKirby((s) => s.data);
  const loadError = useKirby((s) => s.loadError);
  const onboarded = useKirby((s) => s.onboarded);
  const route = useRoute();

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    if (!data) return;
    if (onboarded && (route.length === 0 || route[0] === "welcome")) go("report", { replace: true });
    if (!onboarded && [...TABS, "food", "prices", "scan"].includes(route[0] ?? "")) go("", { replace: true });
  }, [data, onboarded, route]);

  if (loadError)
    return (
      <main className="app">
        <div className="screen">
          <h1>Kirby couldn't load its food data</h1>
          <p className="muted">{loadError}</p>
          <button className="btn" type="button" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      </main>
    );
  if (!data)
    return (
      <main className="app" aria-busy="true">
        <div className="screen" style={{ justifyContent: "center", alignItems: "center" }}>
          <span className="spinner" aria-label="Loading" role="status" />
        </div>
      </main>
    );

  const [r0, r1] = route;
  if (isTab(r0)) {
    shownTab = r0;
    setLastTab(r0);
  }
  let page;
  if (r0 === "start") page = <Stepper step={Number(r1 ?? 1)} />;
  else if (r0 === "food" && r1) page = <FoodDetail key={r1} foodId={r1} />;
  else if (r0 === "prices" && r1 === "sheet") page = <StoreSheet />;
  else if (r0 === "prices") page = <Prices />;
  else if (r0 === "settings") page = <Settings />;
  else if (r0 === "scan") page = <Suspense fallback={<div className="screen" style={{ justifyContent: "center", alignItems: "center" }}><span className="spinner" role="status" aria-label="Opening the scanner" /></div>}><Scan key={r1 ?? ""} foodId={r1} /></Suspense>;
  else if (!isTab(r0) || !onboarded) page = <Welcome />;

  // With a plan, the tabs stay mounted underneath any page, so going back finds them as they were left.
  if (onboarded && r0 !== "start")
    return (
      <main className="app">
        <UpdateNotice />
        <ErrorBoundary>
          <Shell tab={shownTab} covered={Boolean(page)} />
          {page && <div className="page"><div className="page-in">{page}</div></div>}
        </ErrorBoundary>
      </main>
    );
  return (
    <main className="app">
      <UpdateNotice />
      <ErrorBoundary>{page}</ErrorBoundary>
    </main>
  );
}
