/** How a food is sold, for the package icon: one of six kinds, a size and a count. */
import type { Food } from "../data/schema";
import { formOf } from "../engine/forms";
import { storageOf } from "../engine/storage";
import type { BlueprintItem } from "../engine/types";

/** Pre-packaged: bag, can, container, frozen. Loose: whole (count it) or weight (weigh it). */
export type PackKind = "bag" | "can" | "container" | "frozen" | "whole" | "weight";
export interface PackInfo {
  kind: PackKind;
  /** Packages or pieces to take; 1 for foods sold by weight. */
  count: number;
  /** "14.75 oz", "12 ct", "1 gal", "2.25 lb"; empty when the piece has no size ("3 apples"). */
  size: string;
}

type Unit = Pick<Food["purchaseUnits"][number], "label" | "kind">;

export function packKind(f: Food, unit: Unit): PackKind {
  if (unit.kind === "weight") return "weight";
  if (unit.kind === "item") return "whole";
  if (/\bcan\b/i.test(unit.label) || formOf(f) === "canned") return "can";
  if (storageOf(f) === "freezer" || /\bfrozen\b/i.test(f.name)) return "frozen";
  if (/\b(bag|sack)\b/i.test(unit.label)) return "bag";
  return "container";
}

/** The size printed on a purchase unit, shortened for the icon's strip. */
export function packSize(label: string): string {
  const l = label.trim().toLowerCase();
  if (/^dozen\b/.test(l)) return "12 ct";
  if (l === "gallon") return "1 gal";
  if (l === "half gallon") return "½ gal";
  const paren = /\((\d+(?:\.\d+)?)\s*(lb|oz|g|kg)\)/.exec(l);
  if (paren) return `${paren[1]} ${paren[2]}`;
  const m = /^(\d+(?:\.\d+)?)[- ]?(fl oz|oz|lb|g|kg|ml|l|count|pack|ct)\b/.exec(l);
  if (m) return `${m[1]} ${m[2] === "count" || m[2] === "pack" ? "ct" : m[2]}`;
  return l === "bunch" ? "bunch" : "";
}

const leadingNumber = (text: string) => {
  const m = /^(\d+(?:\.\d+)?)/.exec(text.trim());
  return m ? Number(m[1]) : null;
};

/** What the icon shows for a line of the shopping list. */
export function packFor(f: Food, item: Pick<BlueprintItem, "packs" | "buyQty" | "displayQty">, price?: { packageGrams: number; kind: Unit["kind"]; label?: string }): PackInfo {
  const first = item.packs?.[0];
  const preset = first ? f.purchaseUnits.find((u) => u.label === first.label) : price ? f.purchaseUnits.find((u) => u.kind === price.kind && Math.abs(u.grams - price.packageGrams) < 0.5) : undefined;
  const unit: Unit = preset ?? (first ? { label: first.label, kind: "package" } : price?.label ? { label: price.label, kind: price.kind } : f.purchaseUnits[0]!);
  const kind = packKind(f, unit);
  const qty = (item.buyQty ?? item.displayQty).replace(/ (each trip|a week)$/, "");
  if (kind === "weight") return { kind, count: 1, size: qty };
  const count = first?.count ?? Math.max(1, Math.round(leadingNumber(qty) ?? 1));
  return { kind, count, size: packSize(unit.label) };
}

const KIND_WORD: Record<PackKind, string> = { bag: "bag", can: "can", container: "container", frozen: "frozen pack", whole: "whole", weight: "by weight" };
/** Spoken form of the icon: "2 × 12 ct container", "2.25 lb by weight", "3 whole". */
export function packLabel(p: PackInfo): string {
  if (p.kind === "weight") return `${p.size} by weight`;
  if (p.kind === "whole") return `${p.count} whole${p.size ? ` (${p.size})` : ""}`;
  return `${p.count} × ${p.size ? `${p.size} ` : ""}${KIND_WORD[p.kind]}`;
}
