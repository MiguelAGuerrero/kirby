// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { RangeBar, Seg, SegmentedRing, Sheet } from "./visuals";

describe("visuals", () => {
  it("segmented ring draws one segment per target with a text label", () => {
    const { container } = render(<SegmentedRing met={21} total={24} label="21 of 24 targets met" />);
    expect(screen.getByRole("img", { name: "21 of 24 targets met" })).toBeTruthy();
    expect(container.querySelectorAll("path").length).toBe(24);
  });
  it("range bar never stops at 100% and shows a hatched zone above the upper limit", () => {
    const { container } = render(<RangeBar value={46} target={38} label="Fiber 46 of 38 g" />);
    const fill = container.querySelector(".fill") as HTMLElement;
    const tick = container.querySelector(".tick") as HTMLElement;
    expect(parseFloat(fill.style.width)).toBeGreaterThan(parseFloat(tick.style.left));
    const lim = render(<RangeBar value={2080} max={2300} label="Sodium" />);
    expect(lim.container.querySelector(".hatch")).toBeTruthy();
    expect(lim.container.querySelector(".dot")).toBeTruthy();
  });
  it("segmented control exposes pressed state", () => {
    let v = "a";
    render(<Seg label="Pick" value="a" options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} onChange={(x) => (v = x)} />);
    fireEvent.click(screen.getByRole("button", { name: "B" }));
    expect(v).toBe("b");
    expect(screen.getByRole("button", { name: "A" }).getAttribute("aria-pressed")).toBe("true");
  });
  it("a sheet focuses its first field, not Done", () => {
    render(
      <Sheet title="Add a price" onClose={() => undefined}>
        <label>
          Price
          <input />
        </label>
      </Sheet>,
    );
    expect(document.activeElement).toBe(screen.getByLabelText("Price"));
  });
});
