import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { groceryNames, onboard, waitForPlan } from "./helpers";
import { SOLVER_KEY } from "../src/engine/client";

test.describe("report", () => {
  test("at a glance, tabs and nutrient detail", async ({ page }) => {
    await onboard(page, { budget: 70 });
    const glance = page.getByRole("region", { name: "At a glance" });
    // SPEC v0.5: the headline is what the targets cost; the budget is a ceiling under it.
    await expect(glance.getByText(/^Meets (all \d+|\d+ of \d+) targets for \$[\d.]+\/week$/)).toBeVisible();
    await expect(glance.getByText(/under your \$70\.00 budget|over your \$70\.00 budget/)).toBeVisible();
    // SPEC §5.15: the headline is the checkout; what's eaten and what stays in the pantry follow when they differ.
    const headline = Number(((await glance.getByText(/targets for \$/).textContent()) ?? "").match(/\$(\d+\.\d{2})/)![1]);
    const eatenLine = glance.getByText(/^\$[\d.]+ eaten this week · \$[\d.]+ stays in your pantry for later$/);
    if ((await eatenLine.count()) > 0) {
      const [eaten, kept] = [...((await eatenLine.textContent()) ?? "").matchAll(/\$(\d+\.\d{2})/g)].map((m) => Number(m[1]));
      const spoilLine = glance.getByText(/^Includes ≈ \$[\d.]+ of packages/);
      const spoil = (await spoilLine.count()) > 0 ? Number(((await spoilLine.textContent()) ?? "").match(/\$(\d+\.\d{2})/)![1]) : 0;
      expect(Math.abs(eaten! + kept! + spoil - headline)).toBeLessThan(0.05);
    }
    // Plants: a plain count, no "of 30" goal unless the user opts in.
    // One next step (or "Your list is ready"), then nutrition as one line that opens the detail.
    await expect(page.getByRole("region", { name: "Next step" })).toBeVisible();
    const nutrition = page.getByRole("region", { name: "Nutrition" });
    await nutrition.getByRole("button").first().click();
    // Plants: a plain count, no "of 30" goal unless the user opts in.
    await expect(nutrition.getByRole("button", { name: /^\d+ different plants this week$/ })).toBeVisible();
    await expect(nutrition.getByText(/of 30 plants/)).toHaveCount(0);
    await expect(nutrition.getByText(/Needs attention/)).toBeVisible();
    // What each target costs arrives with the worker's last message.
    await expect(nutrition.getByText("What your targets cost · per week")).toBeVisible({ timeout: 60_000 });
    await nutrition.getByRole("button", { name: /Show each target/ }).click();
    // "Vitamin C" can also appear under "What your targets cost"; the met list comes last.
    await expect(nutrition.getByText("Vitamin C", { exact: true }).last()).toBeVisible();
  });

  test("a tight budget surfaces trade-offs with costs", async ({ page }) => {
    await onboard(page, { budget: 25, weightLb: 200, training: "Strength" });
    await expect(page.getByRole("radiogroup", { name: "Trade-off" })).toBeVisible({ timeout: 90_000 });
    await expect(page.getByText("Stretch budget")).toBeVisible();
  });

  test("'Balanced basket' names the cheapest week, and switching to it costs less (SPEC v0.5)", async ({ page }) => {
    // Both plans are compared, so solve by work, not time: a busy machine cut the time-limited searches short at
    // random and failed this test (no hint at all, or a "cheapest" week far above the hint).
    // That's slower, and slower still on a loaded machine: allow it time rather than racing the clock.
    test.slow();
    const planTimeout = 150_000;
    await page.addInitScript((key) => localStorage.setItem(key, "reproducible"), SOLVER_KEY);
    await onboard(page, { budget: 90 }, planTimeout);
    const glance = page.getByRole("region", { name: "At a glance" });
    // The hint is the cost stage: food eaten plus what may spoil, not what stays in the pantry (SPEC §5.15).
    const amount = async () => {
      const money = (t: string | null) => [...(t ?? "").matchAll(/\$(\d+\.\d{2})/g)].map((m) => Number(m[1]));
      const checkout = money(await glance.getByText(/targets for \$/).textContent())[0]!;
      const line = glance.getByText(/eaten this week/);
      return (await line.count()) > 0 ? checkout - money(await line.textContent())[1]! : checkout;
    };
    const before = await amount();
    // The saving is the one next step: "Save about $X a week with Cheapest week … uses about $Y of food".
    const next = page.getByRole("region", { name: "Next step" });
    const hint = next.getByText(/the cheapest week uses about \$[\d.]+ of food/);
    await expect(hint).toBeVisible();
    const promised = Number(((await hint.textContent()) ?? "").match(/\$(\d+\.\d{2})/)![1]);
    expect(promised).toBeLessThan(before);
    await next.getByRole("button", { name: "Switch" }).click();
    await waitForPlan(page, planTimeout);
    const after = await amount();
    expect(after).toBeLessThan(before);
    // "about": the hint is the balanced plan's cost-stage optimum, and Cheapest week may spend up to 2% above that optimum
    // on its later stages (src/engine/optimize.ts, budgetTol). Solving by work makes this exact, not a timing gamble.
    expect(after).toBeLessThanOrEqual(promised * 1.03);
    await expect(hint).toHaveCount(0);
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
    await expect(page.getByRole("region", { name: "At a glance" }).getByText(/your \$70\.00 budget/)).toBeVisible();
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
    // Safety and life-stage notes sit on the Week view ("Good to know").
    await page.getByRole("tab", { name: "Week" }).click();
    // Albacore is allowed in pregnancy at most one serving a week (FDA/EPA "good choice", SPEC §6): when the plan
    // includes it, the enforced cap must be shown.
    if (names.includes("albacore")) await expect(page.getByRole("button", { name: /Albacore kept to 1 serving a week/ })).toBeVisible();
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
