import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { groceryNames, onboard, openNotes, openTab, waitForPlan } from "./helpers";
import { SOLVER_KEY } from "../src/engine/client";

test.describe("report", () => {
  test("at a glance and nutrient detail", async ({ page }) => {
    await onboard(page, { budget: 70 });
    const glance = page.getByRole("region", { name: "At a glance" });
    // SPEC v0.5: the headline is what the targets cost; the budget is a ceiling under it.
    await expect(glance.locator(".big-num")).toHaveText(/^\$[\d.]+\/week$/);
    await expect(glance.getByText(/^(All \d+|\d+ of \d+) targets met$/)).toBeVisible();
    await expect(glance.getByText(/^\$[\d.]+ (under|over) \$70\.00$/)).toBeVisible();
    await expect(glance.getByText(/^First trip at checkout/)).toBeVisible();
    await expect(glance.getByRole("link", { name: /Shop your list/ })).toContainText(/\d+ items · about \$[\d.]+ at checkout/);
    // Plants: a plain count, no "of 30" goal unless the user opts in.
    await expect(glance.getByRole("button", { name: /^\d+ different plants this week$/ })).toBeVisible();
    await expect(glance.getByText(/of 30 plants/)).toHaveCount(0);
    await glance.getByRole("button", { name: /^Targets: / }).click();
    const sheet = page.getByRole("dialog", { name: "Nutrients" });
    await expect(sheet.getByText(/Needs attention/)).toBeVisible();
    // What each target costs arrives with the worker's last message.
    await expect(page.getByText("What your targets cost · per week")).toBeVisible({ timeout: 60_000 });
    await page.getByRole("button", { name: /targets met/ }).click();
    // "Vitamin C" can also appear under "What your targets cost"; the met list comes last.
    await expect(sheet.getByText("Vitamin C", { exact: true }).last()).toBeVisible();
  });

  test("a tight budget surfaces trade-offs with costs", async ({ page }) => {
    await onboard(page, { budget: 25, weightLb: 200, training: "Strength" });
    await page.getByRole("button", { name: /See your options/ }).click({ timeout: 90_000 });
    await expect(page.getByRole("radiogroup", { name: "Trade-off" })).toBeVisible();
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
    const amount = async () => Number(((await glance.locator(".big-num").textContent()) ?? "").match(/\$(\d+\.\d{2})/)![1]);
    const before = await amount();
    const hint = glance.getByText(/The cheapest week with the same targets is about \$[\d.]+/);
    await expect(hint).toBeVisible();
    const promised = Number(((await hint.textContent()) ?? "").match(/\$(\d+\.\d{2})/)![1]);
    expect(promised).toBeLessThan(before);
    await glance.getByRole("button", { name: "Switch to Cheapest week" }).click();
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
    await expect(page.getByRole("region", { name: "At a glance" }).getByText(/(under|over) \$70\.00$/)).toBeVisible();
  });

  test("vegan notes are grouped into one row with sources", async ({ page }) => {
    await onboard(page, { pattern: "Vegan", budget: 60 });
    const notes = await openNotes(page);
    const row = notes.getByRole("button", { name: /things to know as a vegan/ });
    await expect(row).toBeVisible();
    await row.click();
    await expect(page.getByText(/Mix your proteins over the day/)).toBeVisible();
  });

  test("pregnant pescatarian: no caution foods, seafood handled as info", async ({ page }) => {
    await onboard(page, { sex: "Female", lifeStage: "Pregnant", pattern: "Pescatarian", training: "None", weightLb: 150, budget: 80 });
    const names = (await groceryNames(page)).join(" | ").toLowerCase();
    expect(names).not.toContain("liver");
    // Albacore is allowed in pregnancy at most one serving a week (FDA/EPA "good choice", SPEC §6): when the plan
    // includes it, the enforced cap must be shown.
    await openTab(page, "Week");
    const notes = await openNotes(page);
    if (names.includes("albacore")) await expect(notes.getByRole("button", { name: /Albacore kept to 1 serving a week/ })).toBeVisible();
    await expect(notes.getByText(/Foods to avoid in pregnancy are left out/)).toBeVisible();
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
    // Every tab fits, not only the first.
    const fits = () => page.evaluate(() => Array.from(document.querySelectorAll(".tab-panel:not(.off) *")).every((el) => el.getBoundingClientRect().right <= window.innerWidth + 1 || Boolean(el.closest(".chips-scroll"))));
    await groceryNames(page);
    expect(await fits()).toBe(true);
    await openTab(page, "Foods");
    expect(await fits()).toBe(true);
    await openTab(page, "Week");
    await waitForPlan(page);
  });
});
