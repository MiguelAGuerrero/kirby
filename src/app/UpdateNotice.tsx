import { useState } from "react";
import { reloadApp, useUpdateReady } from "./updates";

/** "Update available": shown on every screen until taken or dismissed for this visit. Everything is saved on the device, so updating loses nothing. */
export function UpdateNotice() {
  const ready = useUpdateReady();
  const [dismissed, setDismissed] = useState(false);
  if (!ready || dismissed) return null;
  return (
    <div className="toast update-notice" role="status">
      <span style={{ flex: 1, minWidth: 0 }}>A new version of Kirby is ready</span>
      <button type="button" onClick={reloadApp}>Update</button>
      <button type="button" aria-label="Not now" onClick={() => setDismissed(true)}>✕</button>
    </div>
  );
}
