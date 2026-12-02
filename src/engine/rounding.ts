/** Friendly purchase quantities and checkout costs (SPEC §5.3). */
import type { Food } from "../data/schema";

const G_PER_LB = 453.6;
const G_PER_OZ = 28.35;
const G_PER_TBSP_OIL = 13.5;
const SIZE_WORDS = /^(small|medium|large|extra[- ]large|jumbo|each|item)$/i;

function plural(label: string, n: number): string {
  if (n === 1) return label;
  if (/^dozen\b/i.test(label)) return label;
  if (/loaf$/i.test(label)) return label.replace(/loaf$/i, "loaves");
  if (/[^aeiou]y$/.test(label)) return label.slice(0, -1) + "ies";
  if (/(s|x|ch|sh)$/.test(label)) return label + "es";
  return label + "s";
}

function cups(tbsp: number): string {
  const q = Math.round((tbsp / 16) * 4) / 4;
  const whole = Math.floor(q);
  const frac = q - whole;
  const f = frac === 0.25 ? "¼" : frac === 0.5 ? "½" : frac === 0.75 ? "¾" : "";
  return `${whole || ""}${f} ${q > 1 ? "cups" : "cup"}`.trim();
}

/** "2 × 16-oz jar", "1 dozen large", "2 gallons": a count of one package size. */
export function packText(count: number, label: string): string {
  return /^\d/.test(label) ? `${count} × ${label}` : `${count} ${plural(label, count)}`;
}

export function displayQuantity(f: Food, grams: number): string {
  if (f.group === "fat-oil") {
    const tbsp = Math.max(1, Math.round(grams / G_PER_TBSP_OIL));
    return tbsp >= 16 ? cups(tbsp) : `${tbsp} tbsp`;
  }
  const item = f.purchaseUnits.find((u) => u.kind === "item");
  if (item) {
    const n = Math.max(1, Math.round(grams / item.grams));
    return SIZE_WORDS.test(item.label) ? String(n) : `${n} ${plural(item.label, n)}`;
  }
  const containers = f.purchaseUnits.filter((u) => u.kind === "volume").sort((a, b) => b.grams - a.grams);
  if (containers.length) {
    const fit = containers.find((u) => grams / u.grams >= 0.75);
    if (fit) {
      const k = Math.max(1, Math.round(grams / fit.grams));
      return `${k} ${plural(fit.label, k)}`;
    }
    return `${Math.max(1, Math.round(grams / 240))} cups`;
  }
  const pkg = f.purchaseUnits.find((u) => u.kind === "package");
  if (pkg && grams / pkg.grams >= 0.75) {
    const k = Math.max(1, Math.round(grams / pkg.grams));
    return /^\d/.test(pkg.label) ? `${k} × ${pkg.label}` : `${k} ${plural(pkg.label, k)}`;
  }
  const lb = grams / G_PER_LB;
  if (lb >= 1) {
    const q = Math.round(lb * 4) / 4;
    return `${Number.isInteger(q) ? q : q.toFixed(2).replace(/0$/, "")} lb`;
  }
  return `${Math.max(1, Math.round(grams / G_PER_OZ))} oz`;
}

/**
 * What to put in the cart (audit round 3, X3): the same container and the same rounding as checkoutCost, so the list
 * and "First trip ≈ $X" always agree. "1 × 16-oz jar", "2 dozen", "1.25 lb".
 */
export function purchaseQuantity(f: Food, edibleGrams: number, price: { packageGrams: number; kind: Food["purchaseUnits"][number]["kind"] }): string {
  const grams = edibleGrams / (1 - f.refusePct / 100);
  if (price.kind === "weight") {
    const lb = Math.max(0.25, Math.ceil((grams / price.packageGrams) * 4 - 1e-9) / 4) * (price.packageGrams / G_PER_LB);
    return `${Number.isInteger(lb) ? lb : lb.toFixed(2).replace(/0$/, "")} lb`;
  }
  const unit = f.purchaseUnits.find((u) => u.kind === price.kind && Math.abs(u.grams - price.packageGrams) < 0.5) ?? f.purchaseUnits[0]!;
  const n = Math.max(1, Math.ceil(grams / price.packageGrams - 1e-9));
  if (/^\d/.test(unit.label)) return `${n} × ${unit.label}`;
  return SIZE_WORDS.test(unit.label) ? `${n}` : `${n} ${plural(unit.label, n)}`;
}

/** `edibleGrams` is the edible amount; packages are bought by purchased weight (edible ÷ (1 − refuse)). */
export function checkoutCost(f: Food, edibleGrams: number, price: { packageGrams: number; packagePrice: number; kind: Food["purchaseUnits"][number]["kind"]; perGram?: number; source?: string }): number {
  const grams = edibleGrams / (1 - f.refusePct / 100);
  if (price.kind === "weight") {
    const units = Math.ceil((grams / price.packageGrams) * 4 - 1e-9) / 4;
    return Math.round(units * price.packagePrice * 100) / 100;
  }
  const n = Math.max(1, Math.ceil(grams / price.packageGrams - 1e-9));
  return Math.round(n * price.packagePrice * 100) / 100;
}
