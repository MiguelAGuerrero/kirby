import { describe, expect, it } from "vitest";
import { computeTargets, defaultProfile, childEnergy } from "./targets";
import { allowedFoods } from "./optimize";
import type { DriRow } from "../data/schema";
import type { HouseholdMember } from "./types";
import { FIXTURE_FOODS } from "./__fixtures__/foods";

const prov = { sourceId: "test", edition: "t", locator: "t", retrievedAt: "2026-11-28", rawChecksum: "x", status: "verified" as const };
const row = (nutrient: DriRow["nutrient"], group: DriRow["group"], min?: number, ul?: number): DriRow => ({ nutrient, group, basis: "RDA", ...(min !== undefined ? { min } : {}), ...(ul !== undefined ? { ul } : {}), citationIds: ["dri"], provenance: prov });
const dri: DriRow[] = [
  row("vit_a_ug", "m31_50", 900, 3000), row("vit_a_ug", "f31_50", 700, 3000), row("vit_a_ug", "c4_8", 400, 900), row("vit_a_ug", "preg31_50", 770, 3000),
  row("zinc_mg", "m31_50", 11, 40), row("zinc_mg", "f31_50", 8, 40), row("zinc_mg", "c4_8", 5, 12), row("zinc_mg", "preg31_50", 11, 40),
  row("iron_mg", "m31_50", 8, 45), row("iron_mg", "f31_50", 18, 45), row("iron_mg", "c4_8", 10, 40), row("iron_mg", "preg31_50", 27, 45),
];

const tuna = FIXTURE_FOODS.find((f) => f.id === "tuna-albacore")!;
const EXTRA = [
  ...FIXTURE_FOODS,
  { ...tuna, id: "swordfish", tags: { ...tuna.tags, fishMercury: "avoid" as const } },
  { ...tuna, id: "beef-liver", tags: { ...tuna.tags, allergens: [], liver: true, fishMercury: undefined } },
  { ...tuna, id: "deli-turkey", tags: { ...tuna.tags, allergens: [], pregnancyCaution: true, fishMercury: undefined } },
];
const adult = defaultProfile({ ageYears: 35, sex: "male", heightCm: 180, weightKg: 82, activity: "light" });
const partner: HouseholdMember = { id: "p2", label: "Partner", ageYears: 33, sex: "female", heightCm: 165, weightKg: 62, activity: "light", lifeStage: "none", goal: "maintain", proteinLevel: "standard", supplements: [] };
const kid: HouseholdMember = { id: "k1", label: "Kid", ageYears: 6, sex: "male", heightCm: 116, weightKg: 21, activity: "moderate", lifeStage: "none", goal: "lose", proteinLevel: "very_high", supplements: [] };

