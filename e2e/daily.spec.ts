/** "Each day" (SPEC §5.18): the week as one day, with the macros added up; and "same things most days". */
import { expect, test } from "@playwright/test";
import { onboard, waitForPlan } from "./helpers";

test.describe("each day", () => {
  test("the Each day sheet lists daily amounts and what every day gets", async ({ page }) => {
    await onboard(page, { budget: 70 });
    await waitForPlan(page);
    const card = page.getByRole("button", { name: /^Each day: .*See daily amounts$/ });
    await expect(card).toBeVisible();
    await card.click();
    const sheet = page.getByRole("dialog", { name: "Each day" });
    const rows = sheet.getByRole("table", { name: "Daily amounts" }).getByRole("row");
    expect(await rows.count()).toBeGreaterThan(5);
    await expect(sheet.getByRole("region", { name: "Every day gets" })).toContainText(/\d+ g protein · [\d,]+ kcal · \d+ g carbs · \d+ g fat/);
    await expect(sheet).toContainText("Arrange it into meals however you like.");
    // A reference, not a menu: no days or meal slots ("Breakfast cereal" is a food's name, not a slot).
    await expect(sheet.getByText(/monday|tuesday|\bbreakfast\b(?! cereal)|\blunch\b|\bdinner\b/i)).toHaveCount(0);
  });

  test("'Same things most days' is saved and editable in Settings", async ({ page }) => {
    await onboard(page, { budget: 70, rhythm: "Same things most days" });
    await page.getByRole("link", { name: "Settings" }).click();
    const row = page.getByRole("button", { name: /What you like to cook/ });
    await expect(row).toContainText("Same things most days");
    await row.click();
    const group = page.getByRole("dialog", { name: "What you like to cook" }).getByRole("group", { name: "Do you eat the same things every day, or like variety?" });
    await expect(group.getByRole("button", { name: /^Same things most days:/ })).toHaveAttribute("aria-pressed", "true");
    await group.getByRole("button", { name: /^I like variety:/ }).click();
    await page.getByRole("dialog", { name: "What you like to cook" }).getByRole("button", { name: "Done" }).click();
    await expect(row).toContainText("I like variety");
  });
});
