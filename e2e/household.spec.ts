import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { onboard, waitForPlan } from "./helpers";

test.describe("households, trips and Change it up", () => {
  test("a household with a child plans one shared basket and explains the rules", async ({ page }) => {
    await onboard(page, { budget: 120, training: "None", members: [{ label: "Maya", age: 7, sex: "Female", lb: 50, ft: 4, inch: 0 }] });
    const glance = page.getByRole("region", { name: "At a glance" });
    await expect(glance.getByText(/For 2 people · [\d,]+ kcal\/day \(You [\d,]+ · Maya [\d,]+\)/)).toBeVisible();
    await expect(page.getByText("Seafood sized for children")).toBeVisible();
  });

  test("a toddler can't be added", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Get started" }).click();
    await page.getByRole("group", { name: "Household" }).getByRole("button", { name: "Me and others" }).click();
    await page.getByRole("button", { name: "Add a person" }).click();
    const form = page.getByRole("group", { name: "Person details" });
    await form.getByLabel("Their age").fill("2");
    await form.getByLabel("Their weight in pounds").fill("28");
    await form.getByLabel("Their height, feet").fill("2");
    await form.getByRole("button", { name: "Save person" }).click();
    await expect(form.getByRole("alert")).toContainText("under 4");
  });

  test("shopping twice a week splits fresh food and shows what to eat first", async ({ page }) => {
    await onboard(page, { budget: 70, trips: 2 });
    await expect(page.getByText(/Two trips: fresh items marked “each trip”/)).toBeVisible();
    await expect(page.getByRole("tabpanel", { name: "Groceries" }).getByText(/each trip/).first()).toBeVisible();
  });

  test("no freezer: short-lived foods carry an eat-first note", async ({ page }) => {
    await onboard(page, { budget: 70, freezer: false });
    await expect(page.getByRole("note", { name: "Eat first" })).toBeVisible();
  });

  test("Change it up swaps foods, shows the difference and can go back", async ({ page }) => {
    await onboard(page, { budget: 80 });
    await page.getByRole("button", { name: "Change it up" }).click();
    await waitForPlan(page);
    const glance = page.getByRole("region", { name: "At a glance" });
    await expect(glance.getByText(/\d+ new foods? · \d+ kept/)).toBeVisible({ timeout: 60_000 });
    await page.getByRole("button", { name: "Back to my usual plan" }).click();
    await waitForPlan(page);
    await expect(page.getByRole("button", { name: "Back to my usual plan" })).toHaveCount(0);
  });

  test("household editor in Settings has no serious accessibility violations", async ({ page }) => {
    await onboard(page, { budget: 70 });
    await page.getByRole("link", { name: "Settings" }).first().click();
    await page.getByRole("button", { name: "Add a person" }).click();
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
  });
});
