import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { acknowledge, sceneFoodIds, TOUR_SCENES, visibleTourScenes } from "./foodTour";

const catalog: Array<{ id: string }> = JSON.parse(readFileSync("public/data/foods.v1.json", "utf8")).foods;
const ids = new Set(catalog.map((f) => f.id));

describe("food conversation", () => {
  it("only names foods that exist, each at most once", () => {
    const all = TOUR_SCENES.flatMap(sceneFoodIds);
    expect(all.filter((id) => !ids.has(id))).toEqual([]);
    expect(new Set(all).size).toBe(all.length);
  });

  it("covers every food except salt", () => {
    const all = new Set(TOUR_SCENES.flatMap(sceneFoodIds));
    expect([...ids].filter((id) => !all.has(id))).toEqual(["salt-iodized"]);
  });

  it("drops foods that aren't allowed, and scenes left empty", () => {
    const scenes = visibleTourScenes(new Set(["eggs", "bananas"]));
    expect(scenes.map((s) => s.id)).toEqual(["breakfast", "fruit"]);
    expect(sceneFoodIds(scenes[1]!)).toEqual(["bananas"]);
  });

  it("acknowledges by how much was picked", () => {
    expect(acknowledge(0, 0)).toBe("No problem.");
    expect(acknowledge(5, 0)).toBe("Great list.");
  });
});
