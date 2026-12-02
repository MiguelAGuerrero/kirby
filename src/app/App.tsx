import { useEffect } from "react";
import { useKirby } from "../store/store";
import { useRoute, go } from "./router";
import { Welcome } from "./Welcome";
import { Stepper } from "./Stepper";
import { Report } from "./Report";
import { FoodDetail } from "./FoodDetail";
import { Prices } from "./Prices";
import { StoreSheet } from "./StoreSheet";
import { FoodLibrary } from "./FoodLibrary";
import { Settings } from "./Settings";
import { Picks } from "./Picks";
import { ErrorBoundary } from "./ErrorBoundary";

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
    if (!onboarded && ["report", "food", "prices", "foods", "picks"].includes(route[0] ?? "")) go("", { replace: true });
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
  let view;
  if (r0 === "start") view = <Stepper step={Number(r1 ?? 1)} />;
  else if (r0 === "report") view = <Report />;
  else if (r0 === "food" && r1) view = <FoodDetail foodId={r1} />;
  else if (r0 === "prices" && r1 === "sheet") view = <StoreSheet />;
  else if (r0 === "prices") view = <Prices />;
  else if (r0 === "foods") view = <FoodLibrary />;
  else if (r0 === "picks") view = <Picks />;
  else if (r0 === "settings") view = <Settings />;
  else view = <Welcome />;
  return (
    <main className="app">
      <ErrorBoundary>{view}</ErrorBoundary>
    </main>
  );
}
