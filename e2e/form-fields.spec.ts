/**
 * Every editable field on every screen takes typed input (see fields.ts): emptied with select-all + Backspace, then
 * typed one key at a time. Each screen also lists the fields it must have, so a field can't quietly drop out of the
 * crawl, and new fields are crawled without being listed.
 */
import { expect, test, type Page } from "@playwright/test";
import { fieldNames, fieldProblems, probeFields, type FieldReport } from "./fields";
import { onboard } from "./helpers";

function expectFields(r: FieldReport[], expected: string[]) {
  const names = fieldNames(r);
  for (const e of expected) expect(names.some((n) => n.startsWith(e)), `"${e}" in ${JSON.stringify(names)}`).toBe(true);
  expect(fieldProblems(r)).toEqual([]);
}

async function step(page: Page, n: number, heading: string) {
  await page.goto(`/#/start/${n}`);
  await expect(page.getByRole("heading", { name: heading })).toBeVisible();
}

const units = (page: Page, u: "lb · ft" | "kg · cm") => page.getByRole("group", { name: "Units" }).getByRole("button", { name: u }).click();

test.describe("every field takes typed input", () => {
  test("step 1, lb · ft", async ({ page }) => {
    await step(page, 1, "About you");
    expectFields(await probeFields(page), ["Age", "Weight in pounds", "Height, feet", "Height, inches", "Activity"]);
    // Female and of an age where the fish-limit checkbox shows.
    await page.getByRole("group", { name: "Sex" }).getByRole("button", { name: "Female" }).click();
    expectFields(await probeFields(page), ["Age", "I could become pregnant"]);
  });

  test("step 1, kg · cm", async ({ page }) => {
    await step(page, 1, "About you");
    await units(page, "kg · cm");
    expectFields(await probeFields(page), ["Age", "Weight in kilograms", "Height in centimeters", "Activity"]);
  });

  test("step 2, with training hours and custom targets open", async ({ page }) => {
    await step(page, 2, "Your goal");
    await page.getByRole("group", { name: "Training" }).getByRole("button", { name: "Mixed" }).click();
    await page.getByRole("button", { name: "Edit targets" }).click();
    expectFields(await probeFields(page), ["Training hours per week", "Calories", "Protein (g/day)"]);
  });

  test("step 3", async ({ page }) => {
    await step(page, 3, "How you eat");
    expectFields(await probeFields(page), ["Or a fixed amount (g/day)", "Carbs versus fat"]);
  });

  test("step 4, including each supplement's dose editor", async ({ page }) => {
    await step(page, 4, "Your foods");
    for (const s of ["Vitamin D", "Iron"]) await page.getByRole("group", { name: "Supplements" }).getByRole("button", { name: s }).click();
    expectFields(await probeFields(page), ["Never include", "Foods you like"]);
    const editors: Array<[string, string]> = [["Vitamin D amounts per day", "Vitamin D (IU)"], ["Iron amounts per day", "Iron (mg)"]];
    for (const [i, [group, field]] of editors.entries()) {
      await page.getByRole("button", { name: /^(Edit|Done)$/ }).nth(i).click();
      expectFields(await probeFields(page, page.getByRole("group", { name: group })), [field]);
    }
  });

  test("step 5", async ({ page }) => {
    await step(page, 5, "Budget");
    expectFields(await probeFields(page), ["Or an exact amount", "Aim for 30 different plants"]);
  });

  test("after onboarding: Adjust, Prices, Add a price, Food library", async ({ page }) => {
    await onboard(page, { budget: 80, supplements: ["Vitamin D"] });
    await page.getByRole("button", { name: "Adjust" }).click();
    const sheet = page.getByRole("dialog");
    await sheet.getByText("Supplement doses").click();
    await sheet.getByRole("button", { name: "Edit", exact: true }).click();
    expectFields(await probeFields(page, sheet), ["Budget", "Calories / day", "Protein g / day", "Calories from outside this list", "Carbs vs fat", "Aim for 30 different plants", "Vitamin D (IU)"]);
    await page.keyboard.press("Escape");

    await page.goto("/#/prices");
    expectFields(await probeFields(page), ["Rank by"]);
    await page.getByRole("button", { name: "Add a price" }).click();
    const add = page.getByRole("dialog");
    await add.getByLabel("Sale price (temporary)").check();
    expectFields(await probeFields(page, add), ["Find a food", "Food", "Price", "Per", "Store", "Date seen", "Available now", "Sale price", "Sale ends"]);
    await page.keyboard.press("Escape");

    await page.goto("/#/foods");
    expectFields(await probeFields(page), ["Search foods"]);
  });
});

