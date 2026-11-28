/** The visual vocabulary from docs/design/ui-audit.md §2. Every chart has a text equivalent. */
import { useEffect, useRef, type ReactNode } from "react";
import type { FoodGroup } from "../data/schema";

const GREEN = "#1E6B45";
const ORANGE = "#C26A12";

export function SegmentedRing({ met, total, size = 72, label }: { met: number; total: number; size?: number; label: string }) {
  const c = size / 2;
  const r = c - 6;
  const gap = total > 1 ? 4 : 0;
  const pt = (a: number) => [c + r * Math.cos((a * Math.PI) / 180), c + r * Math.sin((a * Math.PI) / 180)] as const;
  const segs = Array.from({ length: Math.max(1, total) }, (_, i) => {
    const a1 = -90 + (i * 360) / Math.max(1, total) + gap / 2;
    const a2 = a1 + 360 / Math.max(1, total) - gap;
    const [x1, y1] = pt(a1);
    const [x2, y2] = pt(a2);
    return { d: `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`, color: i < met ? GREEN : ORANGE };
  });
  return (
    <span className="ring" role="img" aria-label={label} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        {segs.map((s, i) => (
          <path key={i} d={s.d} fill="none" stroke={s.color} strokeWidth={size > 50 ? 6 : 5} />
        ))}
      </svg>
      {size > 50 && <b aria-hidden="true">{met}</b>}
    </span>
  );
}

