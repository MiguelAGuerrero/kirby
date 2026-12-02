import { describe, expect, it } from "vitest";
import { defaultProfile } from "../engine/targets";
import type { Suggestion } from "../engine/suggest";
import { actionLabel, applySuggestion } from "./picks";

const swap: Suggestion = { kind: "cheaper", foodId: "peanuts-dry-roasted", forFoodId: "sunflower-seeds", title: "", detail: "" };
const add: Suggestion = { kind: "gap", foodId: "oats-rolled", title: "", detail: "" };

describe("applySuggestion (SPEC §5.16)", () => {
  it("picks-only: a swap replaces the pick, an addition adds one", () => {
    const p = defaultProfile({ picks: { foodIds: ["sunflower-seeds", "eggs"], only: true } });
    expect(applySuggestion(p, swap).picks?.foodIds).toEqual(["eggs", "peanuts-dry-roasted"]);
    expect(applySuggestion(p, add).picks?.foodIds).toEqual(["sunflower-seeds", "eggs", "oats-rolled"]);
    expect(actionLabel(p, add)).toBe("Add to my picks");
  });

  it("Kirby's week: a swap bans the old food and locks the new; an addition locks it in", () => {
    const p = defaultProfile({ bannedFoodIds: ["oats-rolled"] });
    const a = applySuggestion(p, swap);
    expect(a.bannedFoodIds).toContain("sunflower-seeds");
    expect(a.likedFoods).toContainEqual({ foodId: "peanuts-dry-roasted", locked: true });
    const b = applySuggestion(p, add);
    expect(b.bannedFoodIds).not.toContain("oats-rolled"); // adding a banned food lifts the ban
    expect(b.likedFoods).toContainEqual({ foodId: "oats-rolled", locked: true });
    expect(actionLabel(p, swap)).toBe("Use instead");
  });
});
