import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { gateOf, TOUR_CARDS, visibleTourCards } from "./foodTour";

const catalog: Array<{ id: string }> = JSON.parse(readFileSync("public/data/foods.v1.json", "utf8")).foods;
const ids = new Set(catalog.map((f) => f.id));

describe("food tour", () => {
  it("only names foods that exist, each at most once", () => {
    const all = TOUR_CARDS.flatMap((c) => c.foods.map((f) => f.id));
    expect(all.filter((id) => !ids.has(id))).toEqual([]);
    expect(new Set(all).size).toBe(all.length);
  });

  it("covers every food except salt", () => {
    const all = new Set(TOUR_CARDS.flatMap((c) => c.foods.map((f) => f.id)));
    expect([...ids].filter((id) => !all.has(id))).toEqual(["salt-iodized"]);
  });

  it("drops foods that aren't allowed, and cards left empty", () => {
    const cards = visibleTourCards(new Set(["eggs", "bananas"]));
    expect(cards.map((c) => c.id)).toEqual(["eggs", "fruit"]);
    expect(cards[1]!.foods.map((f) => f.id)).toEqual(["bananas"]);
  });

  it("reads the gate back from the draft", () => {
    const eggs = TOUR_CARDS.find((c) => c.id === "eggs")!;
    expect(gateOf(eggs, [], [], [])).toBeUndefined();
    expect(gateOf(eggs, ["eggs"], [], [])).toBe("no");
    expect(gateOf(eggs, [], ["eggs"], [])).toBe("yes");
    expect(gateOf(eggs, [], [], ["eggs"])).toBe("yes");
  });
});