describe("household targets (SPEC §5.10)", () => {
  it("scope mode keeps potassium uncounted for the whole household (audit P0)", () => {
    const rows = [...dri, row("potassium_mg", "m31_50", 3400), row("potassium_mg", "f31_50", 2600)];
    const t = computeTargets({ ...adult, managesCondition: true, members: [partner] }, rows);
    expect(t.nutrients.find((n) => n.nutrient === "potassium_mg")!.counted).toBe(false);
  });
  it("leaves liver out when a child under 14 shares the basket (no child retinol UL is tracked; audit P0)", () => {
    expect(allowedFoods({ ...adult, members: [kid] }, EXTRA).map((f) => f.id)).not.toContain("beef-liver");
    expect(allowedFoods({ ...adult, members: [{ ...kid, ageYears: 15, weightKg: 55, heightCm: 165 }] }, EXTRA).map((f) => f.id)).toContain("beef-liver");
  });
  it("caps albacore-type fish at one serving a week by each child's share (audit P1)", () => {
    const t = computeTargets({ ...adult, members: [kid] }, dri);
    const kk = t.household!.persons.find((p) => p.id === "k1")!.kcal;
    expect(t.household!.goodFishMaxGPerDay!).toBeCloseTo(((2 * 28.35) / 7) * (t.kcalBasket / kk), 3);
    expect(computeTargets(adult, dri).household!.goodFishMaxGPerDay).toBeUndefined();
  });
  it("upper limits account for calories eaten outside the basket (audit P1)", () => {
    const lunch = { ...kid, kcalOutsideBasket: 600 };
    const t = computeTargets({ ...adult, members: [lunch] }, dri);
    const kidT = t.household!.persons.find((p) => p.id === "k1")!;
    const zinc = t.nutrients.find((n) => n.nutrient === "zinc_mg")!;
    // the child's basket share of zinc stays within 12 mg × basket kcal / total kcal
    expect((zinc.max! * kidT.kcal) / t.kcalBasket).toBeLessThanOrEqual((12 * kidT.kcal) / (kidT.kcal + 600) + 1e-6);
  });
  it("records pregnancy-critical minimums per person, for the even-split check (audit P1)", () => {
    const preg: HouseholdMember = { ...partner, lifeStage: "pregnant", trimester: 2 };
    const t = computeTargets({ ...adult, members: [preg] }, dri);
    expect(t.household!.persons.find((p) => p.id === "p2")!.keyMins?.iron_mg).toBe(27);
  });
  it("a household of one is unchanged", () => {
    const t = computeTargets({ ...adult, members: [] }, dri);
    expect(t.household?.scale).toBe(1);
    expect(t.household?.persons.length).toBe(1);
  });
  it("sums energy, protein and minimums across people", () => {
    const solo = computeTargets(adult, dri);
    const p2 = computeTargets(defaultProfile({ ...partner }), dri);
    const t = computeTargets({ ...adult, members: [partner] }, dri);
    expect(t.kcalBasket).toBe(solo.kcalBasket + p2.kcalBasket);
    expect(t.proteinG).toBe(solo.proteinG + p2.proteinG);
    expect(t.nutrients.find((n) => n.nutrient === "iron_mg")!.min).toBe(8 + 18);
    expect(t.household!.scale).toBeCloseTo(t.kcalBasket / solo.kcalBasket, 5);
  });
  it("children use the IOM EER, the protein RDA and never a deficit", () => {
    // Boy 6 y, 21 kg, 1.16 m, active (1.26): 88.5 − 371.4 + 1.26 × (560.7 + 1047.48) + 20 ≈ 1763
    expect(childEnergy({ ageYears: 6, sex: "male", weightKg: 21, heightCm: 116, activity: "moderate" })).toBe(1763);
    const t = computeTargets({ ...adult, members: [kid] }, dri);
    const k = t.household!.persons.find((p) => p.id === "k1")!;
    expect(k.kcal).toBe(1763);
    expect(k.proteinG).toBe(Math.round(0.95 * 21));
    expect(k.child).toBe(true);
  });
  it("a child's lower upper limit binds the household maximum through their energy share", () => {
    const t = computeTargets({ ...adult, members: [kid] }, dri);
    const K = t.kcalBasket;
    const kidKcal = t.household!.persons.find((p) => p.id === "k1")!.kcal;
    const zinc = t.nutrients.find((n) => n.nutrient === "zinc_mg")!;
    expect(zinc.max!).toBeLessThanOrEqual(Math.min(40 * K / (K - kidKcal), (12 * K) / kidKcal));
    expect(zinc.max).toBeCloseTo(Math.min(40 * K / (K - kidKcal), (12 * K) / kidKcal), 0);
    expect(zinc.min).toBe(11 + 5);
    expect(zinc.min!).toBeLessThanOrEqual(zinc.max!);
  });
  it("a supplement's dose belongs to the person who takes it (SPEC §5.13)", () => {
    const t = computeTargets({ ...adult, supplements: ["vit_d"], members: [partner] }, [...dri, row("vit_d_ug", "m31_50", 15, 100), row("vit_d_ug", "f31_50", 15, 100)]);
    const d = t.nutrients.find((n) => n.nutrient === "vit_d_ug")!;
    expect(d.min).toBe(30);
    expect(d.supplementDose).toBe(25);
    expect(d.counted).toBe(true);
    // food may supply up to each person's (UL − own dose) share; the partner takes nothing
    const K = t.kcalBasket, k1 = t.household!.persons[0]!.kcal, k2 = t.household!.persons[1]!.kcal;
    expect(d.max! - d.supplementDose!).toBeLessThanOrEqual(Math.min(((100 - 25) * K) / k1, (100 * K) / k2) + 0.1);
  });
  it("caps seafood by a pregnant member's share and leaves out caution foods for everyone", () => {
    const preg: HouseholdMember = { ...partner, lifeStage: "pregnant", trimester: 2 };
    const t = computeTargets({ ...adult, members: [preg] }, dri);
    const pk = t.household!.persons.find((p) => p.id === "p2")!.kcal;
    expect(t.household!.seafoodMaxGPerDay!).toBeCloseTo((340 / 7) * (t.kcalBasket / pk), 3);
    const allowed = allowedFoods({ ...adult, members: [preg] }, EXTRA).map((f) => f.id);
    expect(allowed).not.toContain("swordfish");
    expect(allowed).not.toContain("beef-liver");
    expect(allowed).not.toContain("deli-turkey");
    expect(allowedFoods(adult, EXTRA).map((f) => f.id)).toContain("beef-liver");
  });
  it("children cap seafood at three child servings a week and exclude 'avoid' fish", () => {
    const t = computeTargets({ ...adult, members: [kid] }, dri);
    const kk = t.household!.persons.find((p) => p.id === "k1")!.kcal;
    expect(t.household!.seafoodMaxGPerDay!).toBeCloseTo(((3 * 2 * 28.35) / 7) * (t.kcalBasket / kk), 3);
    const allowed = allowedFoods({ ...adult, members: [kid] }, EXTRA).map((f) => f.id);
    expect(allowed).not.toContain("swordfish");
    expect(allowed).toContain("sardines-canned");
  });
});
