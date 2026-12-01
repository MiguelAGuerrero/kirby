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
import { NumberField, sanitizeNumber } from "./NumberField";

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
      return <NumberField aria-label="Kg" decimals={1} value={kg === undefined ? undefined : Math.round(kg)} onValue={setKg} />;
    }
    const user = userEvent.setup();
    render(<Kg />);
    const f = screen.getByLabelText("Kg") as HTMLInputElement;
    await user.type(f, "75.5");
    expect(f.value).toBe("75.5");
  });

  it("is a text box with a number keyboard, not type=number (no scroll-wheel or arrow-key changes, no spinners)", () => {
    render(<NumberField aria-label="A" value={undefined} onValue={() => undefined} />);
    render(<NumberField aria-label="B" decimals={1} value={undefined} onValue={() => undefined} />);
    expect(screen.getByLabelText("A").getAttribute("type")).toBe("text");
    expect(screen.getByLabelText("A").getAttribute("inputmode")).toBe("numeric");
    expect(screen.getByLabelText("B").getAttribute("inputmode")).toBe("decimal");
  });

  it("lets in only characters that make sense", async () => {
    const got: Array<number | undefined> = [];
    const user = userEvent.setup();
    render(<NumberField aria-label="Weight" decimals={1} value={undefined} onValue={(v) => got.push(v)} />);
    const f = screen.getByLabelText("Weight") as HTMLInputElement;
    await user.type(f, "1a6e5-");
    expect(f.value).toBe("165");
    await user.type(f, ",55");
    expect(f.value).toBe("165.5"); // comma is the decimal point; one decimal place here
    expect(got.at(-1)).toBe(165.5);
    await user.clear(f);
    await user.click(f);
    await user.paste("$85");
    expect(f.value).toBe("85");
  });
});

describe("sanitizeNumber", () => {
  it("keeps digits and, when allowed, one decimal point", () => {
    expect(sanitizeNumber("1e3")).toBe("13");
    expect(sanitizeNumber("-5")).toBe("5");
    expect(sanitizeNumber("5.5")).toBe("55");
    expect(sanitizeNumber("5.5.5", 2)).toBe("5.55");
    expect(sanitizeNumber("12,345", 2)).toBe("12.34");
    expect(sanitizeNumber("$1,000")).toBe("1000");
    expect(sanitizeNumber(" 7 ")).toBe("7");
  });
});

