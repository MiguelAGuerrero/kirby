# Kirby: what to build next

Written at the end of the v1 build, after the four audits (`docs/audits/`), the adversarial pass and the persona review. They're ordered by what most improves the numbers users trust, then by reach.

## 1. Before a public release (correctness and trust)

1. **Verify the citations behind alerts.** `KIRBY_STRICT=1 npm run check:citations` currently fails on 8 unverified ids: `nasem-dri` and the NIH ODS fact sheets for vitamin A, selenium, folate, B12, omega-3, iron and iodine. `nasem-dri` backs every shortfall line, so it comes first. The research session has verified UL values; reconciling them against the 192 DRI rows still marked `recalled` clears most of the gap in one pass.
2. **Track folic acid and preformed vitamin A (retinol) separately.** Today the folic-acid UL (1,000 µg, fortified foods and supplements) and the retinol UL (3,000 µg) are never checked. A cheap vegan basket built on fortified cereal, enriched pasta and rice reaches about 1,000 µg of folic acid. Add `folic_acid_ug` (FDC 431) and `retinol_ug` (FDC 319) to `NUTRIENTS`, apply the ULs, and read `maxGPerServing`: the schema defines it and no code uses it yet. This is data-calculations audit P1-4 and P1-5.
3. **Add an iodine nutrient.** Iodine is not in FoodData Central SR Legacy, so the iodine alert is generic today. Use the USDA/FDA/ODS Iodine Database as a second `SourceAdapter`. That also proves the adapter design with a real second source.
4. **Supplement doses.** v1 marks a supplement's nutrients as covered and stops there. The v1.5 supplement database should store doses, so a dose counts toward the UL (a prenatal adds about 27 mg iron and 400–800 µg folic acid) and "covered" can become "met".
5. **Deterministic matrix builds.** The time limits make cell results depend on the machine (backend audit P0-4). For the build, use iteration or node limits instead of seconds, and diff the cells against the previous build in CI. The same issue shows at runtime: the "same input, same plan" adversarial test can drop to 74% food overlap on a loaded CPU, when stages hit their time limits. It passes reliably when run alone. Node-count limits would fix both.

6. **Vegan precomputed baskets.** In the rebuilt matrix, 59 of the 108 vegan "full" variants still miss at least one target, against 2 each for omnivore and pescatarian; 145 of 864 variants score under 80 on HEI-2020. These are only first results, and the on-device refine step re-solves with the user's real prices. Even so, find which nutrients the vegan variants miss (most likely vitamin D, calcium or iodine) and add fortified staples to the food set before tightening the build gate to require `driMet` on full variants.

## 2. Biggest product wins

1. **First-trip mode.** The audit's main UX finding was that the "weekly share" and the real checkout total differ, by about $27 for the lifter profile, because whole packages last more than one week. The new trip stage and "First trip ≈ $X" line narrow this. The fuller answer is a toggle: *plan for my first shop* (a hard Σ package price ≤ budget row) versus *plan for the steady state* (weekly share). Under a tight budget, first-trip mode should drop the 30-plant variety target first.
2. **Households: done in round 2** (SPEC §5.10), as per-person profiles rather than a multiplier. Next steps:
   - per-person supplements and meals eaten elsewhere in the member editor (the model already supports both);
   - toddlers (1–3), which need texture, whole-milk and choking rules;
   - teen pregnancy (14–18 pregnancy and lactation DRI groups).
3. **Kitchen filter.** Add "no stove", "microwave only" and "no blender" options. Each one is a food tag (`needsCooking`, `prepMinutes`) and an allowed-foods filter. The persona review flagged this for the student and shift-worker personas.
4. **"Mid" matrix variants and 200-kcal steps.** The SPEC calls for lean, mid and full variants at 200-kcal steps. v1 ships lean and full at 400-kcal steps, which keeps it under 20 KB gzip. Adding mid gives the band filter a real middle option, at roughly 1.5× the build time. A bigger matrix is not needed for speed: first results are already instant.
5. **Price capture.** User prices drive the plan, but typing them is the main point of friction. Next steps:
   - share a price list across devices with an export file (already supported) or a QR code;
   - a "my store" preset of about 15 staples;
   - later, receipt OCR on the device.
6. **Outcome packs (v2).** The SPEC §7.4 design holds. Packs from the health-dimensions research (for example blood pressure as DASH-style sodium and potassium, or LDL as fiber, saturated fat and plant sterols) should ship as *target modifiers plus alerts*, never as new objectives. Each pack also needs its own claims review against §7.5. Suggested order:
   1. blood pressure, which has the strongest evidence and maps to existing nutrients;
   2. LDL;
   3. glycemic, which needs a glycemic-load tag.

7. **Round 2 follow-ups** (`reports/Adjacent features round 2.md`), in this order:
   1. **cheapest form** (ERS fresh/frozen/canned prices adapter);
   2. **time as a cost** (`prepMinutes` and a weekly time budget);
   3. **SNAP produce match and WIC** as user-entered price rules;
   4. **"often" foods** and cross-week rotation;
   5. a **seasonal index**;
   6. an optional **footprint cap**.
8. **Shelf-life follow-ups.**
   - Diff the FoodKeeper mirror (v128, 2018) against the official FSIS file and flip `fsis-foodkeeper` to verified.
   - Add after-opening ranges (the mirror drops them), so milk and yogurt don't need overrides.
   - Model an unequal trip split (4 + 3 days) if users ask for it.

## 3. Data and food set

- New tags:
  - `needsCooking` and `prepMinutes`, for the kitchen filter;
  - `glycemicLoad`, for outcome packs;
  - `fortifiedWith[]`, to replace the per-food fortified notes.
- Grow the curated set from 92 to about 150 foods, with priority on cheap protein variety (canned chicken, cottage cheese, edamame, TVP) and frozen vegetables. Every new food needs a range band from the branded spread.
- Add `source.json` sha256 verification for raw snapshots, and a `git diff --exit-code` determinism check on `public/data` that ignores `generatedAt`. The CI workflow currently only prints the diff stat.

## 4. Engineering

- **CI.** The new `.github/workflows/ci.yml` runs types, citations, data, unit and E2E jobs. Before release:
  - pin actions by SHA and add Dependabot;
  - make the data-diff step fail the build;
  - add a matrix job that rebuilds when `data/**` or `src/engine/**` changes.
- **`npm audit`.** The one production advisory is zod < 4.6.6 (GHSA-mrhx-c7xc-m3w5, high: memory exhaustion on oversized collections). The only untrusted input Kirby validates is an imported backup, which is now capped at 1 MB and 2,000 prices. Upgrade to zod 4 (a breaking API change across the schemas), then make the CI audit step blocking. The dev toolchain has 21 more advisories (vitest 2, playwright < 1.55.1, esbuild); none of them ship to users, but upgrade vitest and playwright together.
- **Model size guard.** Fail the engine tests if the model's non-zero count goes above a budget. The share-rule helper columns cut the non-zeros a lot, and a guard keeps a future change from undoing that.
- **Worker pool.** The plan worker is now terminated and respawned when it's superseded. Keeping one warm spare worker would hide the HiGHS start-up cost on rapid slider moves (measure it first).

## 5. Things deliberately not recommended

- **Calorie or macro tracking per meal.** It's the most common competitor feature and the opposite of Kirby's promise: a weekly blueprint, not a log.
- **Showing the template ("You're on a Mediterranean diet").** Templates stay internal starting points, as decided.
- **Cloud accounts.** Data stays on the device. Export and import cover moving to a new device. Sync should only come with end-to-end encryption, if ever.
