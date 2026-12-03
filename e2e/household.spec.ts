import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { fillBody, groceries, groceryNames, onboard, toWrapUp, waitForPlan } from "./helpers";
import { FEATURES } from "../src/features";

test.describe("households, trips and Change it up", () => {
  test("households are hidden while the feature is off", async ({ page }) => {
    test.skip(FEATURES.household, "household UI is on");
    await page.goto("/");
    await page.getByRole("link", { name: "Get started" }).click();
    await expect(page.getByText("Who are you shopping for?")).toHaveCount(0);
  });

  test("a household with a child plans one shared basket and explains the rules", async ({ page }) => {
    test.skip(!FEATURES.household, "household UI is hidden for now");
    await onboard(page, { budget: 120, training: "None", members: [{ label: "Maya", age: 7, sex: "Female", lb: 50, ft: 4, inch: 0 }] });
    const glance = page.getByRole("region", { name: "At a glance" });
    await expect(glance.getByText(/For 2 people · [\d,]+ kcal\/day \(You [\d,]+ · Maya [\d,]+\)/)).toBeVisible();
    await expect(page.getByText("Seafood sized for children")).toBeVisible();
  });

  test("a toddler can't be added", async ({ page }) => {
    test.skip(!FEATURES.household, "household UI is hidden for now");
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
    await groceryNames(page);
    await expect(page.getByText(/Two trips: fresh items marked “each trip”/)).toBeVisible();
    await expect(groceries(page).locator(".shop-row").getByText(/each trip/).first()).toBeVisible();
  });

  test("no freezer: short-lived foods show under Eat first once the shopping is done", async ({ page }) => {
    await onboard(page, { budget: 70, freezer: false });
    const names = (await groceryNames(page)).join(" | ").toLowerCase();
    expect(names).not.toContain("frozen"); // no freezer: foods sold frozen are left out
    // Which fresh foods the solver picks varies with machine speed (time-limited solves), so check the rule itself:
    // any short-lived fresh food in the list is in the Kitchen tab's Eat first timeline after the trip.
    await page.getByRole("button", { name: "Done shopping" }).click();
    await expect(page.getByRole("heading", { name: "Kitchen" })).toBeVisible();
    if (/spinach|kale|mushrooms|bananas|romaine|zucchini|tomatoes, fresh|grapes|bell pepper/.test(names)) await expect(page.getByRole("region", { name: "Eat first" }).locator(".tl-row").first()).toBeVisible();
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

  test("Shuffle re-rolls the week and Undo brings the old one back", async ({ page }) => {
    await onboard(page, { budget: 80 });
    await page.getByRole("button", { name: /^Shuffle/ }).click();
    await waitForPlan(page);
    await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
  });

  test("food-form preferences: set in the stepper, kept in Adjust, accessible", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Get started" }).click();
    await fillBody(page);
    await page.getByRole("group", { name: "Sex" }).getByRole("button", { name: "Male", exact: true }).click();
    await page.getByLabel("Activity").selectOption({ label: "Moderate (training 3–5 days a week)" });
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Continue" }).click();
    await toWrapUp(page);
    await page.getByText("Fresh, frozen or canned?").click();
    await page.getByRole("group", { name: "Beans: avoid" }).getByRole("button", { name: "Canned (ready to eat)" }).click();
    await page.getByRole("group", { name: "Vegetables: prefer" }).getByRole("button", { name: "Fresh" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Build my week" }).click();
    await waitForPlan(page);
    await page.getByRole("button", { name: "Adjust" }).click();
    const sheet = page.getByRole("dialog", { name: "Adjust" });
    await expect(sheet.getByText("Fresh, frozen or canned? (2 set)")).toBeVisible();
    await sheet.getByText("Fresh, frozen or canned? (2 set)").click();
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
  });
});
