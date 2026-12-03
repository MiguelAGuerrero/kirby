// @vitest-environment jsdom
/** The cuisine question (SPEC §5.14; research doc §3.4, §4.2): Anything is exclusive, chips are real toggle buttons. */
import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { useState } from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CUISINE_IDS, DishesFileZ, type CuisineId } from "../data/schema";
import { CuisineLeanChoice, CuisineQuestion, cuisineOptions, cuisineSummary, toggleCuisine, CUISINE_QUESTION } from "./Cuisines";
import type { Profile } from "../engine/types";

const dishes = DishesFileZ.parse(JSON.parse(readFileSync(resolve(process.cwd(), "public/data/dishes.v1.json"), "utf8")));
const options = cuisineOptions(dishes);
const order = options.map((o) => o.id);

describe("toggleCuisine", () => {
  it("picking a cuisine leaves Anything; picking Anything clears the cuisines", () => {
    expect(toggleCuisine([], "italian", order)).toEqual(["italian"]);
    expect(toggleCuisine(["italian", "chinese"], "anything", order)).toEqual([]);
    expect(toggleCuisine([], "anything", order)).toEqual([]);
  });
  it("unpicking the last cuisine is Anything again", () => {
    expect(toggleCuisine(["italian"], "italian", order)).toEqual([]);
    expect(toggleCuisine(["italian", "chinese"], "italian", order)).toEqual(["chinese"]);
  });
  it("keeps chip order whatever the tap order, with no limit on picks", () => {
    expect(toggleCuisine(["chinese"], "american-classics", order)).toEqual(["american-classics", "chinese"]);
    const all = CUISINE_IDS.reduce<CuisineId[]>((acc, id) => toggleCuisine(acc, id, order), []);
    expect(all).toEqual(order);
  });
});

describe("cuisine options and summary", () => {
  it("come from the dish data in geographic chip order, with no group-of-people words", () => {
    expect(order).toEqual([...CUISINE_IDS]);
    const text = options.map((o) => `${o.label} ${o.hint}`).join(" ").toLowerCase();
    for (const bad of ["ethnic", "oriental", "exotic", "authentic", "heritage", "latino", "hispanic", "asian food", "international"]) expect(text).not.toContain(bad);
    expect(options.map((o) => o.label)).not.toContain("Asian");
  });
  it("no dish data, no question", () => {
    expect(cuisineOptions(null)).toEqual([]);
    const { container } = render(<CuisineQuestion value={[]} onChange={() => {}} options={[]} />);
    expect(container.innerHTML).toBe("");
  });
  it("summarizes as Anything or the picked labels in chip order", () => {
    expect(cuisineSummary([], options)).toBe("Anything");
    expect(cuisineSummary(undefined, options)).toBe("Anything");
    expect(cuisineSummary(["chinese", "italian"], options)).toBe("Italian, Chinese");
  });
});

function Harness({ start = [] as CuisineId[], onSaved }: { start?: CuisineId[]; onSaved: (v: CuisineId[]) => void }) {
  const [v, setV] = useState<CuisineId[]>(start);
  return <CuisineQuestion value={v} onChange={(x) => { setV(x); onSaved(x); }} options={options} anythingHint={dishes.anything.hint} />;
}

describe("CuisineQuestion", () => {
  afterEach(cleanup);
  const pressed = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name.replace(/[&()]/g, "\\$&")}:`) }).getAttribute("aria-pressed");

  it("asks about cooking and eating, with Anything pressed by default", () => {
    render(<Harness onSaved={() => {}} />);
    const group = screen.getByRole("group", { name: CUISINE_QUESTION });
    expect(within(group).getAllByRole("button")).toHaveLength(12);
    expect(pressed("Anything")).toBe("true");
    expect(pressed("Italian")).toBe("false");
    expect(screen.getByRole("button", { name: "Italian: pasta, minestrone, frittata" })).toBeTruthy();
    expect(screen.getByText(/Pick any/)).toBeTruthy();
  });

  it("selecting cuisines deselects Anything and vice versa (mouse and keyboard)", async () => {
    let saved: CuisineId[] = [];
    const user = userEvent.setup();
    render(<Harness onSaved={(v) => (saved = v)} />);
    await user.click(screen.getByRole("button", { name: /^Italian:/ }));
    expect(saved).toEqual(["italian"]);
    expect(pressed("Anything")).toBe("false");
    expect(pressed("Italian")).toBe("true");
    // Keyboard: Tab to the next chip and press Space / Enter.
    await user.tab();
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^Mediterranean & Middle Eastern:/);
    await user.keyboard(" ");
    expect(saved).toEqual(["italian", "mediterranean-middle-eastern"]);
    await user.click(screen.getByRole("button", { name: /^Anything:/ }));
    expect(saved).toEqual([]);
    expect(pressed("Anything")).toBe("true");
    expect(pressed("Italian")).toBe("false");
  });

  it("unpressing the last cuisine presses Anything again", async () => {
    let saved: CuisineId[] = ["chinese"];
    const user = userEvent.setup();
    render(<Harness start={["chinese"]} onSaved={(v) => (saved = v)} />);
    expect(pressed("Anything")).toBe("false");
    await user.click(screen.getByRole("button", { name: /^Chinese:/ }));
    expect(saved).toEqual([]);
    expect(pressed("Anything")).toBe("true");
  });
});

describe("CuisineLeanChoice", () => {
  afterEach(cleanup);
  it("three stops, Moderately by default", async () => {
    let lean: Profile["cuisineLean"] | null = null;
    const user = userEvent.setup();
    render(<CuisineLeanChoice value={undefined} onChange={(v) => (lean = v)} />);
    const group = screen.getByRole("group", { name: "Lean toward my dishes" });
    expect(within(group).getAllByRole("button").map((b) => b.textContent)).toEqual(["Lightly", "Moderately", "Strongly"]);
    expect(within(group).getByRole("button", { name: "Moderately" }).getAttribute("aria-pressed")).toBe("true");
    await user.click(within(group).getByRole("button", { name: "Strongly" }));
    expect(lean).toBe("strong");
  });
});
