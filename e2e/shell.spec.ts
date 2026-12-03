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
    expect(requests[0]!.url).toBe("https://world.openfoodfacts.org/api/v2/product/012345678905.json?fields=product_name,brands,quantity,categories_tags");
    expect(requests[0]!.headers.cookie).toBeUndefined();
    expect(requests[0]!.headers.referer).toBeUndefined();
    await openTab(page, "Foods");
    await page.getByRole("group", { name: "Filter foods" }).getByRole("button", { name: "Scanned · 1" }).click();
    await expect(page.getByRole("region", { name: "Scanned packages" })).toContainText(/28 oz · \$3\.98/);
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
