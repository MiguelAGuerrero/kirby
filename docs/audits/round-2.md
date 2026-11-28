# Round 2 audit: storage and trips, households, "Change it up"

An independent review of SPEC §5.9–5.11, done after implementation. Each finding below has its status. Scratch checks were run against the real `foods.v1.json` and `reference.v1.json`.

## P0: fixed

| # | Finding | Fix |
|---|---|---|
| 1 | **Scope mode stopped protecting potassium in a household.** The scope person's minimum was still summed, and `counted` was true if anyone counted it. | Only counted targets add up. Potassium is uncounted for the whole household when anyone is in scope mode (`targets.ts`). Tested. |
| 2 | **Children have no vitamin A (retinol) upper limit, and liver was still allowed.** Its weekly cap scales with the household, so an 8-year-old's share could reach about 1,700 µg/day. | Liver is left out while a child under 14 shares the basket (`optimize.ts allowedFoods`). The alert copy and SPEC no longer claim vitamin A binds. Tested. |

## P1: fixed

| # | Finding | Fix |
|---|---|---|
| 3 | Albacore had no child cap, and the copy overstated "higher-mercury fish left out". | `goodFishMaxGPerDay`: one serving a week by each pregnant-like adult's and child's share. The copy is fixed. |
| 4 | Summed minimums can hide one person's shortfall under the even-split assumption, e.g. pregnancy iron. | Per-person `keyMins` (iron, folate) and a caution alert naming the person when their share is below 95%. |
| 5 | The UL share ignored calories eaten elsewhere, such as school lunch. | The UL is scaled by basket kcal ÷ total kcal for each person, including a household of one. |
| 6 | Household protein was divided by the primary person's weight (template weights, g/kg labels). | The template uses `household.weightKg`. The stepper and Adjust show the primary person's own targets. |
| 7 | Override fields showed household totals but saved to the primary person. | Adjust shows the primary person's own calculated values, labelled "Your calories / day". |
| 8 | The variation stage could run before protein and micronutrients when budget was ranked first. | The variation stage is placed after the last of adequacy, diversity, cost and trip, and before lower-ranked stages. Tested. |
| 9 | The avoid list grew without bound. | `variation.basis`: the list covers the current plan plus the previous one only. Store tests. |
| 10 | Spoilage could count packages the plan doesn't need. | Spoilage is reported from the packages actually needed, and an ε·n preference term discourages extra ones. |
| 11 | Two-trip quantities weren't whole packages. | Packed items display whole packages per trip. |
| 12 | Members couldn't be marked "could become pregnant", and trimester was fixed at 2. | Both fields were added to the member editor. |

## P2: fixed

- These totals now include spoilage:
  - the diff cost;
  - the Adjust total;
  - protein per dollar.
- Carryover leaves out trip-bound items.
- The household editor:
  - its bounds now match saved-data validation (27 lb, 2 ft 8 in);
  - it has a visible height label;
  - focus moves into the form when it opens and back when it closes;
  - more than 11 members are trimmed, not rejected.
- The storage line says "Kirby estimate" for foods not mapped to FoodKeeper.
- The header shows the household kcal total.
- The SPEC was updated for the unit-price fallback, spoilage per period and the variation placement.

## P2: open

- `whyNot` doesn't send the current variation.
- Unlocked liked foods can be avoided by "Change it up".
- The fixed-set first result pays fractional packs, so it can flash "over budget" before the refine.
- "Just me" clears members immediately, and an unsaved member draft is lost on Continue.
- Pack columns use the quoted package size only, not the smallest size.
- "First trip ≈" in two-trip mode includes trip-2 packages.
- A "Change it up" variation is reproducible only when no stage hits its time limit.

## What's solid (from the review)

- Child EER coefficients and growth allowances, the protein RDA and the five child DRI groups match the published values. The UL rule and its round-down are right.
- The pack-column math is exact, and the LP relaxation reduces to price per gram. `isTripBound`, `usableDays` and the shelf-life cap match the SPEC.
- Locked foods are exempt from variation, and the lower-bound clamp avoids infeasibility.
- The v1→v2 migration, per-member sanitizing and undo with variation all work.
