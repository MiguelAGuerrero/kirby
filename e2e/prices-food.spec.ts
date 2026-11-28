import { expect, test } from "@playwright/test";
import { groceryNames, onboard, waitForPlan } from "./helpers";

test.describe("prices and foods", () => {
  test("adding a price validates input and updates the plan", async ({ page }) => {
    await onboard(page, { budget: 70 });
    await page.getByRole("link", { name: "My prices" }).click();
    await page.getByRole("button", { name: "Add a price" }).click();
    const sheet = page.getByRole("dialog", { name: "Add a price" });
    await sheet.getByLabel("Price", { exact: true }).fill("-3");
    await sheet.getByRole("button", { name: "Save and update my week" }).click();
    await expect(sheet.getByRole("alert")).toBeVisible();
    await sheet.getByLabel("Price", { exact: true }).fill("0.99");
    await sheet.getByLabel("Store").fill("Discount store");
    await sheet.getByRole("button", { name: "Save and update my week" }).click();
    await expect(page.getByRole("region", { name: "Your prices" })).toContainText("Discount store");
    await page.getByRole("link", { name: "Back to your week" }).click();
    await waitForPlan(page);
    await expect(page.getByRole("img", { name: "your price" }).first()).toBeVisible();
  });

  test("food detail explains, locks and bans", async ({ page }) => {
    await onboard(page, { budget: 70 });
    const first = (await groceryNames(page))[0]!;
    await page.getByRole("tabpanel", { name: "Groceries" }).locator("a.list-row").first().click();
    await expect(page.getByRole("heading", { name: first })).toBeVisible();
    await expect(page.getByRole("region", { name: "Why it's here" })).toBeVisible();
    await page.getByRole("button", { name: "Lock" }).click();
    await expect(page.getByRole("button", { name: "Locked" })).toBeVisible();
    await page.getByRole("button", { name: "Ban" }).click();
    await waitForPlan(page);
    expect(await groceryNames(page)).not.toContain(first);
  });

  test("food library answers 'why not' for a filtered food", async ({ page }) => {
    await onboard(page, { pattern: "Vegan", budget: 60 });
    await page.getByRole("link", { name: "Foods" }).click();
    await page.getByLabel("Search foods").fill("egg");
    const row = page.locator("div", { hasText: /^Eggs/ }).first();
    await page.getByRole("button", { name: "Why not?" }).first().click();
    await expect(page.getByRole("status").filter({ hasText: /vegan eating pattern/i }).first()).toBeVisible({ timeout: 60_000 });
    void row;
  });

  test("settings exports and erases data", async ({ page }) => {
    await onboard(page, { budget: 70 });
    await page.goto("/#/settings");
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export backup" }).click();
    const file = await dl;
    expect(file.suggestedFilename()).toMatch(/^kirby-.*\.json$/);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Erase everything" }).click();
    await expect(page.getByRole("link", { name: "Get started" })).toBeVisible();
  });
});
