/** Captures every screen at phone size for design review (docs/design/screens). Run: npx playwright test screenshots --project=phone */
import { test } from "@playwright/test";
import { onboard, waitForPlan, fillBody } from "./helpers";

const DIR = "docs/design/screens";
test.skip(({ browserName }) => browserName !== "chromium");

test("capture screens", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "phone only");
  test.setTimeout(240_000);
  const shot = (name: string, fullPage = true) => page.screenshot({ path: `${DIR}/${name}.png`, fullPage });
  await page.goto("/");
  await page.getByRole("region", { name: "Sample week" }).waitFor();
  await shot("00-welcome");
  await page.getByRole("link", { name: "Get started" }).click();
  await fillBody(page);
  await page.getByLabel("Activity").selectOption({ label: "Moderate (training 3–5 days a week)" });
  await page.getByRole("group", { name: "Sex" }).getByRole("button", { name: "Male", exact: true }).click();
  await shot("01-about");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("group", { name: "Training" }).getByRole("button", { name: "Strength" }).click();
  await shot("02-goal");
  await page.getByRole("button", { name: "Continue" }).click();
  await shot("03-eat");
  await page.getByRole("button", { name: "Continue" }).click();
  await shot("04-foods");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Or an exact amount").fill("60");
  await shot("05-budget");
  await page.getByRole("button", { name: "Build my week" }).click();
  await waitForPlan(page);
  await shot("10-report-week");
  await page.getByRole("region", { name: "Nutrition" }).getByRole("button").first().click();
  await page.getByText("What your targets cost · per week").waitFor({ timeout: 60_000 });
  await shot("11-report-nutrition");
  await page.getByRole("button", { name: "Adjust" }).click();
  await shot("12-adjust", false);
  await page.getByRole("dialog", { name: "Adjust" }).getByRole("button", { name: "Done" }).click();
  await page.getByRole("tab", { name: "Shop" }).click();
  await page.getByRole("tabpanel", { name: "Shopping list" }).locator("a.list-row").first().click();
  await shot("13-food-detail");
  await page.goto("/#/prices");
  await shot("14-prices");
  await page.getByRole("button", { name: "Add a price" }).click();
  await page.getByRole("dialog", { name: "Add a price" }).getByLabel("Price", { exact: true }).fill("1.99");
  await shot("15-add-price", false);
  await page.goto("/#/foods");
  await shot("16-food-library", false);
  await page.goto("/#/settings");
  await shot("17-settings");
  // tight-budget vegan for trade-offs and grouped notes
  await page.evaluate(() => indexedDB.deleteDatabase("kirby"));
  await onboard(page, { pattern: "Vegan", budget: 25, sex: "Female", training: "None" });
  await page.waitForTimeout(500);
  await waitForPlan(page);
  await shot("20-report-vegan-tight");
});
