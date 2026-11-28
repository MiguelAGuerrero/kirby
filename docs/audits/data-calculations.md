# Data and calculations audit (Kirby)

Scope: targets, DRI and pattern tables, the 92 foods, the optimizer, rounding, scorers, matrix selection and alerts. Method: read the code, then ran `plan` / `firstResult` / `refine` for 17 profiles against `public/data/*.v1.json`. The scripts are in the session scratchpad: `run.mts`, `t2.mts`, `t3.mts`. Base: HEAD `9c910be`. Other agents were editing `optimize.ts` and `rounding.ts` while this ran (they added a "trip" stage and rewrote `displayQuantity`). Line numbers refer to the working tree as of 2026-11-28 01:30.

**What holds.** Every DRI number I checked matches the National Academies values: 23 nutrients × 12 groups (RDA/AI, ULs, the 71+ calcium/phosphorus/vitamin D rows, pregnancy and lactation rows). The supplement-only ULs for magnesium, niacin, folate and vitamin E are correctly kept off food totals. Mifflin-St Jeor, the activity factors, the fiber AI (14 g/1000 kcal), sodium CDRR 2,300, iron ×1.8, the pregnancy energy additions (+340/+452) and lactation (+330, 0–6 mo) are all correct. The USDA pattern rows I checked at 1,600/2,000/2,400/3,000 kcal match DGA 2020-25 Appendix 3. About 20 foods' per-100 g values match SR Legacy, and the FPED equivalents are correct (meat at 0.75 raw-to-cooked yield, eggs 2 oz-eq/100 g, leafy greens at 2 cups = 1 cup-eq, dry legumes, cheese at 42.5 g per cup-eq). Allergen tags are right: tahini is sesame, pasta and bulgur are wheat, and the oat cereal is Cheerios, so no wheat tag. In all 39 solved plans, ULs, sodium, daily and weekly caps, the seafood cap, the red-meat cap, energy ±3% and budget share held. The HEI-2020 cut points are correct.

---

## P0: wrong or unsafe numbers

**P0-1. Shopping quantities ignore refuse, so users under-buy by 13–36%.**
`displayQuantity` gets **edible** grams (`optimize.ts:519`), but divides by purchase-unit grams, which are **as-purchased** weights (per the YAML header and `priceTable`). `checkoutCost` divides by the edible fraction (`rounding.ts:58`) and `displayQuantity` does not (`rounding.ts:29-47`). Computed for one week:

| Food (edible g) | List says | Must buy | Checkout charges |
|---|---|---|---|
| bananas 1000 | "5" | 8.4 (1,563 g) | 3.44 lb |
| oranges 1500 | "8" | 11.4 | 4.53 lb |
| chickpeas, canned 500 | "1 × 15.5-oz can" | 2 cans | 2 cans |
| tuna, light 340 | "2 × 5-oz can" | 3 cans | 3 cans |
| cabbage 900 | "1 head" | 1.24 heads | 2 heads |
| `cbp_liver` oranges 236 g/d | "3.75 lb" | 5.0 lb | $7.45 (5 lb) |

So the list and the price disagree, and a user who follows the list falls short on the nutrients those foods supply.
*Fix:* call `displayQuantity(f, gramsPeriod / (1 − refusePct/100))` and add a test that the displayed units × unit grams ≥ purchased grams. Two smaller bugs in the same function: "dozen large" pluralizes to "2 dozen larges", and the `<240 g` fallback prints "1 cups".

**P0-2. The budget verdict uses the share, not checkout.**
`overBudget` (`optimize.ts:543`) and Report's "$X left" (`Report.tsx:52,102`) both use `totals.cost`. On HEAD, the default profile's refined plan had a $32.73 share but $114.97 at checkout on a $60 budget, across 37 items. With the in-progress trip stage it is $27.65 share vs **$70.82** checkout: still over budget, and still reported as "$32 left". Other cases: `preg_veg_t2` $36.62 share vs $134.26 checkout on $70; `vegan_m_big_cheap` $35 vs $59.60 on $35.
*Fix:* compute `overBudget` on `checkoutCost` for the first week. Add a hard row Σ packagePrice·y_f ≤ B (a first-trip constraint) instead of a tie-break stage. Let the 30-plant variety target give way first. (This overlaps UI audit P0-1; here it is the calculation that is wrong.)

