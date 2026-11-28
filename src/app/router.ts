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

export function go(path: string) {
  window.location.hash = `#/${path.replace(/^[#/]+/, "")}`;
}
