/** Dishes these groceries can make, near misses, and the one-time pantry kit (SPEC §2.4, §5.14). */
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { groceries, onboard, openTab, waitForPlan } from "./helpers";

const SHOTS = process.env.KIRBY_PORTION_SHOTS;
const serious = async (page: Page) => {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  return results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`);
};
/** No horizontal page scroll (360 px included). */
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
// The portion line describes the food, never a schedule or a split between dishes (SPEC §5.14 "Portions").
const PORTION = /^About (\d+(½)?|half a) servings? (this|a) week · a serving is about \d+ g(, as used in .+)?$/;
const NO_PLAN = /\b(day|days|monday|dinner|lunch|breakfast|meal|per dish|each dish)\b/i;

test.describe("dishes and the pantry kit", () => {
  test("the dishes sheet names dishes and adds a near-miss food", async ({ page }) => {
    await onboard(page, { budget: 70 });
    const card = page.getByRole("button", { name: /(dish ideas? from your list|Dish ideas).*See dishes/ });
    await expect(card).toBeVisible();
    await card.click();
    const sheet = page.getByRole("dialog", { name: "Dish ideas" });
    await expect(sheet.getByText("Ideas these groceries fit.", { exact: false })).toBeVisible();
    // No recipe text, no days, never "meal plan".
    await expect(sheet.getByText(/meal plan|monday|tuesday|breakfast|dinner/i)).toHaveCount(0);
    const dishes = sheet.getByRole("list", { name: "Complete dishes" }).getByRole("listitem");
    const near = sheet.getByRole("region", { name: "One food away" });
    expect((await dishes.count()) + (await near.count())).toBeGreaterThan(0);
    expect(await dishes.count()).toBeLessThanOrEqual(6);

    if (await dishes.count()) {
      // Hiding a dish takes it off the list (and re-solves).
      const hide = dishes.first().getByRole("button", { name: /^Hide / });
      const label = (await hide.getAttribute("aria-label"))!;
      await hide.click();
      await waitForPlan(page);
      await expect(sheet.getByRole("button", { name: label, exact: true })).toHaveCount(0);
    }

    const add = sheet.getByRole("button", { name: /^Add .+ to your week$/ }).first();
    if (await add.count()) {
      const food = ((await add.getAttribute("aria-label")) ?? "").replace(/^Add (.+) to your week$/, "$1");
      await add.click();
      await waitForPlan(page);
      await sheet.getByRole("button", { name: "Done" }).click();
      await expect(sheet).toHaveCount(0);
      // The food is locked into the week now.
      await openTab(page, "List");
      await expect(page.getByRole("region", { name: "Groceries" }).locator("[data-food-name]").filter({ hasText: new RegExp(`^${food}`) }).first()).toBeVisible();
    } else {
      await page.keyboard.press("Escape");
      await expect(sheet).toHaveCount(0);
    }
  });

  test("the pantry kit is collapsed, one-time, and ticks stay without changing the week", async ({ page }) => {
    await onboard(page, { budget: 70 });
    const weekly = await page.getByRole("region", { name: "At a glance" }).locator(".big-num").textContent();
    await openTab(page, "List");
    const progress = await page.getByRole("status", { name: "Cart progress" }).textContent();
    const kit = page.getByRole("region", { name: "Pantry kit" });
    const head = kit.getByRole("button", { name: /Pantry kit · one-time/ });
    await expect(head).toHaveAttribute("aria-expanded", "false");
    await head.click();
    const box = kit.getByRole("checkbox", { name: /^I have this: / }).first();
    await expect(box).not.toBeChecked();
    await expect(kit.getByText("One-time cost of what you don't have")).toBeVisible();
    await box.check();
    await expect(box).toBeChecked();
    await expect(kit.getByText(/^1 of \d+ on hand/)).toBeVisible();
    // Not in the weekly total or the cart.
    await expect(page.getByRole("status", { name: "Cart progress" })).toHaveText(progress!);
    await openTab(page, "Week");
    await expect(page.getByRole("region", { name: "At a glance" }).locator(".big-num")).toHaveText(weekly!);
    // Ownership is saved with the profile.
    await page.reload();
    await waitForPlan(page);
    await openTab(page, "List");
    await kit.getByRole("button", { name: /Pantry kit · one-time/ }).click();
    await expect(kit.getByRole("checkbox", { name: /^I have this: / }).first()).toBeChecked();
  });

  test("food detail says which dishes a food goes into", async ({ page }) => {
    await onboard(page, { budget: 70 });
    await page.evaluate(() => { location.hash = "#/food/onions"; });
    await expect(page.getByRole("heading", { name: /^Onions/ })).toBeVisible();
    await expect(page.getByText("Goes into:")).toBeVisible();
    await expect(page.getByText("Goes into:").locator("..")).toContainText(/Goes into: \S/);
  });

  test("food detail and Kitchen show a food's real-world portion, with its source one tap away", async ({ page }, info) => {
    await onboard(page, { budget: 70, cuisines: ["Indian & South Asian"] });
    await openTab(page, "List");
    await groceries(page).locator("a.shop-main").first().click();
    const line = page.locator("details.portion > summary");
    await expect(line).toHaveCount(1);
    const text = (await line.textContent())!;
    expect(text).toMatch(PORTION);
    expect(text).not.toMatch(NO_PLAN);
    const src = page.locator("details.portion .portion-src");
    await expect(src).toBeHidden();
    await line.click();
    await expect(src).toBeVisible();
    await expect(src).toContainText(/Serving size( from USDA FNDDS| from FDA\/USDA reference amount|: Kirby estimate)/);
    await expect(line).toHaveCSS("min-height", "44px");
    expect(await fits(page)).toBe(true);
    expect(await serious(page)).toEqual([]);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/portion-food-detail-${info.project.name}.png`, fullPage: true });
    // Keyboard: the line toggles with Enter.
    await line.focus();
    await page.keyboard.press("Enter");
    await expect(src).toBeHidden();

    await page.goto("/#/list");
    await page.getByRole("button", { name: "Done shopping" }).click();
    await expect(page).toHaveURL(/#\/kitchen$/);
    const eatFirst = page.getByRole("region", { name: "Eat first" });
    const rows = eatFirst.locator("details.portion > summary");
    if (await rows.count()) {
      for (const t of await rows.allTextContents()) { expect(t).toMatch(PORTION); expect(t).not.toMatch(NO_PLAN); }
      await rows.first().click();
      await expect(eatFirst.locator(".portion-src").first()).toBeVisible();
    }
    expect(await fits(page)).toBe(true);
    expect(await serious(page)).toEqual([]);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/portion-kitchen-${info.project.name}.png`, fullPage: true });
  });
});
