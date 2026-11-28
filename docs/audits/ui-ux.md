# Kirby UI/UX audit

This audit compares the 15 Pixel 5 screenshots (393px wide) with the source, SPEC §1.3/§2/§6.1, ui-audit §2 and the persona review. The 360px notes are inferred from the CSS.

## P0: broken, misleading or unsafe

**1. Report › budget line: checkout is double the budget, but the headline says you're under.**
On `10-report-groceries` the headline reads "$30.94 of $60.00 / week … $29.06 left · ≈ $126.14 at checkout · $95.20 carries over". On `20-report-vegan-tight` it reads "$25.00 of $25.00 … $0.00 left · ≈ $54.31 at checkout". A user with $60 to spend walks out paying $126. The cause is visible in the list: 39 items, many at 1–3 oz (seven nuts and seeds at 1 oz each, five dry legumes at 3 oz each), because the 30-plants target forces breadth. The promise is "the cheapest week of groceries that hits them" (Welcome), and the price people will judge it by is the one at the register.
*Fix:* In `Report.tsx` L93–103, when `checkoutCost > budget`, lead with checkout ("≈ $126 at checkout this week") and use warning styling with the word "over". Relabel $30.94 as "this week's share, ≈ $31/wk once stocked". In the engine, add a first-week mode that caps `checkoutCost` at the budget, or let plant variety give way when the checkout total exceeds the budget.

**2. Report (vegan) › "See trade-offs" does nothing.**
`20-report-vegan-tight` shows "Vitamin D at 50% of target · Needs action" with a **See trade-offs** button, but the screen has no trade-off row for it to open. After `refined`, `store.ts` L66 sets `status: "ready"`, and options only arrive later in a separate `tradeoffs` message (`worker.ts` L39–44). In that window the button only collapses the alert. The cause text is also missing: the alert shows the fallback "7.5 µg of 15 µg a day." instead of "because of budget".
*Fix:* Keep `status` at `"refining"` until the `tradeoffs` message arrives. In `Report.tsx` L264, render the action only when `tradeoffs.length > 0`; until then show "Working out options…".

**3. Everywhere `shortName()` is used: the label attribute that matters is cut off.**
`format.ts` L7 keeps only the text before the first comma. Welcome shows "Soy milk" (the fortified version is the B12 source). Prices shows "Milk", and "Pasta $1.39" and "Pasta $1.79" as two unexplained rows. The **shared shopping list** (`Report.tsx` L63) exports "Cheese" for "Cheese, pasteurized" and "Tuna" for "Tuna, canned light". For pregnant users, that list is what they shop from. This breaks SPEC §1.3 and persona item 13.
*Fix:* Add `displayName(food)` that keeps the label attribute: generic name plus the fortified, pasteurized, light or whole-wheat qualifier. Use it in share text, Welcome, Prices, the change strip and the perishable alert. Use `shortName` only where space is tight and no safety attribute applies.

## P1: significant

**4. Numbers don't reconcile across screens.** Step 2 and Adjust show "2,486 kcal". Step 3 shows "Fat 91 g". The Report shows "C 315 g · F 83 g · 2,411 kcal/day" next to "24 of 24 targets", which leaves 75 kcal and 8 g of fat unexplained. Food detail says "0.75 lb a week · … about 41 g a day", but 340 g ÷ 7 = 49 g (it is probably edible weight after refuse, and the screen doesn't say so). *Fix:* In the macro row in `Report.tsx` L121, show "2,411 of 2,486 kcal (within 5%)". In `FoodDetail.tsx` L107, say "about 41 g edible a day" or use purchased weight.

**5. Quantity strings are ambiguous** (`engine/rounding.ts` `displayQuantity`):
- "Split peas 2 1-lb bags" reads as "21-lb bags".
- "1 12-oz box".
- "Eggs, large 4 oz" should be a count of eggs.
- "Garlic 1", "Cabbage 1" and "Bell pepper 1" have no unit (L18 returns a bare number).
- "Canola oil 20 tbsp" is more than a cup.

*Fix:* Use "2 × 1-lb bags" or "2 bags (1 lb)", give item units a noun ("1 head", "1 bulb", "2 eggs"), and show oil above about 8 tbsp in fl oz or as a share of the bottle.

**6. Nutrients tab contradicts itself.** The screen shows the heading "NEEDS ATTENTION · DAILY AVERAGE", then "Every target is met.", then Sodium "679 mg · max 2,300 mg" under that same heading. *Fix:* In `Report.tsx` L208, list a limit under Needs attention only when it is above about 75% of the UL. Otherwise put it in the collapsed "met" group, and hide the heading when nothing is short.

**7. Soy milk is filed under "Beans & lentils"** (vegan report, with the bean icon on Welcome). `data/foods.curated.yaml` gives `soy-milk-fortified` `group: legume`. *Fix:* Change it to `group: dairy`; the label already says "Dairy & alternatives".

**8. Budget step › the period label is wrong.** The label is fixed as "Grocery budget per week" (`Stepper.tsx` L382). After tapping Monthly, the field holds a monthly figure (for example $240) and the band chips still show weekly ranges. Monthly is also computed as 4 weeks rather than 4.33. *Fix:* Bind the label to the period ("per month") and scale the chip labels.

