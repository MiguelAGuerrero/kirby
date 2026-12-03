import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { groceries, groceryNames, onboard, openTab, waitForPlan } from "./helpers";

const serious = async (page: import("@playwright/test").Page) => {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  return results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`);
};

test.describe("tabs and the week's lifecycle", () => {
  test("four tabs keep their place, and pages opened over them go back to the tab", async ({ page }) => {
    await onboard(page, { budget: 70 });
    await openTab(page, "Foods");
    await page.getByLabel("Search foods").fill("lentil");
    const scroller = page.locator(".tab-panel:not(.off) .panel-scroll");
    await openTab(page, "List");
    await page.locator(".tab-panel:not(.off) .panel-scroll").evaluate((el) => { el.scrollTop = 300; });
    await openTab(page, "Foods");
    await expect(page.getByLabel("Search foods")).toHaveValue("lentil");
    await expect(scroller).toBeVisible();
    await openTab(page, "List");
    expect(await page.locator(".tab-panel:not(.off) .panel-scroll").evaluate((el) => el.scrollTop)).toBeGreaterThan(200);
    // A food page covers the tabs; Back returns to the list where it was.
    // (Clicking a row scrolls it into view, so note where the list is at that moment.)
    await groceries(page).locator("a.shop-main").nth(4).click();
    const left = await page.locator(".tab-panel:not(.off) .panel-scroll").evaluate((el) => el.scrollTop);
    await expect(page.getByRole("region", { name: "Why it's here" })).toBeVisible();
    await page.getByRole("link", { name: "Back", exact: true }).click();
    await expect(page).toHaveURL(/#\/list$/);
    await expect(groceries(page)).toBeVisible();
    expect(left).toBeGreaterThan(0);
    expect(await page.locator(".tab-panel:not(.off) .panel-scroll").evaluate((el) => el.scrollTop)).toBe(left);
  });

  test("check off the list, finish shopping, and the Kitchen takes over", async ({ page }) => {
    await onboard(page, { budget: 70 });
    const names = await groceryNames(page);
    await expect(page.getByText(`0 of ${names.length} in cart`)).toBeVisible();
    await page.getByRole("checkbox", { name: `In cart: ${names[0]}` }).check();
    await page.getByRole("checkbox", { name: `In cart: ${names[1]}` }).check();
    await expect(page.getByText(`2 of ${names.length} in cart`)).toBeVisible();
    // The cart survives a reload: it's saved on the phone.
    await page.reload();
    await expect(page.getByText(`2 of ${names.length} in cart`)).toBeVisible({ timeout: 60_000 });
    expect(await serious(page)).toEqual([]);
    await page.getByRole("button", { name: "Done shopping" }).click();
    await expect(page).toHaveURL(/#\/kitchen$/);
    await expect(page.getByText("Day 1 since you shopped")).toBeVisible();
    expect(await serious(page)).toEqual([]);
    await openTab(page, "Week");
    await waitForPlan(page);
    await expect(page.getByRole("link", { name: /Today is day 1/ })).toBeVisible();
    await page.getByRole("button", { name: "Start next week's list" }).click();
    await expect(page.getByText(`0 of ${names.length} in cart`)).toBeVisible();
  });

  test("Kitchen is empty until there's a trip", async ({ page }) => {
    await onboard(page, { budget: 70 });
    await openTab(page, "Kitchen");
    await expect(page.locator(".tab-panel:not(.off) .empty")).toBeVisible();
  });
});

test.describe("scanning", () => {
  test("a barcode Open Food Facts knows fills in the package; only the number is sent", async ({ page }) => {
    const requests: Array<{ url: string; headers: Record<string, string> }> = [];
    await page.route("https://world.openfoodfacts.org/**", async (route) => {
      requests.push({ url: route.request().url(), headers: route.request().headers() });
      await route.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ status: 1, product: { product_name: "Creamy Peanut Butter", brands: "Store Brand", quantity: "28 oz (794 g)", categories_tags: ["en:peanut-butters"] } }) });
    });
    await onboard(page, { budget: 70 });
    await openTab(page, "List");
    await page.getByRole("link", { name: "Scan a barcode" }).click();
    // No camera in the test browser: the typed number is the fallback.
    await page.getByLabel("Number under the barcode").fill("12345");
    await page.getByRole("button", { name: "Look up" }).click();
    await expect(page.getByRole("alert")).toContainText("isn't a complete barcode number");
    await page.getByLabel("Number under the barcode").fill("012345678905");
    await page.getByRole("button", { name: "Look up" }).click();
    await expect(page.getByRole("heading", { name: "Check the details" })).toBeVisible();
    await expect(page.locator(".page").getByText("Peanut butter, smooth, salted")).toBeVisible();
    await expect(page.locator("#scan-size")).toHaveValue("28");
    expect(await serious(page)).toEqual([]);
    await page.locator("#scan-price").fill("3.98");
    await page.getByRole("button", { name: /^Save/ }).click();
    await expect(page.getByText("Saved: Peanut butter, 28 oz")).toBeVisible();
    // Privacy: one request, the barcode in the path, no cookies, no referrer.
    expect(requests).toHaveLength(1);
    expect(requests[0]!.url).toBe("https://world.openfoodfacts.org/api/v2/product/012345678905.json?fields=product_name,brands,quantity,categories_tags,nutriments,serving_size,serving_quantity,serving_quantity_unit,allergens_tags,traces_tags,ingredients_analysis_tags");
    expect(requests[0]!.headers.cookie).toBeUndefined();
    expect(requests[0]!.headers.referer).toBeUndefined();
    await openTab(page, "Foods");
    await page.getByRole("group", { name: "Filter foods" }).getByRole("button", { name: "Scanned · 1" }).click();
    await expect(page.getByRole("region", { name: "Scanned packages" })).toContainText(/28 oz · \$3\.98/);
  });

  test("a product that isn't one of Kirby's foods becomes a food of its own, from its nutrition label", async ({ page }) => {
    // A real Open Food Facts record, trimmed: masses are grams per 100 g, and the milk allergen is missing.
    const product = {
      product_name: "Light Greek Vanilla Yogurt", brands: "Great Value", quantity: "32 oz", categories_tags: ["en:dairies", "en:yogurts", "en:greek-style-yogurts"],
      serving_size: "1 CONTAINER (150 g)", serving_quantity: 150, serving_quantity_unit: "g", allergens_tags: [], ingredients_analysis_tags: ["en:vegetarian-status-unknown"],
      nutriments: { "energy-kcal_100g": 53.33, proteins_100g: 8, fat_100g: 0, "saturated-fat_100g": 0, carbohydrates_100g: 6.67, fiber_100g: 0, "added-sugars_100g": 3.3, calcium_100g: 0.067, sodium_100g: 0.027, potassium_100g: 0.12, "vitamin-d_100g": 1e-6 },
    };
    await page.route("https://world.openfoodfacts.org/**", (route) => route.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ status: 1, product }) }));
    await onboard(page, { budget: 70 });
    await page.goto("/#/scan");
    await page.getByLabel("Number under the barcode").fill("078742100173");
    await page.getByRole("button", { name: "Look up" }).click();
    // The label comes up per serving, in the label's own units, and every line can be corrected.
    await expect(page.getByRole("heading", { name: "Its nutrition label" })).toBeVisible();
    const label = page.getByRole("region", { name: "Nutrition label" });
    await expect(label.getByLabel("Serving size")).toHaveValue("150");
    await expect(label.getByLabel("Protein")).toHaveValue("12");
    await expect(label.getByLabel("Calcium")).toHaveValue("101");
    await expect(label.getByLabel("Vitamin D")).toHaveValue("1.5");
    await expect(label).toContainText("counts it as zero");
    await label.getByLabel("Added sugars").fill("5");
    // It is most like plain Greek yogurt, which brings the milk allergen the lookup missed.
    await expect(page.getByLabel("Most like")).toHaveValue("greek-yogurt-nonfat");
    await expect(page.getByRole("group", { name: "Allergens it contains" }).getByRole("button", { name: "Milk" })).toHaveAttribute("aria-pressed", "true");
    expect(await serious(page)).toEqual([]);
    await page.getByRole("button", { name: "Next: size and price" }).click();
    await expect(page.locator("#scan-size")).toHaveValue("32");
    await page.locator("#scan-price").fill("3.64");
    await page.getByRole("button", { name: "Add to my foods" }).click();
    await expect(page.getByText("Added to your foods: Light Greek Vanilla Yogurt")).toBeVisible();
    // It is a food like any other: in the library, with its label, and the planner can be asked about it.
    await openTab(page, "Foods");
    await page.getByLabel(/search/i).first().fill("vanilla");
    await page.getByRole("link", { name: "Light Greek Vanilla Yogurt" }).click();
    await expect(page.getByRole("region", { name: "Its nutrition label" })).toContainText("Protein12 g");
    await expect(page.getByRole("region", { name: "Its nutrition label" })).toContainText("counts them as zero");
    // It survives a reload, and removing it takes it out of the library.
    await page.reload();
    await expect(page.getByRole("heading", { name: "Light Greek Vanilla Yogurt" })).toBeVisible();
    await page.getByRole("button", { name: "Remove this food" }).click();
    await openTab(page, "Foods");
    await page.getByLabel(/search/i).first().fill("vanilla");
    await expect(page.getByRole("link", { name: "Light Greek Vanilla Yogurt" })).toHaveCount(0);
  });

  test("with no barcode match, a photo of the nutrition label is read on the phone and becomes a food", async ({ page, browser }) => {
    // A label "photo": a Nutrition Facts panel rendered to an image. Nothing may be fetched from outside Kirby.
    const shot = await browser.newPage({ viewport: { width: 420, height: 760 }, deviceScaleFactor: 2 });
    await shot.setContent(`<body style="margin:0;padding:18px;font:15px Helvetica,Arial,sans-serif;width:360px;background:#fff;color:#000">
      <div style="font:900 34px Helvetica,Arial,sans-serif">Nutrition Facts</div><div>8 servings per container</div>
      <div style="font-weight:700;border-bottom:8px solid #000">Serving size 2/3 cup (55g)</div>
      <div style="font:900 26px Helvetica,Arial,sans-serif;border-bottom:4px solid #000">Calories 230</div>
      ${["<b>Total Fat</b> 8g|10%", "Saturated Fat 1g|5%", "<b>Sodium</b> 160mg|7%", "<b>Total Carbohydrate</b> 37g|13%", "Dietary Fiber 4g|14%", "Total Sugars 12g|", "Includes 10g Added Sugars|20%", "<b>Protein</b> 3g|", "Vitamin D 2mcg|10%", "Calcium 260mg|20%", "Iron 8mg|45%", "Potassium 240mg|6%"].map((r) => `<div style="display:flex;justify-content:space-between;border-bottom:1px solid #000;padding:3px 0"><span>${r.split("|")[0]}</span><b>${r.split("|")[1]}</b></div>`).join("")}</body>`);
    const photo = await shot.screenshot({ type: "jpeg", quality: 85 });
    await shot.close();
    const outside: string[] = [];
    page.on("request", (r) => { if (!r.url().startsWith("http://localhost") && !r.url().startsWith("blob:") && !r.url().startsWith("data:")) outside.push(r.url()); });
    await page.route("https://world.openfoodfacts.org/**", (route) => route.fulfill({ status: 404, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ status: 0 }) }));
    await onboard(page, { budget: 70 });
    await page.goto("/#/scan");
    await page.getByLabel("Number under the barcode").fill("012345678905");
    await page.getByRole("button", { name: "Look up" }).click();
    await expect(page.getByText("Kirby hasn't seen this barcode")).toBeVisible();
    await page.getByLabel("Photograph the nutrition label").setInputFiles({ name: "label.jpg", mimeType: "image/jpeg", buffer: photo });
    await expect(page.getByRole("heading", { name: "Its nutrition label" })).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole("status").filter({ hasText: "from your photo" })).toBeVisible();
    const label = page.getByRole("region", { name: "Nutrition label" });
    await expect(label.getByLabel("Serving size")).toHaveValue("55");
    await expect(label.getByLabel("Servings per package")).toHaveValue("8");
    await expect(label.getByLabel("Calories")).toHaveValue("230");
    await expect(label.getByLabel("Total fat")).toHaveValue("8");
    await expect(label.getByLabel("Sodium")).toHaveValue("160");
    await expect(label.getByLabel("Total carbohydrate")).toHaveValue("37");
    await expect(label.getByLabel("Added sugars")).toHaveValue("10");
    await expect(label.getByLabel("Protein")).toHaveValue("3");
    await expect(label.getByLabel("Calcium")).toHaveValue("260");
    expect(await serious(page)).toEqual([]);
    // The name is typed; it picks the food it's most like. A wrong line can be corrected before saving.
    await page.getByRole("button", { name: "Next: size and price" }).click();
    await expect(page.getByRole("alert")).toContainText("Give it a name");
    await page.getByLabel("Name").fill("Honey Granola Cereal");
    await label.getByLabel("Iron").fill("8");
    await page.getByRole("button", { name: "Next: size and price" }).click();
    // With no barcode size, the package is the label's 8 servings of 55 g, and the price gives the cost per serving.
    await expect(page.locator("#scan-size")).toHaveValue("440");
    await expect(page.locator(".page")).toContainText("From the label: 8 servings of 55 g");
    await page.locator("#scan-price").fill("4.40");
    await expect(page.locator(".page")).toContainText("$0.55 per serving (8 servings)");
    await page.getByRole("button", { name: "Add to my foods" }).click();
    await expect(page.getByText("Added to your foods: Honey Granola Cereal")).toBeVisible();
    await openTab(page, "Foods");
    await page.getByLabel(/search/i).first().fill("granola");
    await page.getByRole("link", { name: "Honey Granola Cereal" }).click();
    await expect(page.getByRole("region", { name: "Its nutrition label" })).toContainText("label read from your photo");
    await expect(page.getByRole("region", { name: "Its nutrition label" })).toContainText("Protein3.0 g");
    await expect(page.locator(".page")).toContainText("$0.55 per serving · about 8 servings");
    // The photo was read on the device: the only outside request was the barcode lookup.
    expect(outside.filter((u) => !u.startsWith("https://world.openfoodfacts.org/api/v2/product/012345678905.json"))).toEqual([]);
  });

  test("when the lookup can't be reached, you say what it is and type the rest", async ({ page }) => {
    await page.route("https://world.openfoodfacts.org/**", (route) => route.abort());
    await onboard(page, { budget: 70 });
    await page.goto("/#/scan");
    await page.getByLabel("Number under the barcode").fill("012345678905");
    await page.getByRole("button", { name: "Look up" }).click();
    await expect(page.getByText("Kirby couldn't look this barcode up")).toBeVisible();
    await page.getByLabel("Find the food it counts as").fill("lentil");
    await page.getByRole("button", { name: /^Lentils, dry/ }).click();
    await page.locator("#scan-size").fill("2");
    await page.getByRole("group", { name: "Unit" }).getByRole("button", { name: "lb" }).click();
    await page.getByRole("button", { name: /^Save/ }).click();
    await expect(page.getByText("Saved: Lentils, 2 lb")).toBeVisible();
  });
});

test.describe("installable and offline", () => {
  test.use({ serviceWorkers: "allow" });
  test("has a manifest with icons and opens with no network after the first visit", async ({ page, context }) => {
    await page.goto("/");
    const manifest = await page.evaluate(async () => (await fetch(document.querySelector<HTMLLinkElement>('link[rel="manifest"]')!.href)).json());
    expect(manifest).toMatchObject({ name: "Kirby", display: "standalone" });
    expect(manifest.icons.map((i: { sizes: string; purpose?: string }) => `${i.sizes} ${i.purpose ?? "any"}`)).toEqual(expect.arrayContaining(["192x192 any", "512x512 any", "512x512 maskable"]));
    for (const icon of manifest.icons as Array<{ src: string }>) expect((await page.request.get(new URL(icon.src, page.url()).href)).ok()).toBe(true);
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 30_000 }).toBe(true);
    await onboard(page, { budget: 70 });
    await context.setOffline(true);
    await page.reload();
    await waitForPlan(page);
    await openTab(page, "List");
    await expect(groceries(page).locator("[data-food-name]").first()).toBeVisible();
  });
});
