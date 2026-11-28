/** Starting templates from the USDA Food Patterns (SPEC §5.7). Internal; never chosen by the user. */
import type { EatingPattern, PatternTableRow, TemplateGroupId } from "../data/schema";
import type { TemplateTargets } from "./types";

const ROSTER: Record<EatingPattern, { patternId: PatternTableRow["patternId"]; templateId: string; displayName: string }> = {
  omnivore: { patternId: "us_style", templateId: "usda.us-style.omnivore", displayName: "USDA healthy eating pattern, with Mediterranean-style choices" },
  pescatarian: { patternId: "mediterranean_style", templateId: "usda.mediterranean-style.pescatarian", displayName: "USDA healthy eating pattern, Mediterranean-style" },
  vegetarian: { patternId: "vegetarian", templateId: "usda.vegetarian.vegetarian", displayName: "USDA healthy vegetarian eating pattern" },
  vegan: { patternId: "vegetarian", templateId: "usda.vegetarian.vegan", displayName: "USDA healthy vegetarian eating pattern, vegan adaptation" },
};

const CARB_GROUPS: TemplateGroupId[] = ["grain_whole", "grain_refined", "fruit", "veg_starchy"];

export interface TemplateInput {
  eatingPattern: EatingPattern;
  kcal: number;
  /** Carb share of non-protein calories (the macro slider), default pattern ≈ 0.6. */
  carbShare: number;
}

export function templateFor(rows: PatternTableRow[], input: TemplateInput): TemplateTargets & { extrapolated: boolean } {
  const r = ROSTER[input.eatingPattern];
  const own = rows.filter((x) => x.patternId === r.patternId);
  const byGroup = new Map<TemplateGroupId, PatternTableRow[]>();
  for (const row of own) byGroup.set(row.group, [...(byGroup.get(row.group) ?? []), row]);

  let extrapolated = false;
  const daily: Partial<Record<TemplateGroupId, number>> = {};
  for (const [g, gr] of byGroup) {
    const pts = gr.map((x) => [x.kcalLevel, x.period === "week" ? x.amount / 7 : x.amount] as const).sort((a, b) => a[0] - b[0]);
    const v = interpolate(pts, input.kcal);
    if (input.kcal > pts[pts.length - 1]![0]) extrapolated = true;
    if (v > 0) daily[g] = v;
  }

  if (input.eatingPattern === "pescatarian") {
    delete daily.meat_poultry;
    delete daily.red_processed_meat;
  }
  if (input.eatingPattern === "vegan") {
    const eggs = daily.eggs ?? 0;
    delete daily.eggs;
    // Egg ounce-equivalents move to soy (tofu/tempeh) in the vegan adaptation.
    if (eggs > 0) daily.soy = (daily.soy ?? 0) + eggs;
  }

  // Macro-split rescaling (bounded): carb-heavy groups follow the carb share; oils follow the fat share.
  const base = 0.6;
  const carbScale = clamp(input.carbShare / base, 0.6, 1.4);
  const fatScale = clamp((1 - input.carbShare) / (1 - base), 0.6, 1.6);
  for (const g of CARB_GROUPS) if (daily[g] !== undefined) daily[g] = daily[g]! * carbScale;
  if (daily.oils !== undefined) daily.oils = daily.oils * fatScale;

  return { templateId: r.templateId, displayName: r.displayName, daily, extrapolated };
}

function interpolate(pts: ReadonlyArray<readonly [number, number]>, k: number): number {
  if (!pts.length) return 0;
  if (pts.length === 1) return pts[0]![1];
  if (k <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const [k1, v1] = pts[i]!;
    const [k0, v0] = pts[i - 1]!;
    if (k <= k1) return v0 + ((v1 - v0) * (k - k0)) / (k1 - k0);
  }
  // extrapolate from the last two levels
  const [k0, v0] = pts[pts.length - 2]!;
  const [k1, v1] = pts[pts.length - 1]!;
  return Math.max(0, v1 + ((v1 - v0) * (k - k1)) / (k1 - k0));
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