test.describe("number fields keep what's typed (regressions)", () => {
  test("inches can be emptied and left blank (5 ft = 5 ft 0 in)", async ({ page }) => {
    await step(page, 1, "About you");
    const inches = page.getByLabel("Height, inches");
    await expect(inches).toHaveValue("");
    await page.getByLabel("Height, feet").pressSequentially("5");
    await expect(inches).toHaveValue(""); // no "0" appears once feet are entered
    await inches.pressSequentially("7");
    await expect(inches).toHaveValue("7");
    await inches.press("Backspace");
    await expect(inches).toHaveValue("");
    await page.getByLabel("Age", { exact: true }).pressSequentially("40");
    await page.getByLabel("Weight in pounds").pressSequentially("150");
    await page.getByRole("group", { name: "Sex" }).getByRole("button", { name: "Male", exact: true }).click();
    await page.getByLabel("Activity").selectOption("light");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("heading", { name: "Your goal" })).toBeVisible();
    await page.getByRole("link", { name: "Back" }).click();
    await expect(page.getByLabel("Height, inches")).toHaveValue("");
    await expect(page.getByLabel("Height, feet")).toHaveValue("5");
  });

  test("centimeters type normally and convert to feet and inches", async ({ page }) => {
    await step(page, 1, "About you");
    await units(page, "kg · cm");
    await page.getByLabel("Height in centimeters").pressSequentially("172");
    await expect(page.getByLabel("Height in centimeters")).toHaveValue("172");
    await page.getByLabel("Weight in kilograms").pressSequentially("75.5");
    await expect(page.getByLabel("Weight in kilograms")).toHaveValue("75.5");
    await units(page, "lb · ft");
    await expect(page.getByLabel("Height, feet")).toHaveValue("5");
    await expect(page.getByLabel("Height, inches")).toHaveValue("8");
    await expect(page.getByLabel("Weight in pounds")).toHaveValue("166.4");
    await units(page, "kg · cm");
    await expect(page.getByLabel("Height in centimeters")).toHaveValue("172");
    await expect(page.getByLabel("Weight in kilograms")).toHaveValue("75.5");
  });

  test("custom targets can be typed digit by digit, and out-of-range entries say so", async ({ page }) => {
    await step(page, 2, "Your goal");
    await page.getByRole("button", { name: "Edit targets" }).click();
    await page.getByLabel("Calories").pressSequentially("1800");
    await expect(page.getByLabel("Calories")).toHaveValue("1800");
    await page.getByLabel("Protein (g/day)").pressSequentially("5");
    await page.getByLabel("Protein (g/day)").blur();
    await expect(page.getByText("Enter 20–400, or leave it empty.")).toBeVisible();
    await expect(page.getByLabel("Protein (g/day)")).toHaveAttribute("aria-invalid", "true");
    await page.getByLabel("Protein (g/day)").pressSequentially("0");
    await expect(page.getByText("Enter 20–400, or leave it empty.")).toHaveCount(0);
    await page.getByRole("button", { name: "Done" }).click();
    await expect(page.getByText(/1,800 kcal · 50 g protein/)).toBeVisible();
    // Reset empties the fields: outside changes still reach them.
    await page.getByRole("button", { name: "Reset" }).click();
    await page.getByRole("button", { name: "Edit targets" }).click();
    await expect(page.getByLabel("Calories")).toHaveValue("");
    await expect(page.getByLabel("Protein (g/day)")).toHaveValue("");
  });

  test("the fixed protein amount on step 3 types normally", async ({ page }) => {
    await step(page, 3, "How you eat");
    const f = page.getByLabel("Or a fixed amount (g/day)");
    await f.pressSequentially("140");
    await expect(f).toHaveValue("140");
    await expect(page.getByText("Custom target in use.", { exact: false })).toBeVisible();
    // Choosing a level clears it.
    await page.getByRole("group", { name: "Protein level" }).getByRole("button").first().click();
    await expect(f).toHaveValue("");
  });
});