**P0-3. Low-carb presets in pregnancy and lactation fall below the carbohydrate RDA.**
`computeTargets` has a fat floor (`targets.ts:121`) but no carb floor. Pregnant, trimester 2, `low_carb` gives a target of **75 g/day of carbohydrate** (13% of energy); the solved plan delivered 104 g and 72% fat. The RDA is 175 g in pregnancy and 210 g in lactation (130 g for other adults, which `low_carb` also breaks).
*Fix:* `carbG ≥ RDA` (130/175/210 g) as a target floor, and disable `low_carb`/`lower_carb` for pregnancy and lactation.

**P0-4. There is no energy floor.**
An 80-year-old woman (150 cm, 45 kg, sedentary, goal "lose") gets **843 kcal/day** (BMR 826 × 1.2 × 0.85). `kcalOutsideBasket` can then remove up to 60% more.
*Fix:* floor at max(BMR, 1,200 kcal for women / 1,500 for men). When the floor binds, skip the −15% and show a note.

**P0-5. Supplements count as "met" with no dose, and their dose never reaches the UL check.**
`coveredBySupplement` drops the minimum entirely (`optimize.ts:175`), and coverage reports `covered_by_supplement` before it checks `over` (`optimize.ts:497`).
- Woman, 60, taking calcium + D + multivitamin: food calcium is **305 mg** against an RDA of 1,200, yet the report shows 24/24 met. Typical calcium supplements are 500–600 mg, so her total is about 900 mg.
- Lactating with a prenatal: food iron is 19.7 mg and a typical prenatal adds 27 mg, giving **46.7 mg, above the 45 mg UL**. Only the generic `ul.supplement` info line fires.
*Fix:* give each `SupplementKind` an assumed dose (prenatal: Fe 27 mg, folic acid 600–800 µg, D 10 µg; calcium 500 mg; multivitamin per a typical label), editable by the user. Then set food min = max(0, RDA − dose) and food max = UL − dose (for folate and vitamin A, the UL applies to the supplemental form). Check `over` before reporting `covered`.

## P1: wrong values or significant gaps

**P1-1. Lactation protein is 1.1 g/kg; the RDA is 1.3 g/kg.** `targets.ts:103` applies 1.1 to every life stage. For a 70 kg woman that is 77 g instead of 91 g. *Fix:* use 1.3 for breastfeeding.

**P1-2. 18-year-olds get the 19–30 DRIs.** The UI accepts 18 (`Stepper.tsx:88,137`), but `driGroupFor` has no 14–18 group. The 14–18 values are: calcium 1,300 (Kirby uses 1,000), phosphorus 1,250 (700), magnesium 360 or 410 (310 or 400), female zinc 9 (8), female iron 15 (18), vitamin C 65 or 75 (75 or 90), calcium UL 3,000. A pregnant 18-year-old gets preg19_30 (calcium 1,000 instead of 1,300). *Fix:* add the `f14_18`, `m14_18`, `preg14_18` and `lact14_18` rows, or set the minimum age to 19.

**P1-3. The vegetarian pregnancy iron target is above the UL.** 27 × 1.8 = **48.6 mg against a 45 mg cap**, so the target is impossible. Every vegetarian pregnant plan shows "Iron at 92% of target" as a warning, food iron sits exactly at 45 mg (mostly fortified cereal), and `pregnancy.folate` (`alerts.ts:75`) suggests a prenatal that adds about 27 mg more. *Fix:* when min > max, set min = max, mark the target "clinician-directed supplement", and suppress the shortfall warning.

**P1-4. The folic-acid UL is never applied, although fortified foods are exactly what it covers.** The `ulNote` says "supplements and fortified foods only; not applied to food totals", and Kirby then applies it to nothing. `vegan_m_big_cheap` gets cereal 81 g + enriched pasta 103 g + enriched rice 102 g ≈ **1,013 µg folic acid**, over the 1,000 µg UL. `preg_veg_t2` gets 479–914 µg from food, and the app recommends adding a prenatal. *Fix:* add `folic_acid_ug` (FDC 431) and apply the 1,000 µg UL to it, supplement dose included (see P0-5).

**P1-5. The preformed vitamin A UL is not applied, and liver is allowed for could-become-pregnant users.** Kirby tracks only RAE (FDC 320), so the 3,000 µg retinol UL is never checked. In `cbp_liver`, liver (4,970 µg/100 g) + Cheerios (990 µg/100 g, retinyl palmitate) + milk + eggs ≈ **2,500 µg/day preformed on average**. On the day she eats the 85 g liver serving, it is about **5,900 µg**. `allowedFoods` drops liver only for `pregnant` (`optimize.ts:58`). *Fix:* add retinol (FDC 319) and apply the UL to it. Exclude liver when `couldBecomePregnant`. Use `maxGPerServing`, which the schema defines and no code reads.

