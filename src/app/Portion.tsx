import type { BlueprintItem } from "../engine/types";
import { portionLine, portionSourceText } from "./format";

/**
 * The food's real-world portion (SPEC §5.14 "Portions"): one line, expandable to its source. Food-centred only: it
 * says how big a serving of this food is and how many the week's amount makes, never which dish or day gets it.
 */
export function PortionLine({ item, period = "weekly", indent }: { item: Pick<BlueprintItem, "portionG" | "portionsPerWeek" | "portionFrom" | "portionSource" | "portionRef">; period?: "weekly" | "biweekly" | "monthly"; indent?: number }) {
  const text = portionLine(item, period);
  if (!text) return null;
  return (
    <details className="portion" style={indent ? { paddingLeft: indent } : undefined}>
      <summary className="small">{text}</summary>
      <span className="xsmall muted portion-src">
        {portionSourceText(item)} A typical amount for one person in everyday dishes, weighed as you buy it. Use it however you like.
      </span>
    </details>
  );
}
