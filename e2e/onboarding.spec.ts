import { expect, test } from "@playwright/test";
import { fillBody, groceryNames, onboard } from "./helpers";

test.describe("onboarding", () => {
  test("welcome shows a sample basket and starts the stepper", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "The grocery list that does the nutrition math." })).toBeVisible();
    await expect(page.getByRole("region", { name: "Sample week" })).toBeVisible();
    await page.getByRole("link", { name: "Get started" }).click();
    await expect(page.getByRole("heading", { name: "About you" })).toBeVisible();
  });

  test("activity is a required choice", async ({ page }) => {
    await page.goto("/#/start/1");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Choose an activity level to continue.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "About you" })).toBeVisible();
  });

  test("under-18 users get a stop screen and no plan", async ({ page }) => {
    await page.goto("/#/start/1");
    await page.getByLabel("Age", { exact: true }).fill("16");
    await page.getByLabel("Activity").selectOption({ label: "Light (walking, 1–2 workouts a week)" });
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("heading", { name: "Kirby is built for adults" })).toBeVisible();
  });

  test("pregnancy hides 'Lose fat' and asks for the trimester", async ({ page }) => {
    await page.goto("/#/start/1");
    await page.getByRole("group", { name: "Sex" }).getByRole("button", { name: "Female" }).click();
    await page.getByRole("group", { name: "Life stage" }).getByRole("button", { name: "Pregnant" }).click();
    await expect(page.getByRole("group", { name: "Trimester" })).toBeVisible();
    await fillBody(page);
    await page.getByLabel("Activity").selectOption({ label: "Light (walking, 1–2 workouts a week)" });
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("button", { name: /Lose fat/ })).toHaveCount(0);
  });

  test("the under-18 screen waits for Continue, not for typing (journey audit O1)", async ({ page }) => {
    await page.goto("/#/start/1");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel("Age", { exact: true }).fill("4");
    await expect(page.getByRole("heading", { name: "About you" })).toBeVisible();
    await page.getByLabel("Age", { exact: true }).fill("45");
    await expect(page.getByRole("heading", { name: "Kirby is built for adults" })).toHaveCount(0);
  });

  test("step 1 marks each missing answer and starts empty (journey audit O5, O10)", async ({ page }) => {
    await page.goto("/#/start/1");
    await expect(page.getByLabel("Age", { exact: true })).toHaveValue("");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Enter your age.")).toBeVisible();
    await expect(page.getByLabel("Age", { exact: true })).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText("Choose one to continue.")).toBeVisible();
  });

  test("a budget below the floor can't build a plan (journey audit O2)", async ({ page }) => {
    await page.goto("/#/start/1");
    await fillBody(page);
    await page.getByRole("group", { name: "Sex" }).getByRole("button", { name: "Male", exact: true }).click();
    await page.getByLabel("Activity").selectOption({ label: "Light (walking, 1–2 workouts a week)" });
    for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel("Or an exact amount").fill("0");
    await page.getByRole("button", { name: "Build my week" }).click();
    await expect(page.getByText(/Enter a budget of at least \$10/)).toBeVisible();
    await expect(page).toHaveURL(/#\/start\/5/);
  });

  test("scope mode shows the approved scope statement", async ({ page }) => {
    await page.goto("/#/start/1");
    await page.getByRole("group", { name: "Health condition" }).getByRole("button", { name: "Yes" }).click();
    await expect(page.getByText(/Kirby can't account for health conditions or medications/)).toBeVisible();
  });

  test("finishing builds a week that persists after reload", async ({ page }) => {
    await onboard(page, { budget: 70 });
    await expect(page.getByRole("region", { name: "At a glance" }).getByText(/^(All \d+|\d+ of \d+) targets met$/)).toBeVisible();
    const before = await groceryNames(page);
    expect(before.length).toBeGreaterThanOrEqual(10);
    // Reloading on the List tab comes back to the List tab.
    await page.reload();
    await expect(page).toHaveURL(/#\/list$/);
    expect((await groceryNames(page)).length).toBeGreaterThanOrEqual(10);
  });

  test("allergens never appear in the list and the cross-contact note shows", async ({ page }) => {
    await onboard(page, { allergies: ["Peanuts", "Tree nuts", "Milk", "Eggs"], budget: 80 });
    // "soy milk" is dairy-free; strip it before checking for dairy words
    const names = (await groceryNames(page)).join(" | ").toLowerCase().replace(/soy milk/g, "soy beverage");
    for (const bad of ["peanut", "almond", "walnut", "pecan", "cashew", "milk", "yogurt", "cheese", "egg", "butter,"]) expect(names).not.toContain(bad);
    await expect(page.getByText(/may contain/i).first()).toBeVisible();
  });
});
