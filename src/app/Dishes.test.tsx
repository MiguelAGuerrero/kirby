// @vitest-environment jsdom
/** The pantry kit on the List tab: collapsed by default, ticks write `pantryOwned` without a re-solve; hidden without data. */
import { existsSync, readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DishesFileZ, FoodsFileZ } from "../data/schema";
import type { AppData } from "../data/load";
import { defaultProfile } from "../engine/targets";
import { useKirby } from "../store/store";
import { PantryKitSection } from "./Dishes";

const hasData = existsSync("public/data/foods.v1.json") && existsSync("public/data/dishes.v1.json");

function setup(withDishes: boolean) {
  const foods = FoodsFileZ.parse(JSON.parse(readFileSync("public/data/foods.v1.json", "utf8"))).foods;
  const dishes = withDishes ? DishesFileZ.parse(JSON.parse(readFileSync("public/data/dishes.v1.json", "utf8"))) : null;
  const updateProfile = vi.fn((patch: object) => useKirby.setState((s) => ({ profile: { ...s.profile!, ...patch } })));
  useKirby.setState({ data: { foods, dishes } as unknown as AppData, profile: defaultProfile({ cuisines: ["chinese"] }), updateProfile });
  return updateProfile;
}

describe.runIf(hasData)("PantryKitSection", () => {
  afterEach(cleanup);

  it("starts collapsed, then ticks an item as owned without re-solving", async () => {
    const update = setup(true);
    const user = userEvent.setup();
    render(<PantryKitSection />);
    const head = screen.getByRole("button", { name: /Pantry kit · one-time/ });
    expect(head.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByLabelText(/I have this: Soy sauce/)).toBeNull();
    await user.click(head);
    const box = screen.getByLabelText(/I have this: Soy sauce/) as HTMLInputElement;
    expect(box.checked).toBe(false);
    expect(screen.getAllByText("High sodium").length).toBeGreaterThan(0);
    await user.click(box);
    expect(update).toHaveBeenCalledWith({ pantryOwned: ["soy-sauce"] }, { replan: false, record: false });
    expect((screen.getByLabelText(/I have this: Soy sauce/) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText(/One-time cost of what you don't have/)).toBeTruthy();
  });

  it("renders nothing when the dish data didn't load", () => {
    setup(false);
    const { container } = render(<PantryKitSection />);
    expect(container.innerHTML).toBe("");
  });
});
