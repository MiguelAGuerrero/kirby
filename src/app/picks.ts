/** Applying a suggestion to the profile (SPEC §5.16). Pure, so the screens stay thin and it can be unit tested. */
import type { Suggestion } from "../engine/suggest";
import type { Profile } from "../engine/types";

/**
 * Picks-only week: a swap replaces the pick, anything else adds a pick.
 * Kirby's week: a swap bans the old food and locks the new one (as "Use" on the food page); anything else locks it in.
 */
export function applySuggestion(p: Profile, s: Suggestion): Partial<Profile> {
  if (p.picks?.only) {
    const ids = p.picks.foodIds.filter((id) => !(s.kind === "cheaper" && id === s.forFoodId) && id !== s.foodId);
    return { picks: { ...p.picks, foodIds: [...ids, s.foodId] } };
  }
  const liked = p.likedFoods.filter((l) => l.foodId !== s.foodId && !(s.kind === "cheaper" && l.foodId === s.forFoodId));
  const banned = s.kind === "cheaper" && s.forFoodId ? [...new Set([...p.bannedFoodIds, s.forFoodId])] : p.bannedFoodIds.filter((id) => id !== s.foodId);
  return { likedFoods: [...liked, { foodId: s.foodId, locked: true }], bannedFoodIds: banned };
}

export const actionLabel = (p: Profile, s: Suggestion) => (s.kind === "cheaper" ? "Use instead" : p.picks?.only ? "Add to my picks" : "Add");
