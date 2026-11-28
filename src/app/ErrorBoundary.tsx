import { Component, type ReactNode } from "react";
import { useKirby } from "../store/store";

/** Catches render errors so a bad state never blanks the app; offers backup and reset (frontend audit P1). */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    const exportBackup = () => {
      const blob = new Blob([useKirby.getState().exportJson()], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "kirby-backup.json";
      a.click();
    };
    return (
      <div className="screen" role="alert">
        <h1>Something went wrong</h1>
        <p className="muted">Kirby hit an unexpected problem showing this screen. Your data is still on this device.</p>
        <div className="grid2">
          <button type="button" className="btn" onClick={exportBackup}>Save a backup</button>
          <button type="button" className="btn" onClick={() => { this.setState({ error: null }); window.location.hash = "#/report"; }}>Try again</button>
        </div>
        <button type="button" className="btn btn-ghost" onClick={async () => { if (window.confirm("Erase your profile and prices from this device?")) { await useKirby.getState().reset(); this.setState({ error: null }); window.location.hash = "#/"; } }}>Start over</button>
      </div>
    );
  }
}
