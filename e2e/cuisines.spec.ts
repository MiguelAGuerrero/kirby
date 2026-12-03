import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fillBody, onboard, waitForPlan } from "./helpers";

/** "What do you like to cook and eat?" (SPEC §2.1 Step 4, §2.3 Settings, §5.14; research doc §4). */
const QUESTION = "What do you like to cook and eat?";
const chip = (page: Page, label: string) => page.getByRole("group", { name: QUESTION }).getByRole("button", { name: new RegExp(`^${label.replace(/[&()]/g, "\\$&")}:`) });

test.describe("cuisine preferences", () => {
  test("Step 4 asks what you like to cook, defaults to Anything, fits a phone and is accessible", async ({ page }) => {
    await page.goto("/#/start/1");
    await fillBody(page);
    await page.getByRole("group", { name: "Sex" }).getByRole("button", { name: "Male", exact: true }).click();
    await page.getByLabel("Activity").selectOption({ label: "Light (walking, 1–2 workouts a week)" });
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("heading", { name: "First, is there anything you can't eat?" })).toBeVisible();
    const group = page.getByRole("group", { name: QUESTION });
    await expect(group.getByRole("button")).toHaveCount(12);
    await expect(chip(page, "Anything")).toHaveAttribute("aria-pressed", "true");
    // Never nationality or heritage wording.
    await expect(page.getByText(/heritage|background|ethnic|where are you from|your culture/i)).toHaveCount(0);
    // Every chip is a 44px+ target and nothing spills sideways at this width.
    for (const box of await group.getByRole("button").evaluateAll((els) => els.map((e) => e.getBoundingClientRect()))) {
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.right).toBeLessThanOrEqual((page.viewportSize()?.width ?? 0) + 1);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    // Keyboard: Space toggles a focused chip.
    await chip(page, "Italian").focus();
    await page.keyboard.press("Space");
    await expect(chip(page, "Italian")).toHaveAttribute("aria-pressed", "true");
    await expect(chip(page, "Anything")).toHaveAttribute("aria-pressed", "false");
    await chip(page, "Anything").click();
    await expect(chip(page, "Italian")).toHaveAttribute("aria-pressed", "false");
    await expect(chip(page, "Anything")).toHaveAttribute("aria-pressed", "true");
    const results = await new AxeBuilder({ page }).include(".screen").withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(results.violations).toEqual([]);
  });

  test("two cuisines picked in the stepper are saved, editable in Settings, and add the lean control to Adjust", async ({ page }) => {
    await onboard(page, { budget: 70, cuisines: ["Mexican & Tex-Mex", "Indian & South Asian"] });
    // Adjust shows the lean once cuisines are picked; Moderately is the default.
    await page.getByRole("button", { name: "Adjust" }).click();
    const adjust = page.getByRole("dialog", { name: "Adjust" });
    const lean = adjust.getByRole("group", { name: "Lean toward my dishes" });
    await expect(lean.getByRole("button", { name: "Moderately" })).toHaveAttribute("aria-pressed", "true");
    await lean.getByRole("button", { name: "Strongly" }).click();
    await expect(lean.getByRole("button", { name: "Strongly" })).toHaveAttribute("aria-pressed", "true");
    await adjust.getByRole("button", { name: "Done" }).click();
    await waitForPlan(page);

    // Settings → Your answers names the picks and opens the same chips.
    await page.getByRole("link", { name: "Settings" }).click();
    const row = page.getByRole("button", { name: /What you like to cook/ });
    await expect(row).toContainText("Mexican & Tex-Mex, Indian & South Asian");
    await row.click();
    const sheet = page.getByRole("dialog", { name: "What you like to cook" });
    await expect(chip(page, "Mexican & Tex-Mex")).toHaveAttribute("aria-pressed", "true");
    await expect(chip(page, "Indian & South Asian")).toHaveAttribute("aria-pressed", "true");
    await expect(chip(page, "Anything")).toHaveAttribute("aria-pressed", "false");
    await chip(page, "Mexican & Tex-Mex").click();
    await chip(page, "Chinese").click();
    await sheet.getByRole("button", { name: "Done" }).click();
    await expect(row).toContainText("Indian & South Asian, Chinese");

    // Saved: survives a reload.
    await page.reload();
    await expect(page.getByRole("button", { name: /What you like to cook/ })).toContainText("Indian & South Asian, Chinese");

    // Back to Anything: the lean control leaves the Adjust sheet.
    await page.getByRole("button", { name: /What you like to cook/ }).click();
    await chip(page, "Anything").click();
    await page.getByRole("dialog", { name: "What you like to cook" }).getByRole("button", { name: "Done" }).click();
    await expect(page.getByRole("button", { name: /What you like to cook/ })).toContainText("Anything");
    await page.getByRole("link", { name: "Back" }).click();
    await waitForPlan(page);
    await page.getByRole("button", { name: "Adjust" }).click();
    await expect(page.getByRole("dialog", { name: "Adjust" }).getByRole("group", { name: "Lean toward my dishes" })).toHaveCount(0);
  });
});
