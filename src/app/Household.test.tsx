// @vitest-environment jsdom
/** The household form is typed into key by key (user-event), the way people use it. */
import { afterEach, describe, expect, it } from "vitest";
import { useState } from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HouseholdEditor } from "./Household";
import type { HouseholdMember } from "../engine/types";

function Harness({ onSaved }: { onSaved: (m: HouseholdMember[]) => void }) {
  const [members, setMembers] = useState<HouseholdMember[]>([]);
  return <HouseholdEditor members={members} onChange={(m) => { setMembers(m); onSaved(m); }} />;
}

describe("household form fields", () => {
  afterEach(cleanup);

  it("every field starts empty and takes typed input; inches can be left blank", async () => {
    let saved: HouseholdMember[] = [];
    const user = userEvent.setup();
    render(<Harness onSaved={(m) => (saved = m)} />);
    await user.click(screen.getByRole("button", { name: "Add a person" }));
    const form = screen.getByRole("group", { name: "Person details" });
    const field = (name: string) => within(form).getByLabelText(name) as HTMLInputElement;
    for (const name of ["Name or label (optional)", "Their age", "Their weight in pounds", "Their height, feet", "Their height, inches"]) {
      expect(field(name).value, name).toBe("");
    }
    await user.type(field("Name or label (optional)"), "Maya");
    await user.type(field("Their age"), "34");
    await user.type(field("Their weight in pounds"), "142.5");
    await user.type(field("Their height, feet"), "5");
    await user.type(field("Their height, inches"), "7");
    expect(field("Name or label (optional)").value).toBe("Maya");
    expect(field("Their age").value).toBe("34");
    expect(field("Their weight in pounds").value).toBe("142.5");
    expect(field("Their height, inches").value).toBe("7");
    await user.clear(field("Their height, inches"));
    expect(field("Their height, inches").value).toBe("");
    await user.selectOptions(within(form).getByLabelText("Their activity"), "moderate");
    await user.click(within(form).getByRole("button", { name: "Save person" }));
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ label: "Maya", ageYears: 34, heightCm: 152, activity: "moderate" }); // 5 ft 0 in
  });

  it("editing a saved person can change every number", async () => {
    let saved: HouseholdMember[] = [];
    const user = userEvent.setup();
    render(<Harness onSaved={(m) => (saved = m)} />);
    await user.click(screen.getByRole("button", { name: "Add a person" }));
    let form = screen.getByRole("group", { name: "Person details" });
    await user.type(within(form).getByLabelText("Their age"), "40");
    await user.type(within(form).getByLabelText("Their weight in pounds"), "180");
    await user.type(within(form).getByLabelText("Their height, feet"), "6");
    await user.type(within(form).getByLabelText("Their height, inches"), "1");
    await user.click(within(form).getByRole("button", { name: "Save person" }));
    await user.click(screen.getByRole("button", { name: /^Edit / }));
    form = screen.getByRole("group", { name: "Person details" });
    for (const [name, v] of [["Their age", "41"], ["Their weight in pounds", "175"], ["Their height, feet", "5"], ["Their height, inches", "11"]] as const) {
      const f = within(form).getByLabelText(name) as HTMLInputElement;
      await user.clear(f);
      expect(f.value, name).toBe("");
      await user.type(f, v);
      expect(f.value, name).toBe(v);
    }
    await user.click(within(form).getByRole("button", { name: "Save person" }));
    expect(saved[0]).toMatchObject({ ageYears: 41, heightCm: 180 });
  });

  it("points at the field to fix, and the message clears once it's fixed", async () => {
    const user = userEvent.setup();
    render(<Harness onSaved={() => undefined} />);
    await user.click(screen.getByRole("button", { name: "Add a person" }));
    const form = screen.getByRole("group", { name: "Person details" });
    const field = (name: string) => within(form).getByLabelText(name) as HTMLInputElement;
    await user.type(field("Their age"), "30");
    await user.type(field("Their weight in pounds"), "150");
    await user.type(field("Their height, feet"), "5");
    await user.type(field("Their height, inches"), "14");
    await user.click(within(form).getByRole("button", { name: "Save person" }));
    expect(within(form).getByRole("alert").textContent).toBe("Enter inches from 0 to 11.");
    expect(field("Their height, inches").getAttribute("aria-invalid")).toBe("true");
    expect(field("Their age").getAttribute("aria-invalid")).toBeNull();
    await user.type(field("Their height, inches"), "{Backspace}");
    expect(within(form).queryByRole("alert")).toBeNull();
    expect(field("Their height, inches").getAttribute("aria-invalid")).toBeNull();
  });

  it("number boxes ignore letters and symbols", async () => {
    const user = userEvent.setup();
    render(<Harness onSaved={() => undefined} />);
    await user.click(screen.getByRole("button", { name: "Add a person" }));
    const form = screen.getByRole("group", { name: "Person details" });
    const age = within(form).getByLabelText("Their age") as HTMLInputElement;
    await user.type(age, "3x4.");
    expect(age.value).toBe("34");
    expect(age.getAttribute("type")).toBe("text");
    expect(age.getAttribute("inputmode")).toBe("numeric");
  });
});

