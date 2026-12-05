import { expect, type Page } from "@playwright/test";

export interface Onboard {
  age?: number;
  weightLb?: number;
  sex?: "Male" | "Female";
  activity?: string;
  lifeStage?: "Neither" | "Pregnant" | "Nursing";
  goal?: "Lose fat" | "Maintain" | "Build muscle";
  training?: "None" | "Cardio" | "Strength" | "Mixed";
  pattern?: "Everything" | "Pescatarian" | "Vegetarian" | "Vegan";
  /** Chip labels in "What do you like to cook and eat?" (Step 4). */
  cuisines?: string[];
  /** "Same things most days" or "I like variety" (the default). */
  rhythm?: string;
  allergies?: string[];
  supplements?: string[];
  budget?: number;
  condition?: boolean;
  members?: Array<{ label?: string; age: number; sex: "Male" | "Female"; lb: number; ft: number; inch: number }>;
  trips?: 1 | 2;
  freezer?: boolean;
}

/** `planTimeout`: how long to wait for the plan (reproducible solves are slower than the interactive time limits). */
export async function onboard(page: Page, o: Onboard = {}, planTimeout?: number) {
  await page.goto("/");
  await page.getByRole("link", { name: "Get started" }).click();
  await fillBody(page, o);
  await page.getByRole("group", { name: "Sex" }).getByRole("button", { name: o.sex ?? "Male", exact: true }).click();
  await page.getByLabel("Activity").selectOption({ label: o.activity ?? "Moderate (training 3–5 days a week)" });
  if (o.lifeStage) await page.getByRole("group", { name: "Life stage" }).getByRole("button", { name: o.lifeStage }).click();
  if (o.condition) await page.getByRole("group", { name: "Health condition" }).getByRole("button", { name: "Yes" }).click();
  if (o.members?.length) {
    await page.getByRole("group", { name: "Household" }).getByRole("button", { name: "Me and others" }).click();
    for (const m of o.members) {
      await page.getByRole("button", { name: "Add a person" }).click();
      const form = page.getByRole("group", { name: "Person details" });
      if (m.label) await form.getByLabel("Name or label (optional)").fill(m.label);
      await form.getByLabel("Their age").fill(String(m.age));
      await form.getByLabel("Their weight in pounds").fill(String(m.lb));
      await form.getByLabel("Their height, feet").fill(String(m.ft));
      await form.getByLabel("Their height, inches").fill(String(m.inch));
      await form.getByRole("group", { name: "Their sex" }).getByRole("button", { name: m.sex, exact: true }).click();
      await form.getByRole("button", { name: "Save person" }).click();
    }
  }
  await page.getByRole("button", { name: "Continue" }).click();
  if (o.goal) await page.getByRole("group", { name: "Goal" }).getByRole("button", { name: new RegExp(o.goal) }).click();
  await page.getByRole("group", { name: "Training" }).getByRole("button", { name: o.training ?? "Strength" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  if (o.pattern) await page.getByRole("group", { name: "Eating pattern" }).getByRole("button", { name: o.pattern }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  for (const c of o.cuisines ?? []) await page.getByRole("group", { name: "What do you like to cook and eat?" }).getByRole("button", { name: new RegExp(`^${c.replace(/[&()]/g, "\\$&")}:`) }).click();
  if (o.rhythm) await page.getByRole("group", { name: "Do you eat the same things every day, or like variety?" }).getByRole("button", { name: new RegExp(`^${o.rhythm}:`) }).click();
  for (const a of o.allergies ?? []) await page.getByRole("group", { name: "Allergies" }).getByRole("button", { name: a }).click();
  await toWrapUp(page);
  for (const s of o.supplements ?? []) await page.getByRole("group", { name: "Supplements" }).getByRole("button", { name: s }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  if (o.budget) await page.getByLabel("Or an exact amount").fill(String(o.budget));
  if (o.trips === 2) await page.getByRole("group", { name: "Shopping trips" }).getByRole("button", { name: "Twice a week" }).click();
  if (o.freezer === false) await page.getByRole("group", { name: "Freezer" }).getByRole("button", { name: "No", exact: true }).click();
  await page.getByRole("button", { name: "Build my week" }).click();
  await expect(page).toHaveURL(/#\/report/);
  await waitForPlan(page, planTimeout);
}

/** Allergies done: take the "Surprise me" path to the wrap-up (supplements, search). */
export async function toWrapUp(page: Page) {
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("group", { name: "How to pick foods" }).getByRole("button", { name: /Surprise me/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
}

export async function waitForPlan(page: Page, timeout = 60_000) {
  await expect(page.getByRole("region", { name: "At a glance" })).toBeVisible({ timeout });
  await expect(page.getByText("Fine-tuning your week…")).toHaveCount(0, { timeout });
}

export type TabName = "Week" | "List" | "Kitchen" | "Foods";

/** Switch tabs from the bar at the bottom. The List tab's name can carry a count ("15 left to buy List"). */
export async function openTab(page: Page, name: TabName) {
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: new RegExp(`${name}$`) }).click();
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: new RegExp(`${name}$`) })).toHaveAttribute("aria-current", "page");
}

export const groceries = (page: Page) => page.getByRole("region", { name: "Groceries" });

/** Opens the List tab (and stays there) and returns the food names on it. */
export async function groceryNames(page: Page): Promise<string[]> {
  await openTab(page, "List");
  await expect(groceries(page).locator("[data-food-name]").first()).toBeVisible();
  return groceries(page).locator("[data-food-name]").allTextContents();
}

/** The notes on the week ("Heads up") open from a pill on the Week tab. */
export async function openNotes(page: Page) {
  await page.getByRole("button", { name: /notes? on this week$/ }).click();
  return page.getByRole("dialog", { name: "Heads up" });
}

/** Step 1 body stats start empty (journey audit P1), so every onboarding fills them. */
export async function fillBody(page: Page, o: Pick<Onboard, "age" | "weightLb"> = {}) {
  await page.getByLabel("Age", { exact: true }).fill(String(o.age ?? 30));
  await page.getByLabel("Weight in pounds").fill(String(o.weightLb ?? 154));
  await page.getByLabel("Height, feet").fill("5");
  await page.getByLabel("Height, inches").fill("6");
}
