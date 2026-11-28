# Journey audit, round 3: every user journey against adjacent-app conventions

**How it was done.** Four auditors drove the production build with Playwright at 390 px and 360 px. They took screenshots, recomputed numbers from what was on screen, and compared each journey with how adjacent apps handle the same thing:
- MacroFactor, Cronometer, Eat This Much, Mealime, AnyList, Instacart, Kitche, Basket and Flipp;
- the USDA Thrifty Food Plan.

**The four areas:**
1. first run and onboarding;
2. the report and plan controls;
3. prices, foods, settings, data, offline and accessibility;
4. about 10 personas end to end.

**Status key:**
- ✅ fixed in this round;
- 🟡 partly fixed;
- ⏭ deferred, with a reason.

## Cross-cutting P0s (raised by several auditors)

| # | Finding | Status |
|---|---|---|
| X1 | **Timed-out solves were shown as real shortfalls and blamed on the budget.** 4 s spread over 9 stages gave about 0.5 s each. The micronutrient, diversity and trip stages hit the limit. One default profile got 15–18 of 25 targets and "$60 can't cover 9 targets" with $37 unspent, while "Even out" met 25/25 for $27. The same inputs gave different plans on different runs. | ✅ Adequacy and user-requested stages get max(1.5 s, 2× per-stage) plus one 3× retry; interactive limit raised to 6 s; "Approximate" only for adequacy time-outs; budget named only when ≥95% is spent; a better option that fits the budget becomes the plan. Real-data check: all 6 personas 25/25 (24/24 vegan). |
| X2 | **The first trip goes over budget.** On a $70 budget the first trip was $95; on $25 it was $61. Token amounts force whole packages: 1 tbsp of olive oil means a $7.49 bottle. | 🟡 The first trip (whole packages plus one trip of weighed items) must fit 92% of the weekly budget (elastic). It fits in 5 of 6 personas; the $35 vegan is about $40, flagged "(over budget)". |
| X3 | **Grocery rows don't say what to buy.** They show the week's share ("Butter, 1 tbsp") while checkout charges for the package ("1-lb package"). Display rounding and checkout rounding also differ (2 bags vs 3). Eggs and bread aren't in shoppable units (dozens, loaves). | ✅ `buyQty` uses the same container and rounding as checkout ("1 × 16-oz jar", "2 dozen"); the row leads with it and shows "uses …" underneath. |

## Onboarding (auditor 1)

| # | Pri | Finding | Status |
|---|---|---|---|
| O1 | P0 | The under-18 stop screen appears while you're still typing an age ("4" on the way to "45"). | ✅ |
| O2 | P0 | A $0, empty or negative budget builds a meaningless plan. | ✅ ($10/week floor) |
| O3 | P0 | In scope mode the protein buttons look selectable but change nothing. | ✅ |
| O4 | P0 | Doses are in µg only, so "1000" taken from an IU label becomes 1,001 µg vitamin D. The report then calls it only "Near limit". | ✅ IU entry, "µg (mcg)", warning at the UL; over-limit alerts reworded |
| O5 | P1 | Body stats are pre-filled with a stand-in person, and sex is preselected. | ✅ |
| O6 | P1 | Reloading mid-onboarding silently resets the draft. | ✅ (sessionStorage) |
| O7 | P1 | Custom calorie or protein targets aren't visible. Choosing a protein level drops them silently. There is no fixed g/day input in step 3, and no bounds. | ✅ |
| O8 | P1 | Training hours aren't validated (200 h/week becomes 20,612 kcal). | ✅ (0–30 h) |
| O9 | P1 | Liked foods that conflict with your other answers are dropped silently. You can't remove a liked food. Chip names hide the form. | ✅ |
| O10 | P1 | Steps aren't announced: no focus move, no page title change, and no error per field. | ✅ |
| O11 | P1 | Units are imperial only. | ✅ (lb·ft / kg·cm) |
| O12 | P2 | Goal highlight after pregnancy; budget band chips; period order and label; the fish row shown to vegans; a search with no match shows nothing; the welcome sample shows only protein foods. | 🟡 Goal highlight, band ranges, period first ("4 weeks"), fish row hidden for vegetarians and vegans, "No match" text and a mixed welcome sample are fixed. Back from the report into the stepper is kept, because "Edit my answers" uses it. |

## Report and plan controls (auditor 2)

| # | Pri | Finding | Status |
|---|---|---|---|
| R1 | P0 | = X1. | ✅ (= X1) |
| R2 | P0 | = X3. | ✅ (= X3) |
| R3 | P0 | Trade-off choices aren't recorded in history or the cache: Undo does nothing, and a reload reverts the choice. | ✅ Recorded in history and the plan cache |
| R4 | P1 | The trade-off header reads "can't cover 0 targets". "Stretch" is labelled that even when it's under budget. Costs are computed against two different bases. | ✅ "can't cover" only when the budget is spent; the row is hidden at 0 shortfalls; "Use more of your budget" when Stretch fits; both bases use spend incl. spoilage |
| R5 | P1 | Undo re-solves instead of restoring the previous plan, and the strip disappears after one Undo. | ✅ History entries store the plan; Undo restores it and stays available while there is history |
| R6 | P1 | "Use calculated targets" doesn't clear the input fields. | ✅ |
| R7 | P1 | Monthly period: the copy says "this week's share", and the first trip buys a month of perishables (4 gallons of milk, 112 eggs). | 🟡 Period wording, per-week cost change, and perishables bought weekly in 2- and 4-week plans; a month still means 4 weeks, labelled "4 weeks" in the stepper |
| R8 | P1 | = X2; the checkout total isn't shown next to the headline. | ✅ First trip shown whenever it differs from the headline (see X2) |
| R9 | P1 | Iron above the upper limit is shown as "Near limit" and listed under "targets met". | ✅ |
| R10 | P1 | Two-trip costs are understated for produce sold by the item (kale shows "1 bunch each trip", but only one bunch is costed). | ⏭ Item-sold produce still isn't counted as spoilage or split exactly per trip; it needs per-item package modelling |
| R11 | P2 | Duplicate short names in the change strip ("Pasta, Pasta"); "−$0.00"; mixed minus signs; "fall short" grammar; 2.4 / 2.4 µg listed as short; DFE label; scaled upper limits unexplained; nav wraps at 360 px; shared text has no title. | 🟡 Duplicate names, −$0.00, minus signs, grammar, nav label and page heading fixed; the DFE label and the shared-text title are open |

