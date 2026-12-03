import { useEffect, useState } from "react";

/** Chrome's install prompt event (not in lib.dom). */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") {
  // The browser fires this once, often before Settings is open, so it is caught at startup and kept.
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    for (const l of listeners) l();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    for (const l of listeners) l();
  });
}

export const isStandalone = () => typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
const isIos = () => typeof navigator !== "undefined" && (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

/** Settings card: install Kirby to the home screen, with the steps for Safari, which has no install prompt. */
export function InstallCard() {
  const [, tick] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const l = () => tick((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  if (isStandalone())
    return (
      <section className="stack" aria-label="Install Kirby">
        <h2 style={{ fontSize: 18 }}>Installed</h2>
        <p className="small" style={{ color: "var(--text-2)", lineHeight: 1.45 }}>Kirby is on your home screen and works offline. Scanning a new barcode is the one thing that needs a connection.</p>
      </section>
    );
  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    deferred = null;
    setDone(choice.outcome === "accepted");
    tick((n) => n + 1);
  };
  return (
    <section className="stack" aria-label="Install Kirby">
      <h2 style={{ fontSize: 18 }}>Install Kirby</h2>
      <p className="small" style={{ color: "var(--text-2)", lineHeight: 1.45 }}>Add Kirby to your home screen to open it like an app, full screen and offline, with your list ready in the store.</p>
      {deferred ? (
        <button type="button" className="btn btn-primary" style={{ height: 48 }} onClick={install}>Install Kirby</button>
      ) : done ? (
        <p className="small" role="status">Installed. Look for Kirby on your home screen.</p>
      ) : isIos() ? (
        <p className="small" style={{ lineHeight: 1.5 }}>In Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>.</p>
      ) : (
        <p className="small" style={{ lineHeight: 1.5 }}>Open your browser's menu and choose <b>Install app</b> or <b>Add to Home screen</b>.</p>
      )}
    </section>
  );
}
