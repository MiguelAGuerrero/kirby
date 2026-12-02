import type { Food } from "../data/schema";
import { listLabel, packWord } from "../app/format";

/** The list name: short label, then a small pack tag (Canned / Frozen / Dry) for anything not sold fresh. */
export function FoodName({ food }: { food: Pick<Food, "name" | "kitchen"> }) {
  const pack = packWord(food);
  return (
    <>
      {listLabel(food)}
      {pack && <>{" "}<span className="pack-tag">{pack}</span></>}
    </>
  );
}