**P1-6. Training energy is counted twice.** The activity options are defined by training days ("Moderate (training 3–5 days a week)", `Stepper.tsx:159-160`), and `energy()` then adds (MET−1)·kg·h/7 on top (`targets.ts:77`). A 75 kg man with 10 h/week at "moderate" gets 3,437 kcal. With "light" or "sedentary" plus the exercise term he would get about 2,830–3,130, so Kirby is 10–21% high. *Fix:* when training hours are entered, force the non-exercise factor to 1.2–1.375, and relabel the options as non-exercise activity.

**P1-7. The default target is outside the AMDR.** For the default profile, protein 11.3% leaves fat at **35.5%**, with a ±5 pp band up to 40.5%. The first plan a default user sees has 38.6% fat and fires `macro.outside_amdr`. *Fix:* clamp fatPct ≤ 0.35 (and carbs at or above the RDA) for the non-low-carb presets, or default `carbShareOfRemainder` to 0.62.

**P1-8. Matrix variants fail the gates they are supposed to pass.** In `matrix.v1.json`, **432 of 432 `lean` variants have `driMet=false`**, 116 lean and 3 full variants have HEI < 80, and MEDAS is mostly 4–7 out of 12 (the gate is 80%). There are no `mid` variants, and kcal steps are 400, not the 200 in SPEC §5.8. In practice the first results were fine: within −1% to +43% of the full-solve cost, with the same targets met. *Fix:* enforce the gate (see backend audit P0-2), or relabel lean as "budget-limited". Note that `selectCell`'s pregnancy fallback rounds the protein band **down** and ignores the preset (`matrix.ts:105`), which contradicts "rounds up".

## P2: method deviations and smaller items

1. **The HEI-2020 legume rule is HEI-2010's.** `quality.ts:44` sends legumes to protein first and the rest to vegetables. HEI-2015 and HEI-2020 count legumes in all four components. Test: beans + chicken scores Seafood & Plant Proteins **0** instead of 5. The fatty-acid ratio uses (fat − sat)/sat, which counts glycerol and trans fat as PUFA+MUFA.
2. **MEDAS thresholds are off.** The vegetables item passes at 200 g (`quality.ts:101`), but two PREDIMED servings are 400 g. The legumes item compares 150 g a week regardless of form (`:106`): 25 g/day of canned beans (175 g cooked, about 1 serving) passes. Whey protein counts as "poultry" (`:94`).
3. **The pregnancy seafood alert misstates the plan.** It says "kept to 8–12 oz", but `preg_pesc_t3`'s first plan has 157 g (5.5 oz). FDA/EPA advise *at least* 8 oz, and nothing enforces a minimum. *Fix:* add a soft minimum of 227 g/week, or reword the alert.
4. **Iodine is not tracked.** The vegan alert says Kirby "counts only foods with a measured value"; it counts none (`alerts.ts:84`). There is no iodine note for pregnancy (220 µg) or lactation (290 µg).
5. **Protein uses actual body weight.** A 130 kg user at "very high" gets 260 g/day (37% of energy). *Fix:* use adjusted or reference weight when BMI > 30.
6. **Purchase weights for some produce are SR edible weights:** bell pepper "large 164 g" with 18% refuse, zucchini 196 g, cucumber 301 g. Their cost per edible gram comes out about 20% high.
7. **Template drift excludes eggs from `meat_poultry`, but the LP row includes them** (`optimize.ts:285` vs `:534`).
8. **Smaller energy items.** Pregnancy plus "gain" stacks +10% on top of the trimester addition (2,628 kcal, T3). Lactation uses +330 kcal at every stage; 7–12 months is +400.
9. **Provenance.** 192 of 264 DRI rows are `status: "recalled"`, and `nasem-dri` has `verified: false`. The values are correct (this audit checked them), but the §7.3 production gate should fail until they are verified against the primary tables.
10. **Status labels.** The refined plans report `status: "optimal"` even though the diversity, cost or template stages timed out (0.5 s per stage). On HEAD, the default profile's refined cost was $32.73 vs $27.50 from a full solve.
