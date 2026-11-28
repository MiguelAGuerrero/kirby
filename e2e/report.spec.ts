import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { groceryNames, onboard, waitForPlan } from "./helpers";

test.describe("report", () => {
  test("at a glance, tabs and nutrient detail", async ({ page }) => {
    await onboard(page, { budget: 70 });
    const glance = page.getByRole("region", { name: "At a glance" });
    await expect(glance.getByText(/ of \$70\.00 \/ week/)).toBeVisible();
    await expect(glance.getByText(/First trip ≈ \$[\d.]+ in whole packages/)).toBeVisible();
    await page.getByRole("tab", { name: "Nutrients" }).click();
    await expect(page.getByText(/Needs attention/)).toBeVisible();
    await page.getByRole("button", { name: /targets met/ }).click();
    await expect(page.getByRole("tabpanel", { name: "Nutrients" }).getByText("Vitamin C", { exact: true })).toBeVisible();
  });

  test("a tight budget surfaces trade-offs with costs", async ({ page }) => {
    await onboard(page, { budget: 25, weightLb: 200, training: "Strength" });
    await expect(page.getByRole("radiogroup", { name: "Trade-off" })).toBeVisible({ timeout: 90_000 });
    await expect(page.getByText("Stretch budget")).toBeVisible();
  });

  test("adjusting the budget re-plans and offers undo", async ({ page }) => {
    await onboard(page, { budget: 70 });
    await page.getByRole("button", { name: "Adjust" }).click();
    const sheet = page.getByRole("dialog", { name: "Adjust" });
    await sheet.getByRole("slider").first().fill("120");
    await sheet.getByRole("button", { name: "Done" }).click();
    await waitForPlan(page);
    await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await waitForPlan(page);
    await expect(page.getByRole("region", { name: "At a glance" }).getByText(/of \$70\.00/)).toBeVisible();
  });

  test("vegan notes are grouped into one row with sources", async ({ page }) => {
    await onboard(page, { pattern: "Vegan", budget: 60 });
    const row = page.getByRole("button", { name: /things to know as a vegan/ });
    await expect(row).toBeVisible();
    await row.click();
    await expect(page.getByText(/Mix your proteins over the day/)).toBeVisible();
  });

  test("pregnant pescatarian: no caution foods, seafood handled as info", async ({ page }) => {
    await onboard(page, { sex: "Female", lifeStage: "Pregnant", pattern: "Pescatarian", training: "None", weightLb: 150, budget: 80 });
    const names = (await groceryNames(page)).join(" | ").toLowerCase();
    expect(names).not.toContain("liver");
    expect(names).not.toContain("albacore");
    await expect(page.getByText(/Foods to avoid in pregnancy are left out/)).toBeVisible();
  });

  test("report has no serious accessibility violations", async ({ page }) => {
    await onboard(page, { budget: 70 });
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test("works at 360 px without horizontal scroll", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await onboard(page, { budget: 70 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await groceryNames(page);
    await waitForPlan(page);
  });
});
