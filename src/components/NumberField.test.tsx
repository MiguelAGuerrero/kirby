// @vitest-environment jsdom
/**
 * Number fields are typed into one key at a time, so these tests do the same (user-event), never fireEvent.change:
 * a whole-value change hides the bugs where a field rewrites itself between keystrokes.
 */
import { afterEach, describe, expect, it } from "vitest";
import { useState } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { create } from "zustand";
import { NumberField } from "./NumberField";

/** Mirrors how the stepper stores answers: a zustand store, 0 for "not answered", and only in-range targets kept. */
const useStore = create<{ inches: number; kcal: number | undefined; set: (p: Partial<{ inches: number; kcal: number | undefined }>) => void }>((set) => ({
  inches: 0,
  kcal: undefined,
  set: (p) => set(p),
}));

function Inches() {
  const { inches, set } = useStore();
  return <NumberField aria-label="Inches" value={inches || undefined} onValue={(v) => set({ inches: v ?? 0 })} />;
}

function Kcal() {
  const { kcal, set } = useStore();
  return (
    <>
      <NumberField aria-label="Calories" value={kcal} onValue={(v) => set({ kcal: v !== undefined && v >= 1000 && v <= 6000 ? v : undefined })} />
      <button type="button" onClick={() => set({ kcal: undefined })}>Reset</button>
      <output aria-label="saved">{kcal ?? "none"}</output>
    </>
  );
}

describe("NumberField", () => {
  afterEach(cleanup);
  it("can be emptied: no zero that won't delete (the inches bug)", async () => {
    useStore.setState({ inches: 0 });
    const user = userEvent.setup();
    render(<Inches />);
    const f = screen.getByLabelText("Inches") as HTMLInputElement;
    await user.type(f, "7");
    expect(f.value).toBe("7");
    await user.clear(f);
    expect(f.value).toBe("");
    expect(useStore.getState().inches).toBe(0);
    await user.type(f, "0");
    expect(f.value).toBe("0");
    await user.type(f, "{Backspace}11");
    expect(f.value).toBe("11");
    expect(useStore.getState().inches).toBe(11);
  });

  it("keeps partial entries the parent won't save yet (1 → 15 → 150 → 1500)", async () => {
    useStore.setState({ kcal: undefined });
    const user = userEvent.setup();
    render(<Kcal />);
    const f = screen.getByLabelText("Calories") as HTMLInputElement;
    await user.type(f, "1500");
    expect(f.value).toBe("1500");
    expect(screen.getByLabelText("saved").textContent).toBe("1500");
    // Backspacing through an out-of-range value must not wipe the field.
    await user.type(f, "{Backspace}");
    expect(f.value).toBe("150");
    expect(screen.getByLabelText("saved").textContent).toBe("none");
    await user.type(f, "0");
    expect(f.value).toBe("1500");
  });

  it("takes outside changes, like a Reset button", async () => {
    useStore.setState({ kcal: undefined });
    const user = userEvent.setup();
    render(<Kcal />);
    const f = screen.getByLabelText("Calories") as HTMLInputElement;
    await user.type(f, "2200");
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(f.value).toBe("");
    useStore.setState({ kcal: 1800 }); // e.g. a saved answer loaded later
    expect(await screen.findByDisplayValue("1800")).toBe(f);
  });

  it("keeps decimals as typed", async () => {
    function Kg() {
      const [kg, setKg] = useState<number | undefined>(undefined);
      return <NumberField aria-label="Kg" value={kg === undefined ? undefined : Math.round(kg)} onValue={setKg} />;
    }
    const user = userEvent.setup();
    render(<Kg />);
    const f = screen.getByLabelText("Kg") as HTMLInputElement;
    await user.type(f, "75.5");
    expect(f.value).toBe("75.5");
  });
});
