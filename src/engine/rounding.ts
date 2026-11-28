/** Friendly purchase quantities and checkout costs (SPEC §5.3). */
import type { Food } from "../data/schema";

const G_PER_LB = 453.6;
const G_PER_OZ = 28.35;
const G_PER_TBSP_OIL = 13.5;

function plural(label: string, n: number): string {
  if (n === 1) return label;
  if (label.endsWith("y")) return label.slice(0, -1) + "ies";
  if (/(s|x|ch|sh)$/.test(label)) return label + "es";
  return label + "s";
}

export function displayQuantity(f: Food, grams: number): string {
  if (f.group === "fat-oil") return `${Math.max(1, Math.round(grams / G_PER_TBSP_OIL))} tbsp`;
  const unit = f.purchaseUnits[0]!;
  if (unit.kind === "item") return String(Math.max(1, Math.round(grams / unit.grams)));
  const containers = f.purchaseUnits.filter((u) => u.kind === "volume").sort((a, b) => b.grams - a.grams);
  if (containers.length) {
    const fit = containers.find((u) => grams / u.grams >= 0.75);
    if (fit) {
      const k = Math.max(1, Math.round(grams / fit.grams));
      return `${k} ${plural(fit.label, k)}`;
    }
    return `${Math.max(1, Math.round(grams / 240))} cups`;
  }
  if (unit.kind === "package") {
    const n = grams / unit.grams;
    if (n >= 0.75) {
      const k = Math.max(1, Math.round(n));
      return `${k} ${plural(unit.label, k)}`;
    }
  }
  const lb = grams / G_PER_LB;
  if (lb >= 0.5) {
    const q = Math.round(lb * 4) / 4;
    return `${Number.isInteger(q) ? q : q.toFixed(2).replace(/0$/, "")} lb`;
  }
  return `${Math.max(1, Math.round(grams / G_PER_OZ))} oz`;
}

/** `grams` is the edible amount; packages are bought by purchased weight (edible ÷ (1 − refuse)). */
export function checkoutCost(f: Food, edibleGrams: number, price: { packageGrams: number; packagePrice: number; kind: Food["purchaseUnits"][number]["kind"]; perGram?: number; source?: string }): number {
  const grams = edibleGrams / (1 - f.refusePct / 100);
  if (price.kind === "weight") {
    const units = Math.ceil((grams / price.packageGrams) * 4 - 1e-9) / 4;
    return Math.round(units * price.packagePrice * 100) / 100;
  }
  const n = Math.max(1, Math.ceil(grams / price.packageGrams - 1e-9));
  return Math.round(n * price.packagePrice * 100) / 100;
}
