/** Eat as you go (SPEC §5.19): log from the pantry, build a meal, note food from outside the list. */
import { expect, test } from "@playwright/test";
import { onboard, openTab, waitForPlan } from "./helpers";

test.describe("eat as you go", () => {
  test.beforeEach(async ({ page }) => {
    await onboard(page, { budget: 70 });
    await waitForPlan(page);
    await openTab(page, "List");
    await page.getByRole("button", { name: "Done shopping" }).click();
    await expect(page).toHaveURL(/#\/kitchen$/);
  });

  test("the pantry starts at Done shopping and the week holds on day 1", async ({ page }) => {
    const today = page.getByRole("region", { name: "Today" });
    await expect(today).toContainText(/Day 1 of 7/);
    await expect(today.getByRole("progressbar", { name: "Protein" })).toHaveAttribute("aria-valuenow", "0");
    await expect(today.getByRole("status")).toHaveText(/still covers the rest of the week/, { timeout: 30_000 });
  });

  test("logging a food counts it and survives a reload", async ({ page }) => {
    const today = page.getByRole("region", { name: "Today" });
    await today.getByRole("button", { name: "Log food" }).click();
    const sheet = page.getByRole("dialog", { name: "Log food" });
    await sheet.getByRole("list", { name: "Your pantry" }).getByRole("listitem").first().getByRole("button").first().click();
    await sheet.getByRole("button", { name: "Log 1 food" }).click();
    await expect(today.getByLabel("Eaten today")).toContainText("Meal 1");
    expect(Number(await today.getByRole("progressbar", { name: "Calories" }).getAttribute("aria-valuenow"))).toBeGreaterThan(0);
    await page.reload();
    await openTab(page, "Kitchen");
    await expect(page.getByRole("region", { name: "Today" }).getByLabel("Eaten today")).toContainText("Meal 1", { timeout: 60_000 });
  });

  test("build a meal from one food, then log it", async ({ page }) => {
    const today = page.getByRole("region", { name: "Today" });
    await today.getByRole("button", { name: "Build a meal" }).click();
    const sheet = page.getByRole("dialog", { name: "Build a meal" });
    await sheet.getByRole("list", { name: "Start with" }).getByRole("listitem").first().getByRole("button").first().click();
    await sheet.getByRole("button", { name: "Build my meal" }).click();
    const ideas = sheet.getByRole("list", { name: "Meal ideas" }).getByRole("listitem");
    await expect(ideas.first()).toBeVisible({ timeout: 30_000 });
    await ideas.first().click();
    await expect(sheet).toContainText(/This meal: \d+ g protein/);
    await sheet.getByRole("button", { name: "I ate this" }).click();
    await expect(today.getByLabel("Eaten today")).toContainText("Meal 1");
  });

  test("amounts step in kitchen units, meals a day and what you bought can change", async ({ page }) => {
    const today = page.getByRole("region", { name: "Today" });
    await today.getByRole("group", { name: "Meals a day" }).getByRole("button", { name: "4" }).click();
    await today.getByRole("button", { name: "Log food" }).click();
    const sheet = page.getByRole("dialog", { name: "Log food" });
    await expect(sheet.getByRole("group", { name: "Which meal" }).getByRole("button", { name: "Meal 4" })).toBeVisible();
    const row = sheet.getByRole("list", { name: "Your pantry" }).getByRole("listitem").first();
    await row.getByRole("button").first().click();
    const amount = row.getByLabel(/ amount$/);
    const before = await amount.textContent();
    await row.getByRole("button", { name: /^More / }).click();
    await expect(amount).not.toHaveText(before!);
    await expect(row.getByRole("button", { name: "Usual" })).toBeVisible();
    await sheet.getByRole("button", { name: "Done" }).click();
    await today.getByRole("button", { name: "What you bought" }).click();
    const bought = page.getByRole("dialog", { name: "What you bought" }).getByRole("list", { name: "Bought" }).getByRole("listitem");
    const n = await bought.count();
    await bought.first().getByRole("button", { name: /^Remove / }).click();
    await expect(bought).toHaveCount(n - 1);
  });

  test("food from outside the list is noted, not counted", async ({ page }) => {
    const today = page.getByRole("region", { name: "Today" });
    await today.getByRole("button", { name: "Log food" }).click();
    await page.getByRole("dialog", { name: "Log food" }).getByRole("button", { name: "Something not on your list" }).click();
    const sheet = page.getByRole("dialog", { name: "Not on your list" });
    await sheet.getByLabel("What was it?").fill("Pizza slice");
    await sheet.getByRole("button", { name: "Note it" }).click();
    await expect(today).toContainText("Not counted: Pizza slice");
    await expect(today.getByRole("progressbar", { name: "Calories" })).toHaveAttribute("aria-valuenow", "0");
  });
});