**9. Under-18 stop screen has a one-tap bypass.** "I'm 18 or older" calls `set({ ageYears: 18 })` (`Stepper.tsx` L88), which overwrites the entered age without the user typing anything, so persona P0 #4 is only partly handled. *Fix:* Change the button to "Change my age", returning to Step 1 with the Age field focused and cleared.

**10. Reassurance copy in place of the removed "Fine for many people".** Step 3, outside the AMDR: "Here's what that means: Kirby still meets your fiber and nutrient targets." The app can't guarantee that. `alerts.ts` L99 ends with "Here's what that means." and has no link after it. *Fix:* Use "Outside the typical range (AMDR) for most adults. Source ›", linking to the citation.

**11. Evidence display is still source-graded (persona P0 #6).** The vitamin D shortfall, which is a computation, carries "●●● strong" next to an "unverified" badge, because `nasem-dri` is `verified: false` in `data/citations.yaml`. The Food detail note "Choose a fortified version" is a method line, but `FoodDetail.tsx` L89 gives it "moderate" pips, which §6.1 forbids. *Fix:* Drop pips on `infeasible.nutrient` and on the fortified note. Verify `nasem-dri` before release; it backs every shortfall.

**12. Bottom sheets aren't accessible dialogs** (Adjust, Add a price, Plants). `Sheet` in `visuals.tsx` L140 never moves focus into the dialog, doesn't trap focus, and doesn't make the page behind it inert. Escape only works once focus is already inside. *Fix:* Focus the heading on open, trap Tab, set `inert` on `.app` siblings, return focus to the opener on close, and listen for Escape on `document`.

**13. Disclosures look like plain text.** `summary` is styled `display:flex`, which removes the marker. "How we got this" (Step 2, the only route to the target sources), "Sources" (Settings) and the Food detail "Low mercury · 2–3 servings a week" all read as captions. *Fix:* Add the `chev` icon to each summary (`Stepper.tsx` L235, `Settings.tsx` L267, `FoodDetail.tsx` L126).

**14. Vegan report › the "See trade-offs" pill wraps to 3 lines** ("See / trade- / offs") at 393px, and it will be worse at 360. It is also black (`btn-dark`) while every other CTA is green. *Fix:* In `Report.tsx` L262, move the action under the source line at full width with `white-space: nowrap`.

**15. Small or hard-to-find targets.** Settings is reachable only from a 12px footer link. The "est. · national avg prices" link is 12px and wraps over 2 lines. "Add your price" on Food detail is an inline 13px link. *Fix:* Add Settings to the Adjust sheet or the header. Give these links `min-height: 44px` with inline-flex.

## P2: polish

- **Selected states.** There are three styles: black chips (`styles.css` L79), green cards and white segments. Use the green `.choice` treatment for chips.
- **Disabled arrows.** ↑ on #1 and ↓ on #4 look active. Add `.chip-x:disabled { opacity:.35 }`.
- **Protein icon.** It reads as a key or wrench next to Salmon and Eggs (`visuals.tsx` L102). Redraw it.
- **Short rings use colour only.** "13 of 30 plants" has no "short" word (ui-audit §2; `Report.tsx` L116).
- **Advice in food names.** "Brazil nuts (1-2 a day covers selenium)" repeats the alert above it; "Oats … (check gluten-free label if needed)" wraps to 4 lines. Move these to Food detail notes.
- **360px wrapping.** The protein segments ("0.91 / g/lb") need g/lb shown only under the selected chip. The headline leaves "week" orphaned; add `nowrap`.
- **Field weight.** Weight "154" renders at 600 while Age is at 400. Add `font-weight:400` to `.input-wrap input`.
- **Food library.** No group headers, no "No foods match" state, and "Include it" silently locks the food. "Ban" here vs "Never include" in Step 4.
- **Nav and Settings.** The "Adjust" pill looks like the active tab. Settings has no units toggle (SPEC §2.3).
- **Plants sheet.** "Associated with a more diverse gut microbiome" is a v2 outcome claim; soften it.

## Persona P0/P1 items: are they visible?

| Item | Status |
|---|---|
| ✓ Visible or in code | 2 scope gate (01). 3 cross-contact (in code). 5 "Handled" info row and "4 things to know as a vegan". 7 outside calories. 8 "I already take…". 10 "Why not?". 12 neutral defaults (in code). 14 slider scales with period |
| Partial | 1 pregnancy (in code, no screenshot; add one). 4 under-18 (bypass, #9). 9 checkout shown but misleading (#1). 11 kcal/protein editable, but no g/kg entry or endurance sodium exception |
| ✗ | 5/6 pips on a method line and source-graded (#11). 13 naming broken wherever `shortName` is used (#3) |

## What's working

- **The flow is clear:** sample week → 5 short steps → report, with no account.
- **The vocabulary is applied well.** The budget range bar has a target tick, the three 72px rings are tappable and labelled for screen readers, grams are printed under the macro bar, and the sodium limit marker has UL hatching.
- **Heads up rows** are 56px with outline info markers and "Handled" for enforced caps. There's no red or scare copy, and the vegan notes collapse to one row.
- **The arithmetic holds where checked.** Group subtotals add up exactly to $30.94, and "Price these first" shares are correct. The legend appears once, and rows are ≥48px.
- **Food detail and Add price explain themselves.** Food detail has "Why it's here" bars and costed swaps; Add price compares "Yours vs Avg" live.
- **Basic states are covered.** Loading, error and retry exist, and there is an "Approximate" fallback. Most controls are ≥44px, and the focus ring is visible.
