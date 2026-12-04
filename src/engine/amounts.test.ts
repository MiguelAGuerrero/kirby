/** Large amounts (SPEC §5.18): the group note and the "use ordinary amounts" cap. */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DishesFileZ, FoodsFileZ, ReferenceFileZ } from "../data/schema";
import { evaluateAlerts } from "../rules/alerts";
import { groupHighPer2000, largeGroups, ordinaryCap } from "./amounts";
import { plan } from "./optimize";
import { computeTargets, defaultProfile } from "./targets";
import { templateFor } from "./templates";

const realFoods = "public/data/foods.v1.json";
describe.runIf(existsSync(realFoods))("large amounts (real data)", () => {
  const foodList = FoodsFileZ.parse(JSON.parse(readFileSync(realFoods, "utf8"))).foods;
  const foods = new Map(foodList.map((f) => [f.id, f]));
  const ref = ReferenceFileZ.parse(JSON.parse(readFileSync("public/data/reference.v1.json", "utf8")));
  const usual = ref.usualGroups!;
  // The 200 g protein week before this note: about 420 g of dry beans a day at 3,250 kcal.
  const beans = [{ foodId: "pinto-beans-dry", gramsPerDay: 189 }, { foodId: "black-beans-dry", gramsPerDay: 129 }, { foodId: "chickpeas-dry", gramsPerDay: 102 }, { foodId: "eggs", gramsPerDay: 143 }];

  it("ships group usual amounts from the survey", () => {
    expect(usual.legumes!.g90).toBeGreaterThan(usual.legumes!.g50);
    expect(usual.meat_poultry!.n).toBeGreaterThan(1000);
  });

  it("judges beans as a group, not bean by bean", () => {
    const lg = largeGroups(beans, foods, usual, 3250, defaultProfile());
    expect(lg.map((g) => g.group)).toEqual(["legumes"]);
    expect(lg[0]!.factor).toBeGreaterThan(2.5);
    expect(lg[0]!.foods[0]!.food.id).toBe("pinto-beans-dry");
    // One kind of bean at an ordinary amount is fine.
    expect(largeGroups([{ foodId: "pinto-beans-dry", gramsPerDay: 60 }], foods, usual, 3250, defaultProfile())).toEqual([]);
  });

  it("lets beans stand in for meat for vegetarians and vegans", () => {
    expect(groupHighPer2000("legumes", usual, "vegan")!).toBeGreaterThan(groupHighPer2000("legumes", usual, "omnivore")!);
    const some = [{ foodId: "lentils-dry", gramsPerDay: 200 }];
    expect(largeGroups(some, foods, usual, 2000, defaultProfile()).length).toBe(1);
    expect(largeGroups(some, foods, usual, 2000, defaultProfile({ eatingPattern: "vegan" }))).toEqual([]);
  });

  it("asks once: Keep it or a cap stops the note for that group", () => {
    expect(largeGroups(beans, foods, usual, 3250, defaultProfile({ largeAmountsOk: ["legumes"] }))).toEqual([]);
    expect(largeGroups(beans, foods, usual, 3250, defaultProfile({ amountCaps: { legumes: 1.13 } }))).toEqual([]);
  });

  it("names the amount, the foods and the choice in a note", () => {
    const profile = defaultProfile();
    const bp = { items: beans, coverage: [], weeks: 1, totals: { kcal: 3250, carbG: 400, fatG: 100 } } as unknown as Parameters<typeof evaluateAlerts>[0]["blueprint"];
    const a = evaluateAlerts({ profile, blueprint: bp, targets: { kcalBasket: 3250, carbPct: 0.5, fatPct: 0.28 } as never, foods, usualGroups: usual }).find((x) => x.id === "amount.large.legumes")!;
    expect(a.title).toMatch(/^About \d.* cups of beans, lentils and peas a day$/);
    expect(a.message).toContain("cups cooked pinto beans");
    expect(a.action).toEqual({ label: "Use ordinary amounts", op: "amountChoice", arg: "legumes" });
  });

  it("'Use ordinary amounts' keeps the group near its usual high, every target still met", async () => {
    const dishes = DishesFileZ.parse(JSON.parse(readFileSync("public/data/dishes.v1.json", "utf8")));
    const base = defaultProfile({ weightKg: 90, heightCm: 180, training: "strength", goal: "gain", activity: "very", overrides: { proteinGPerDay: 200 }, budget: { amount: 110, period: "weekly" } });
    const profile = { ...base, amountCaps: { legumes: ordinaryCap("legumes", usual, "omnivore")! } };
    const targets = computeTargets(profile, ref.dri);
    const template = templateFor(ref.patterns, { eatingPattern: profile.eatingPattern, kcal: targets.kcalBasket, carbShare: profile.macro.carbShareOfRemainder });
    const bp = await plan({ profile, foods: foodList, dri: ref.dri, template, targets, dishes, workLimit: { nodes: 2, backstopSec: 60 } });
    const legumes = bp.items.reduce((s, i) => s + ((foods.get(i.foodId)!.equiv.legumes ?? 0) * i.gramsPerDay) / 100, 0);
    expect(legumes).toBeLessThanOrEqual((usual.legumes!.g90 * targets.kcalBasket) / 2000 * 1.01);
    expect(bp.targetsMet).toBe(bp.targetsCounted);
  }, 300_000);
});
