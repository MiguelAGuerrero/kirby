import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fillBody, onboard } from "./helpers";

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
    // Same things or variety (SPEC §5.18): variety by default.
    const rhythm = page.getByRole("group", { name: "Do you eat the same things every day, or like variety?" });
    await expect(rhythm.getByRole("button", { name: /^I like variety:/ })).toHaveAttribute("aria-pressed", "true");
    await expect(rhythm.getByRole("button", { name: /^Same things most days:/ })).toHaveAttribute("aria-pressed", "false");
    // The preview of what the list starts from (SPEC §5.17): everyday foods, by meal.
    const preview = page.getByRole("region", { name: "Your list starts from foods like these" });
    await expect(preview).toContainText("Breakfast:");
    await expect(preview).toContainText("Eggs");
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

  test("two cuisines picked in the stepper are saved and editable in Settings, with no dish-lean control", async ({ page }) => {
    await onboard(page, { budget: 70, cuisines: ["Mexican & Tex-Mex", "Indian & South Asian"] });
    // Cuisines only favor familiar foods; there is no "lean toward my dishes" setting (SPEC §5.14).
    await page.getByRole("button", { name: "Adjust" }).click();
    const adjust = page.getByRole("dialog", { name: "Adjust" });
    await expect(adjust.getByRole("group", { name: "Lean toward my dishes" })).toHaveCount(0);
    await adjust.getByRole("button", { name: "Done" }).click();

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

    // Back to Anything.
    await page.getByRole("button", { name: /What you like to cook/ }).click();
    await chip(page, "Anything").click();
    await page.getByRole("dialog", { name: "What you like to cook" }).getByRole("button", { name: "Done" }).click();
    await expect(page.getByRole("button", { name: /What you like to cook/ })).toContainText("Anything");
  });
});
