/** Dishes these groceries can make, near misses, and the one-time pantry kit (SPEC §2.4, §5.14). */
import { expect, test } from "@playwright/test";
import { onboard, openTab, waitForPlan } from "./helpers";

test.describe("dishes and the pantry kit", () => {
  test("the dishes sheet names dishes and adds a near-miss food", async ({ page }) => {
    await onboard(page, { budget: 70 });
    const card = page.getByRole("button", { name: /(dish(es)? you can make|Dishes you can make).*See dishes/ });
    await expect(card).toBeVisible();
    await card.click();
    const sheet = page.getByRole("dialog", { name: "Dishes you can make" });
    await expect(sheet.getByText("Dishes these groceries can make.", { exact: false })).toBeVisible();
    // No recipe text, no days, never "meal plan".
    await expect(sheet.getByText(/meal plan|monday|tuesday|breakfast|dinner/i)).toHaveCount(0);
    const dishes = sheet.getByRole("list", { name: "Complete dishes" }).getByRole("listitem");
    const near = sheet.getByRole("region", { name: "One food away" });
    expect((await dishes.count()) + (await near.count())).toBeGreaterThan(0);
    expect(await dishes.count()).toBeLessThanOrEqual(6);

    if (await dishes.count()) {
      // Hiding a dish takes it off the list (and re-solves).
      const hide = dishes.first().getByRole("button", { name: /^Hide / });
      const label = (await hide.getAttribute("aria-label"))!;
      await hide.click();
      await waitForPlan(page);
      await expect(sheet.getByRole("button", { name: label, exact: true })).toHaveCount(0);
    }

    const add = sheet.getByRole("button", { name: /^Add .+ to your week$/ }).first();
    if (await add.count()) {
      const food = ((await add.getAttribute("aria-label")) ?? "").replace(/^Add (.+) to your week$/, "$1");
      await add.click();
      await waitForPlan(page);
      await sheet.getByRole("button", { name: "Done" }).click();
      await expect(sheet).toHaveCount(0);
      // The food is locked into the week now.
      await openTab(page, "List");
      await expect(page.getByRole("region", { name: "Groceries" }).locator("[data-food-name]").filter({ hasText: new RegExp(`^${food}`) }).first()).toBeVisible();
    } else {
      await page.keyboard.press("Escape");
      await expect(sheet).toHaveCount(0);
    }
  });

  test("the pantry kit is collapsed, one-time, and ticks stay without changing the week", async ({ page }) => {
    await onboard(page, { budget: 70 });
    const weekly = await page.getByRole("region", { name: "At a glance" }).locator(".big-num").textContent();
    await openTab(page, "List");
    const progress = await page.getByRole("status", { name: "Cart progress" }).textContent();
    const kit = page.getByRole("region", { name: "Pantry kit" });
    const head = kit.getByRole("button", { name: /Pantry kit · one-time/ });
    await expect(head).toHaveAttribute("aria-expanded", "false");
    await head.click();
    const box = kit.getByRole("checkbox", { name: /^I have this: / }).first();
    await expect(box).not.toBeChecked();
    await expect(kit.getByText("One-time cost of what you don't have")).toBeVisible();
    await box.check();
    await expect(box).toBeChecked();
    await expect(kit.getByText(/^1 of \d+ on hand/)).toBeVisible();
    // Not in the weekly total or the cart.
    await expect(page.getByRole("status", { name: "Cart progress" })).toHaveText(progress!);
    await openTab(page, "Week");
    await expect(page.getByRole("region", { name: "At a glance" }).locator(".big-num")).toHaveText(weekly!);
    // Ownership is saved with the profile.
    await page.reload();
    await waitForPlan(page);
    await openTab(page, "List");
    await kit.getByRole("button", { name: /Pantry kit · one-time/ }).click();
    await expect(kit.getByRole("checkbox", { name: /^I have this: / }).first()).toBeChecked();
  });

  test("food detail says which dishes a food goes into", async ({ page }) => {
    await onboard(page, { budget: 70 });
    await page.evaluate(() => { location.hash = "#/food/onions"; });
    await expect(page.getByRole("heading", { name: /^Onions/ })).toBeVisible();
    await expect(page.getByText("Goes into:")).toBeVisible();
    await expect(page.getByText("Goes into:").locator("..")).toContainText(/Goes into: \S/);
  });
});
