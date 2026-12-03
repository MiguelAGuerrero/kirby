import { readFile, writeFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { groceries, groceryNames, onboard, openTab } from "./helpers";

test.describe("prices and foods", () => {
  test("adding a price validates input and updates the plan", async ({ page }) => {
    await onboard(page, { budget: 70 });
    // Prices live in Settings.
    await page.getByRole("link", { name: "Settings" }).click();
    await page.getByRole("link", { name: /^My prices/ }).click();
    await page.getByRole("button", { name: "Add a price" }).click();
    const sheet = page.getByRole("dialog", { name: "Add a price" });
    // The sheet focuses its first field, not "Done".
    await expect(sheet.getByLabel("Find a food")).toBeFocused();
    const price = sheet.getByLabel("Price", { exact: true });
    const save = sheet.getByRole("button", { name: "Save and update my week" });
    for (const bad of ["-3", "0.004", "1e2", "0.00"]) {
      await price.fill(bad);
      await save.click();
      await expect(sheet.getByRole("alert")).toBeVisible();
    }
    await price.fill("0,99"); // comma decimal → $0.99, not $99
    await sheet.getByLabel("Store").fill("Discount store");
    await save.click();
    const mine = page.getByRole("region", { name: "Your prices" });
    await expect(mine).toContainText("Discount store");
    await expect(mine).toContainText("$0.99/");
    // Deterministic plan check: lock oats so it stays in the week, price it from its page, and look for the dot.
    await page.goto("/#/food/oats-rolled");
    await page.getByRole("button", { name: "Lock", exact: true }).click();
    await page.getByRole("button", { name: "Add your price" }).click();
    const sheet2 = page.getByRole("dialog", { name: "Add a price" });
    await sheet2.getByLabel("Price", { exact: true }).fill("1.10");
    await sheet2.getByRole("button", { name: "Save and update my week" }).click();
    await page.getByRole("link", { name: "Back", exact: true }).click();
    await openTab(page, "List");
    await expect(groceries(page).getByRole("img", { name: "your price" }).first()).toBeVisible({ timeout: 60_000 });
  });

  test("prices: searchable picker, high-price warning, edit with a sale, badges and focus after remove", async ({ page }) => {
    await onboard(page, { budget: 70 });
    await page.goto("/#/prices");
    await page.getByRole("button", { name: "Add a price" }).click();
    const sheet = page.getByRole("dialog", { name: "Add a price" });
    await sheet.getByLabel("Find a food").fill("garbanzo");
    await expect(sheet.getByLabel("Food", { exact: true })).toHaveValue(/chickpeas/);
    await sheet.getByLabel("Food", { exact: true }).selectOption("chickpeas-dry");
    await sheet.getByLabel("Price", { exact: true }).fill("25");
    await expect(sheet.getByText(/Check the price/)).toBeVisible(); // warns, doesn't block
    await sheet.getByRole("button", { name: "Save and update my week" }).click();
    const mine = page.getByRole("region", { name: "Your prices" });
    await expect(mine).toContainText("Chickpeas (garbanzo beans), dry · $25.00/1-lb bag");
    await expect(mine).not.toContainText("· store");

    await mine.getByRole("button", { name: "Edit price for Chickpeas (garbanzo beans), dry" }).click();
    const edit = page.getByRole("dialog", { name: "Edit price" });
    await expect(edit.getByLabel("Price", { exact: true })).toBeFocused();
    await edit.getByLabel("Price", { exact: true }).fill("1.49");
    await edit.getByLabel("Store").fill("Corner shop");
    await edit.getByLabel("Sale price (temporary)").check();
    await expect(edit.getByLabel("Sale ends (last day)")).not.toHaveValue("");
    await edit.getByRole("button", { name: "Save changes and update my week" }).click();
    await expect(mine).toContainText("$1.49/1-lb bag · Corner shop");
    await expect(mine.getByText(/^Sale until/)).toBeVisible();

    // A second, old price shows a stale badge; the stale one stays put.
    await page.getByRole("button", { name: "Add a price" }).click();
    await sheet.getByLabel("Find a food").fill("lentil");
    await sheet.getByLabel("Price", { exact: true }).fill("1.59");
    await sheet.getByLabel("Date seen").fill("2026-01-05");
    await sheet.getByRole("button", { name: "Save and update my week" }).click();
    await expect(mine.getByText("Over 90 days old")).toBeVisible();

    await mine.getByRole("button", { name: /^Remove price for Chickpeas/ }).click();
    await expect(mine.getByRole("button", { name: /^Remove price for Lentils/ })).toBeFocused();
  });

  test("food detail's 'Add your price' opens the sheet for that food and names the price used", async ({ page }) => {
    await onboard(page, { budget: 70 });
    await page.goto("/#/food/lentils-dry");
    await expect(page.getByText(/USDA ERS 2023 US average, in [A-Z][a-z]{2} \d{4} dollars/)).toBeVisible();
    await expect(page.getByText(/per 100 g edible · \$[\d.]+\/lb edible · \$[\d.]+ per 10 g protein/)).toBeVisible();
    await page.getByRole("button", { name: "Add your price" }).click();
    const sheet = page.getByRole("dialog", { name: "Add a price" });
    await expect(sheet.getByLabel("Food", { exact: true })).toHaveValue("lentils-dry");
    await sheet.getByLabel("Price", { exact: true }).fill("1.29");
    await sheet.getByLabel("Store").fill("Corner shop");
    await sheet.getByRole("button", { name: "Save and update my week" }).click();
    await page.goto("/#/prices/lentils-dry");
    await page.getByRole("dialog", { name: "Add a price" }).getByLabel("Price", { exact: true }).fill("1.39");
    await page.getByRole("dialog", { name: "Add a price" }).getByRole("button", { name: "Save and update my week" }).click();
    await page.goto("/#/food/lentils-dry");
    await expect(page.getByText("Cheapest of your 2 prices: Corner shop, $1.29 per 1-lb bag")).toBeVisible();
  });

  test("#/prices before onboarding doesn't crash", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/#/prices");
    await expect(page.getByRole("link", { name: "Get started" })).toBeVisible();
    await page.goto("/#/foods");
    await expect(page.getByRole("link", { name: "Get started" })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("food detail explains, locks and bans; Foods lists bans and unbans", async ({ page }) => {
    await onboard(page, { budget: 70 });
    const first = (await groceryNames(page))[0]!;
    await groceries(page).getByRole("link", { name: first }).first().click();
    await expect(page.getByRole("heading", { name: first })).toBeVisible();
    await expect(page.getByRole("region", { name: "Why it's here" })).toBeVisible();
    await page.getByRole("button", { name: "Lock" }).click();
    await expect(page.getByRole("button", { name: "Locked" })).toBeVisible();
    await page.getByRole("button", { name: "Ban" }).click();
    // Banning goes back to the list, which re-plans without the food.
    await expect.poll(() => groceryNames(page), { timeout: 60_000 }).not.toContain(first);
    await openTab(page, "Foods");
    await page.getByRole("group", { name: "Filter foods" }).getByRole("button", { name: "Banned · 1" }).click();
    await page.getByRole("button", { name: `Unban ${first}` }).click();
    await expect(page.getByRole("group", { name: "Filter foods" }).getByRole("button", { name: "Banned · 0" })).toBeVisible();
  });

  test("food detail for an excluded food says why and can't be locked", async ({ page }) => {
    await onboard(page, { pattern: "Vegan", budget: 60 });
    await page.goto("/#/food/eggs");
    await expect(page.getByRole("note")).toContainText("not vegan");
    await expect(page.getByRole("button", { name: "Lock" })).toBeDisabled();
  });

  test("food library: links, filters, exclusion reasons, synonyms and empty search", async ({ page }) => {
    await onboard(page, { pattern: "Vegan", budget: 60 });
    await openTab(page, "Foods");
    const search = page.getByLabel("Search foods");
    await search.fill("egg");
    await expect(page.getByRole("link", { name: "Eggs, large" })).toBeVisible();
    await expect(page.getByText("Not vegan").first()).toBeVisible();
    await search.fill("yoghurt");
    await expect(page.getByRole("link", { name: /^Yogurt/ }).first()).toBeVisible();
    await search.fill("zzzz");
    await expect(page.getByRole("status").filter({ hasText: "No foods match" })).toBeVisible();
    await search.fill("");
    const filters = page.getByRole("group", { name: "Filter foods" });
    await filters.getByRole("button", { name: "In my week" }).click();
    await expect(page.getByText("Not vegan")).toHaveCount(0);
    await expect(page.getByText("In your week").first()).toBeVisible();
    await filters.getByRole("button", { name: "Excluded" }).click();
    await expect(page.getByText("In your week")).toHaveCount(0);
    await filters.getByRole("button", { name: "All" }).click();
    await search.fill("lentil");
    const whyBtn = page.getByRole("button", { name: /^Why isn't .* in my week\?$/ });
    if (await whyBtn.count()) {
      await whyBtn.first().click();
      await expect(page.getByRole("status").filter({ hasText: /\w/ }).first()).toBeVisible({ timeout: 60_000 });
    }
    await page.getByRole("link", { name: "Lentils, dry" }).click();
    await expect(page.getByRole("heading", { name: "Lentils, dry" })).toBeVisible();
  });

  test("settings exports, confirms and imports, rejects bad files, and erases data", async ({ page }, info) => {
    await onboard(page, { budget: 70 });
    await page.goto("/#/settings");
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export backup" }).click();
    const file = await dl;
    expect(file.suggestedFilename()).toMatch(/^kirby-.*\.json$/);
    const exported = JSON.parse(await readFile((await file.path())!, "utf8"));
    const input = page.getByLabel("Import backup file");
    const put = async (name: string, body: unknown) => {
      const p = info.outputPath(name);
      await writeFile(p, typeof body === "string" ? body : JSON.stringify(body));
      await input.setInputFiles(p);
    };

    // A present-but-invalid profile is an error, and nothing changes.
    await put("bad-profile.json", { ...exported, profile: { foo: 1 } });
    await expect(page.getByRole("status")).toContainText("profile in this backup isn't valid");
    await expect(page.getByRole("link", { name: "Back" })).toHaveAttribute("href", "#/report");

    // Bad price rows are skipped, with a count, after a confirmation.
    const row = { id: "a", foodId: "lentils-dry", storeLabel: "S", amount: 1.5, unitLabel: "1-lb bag", source: "user", observedDate: "2026-11-01", available: true };
    await put("prices.json", { ...exported, userPrices: [row, { ...row, id: "b", amount: 0.004 }] });
    const confirm = page.getByRole("group", { name: "Confirm import" });
    await expect(confirm).toContainText("Replace your profile and 1 price?");
    await expect(confirm).toContainText("1 invalid price will be skipped");
    await confirm.getByRole("button", { name: "Replace" }).click();
    await expect(page.getByRole("status")).toContainText("Imported.");
    await expect(page.getByRole("status")).toContainText("1 price in the file wasn't valid");

    await put("huge.json", " ".repeat(1_100_000));
    await expect(page.getByRole("status")).toContainText("too large");

    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Erase everything" }).click();
    await expect(page.getByRole("link", { name: "Get started" })).toBeVisible();
  });

  test("warns when the browser won't let Kirby save", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(window, "indexedDB", { value: undefined, configurable: true }));
    await onboard(page, { budget: 70 });
    await page.goto("/#/settings");
    await expect(page.getByRole("alert").filter({ hasText: "This browser isn't letting Kirby save. Export a backup" })).toBeVisible();
  });
});

test.describe("store sheet", () => {
  test("price a whole store on one screen: week first, saved under the store, editable and removable", async ({ page }) => {
    await onboard(page, { budget: 70 });
    await page.goto("/#/prices");
    await page.getByRole("link", { name: "Price a whole store at once" }).click();
    await expect(page.getByRole("heading", { name: "Price a store" })).toBeVisible();
    const week = page.getByRole("region", { name: "In your week" });
    await expect(week).toBeVisible();
    await expect(page.getByRole("region", { name: "No published price yet" })).toBeVisible();

    // A store name is required, and a bad entry blocks the save with a message on its row.
    const first = week.getByRole("textbox").first();
    await first.fill("1.25");
    await page.getByRole("button", { name: /^Save 1 price/ }).click();
    await expect(page.getByText("Name the store these prices are from.")).toBeVisible();
    await page.getByLabel("Store").fill("Corner Market");
    await page.getByLabel("Price for Almonds, raw, unsalted").fill("abc");
    await page.getByRole("button", { name: /^Save 2 prices/ }).click();
    await expect(page.getByText("Enter dollars and cents, like 3.49.")).toBeVisible();
    await page.getByLabel("Price for Almonds, raw, unsalted").fill("5.49");
    await page.screenshot({ path: "test-results/store-sheet.png", fullPage: true });
    await page.getByRole("button", { name: /^Save 2 prices/ }).click();

    const mine = page.getByRole("region", { name: "Your prices" });
    await expect(mine.getByText(/Almonds.*\$5\.49\/16-oz bag · Corner Market/)).toBeVisible();
    await expect(mine.getByText(/\$1\.25\/.* · Corner Market/)).toBeVisible();

    // Reopening shows what is saved at that store; clearing a row removes that price.
    await page.getByRole("link", { name: "Price a whole store at once" }).click();
    await expect(page.getByLabel("Store")).toHaveValue("Corner Market");
    await expect(page.getByLabel("Price for Almonds, raw, unsalted")).toHaveValue("5.49");
    await page.getByLabel("Price for Almonds, raw, unsalted").fill("");
    await page.getByRole("button", { name: /^Save 1 price/ }).click();
    await expect(mine.getByText(/Almonds/)).toHaveCount(0);
    await expect(mine.getByText(/\$1\.25\/.* · Corner Market/)).toBeVisible();
  });
});
