import type { PackInfo, PackKind } from "../app/pack";
import { packLabel } from "../app/pack";

/** Tile colours by family: shelf-stable packages are neutral, frozen is blue, loose produce is warm. */
const FAMILY: Record<PackKind, { bg: string; line: string; strip: string; ink: string }> = {
  bag: { bg: "#f3f4f1", line: "#e3e6e1", strip: "#14181f", ink: "#3a404a" },
  can: { bg: "#f3f4f1", line: "#e3e6e1", strip: "#14181f", ink: "#3a404a" },
  container: { bg: "#f3f4f1", line: "#e3e6e1", strip: "#14181f", ink: "#3a404a" },
  frozen: { bg: "#e7f0f8", line: "#cfdeec", strip: "#1f4e79", ink: "#1f4e79" },
  whole: { bg: "#fbefe3", line: "#f0dcc4", strip: "#8a4304", ink: "#6b3a0a" },
  weight: { bg: "#fbefe3", line: "#f0dcc4", strip: "#8a4304", ink: "#6b3a0a" },
};

function Glyph({ kind }: { kind: PackKind }) {
  switch (kind) {
    case "bag":
      return <><path d="M9.5 4.5h5l-1 3.2c3 1.3 5 4.2 5 7.5 0 3-2 4.8-6.5 4.8s-6.5-1.8-6.5-4.800c0-3.3 2-6.2 5-7.500z" /><path d="M10.2 7.700h3.6" /></>;
    case "can":
      return <><ellipse cx="12" cy="5.5" rx="6" ry="2" /><path d="M6 5.500v13c0 1.1 2.7 2 6 2s6-.9 6-2v-13" /><path d="M6 9.500c0 1.1 2.7 2 6 2s6-.9 6-2v5.500c0 1.1-2.7 2-6 2s-6-.9-6-2z" fill="currentColor" fillOpacity="0.22" /></>;
    case "container":
      return <><path d="M12 3.500l7.5 3.800v9.400L12 20.500l-7.5-3.800V7.300z" /><path d="M4.5 7.300L12 11l7.5-3.700M12 11v9.5" /></>;
    case "frozen":
      return <path d="M12 3v18M4.2 7.500l15.6 9M19.8 7.500l-15.6 9M12 6l-2-2M12 6l2-2M12 18l-2 2M12 18l2 2" />;
    case "whole":
      return <><path d="M12 8c-1.5-1.5-4.3-1.6-5.7.3-1.9 2.5-.6 8.2 2.1 10.9 1.2 1.2 2.3.9 3.6.4 1.3.5 2.4.8 3.6-.4 2.7-2.7 4-8.4 2.1-10.9-1.4-1.9-4.2-1.8-5.7-.3z" /><path d="M12 8c0-2 1-3.5 3-4" /></>;
    case "weight":
      return <><path d="M5 20h14l-1.5-10h-11z" /><path d="M9 10a3 3 0 0 1 6 0" /><path d="M12 13.500v2.5" /></>;
  }
}

/** The package icon: what kind of thing to grab, its size on a strip, and "×N" when it's more than one. */
export function Pack({ info, large, dim }: { info: PackInfo; large?: boolean; dim?: boolean }) {
  const c = FAMILY[info.kind];
  const side = large ? 72 : 56;
  const showCount = info.kind !== "weight" && info.count > 1;
  return (
    <span className="pack" role="img" aria-label={packLabel(info)} style={{ width: side, height: side, background: c.bg, borderColor: c.line}}>
      <svg aria-hidden="true" width={large ? 34 : 26} height={large ? 34 : 26} viewBox="0 0 24 24" fill="none" stroke={c.ink} color={c.ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: info.size ? (large ? 18 : 14) : 0, opacity: dim ? 0.45 : 1 }}>
        <Glyph kind={info.kind} />
      </svg>
      {info.size && <span className="pack-size num" style={{ background: dim ? "#59606b" : c.strip, fontSize: large ? 12 : info.size.length > 6 ? 9.5 : 10, height: large ? 20 : 16 }}>{info.size}</span>}
      {showCount && <span className="pack-count num" style={{ color: dim ? "#59606b" : c.strip, borderColor: c.line }}>×{info.count}</span>}
    </span>
  );
}
