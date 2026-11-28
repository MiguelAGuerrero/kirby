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
  allergies?: string[];
  supplements?: string[];
  budget?: number;
  condition?: boolean;
}

export async function onboard(page: Page, o: Onboard = {}) {
  await page.goto("/");
  await page.getByRole("link", { name: "Get started" }).click();
  if (o.age) await page.getByLabel("Age", { exact: true }).fill(String(o.age));
  if (o.weightLb) await page.getByLabel("Weight in pounds").fill(String(o.weightLb));
  await page.getByRole("group", { name: "Sex" }).getByRole("button", { name: o.sex ?? "Male", exact: true }).click();
  await page.getByLabel("Activity").selectOption({ label: o.activity ?? "Moderate (training 3–5 days a week)" });
  if (o.lifeStage) await page.getByRole("group", { name: "Life stage" }).getByRole("button", { name: o.lifeStage }).click();
  if (o.condition) await page.getByRole("group", { name: "Health condition" }).getByRole("button", { name: "Yes" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  if (o.goal) await page.getByRole("group", { name: "Goal" }).getByRole("button", { name: new RegExp(o.goal) }).click();
  await page.getByRole("group", { name: "Training" }).getByRole("button", { name: o.training ?? "Strength" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  if (o.pattern) await page.getByRole("group", { name: "Eating pattern" }).getByRole("button", { name: o.pattern }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  for (const a of o.allergies ?? []) await page.getByRole("group", { name: "Allergies" }).getByRole("button", { name: a }).click();
  for (const s of o.supplements ?? []) await page.getByRole("group", { name: "Supplements" }).getByRole("button", { name: s }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  if (o.budget) await page.getByLabel("Or an exact amount").fill(String(o.budget));
  await page.getByRole("button", { name: "Build my week" }).click();
  await expect(page).toHaveURL(/#\/report/);
  await waitForPlan(page);
}

export async function waitForPlan(page: Page) {
  await expect(page.getByRole("region", { name: "At a glance" })).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText("Fine-tuning your week…")).toHaveCount(0, { timeout: 60_000 });
}

export async function groceryNames(page: Page): Promise<string[]> {
  await page.getByRole("tab", { name: "Groceries" }).click();
  return page.getByRole("tabpanel", { name: "Groceries" }).locator("a.list-row > span:first-child").allTextContents();
}
