import { expect, test } from "@playwright/test";
import { groceryNames, onboard, openAdjust, waitForPlan } from "./helpers";

// Pick your foods (SPEC §5.16): a week from the picks alone, what's missing, and adding a suggestion.
test.describe("pick your foods", () => {
  test("build from picks, see what they cover, add a suggestion", async ({ page }) => {
    await onboard(page, { budget: 60 });
    await (await openAdjust(page)).getByRole("link", { name: "Pick your own foods" }).click();
    await expect(page.getByRole("heading", { name: "Pick your foods" })).toBeVisible();
    // The picker starts from this week's foods: clear them, then pick five without a breakfast base or fish.
    const pressed = page.getByRole("button", { pressed: true });
    while ((await pressed.count()) > 0) await pressed.first().click();
    await expect(page.getByRole("status")).toHaveText("0 picked");
    for (const name of ["Lentils Dry", "White rice Dry", "Bananas", "Peanut butter", "Spinach, chopped Frozen"]) await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("status")).toHaveText("5 picked");
    await page.getByRole("button", { name: "Check my picks" }).click();
    await waitForPlan(page);

    const panel = page.getByRole("region", { name: "Your picks" });
    await expect(panel.getByText("Built from your 5 picks")).toBeVisible();
    // The picks leave a gap, so the one next step is an addition.
    const next = page.getByRole("region", { name: "Next step" });
    await next.getByRole("button", { name: "Add to my picks" }).first().click();
    await waitForPlan(page);
    await expect(panel.getByText("Built from your 6 picks")).toBeVisible();
    expect((await groceryNames(page)).length).toBe(6);

    await page.getByRole("tab", { name: "Week" }).click();
    await panel.getByRole("button", { name: "Let Kirby choose instead" }).click();
    await waitForPlan(page);
    await expect(page.getByRole("region", { name: "Your picks" })).toHaveCount(0);
  });
});
