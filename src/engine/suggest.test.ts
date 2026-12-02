import { beforeAll, describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { FoodsFileZ, ReferenceFileZ } from "../data/schema";
import { loadHighs } from "./highs";
import { plan } from "./optimize";
import { splitSuggestions, suggest } from "./suggest";
import { computeTargets, defaultProfile } from "./targets";
import { templateFor } from "./templates";
import type { Profile } from "./types";

const real = existsSync("public/data/foods.v1.json") ? FoodsFileZ.parse(JSON.parse(readFileSync("public/data/foods.v1.json", "utf8"))).foods : [];
const ref = existsSync("public/data/reference.v1.json") ? ReferenceFileZ.parse(JSON.parse(readFileSync("public/data/reference.v1.json", "utf8"))) : null;
const ready = real.length > 0 && ref !== null;

beforeAll(async () => { await loadHighs(); });

async function weekFrom(picks: string[]) {
  const p: Profile = defaultProfile({ picks: { foodIds: picks, only: true } });
  const t = computeTargets(p, ref!.dri);
  const template = templateFor(ref!.patterns, { eatingPattern: p.eatingPattern, kcal: t.kcalBasket, carbShare: p.macro.carbShareOfRemainder });
  const bp = await plan({ profile: p, foods: real, dri: ref!.dri, template, targets: t, workLimit: { nodes: 2, backstopSec: 60 } });
  return { p, bp, s: suggest(p, real, bp) };
}

describe("picks-only weeks and suggestions (SPEC §5.16)", () => {
  it.runIf(ready)("builds the week from the picks alone, each one included", async () => {
    const picks = ["lentils-dry", "spinach-frozen", "white-rice-enriched", "peanut-butter", "bananas", "oats-rolled", "soy-milk-fortified"];
    const { bp } = await weekFrom(picks);
    expect(new Set(bp.items.map((i) => i.foodId))).toEqual(new Set(picks));
  }, 60_000);

  it.runIf(ready)("names the cheapest food for each short target and says what it costs at checkout", async () => {
    const { bp, s } = await weekFrom(["lentils-dry", "spinach-frozen", "white-rice-enriched", "peanut-butter", "bananas", "oats-rolled", "soy-milk-fortified"]);
    const short = bp.coverage.filter((c) => c.target.counted && (c.status === "short" || c.status === "below_ai"));
    expect(short.length).toBeGreaterThan(0);
    const gaps = s.filter((x) => x.kind === "gap");
    expect(gaps.length).toBeGreaterThan(0);
    for (const g of gaps) {
      expect(bp.items.some((i) => i.foodId === g.foodId)).toBe(false);
      // Foods sold by the package say what that package costs; loose ones (per lb, each) have no package.
      const f = real.find((x) => x.id === g.foodId)!;
      const byPackage = ["package", "volume"].includes(f.purchaseUnits.find((u) => u.label === f.defaultPrice.unitLabel)!.kind);
      if (byPackage) expect(g.checkout?.price, f.id).toBeGreaterThan(0);
      else expect(g.checkout, f.id).toBeUndefined();
    }
    // Iodine is closed by salt, a 3¢-a-week food that's still a whole canister at checkout.
    const salt = gaps.find((x) => x.foodId === "salt-iodized");
    if (salt) expect(salt.checkout!.price).toBeGreaterThan(1);
    // Vitamin C is short with lentils and spinach as the iron: a vitamin C pairing comes with its graded source tip.
    expect(s.find((x) => x.kind === "pairing")?.tip).toEqual({ id: "boost-01", grade: "B" });
  }, 60_000);

  it.runIf(ready)("suggests a cheap breakfast base when the picks have none, and only sensible swaps", async () => {
    const { s } = await weekFrom(["eggs", "sardines-canned", "tuna-light-canned", "milk-1pct", "mozzarella-part-skim", "lentils-dry", "split-peas-dry", "pinto-beans-dry", "mushrooms-white-uv", "cabbage", "kale", "sweet-potatoes", "bell-pepper-red", "bananas", "grapes", "sunflower-seeds", "peanut-butter", "salt-iodized"]);
    const breakfast = s.find((x) => x.kind === "gap" && /breakfast base/.test(x.detail));
    expect(breakfast).toBeDefined();
    expect(real.find((f) => f.id === breakfast!.foodId)!.kitchen!.roles).toContain("breakfast");
    const { byFood } = splitSuggestions(s);
    // No swaps for vegetables or fruit (no single nutrient stands for them), never liver as a stand-in.
    for (const id of ["cabbage", "kale", "bell-pepper-red", "grapes", "bananas"]) expect(byFood.get(id)?.some((x) => x.kind === "cheaper") ?? false, id).toBe(false);
    expect(s.some((x) => x.foodId === "beef-liver")).toBe(false);
    for (const x of s.filter((y) => y.kind === "cheaper")) expect(x.weekDelta!).toBeLessThan(0);
  }, 60_000);
});
