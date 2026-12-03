import { useEffect, useState } from "react";

const read = () => (window.location.hash.replace(/^#\/?/, "") || "").split("/").filter(Boolean).map(decodeURIComponent);

export function useRoute(): string[] {
  const [r, setR] = useState(read);
  useEffect(() => {
    const on = () => {
      setR(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return r;
}

/** Navigate. Redirects use `replace` so the back button never bounces between screens (frontend audit P1). */
export function go(path: string, opts: { replace?: boolean } = {}) {
  const hash = `#/${path.replace(/^[#/]+/, "")}`;
  if (opts.replace) {
    window.history.replaceState(null, "", hash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else window.location.hash = hash;
}

/** The four tabs that stay mounted; other routes open as a page over them. */
export const TABS = ["report", "list", "kitchen", "foods"] as const;
export type TabId = (typeof TABS)[number];
let lastTab: TabId = "report";
export const setLastTab = (t: TabId) => { lastTab = t; };
/** Where "Back" on a page goes: the tab the person came from. */
export const backHref = () => `#/${lastTab}`;
export const goBack = () => go(lastTab);