export function Ring({ value, max, center, label, short }: { value: number; max: number; center: string; label: string; short?: boolean }) {
  const r = 30;
  const circ = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, max ? value / max : 0));
  return (
    <span className="ring" role="img" aria-label={label}>
      <svg width="72" height="72" viewBox="0 0 72 72" style={{ transform: "rotate(-90deg)" }} aria-hidden="true">
        <circle cx="36" cy="36" r={r} fill="none" stroke="#E3E6E1" strokeWidth="6" />
        <circle cx="36" cy="36" r={r} fill="none" stroke={short ? ORANGE : GREEN} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(frac * circ).toFixed(1)} ${circ.toFixed(1)}`} />
      </svg>
      <b aria-hidden="true">{center}</b>
    </span>
  );
}

/** Range bar: fill + target tick; scale = max(1.5×target, 1.1×value); hatched zone above an upper limit. */
export function RangeBar({ value, target, max, short, label }: { value: number; target?: number; max?: number; short?: boolean; label: string }) {
  const scale = Math.max(1.5 * (target ?? 0), 1.1 * value, max ? 1.1 * max : 0, 1e-9);
  const pct = (v: number) => `${Math.min(100, (v / scale) * 100).toFixed(1)}%`;
  return (
    <span className="bar" role="img" aria-label={label} style={{ display: "block" }}>
      {max !== undefined && <span className="hatch" style={{ left: pct(max) }} />}
      {target !== undefined && <span className="fill" style={{ width: pct(value), background: short ? ORANGE : GREEN }} />}
      {target === undefined && max !== undefined && <span className="dot" style={{ left: pct(value) }} />}
      {target !== undefined && <span className="tick" style={{ left: pct(target) }} />}
      {target === undefined && max !== undefined && <span className="tick" style={{ left: pct(max) }} />}
    </span>
  );
}

export function MacroBar({ p, c, f, label }: { p: number; c: number; f: number; label: string }) {
  const tot = p + c + f || 1;
  return (
    <div className="macro" role="img" aria-label={label}>
      <span style={{ width: `${(p / tot) * 100}%`, background: GREEN }} />
      <span style={{ width: `${(c / tot) * 100}%`, background: "var(--carbs)" }} />
      <span style={{ width: `${(f / tot) * 100}%`, background: "var(--fat)" }} />
    </div>
  );
}

export function SeverityMarker({ severity }: { severity: "warning" | "caution" | "info" }) {
  return (
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" style={{ flex: "none" }}>
      <circle cx="6" cy="6" r="5" fill={severity === "warning" ? ORANGE : "#fff"} stroke={severity === "info" ? "#59606B" : ORANGE} strokeWidth="1.5" />
      {severity === "caution" && <path d="M6 1a5 5 0 0 1 0 10z" fill={ORANGE} />}
    </svg>
  );
}

export function EvidencePips({ grade }: { grade?: "strong" | "moderate" | "emerging" | "insufficient" }) {
  if (!grade) return null;
  const n = grade === "strong" ? 3 : grade === "moderate" ? 2 : grade === "emerging" ? 1 : 0;
  return (
    <span className="row" style={{ gap: 6 }}>
      <span className="pips" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className={i < n ? "on" : ""} />
        ))}
      </span>
      <span>{grade}</span>
    </span>
  );
}

export function PriceDot({ mine }: { mine: boolean }) {
  return <span className={`pdot ${mine ? "mine" : "avg"}`} aria-label={mine ? "your price" : "national average price"} role="img" />;
}

const ICON: Record<FoodGroup | "budget" | "targets" | "plants" | "lock" | "share" | "check" | "chev", string> = {
  protein: "M14.5 4.5a5 5 0 0 1 5 5c0 3.6-3.4 5.5-6.5 5.5l-4.2 4.2a2 2 0 1 1-2.8-2.8l4.2-4.2c0-3.2 1.1-7.7 4.3-7.7z",
  dairy: "M8 3h8v3l2 3v12H6V9l2-3V3zM6 9h12",
  grain: "M12 21V7M12 7c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4zM12 7c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4zM12 12c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4zM12 12c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4zM12 17c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4zM12 17c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4z",
  legume: "M9 4c4.5-1.5 9 1.5 9 6.5 0 2.5-1.8 3-2.5 4.8S15.5 20 11.5 20 5 16.5 5 12.5 6 5 9 4z",
  vegetable: "M5 19C5 10.5 10.5 5 20 4c-.5 9.5-6 15-15 15zM5 19l9-9",
  fruit: "M12 7.5C10 6 5 6 5 11.5 5 16 8 20.5 10 20.5c1 0 1.3-.5 2-.5s1 .5 2 .5c2 0 5-4.5 5-9 0-5.5-5-5.5-7-4zM12 7.5c0-2 1-3.5 3-4.5",
  "nut-seed": "M12 4c4 0 7 3 7 7.5S16 20 12 20s-7-4-7-8.5S8 4 12 4zM12 4v16",
  "fat-oil": "M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z",
  other: "M4 7h16M4 12h16M4 17h10",
  budget: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0zM14.8 9.3c-.5-.9-1.5-1.3-2.8-1.3-1.6 0-2.8.8-2.8 1.9s1.2 1.6 2.8 1.9 2.8.9 2.8 2.1-1.2 2-2.8 2c-1.3 0-2.4-.5-2.9-1.4M12 6.5v11",
  targets: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0zM7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0zM11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0z",
  plants: "M12 21v-9M12 12c0-4-3-6.5-7-6.5 0 4 3 6.5 7 6.5zM12 12c0-3.2 2.5-5.5 6.5-5.5 0 3.2-2.5 5.5-6.5 5.5z",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z",
  share: "M12 3v12M8 7l4-4 4 4M5 13v7h14v-7",
  check: "M5 12.5l4.5 4.5L19 7.5",
  chev: "M6 9l6 6 6-6",
};

export function Icon({ name, size = 20, color = "#3A404A", style }: { name: keyof typeof ICON; size?: number; color?: string; style?: React.CSSProperties }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={name === "check" ? 2.5 : 1.75} strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none", ...style }}>
      <path d={ICON[name]} />
    </svg>
  );
}

export function Seg<T extends string>({ value, options, onChange, label, cols }: { value: T | null; options: Array<{ value: T; label: ReactNode }>; onChange: (v: T) => void; label: string; cols?: number }) {
  return (
    <div className="seg" role="group" aria-label={label} style={{ gridTemplateColumns: `repeat(${cols ?? options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Bottom sheet on a native modal <dialog>: focus moves in, is trapped, Escape closes, focus returns (frontend audit P1). */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    const prev = document.activeElement as HTMLElement | null;
    if (d && !d.open) {
      try {
        d.showModal();
      } catch {
        d.setAttribute("open", "");
      }
    }
    // Focus the first field, not "Done" (audit P2); fall back to the first control in the content.
    const content = d?.querySelector("[data-sheet-content]");
    const first = content?.querySelector<HTMLElement>("input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled])") ?? content?.querySelector<HTMLElement>("button:not([disabled]), a[href]");
    first?.focus();
    return () => prev?.focus?.();
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="sheet-body">
        <div className="handle" aria-hidden="true" />
        <div className="between">
          <h2>{title}</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Done
          </button>
        </div>
        <div data-sheet-content style={{ display: "contents" }}>
          {children}
        </div>
      </div>
    </dialog>
  );
}
