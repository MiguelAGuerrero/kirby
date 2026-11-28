import type { Citation } from "../data/schema";

export const money = (v: number) => `$${(Math.round(v * 100) / 100).toFixed(2)}`;
export const kg2lb = (kg: number) => kg * 2.20462;
export const lb2kg = (lb: number) => lb / 2.20462;
export const PERIOD_LABEL = { weekly: "week", biweekly: "2 weeks", monthly: "month" } as const;
export const shortName = (name: string) => name.split(",")[0]!;

export function sourceLine(ids: string[], citations: Citation[]): { text: string; grade?: Citation["evidence"]; verified: boolean } | null {
  const found = ids.map((id) => citations.find((c) => c.id === id)).filter((c): c is Citation => Boolean(c));
  if (!found.length) return null;
  const c = found[0]!;
  return { text: [c.org ?? c.authors, c.year].filter(Boolean).join(" ") || c.title, grade: c.evidence, verified: found.every((x) => x.verified) };
}
