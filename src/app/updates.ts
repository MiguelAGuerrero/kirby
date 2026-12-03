/**
 * App updates. A new version is downloaded in the background and waits; the person taps "Update" when it suits them
 * (an installed app can stay open for days, and swapping its files underneath it breaks the open page's planner).
 */
import { useSyncExternalStore } from "react";
import { registerSW } from "virtual:pwa-register";

let waiting = false;
let registration: ServiceWorkerRegistration | undefined;
let started = false;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn));

/** Registers the service worker and starts watching for new versions. Call once at startup. */
export function initUpdates() {
  if (started) return;
  started = true;
  registerSW({
    onNeedRefresh() {
      waiting = true;
      listeners.forEach((l) => l());
    },
    onRegisteredSW(_url, r) {
      registration = r;
      if (!r) return;
      // An installed app is rarely reloaded, so look for a new version whenever it comes back to the foreground, and hourly.
      const check = () => { if (navigator.onLine) r.update().catch(() => {}); };
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
      setInterval(check, 60 * 60 * 1000);
    },
  });
}

/** True while a downloaded version is waiting for the person to take it. */
export const useUpdateReady = () => useSyncExternalStore(subscribe, () => waiting);

/**
 * Switches to the waiting version (if any) and reloads onto it; otherwise a plain reload. Done by hand rather than with
 * the plugin's updateServiceWorker(), whose reload waits for a "controlling" event that only comes with clientsClaim.
 */
export function reloadApp() {
  const next = registration?.waiting;
  if (!next) return window.location.reload();
  next.addEventListener("statechange", () => { if (next.state === "activated") window.location.reload(); });
  next.postMessage({ type: "SKIP_WAITING" });
}

const RELOAD_KEY = "kirby.autoReload";
/** One automatic reload per minute at most, so a problem a reload can't fix never loops. Returns whether it reloaded. */
export function reloadOnce(): boolean {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOAD_KEY)) < 60_000) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false;
  }
  reloadApp();
  return true;
}
