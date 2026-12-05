/**
 * Every editable field on every screen takes typed input (see fields.ts): emptied with select-all + Backspace, then
 * typed one key at a time. Each screen also lists the fields it must have, so a field can't quietly drop out of the
 * crawl, and new fields are crawled without being listed.
 */
import { expect, test, type Locator, type Page } from "@playwright/test";
import { fieldNames, fieldProblems, probeFields, type FieldReport } from "./fields";
import { onboard, toWrapUp } from "./helpers";

function expectFields(r: FieldReport[], expected: string[]) {
  const names = fieldNames(r);
  for (const e of expected) expect(names.some((n) => n.startsWith(e)), `"${e}" in ${JSON.stringify(names)}`).toBe(true);
  expect(fieldProblems(r)).toEqual([]);
}

async function step(page: Page, n: number, heading: string) {
  await page.goto(`/#/start/${n}`);
  await expect(page.getByRole("heading", { name: heading })).toBeVisible();
}

/** Continue editing a field the way a person does: click into it and put the cursor at the end. */
async function atEnd(f: Locator) {
  await f.click();
  await f.press("End");
  return f;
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
    await step(page, 4, "First, is there anything you can't eat?");
    await toWrapUp(page);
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

  test("a height that rounds to 12 inches carries into the feet (182 cm reads 6 ft 0 in)", async ({ page }) => {
    await step(page, 1, "About you");
    await units(page, "kg · cm");
    await page.getByLabel("Height in centimeters").pressSequentially("182");
    await units(page, "lb · ft");
    await expect(page.getByLabel("Height, feet")).toHaveValue("6");
    await expect(page.getByLabel("Height, inches")).toHaveValue("");
  });

  test("kg · cm accepts exactly the range its messages state", async ({ page }) => {
    await step(page, 1, "About you");
    await units(page, "kg · cm");
    const kg = page.getByLabel("Weight in kilograms"), cm = page.getByLabel("Height in centimeters");
    await kg.pressSequentially("27");
    await cm.pressSequentially("91");
    await page.getByLabel("Age", { exact: true }).click();
    await expect(page.getByText(/Enter a weight between/)).toHaveCount(0);
    await expect(page.getByText(/Enter a height between/)).toHaveCount(0);
    await kg.fill("26");
    await cm.fill("90");
    await page.getByLabel("Age", { exact: true }).click();
    await expect(page.getByText("Enter a weight between 27 and 318 kg.")).toBeVisible();
    await expect(page.getByText("Enter a height between 91 and 244 cm.")).toBeVisible();
  });

  test("protein per body weight follows the chosen units", async ({ page }) => {
    await step(page, 1, "About you");
    await units(page, "kg · cm");
    await page.getByLabel("Age", { exact: true }).pressSequentially("30");
    await page.getByLabel("Weight in kilograms").pressSequentially("80");
    await page.getByLabel("Height in centimeters").pressSequentially("180");
    await page.getByRole("group", { name: "Sex" }).getByRole("button", { name: "Male", exact: true }).click();
    await page.getByLabel("Activity").selectOption({ label: "Mostly sitting" });
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText(/^protein · [\d.]+ g\/kg$/)).toBeVisible();
    // The goal moves the suggestion even with no training: building muscle → 1.6 g/kg, losing fat → 1.4 g/kg.
    const goal = (name: string) => page.getByRole("group", { name: "Goal" }).getByRole("button", { name: new RegExp(name) }).click();
    await goal("Build muscle");
    await expect(page.getByText("protein · 1.6 g/kg")).toBeVisible();
    await goal("Lose fat");
    await expect(page.getByText("protein · 1.4 g/kg")).toBeVisible();
    await goal("Maintain");
    await expect(page.getByText("protein · 0.8 g/kg")).toBeVisible();
    await page.getByRole("link", { name: "Back" }).click();
    await units(page, "lb · ft");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText(/^protein · [\d.]+ g\/lb$/)).toBeVisible();
  });

  test("custom targets can be typed digit by digit, and out-of-range entries say so", async ({ page }) => {
    await step(page, 2, "Your goal");
    await page.getByRole("button", { name: "Edit targets" }).click();
    await page.getByLabel("Calories").pressSequentially("1800");
    await expect(page.getByLabel("Calories")).toHaveValue("1800");
    await page.getByLabel("Protein (g/day)").pressSequentially("5");
    await page.getByLabel("Protein (g/day)").blur();
    await expect(page.getByText("Enter 20–400 g, or leave it empty.")).toBeVisible();
    await expect(page.getByLabel("Protein (g/day)")).toHaveAttribute("aria-invalid", "true");
    await (await atEnd(page.getByLabel("Protein (g/day)"))).pressSequentially("0");
    await expect(page.getByText("Enter 20–400 g, or leave it empty.")).toHaveCount(0);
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

test.describe("number fields follow common form practice", () => {
  test("letters and symbols don't get in, and the scroll wheel doesn't change a value", async ({ page }) => {
    await step(page, 1, "About you");
    const age = page.getByLabel("Age", { exact: true });
    await age.pressSequentially("3a4-e");
    await expect(age).toHaveValue("34");
    await expect(age).toHaveAttribute("inputmode", "numeric");
    await age.hover();
    await page.mouse.wheel(0, 300);
    await age.focus();
    await page.keyboard.press("ArrowUp");
    await expect(age).toHaveValue("34");
    await page.getByLabel("Weight in pounds").pressSequentially("165,5");
    await expect(page.getByLabel("Weight in pounds")).toHaveValue("165.5");
  });

  test("step 1 checks an answer when you leave its field, and the error clears once it's fixed", async ({ page }) => {
    await step(page, 1, "About you");
    const weight = page.getByLabel("Weight in pounds");
    // Leaving an empty field says nothing: nobody is scolded before they've answered.
    await weight.focus();
    await weight.blur();
    await expect(page.getByText("Enter a weight between 60 and 700 lb.")).toHaveCount(0);
    await weight.pressSequentially("6");
    await expect(page.getByText("Enter a weight between 60 and 700 lb.")).toHaveCount(0); // not while typing
    await weight.blur();
    await expect(page.getByText("Enter a weight between 60 and 700 lb.")).toBeVisible();
    await expect(weight).toHaveAttribute("aria-invalid", "true");
    await (await atEnd(weight)).pressSequentially("5");
    await expect(page.getByText("Enter a weight between 60 and 700 lb.")).toHaveCount(0);
    await expect(weight).not.toHaveAttribute("aria-invalid", "true");
  });

  test("inches above 11 are explained", async ({ page }) => {
    await step(page, 1, "About you");
    await page.getByLabel("Height, feet").pressSequentially("5");
    await page.getByLabel("Height, inches").pressSequentially("14");
    await page.getByLabel("Height, inches").blur();
    await expect(page.getByText("Enter inches from 0 to 11.")).toBeVisible();
    await expect(page.getByLabel("Height, inches")).toHaveValue("14"); // never changed behind the person's back
  });

  test("training hours above 30 are explained, not quietly changed to 30", async ({ page }) => {
    await step(page, 2, "Your goal");
    await page.getByRole("group", { name: "Training" }).getByRole("button", { name: "Cardio" }).click();
    const hours = page.getByLabel("Training hours per week");
    await expect(page.getByText("Optional · up to 30.", { exact: false })).toBeVisible();
    await hours.pressSequentially("45");
    await hours.blur();
    await expect(hours).toHaveValue("45");
    await expect(page.getByText("Enter 0–30 hours, or leave it empty.")).toBeVisible();
    await (await atEnd(hours)).press("Backspace");
    await expect(page.getByText("Enter 0–30 hours, or leave it empty.")).toHaveCount(0);
  });

  test("the budget says its minimum up front and checks it on leaving the field", async ({ page }) => {
    await step(page, 5, "Budget");
    await expect(page.getByText("At least $10 a week.")).toBeVisible();
    const budget = page.getByLabel("Or an exact amount");
    await budget.fill("");
    await budget.pressSequentially("5");
    await budget.blur();
    await expect(page.getByText("Enter a budget of at least $10 for a week.")).toBeVisible();
    await (await atEnd(budget)).pressSequentially("0.25");
    await expect(budget).toHaveValue("50.25");
    await expect(page.getByText("Enter a budget of at least $10 for a week.")).toHaveCount(0);
  });

  test("Adjust: an out-of-range target is explained and not saved or clamped", async ({ page }) => {
    await onboard(page, { budget: 80 });
    await page.getByRole("button", { name: "Adjust" }).click();
    const sheet = page.getByRole("dialog");
    const kcal = sheet.getByLabel("Calories / day");
    await kcal.pressSequentially("7000");
    await kcal.press("Enter");
    await expect(sheet.getByText("Enter 1,000–6,000 kcal, or leave it empty.")).toBeVisible();
    await expect(kcal).toHaveValue("7000");
    await expect(sheet.getByRole("button", { name: "Use calculated targets" })).toHaveCount(0); // nothing was saved
    await kcal.press("ControlOrMeta+a");
    await kcal.pressSequentially("2500");
    await expect(sheet.getByText("Enter 1,000–6,000 kcal, or leave it empty.")).toHaveCount(0);
    await kcal.press("Enter");
    await expect(sheet.getByRole("button", { name: "Use calculated targets" })).toBeVisible();
  });
});