## Prices, foods, settings, data (auditor 3; fixed by a separate agent)

| # | Pri | Finding | Status |
|---|---|---|---|
| D1 | P0 | A price below $0.01 saves as $0.00, and the backup then fails its own import. | ✅ |
| D2 | P0 | Importing a file with an invalid profile wipes your data and still reports success. There's no confirmation before replacing data. | ✅ |
| D3 | P0 | `#/prices` crashes before onboarding. | ✅ |
| D4 | P0 | "3,50" saves as $350. | ✅ |
| D5 | P1 | Prices: no edit; sale prices never expire; badges hidden; "Add your price" isn't prefilled; the food picker isn't searchable. | ✅ (the engine ignores expired sale prices via `priceIsActive`) |
| D6 | P1 | With several prices for one food, the store and unit the plan uses aren't shown. | ✅ |
| D7 | P1 | Food library: a flat list with no filters, no reasons and no empty state. | ✅ |
| D8 | P1 | Food detail for an excluded food has no reason, and Lock does nothing. | ✅ |
| D9 | P1 | Swap price deltas compare by weight, which makes them nonsense. | ✅ |
| D10 | P1 | No list of banned or locked foods; "Include it" locks instead of unbanning. | ✅ |
| D11 | P1 | When IndexedDB isn't available, data silently isn't saved. | ✅ |
| D12 | P1 | The default price label has no year. | ✅ |
| D13 | P2 | Unit-price basis; accessibility labels; focus after Remove; sheet focus; export revoke timing. | ✅ |

## Personas (auditor 4)

| # | Pri | Finding | Status |
|---|---|---|---|
| P1 | P0 | = X1 (7 of 11 personas came out "Approximate" at least once). | ✅ (= X1) |
| P2 | P0 | Budget blamed with money left; the pregnant persona's alert says "$80 can't cover 4" with $56 unspent. | ✅ |
| P3 | P0 | = X2. | 🟡 (= X2) |
| P4 | P1 | Pregnancy seafood is below FDA/EPA advice (6 oz vs 8–12 oz a week). | ✅ Soft 8 oz/week floor |
| P5 | P1 | Cheap fillers: canola oil is 13–20% of kcal; fruit is about 0; omnivores spend 35–75% of budget. | ✅ Oil cap, fruit and vegetable floors, bounded use of budget slack when budget isn't ranked first |
| P6 | P1 | Vegan vitamin D (re-test after the new foods); cause attribution; lowercase nutrient names. | ✅ UV mushrooms and fortified OJ added (5 of 5 vegan profiles meet vitamin D); the cause wording and capitalization are fixed |
| P7 | P1 | Users with no freezer get frozen foods. | ✅ |
| P8 | P1 | Alert accuracy: over the limit shown as "near"; the ring count disagrees with the Nutrients tab; scope mode shows "Needs action"; enforced limits shown as caution; EPA+DHA cites the DRIs; the sodium note blames beans that aren't there. | ✅ |
| P9 | P1 | Monthly lists of perishables; a month treated as 4 weeks. | 🟡 (see R7) |
| P10 | P2 | Runner carbs at 5.3 g/kg; an AMDR placeholder sentence; the endurance sodium note is missing. | 🟡 AMDR copy and the endurance sodium note are fixed; the endurance carb default is open |
| P11 | P2 | Units (eggs in dozens, milk in cartons, apples by the bag). | ✅ (dozens, cartons and bags via `buyQty`) |
| P12 | P2 | The lifter basket has no meat or poultry. | ⏭ Protein quality weighting is a product decision; with the template floors and budget slack, the lifter basket now includes turkey and pork |
| P13 | P2 | The multivitamin's iron dose (the DV is 18 mg). | ✅ |
| P14 | P2 | Older adults: a protein option of 1.0–1.2 g/kg. | ⏭ A 1.0–1.2 g/kg option for older adults needs a cited decision (PROT-AGE) before it ships |

## What the auditors found solid
- Energy (Mifflin-St Jeor × activity, pregnancy additions, training energy) and every DRI by life stage were checked by hand and are exact.
- Allergens are hard-excluded, and the cross-contact note shows.
- Avoided forms, supplement doses and pregnancy alerts are calm and cited.
- Offline works: PWA reload, re-planning and deep links.
- The cached plan comes back after a reload, and Erase removes everything.
- Grocery totals match the headline to the cent.
- No horizontal scroll at 360 px. Native dialogs restore focus.
