# Kirby mock-ups: digestibility audit

Judged from source only, without rendering. Contrast figures are WCAG ratios computed from the hex values.

## 1. Top 5 changes (by impact)

1. **Replace the Report's top half with one "at a glance" card: a budget bar and 3 rings.** Today the user reads 4 text tiles, 3 alert cards and 3 trade-off paragraphs before reaching the list.
2. **Turn nutrient bars into range bars with target and upper-limit ticks, and collapse the met ones.** The current bars stop at 100%, so Protein 128/128, Fiber 46/38 and Iron 21/8 (max 45) all look the same. Sodium at "90%" looks like progress toward a goal.
3. **Show each fact once.** The vitamin D shortfall appears 4 times (alert, trade-off detail, "Stretch" option, nutrient bar). Plants appear twice (tile and Variety alert), and so does sodium (alert and bar). Keep one place for each and link to it from the others.
4. **Split the 3,600px scroll.** Use a sticky summary, two tabs (Groceries / Nutrients), and put Adjust in a bottom sheet.
5. **Fix colours and touch targets before adding charts.**
   - Carbs `#8CC5A3` and fat `#E2B24E` have the same lightness (1.01:1).
   - Nutrient "met" `#1E6B45` and "limit" `#59606B` are 1.02:1.
   - Ten controls are under 44px: preset chips (36), allergen chips (40), chip × (28), Undo (36), view toggle (40), alert action (40), Use (40), prices Add (36), Rank-by select (36), checklist cells (~33×36).

## 2. Global visual vocabulary

Only these, used app-wide:

| Element | Spec | Use for |
|---|---|---|
| **Meter ring** | 56px, 6px stroke, round caps, track `#E3E6E1`, fill `#1E6B45` (met) or `#C26A12` (short, 3.1:1 on track). Centre number 17px/700 `#14181F`, label 12px `#59606B`. When short, the label also says "short". | Minimums with a target: targets met, protein, plants. Never cost or limits. |
| **Segmented ring** | As above, cut into N segments with 2° gaps. Short segments are `#C26A12`. | "21 of 24 targets": the count can be seen. |
| **Range bar** | 8px tall, radius 4, track `#EEF0EC`. Scale runs 0 to max(UL, 1.5×target, 1.1×value). Target tick 2×14px `#14181F`. Beyond the UL, a diagonal hatch in `#D5D9D2`. Fill `#1E6B45` when met, `#C26A12` when short. The fill never stops at 100%. | Nutrients and cost vs budget. |
| **Limit marker** | No fill. A 12px dot `#3A404A` sits at the value on the track, with a UL tick and the text "max 2,300". | Nutrients that only have a maximum (sodium, added sugar). The different shape keeps limits from reading as goals. |
| **Macro colours** | Protein `#1E6B45`, carbs `#6FB28A`, fat `#F2D48A` (luminance .11 / .37 / .68: dark, mid, light). 2px white gaps between segments, with grams printed under each segment and no separate swatch legend. | Macro bars only (Step 3, Report). |
| **Severity marker** | 10px shape plus a word. Warning: filled circle `#C26A12`, word in `#8A4304` (7.3:1). Caution: half-filled circle `#C26A12`. Info: outline circle `#59606B`. Only warnings get the `#FBEFE3` background; the rest sit on white. No red anywhere. | All alerts, and the trade-off row. |
| **Evidence pips** | Three 6px dots in `#3A404A` (●●● strong, ●●○ moderate, ●○○ emerging), always followed by the word. | Alert drawers, rule sheets, Food detail. |
| **Price-source dot** | 8px: filled `#1E6B45` means your price, outline `#59606B` means national average. Legend shown once per list. | Grocery rows, Prices, Food. |
| **Icons** | 24px grid, 1.75px stroke, `#3A404A`, always next to a text label. The set: 7 food groups (Protein foods, Dairy, Grains, Beans & lentils, Vegetables, Fruit, Fats & nuts) and 4 metric glyphs (budget, targets, protein, plants). The metric glyphs double as the Step 5 priority icons. | Group headers, the summary, priorities. |

**Imagery level: food-group icons only.** About 11 inline SVGs drawn in-house cost nothing to license and add nothing to the offline bundle. Per-food icons are not worth it: about 250 drawings to maintain, generic staples look alike (lentils, rice, oats and beans are all "a pile of small things"), and the name already identifies the food.

Photos are worse: stock licensing, about 8–15MB offline (250 × 30–60KB), inconsistent styling, and packaging that suggests brands, which the spec rules out. Imagery's job here is grouping and scanning, and icons do that.

## 3. Per-screen audit

**All steps.** Delete the visible "Step N of 5" text. Keep the 5-segment bar, with `role="progressbar"` and `aria-valuetext="Step 1 of 5"`.

### Main (welcome)
- **(a) Cut:**
  - "grocery optimizer" next to the logo → delete.
  - Subhead → "Set your goals and budget. Get the cheapest week of groceries that hits them, every rule sourced."
  - Delete all 3 bullets. The sample card shows "not recipes", and sourcing is now in the subhead.
  - Keep both footer lines.
- **(b) Visual:** replace "$59.94 · 21 of 24 targets" with a mini version of the Report summary: a 40px segmented ring showing 21/24 and a range bar for $59.94 of $60. Add the group icon to each of the 5 rows. The sample then previews the real report's visual language.

### Step 1, About you
- **(a) Cut:**
  - "Used to set your calorie and nutrient targets." → delete.
  - "Changes targets and turns on food-safety alerts." → "Adjusts targets and food-safety alerts."
  - "Adults 18+ · You can change any answer later" → "You can change any answer later". Enforce 18+ with min=18 on Age and an inline error.
- **(c) Layout:**
  - Put height on one row: a "Height" label over two inputs suffixed "ft" and "in".
  - When Pregnant is picked, reveal a 3-segment trimester control (it's in the spec but missing from the mock).

### Step 2, Goal
- **(a) Cut:**
  - "Selected" on the chosen card → delete. Use a 20px check glyph; the 2px border and tint already show the state.
  - "We'll calculate your targets. You can edit them." → delete.
  - "Already have targets from a coach app? Tap Edit." → delete.
  - Keep "How we got this", since it is the source link.

### Step 3, How you eat
- **(a) Cut:**
  - Delete the three "{{x}}% of kcal" lines; the bar shows the shares.
  - AMDR note → "Outside the typical range (AMDR). Fine for many people. Why?" The link goes to the citation.
- **(b) Visual:** shade the AMDR-compliant band (`#EEF5F0`) on the slider track itself, computed from kcal and protein. The note appears only when the thumb leaves the band. Use the new macro colours.
- **(c) Layout:**
  - Merge the preset chips into the slider as 4 labelled tick stops under the track (Low carb 30 · Lower 45 · Balanced 60 · Higher 75). Each label is 44px tall and tapping it snaps the slider.
  - This removes the chip row and the "More fat / More carbs" captions.
- **Data fix:** the defaults here give 334 g carbs and 99 g fat, but the Report says 328 and 97.

### Step 4, Your foods
- **(a) Cut:**
  - "What's off the table, and what you want to keep." → delete.
  - "· kept when it can be" → delete.
  - "Nothing to add, skip" → "Skip".
- **(b) Visual:** none. Skip allergen icons; the text is clearer.
- **(c) Layout:**
  - Merge "I usually eat" and "Always include" into one "Foods you like" chip field.
  - Each chip gets a 44px lock toggle, captioned once: "Lock = always include".
  - Give the chip × a 44px hit area (keep the 28px visual) and make allergen chips 44px.

### Step 5, Budget
- **(a) Cut:**
  - "How much can you spend on groceries?" → "Grocery budget".
  - "If the budget runs short, protect these first" → "If money's tight, protect first".
  - Info box → "Using 2023 national average prices. Add yours anytime."
  - "Variety (30 plants)" → "Plant variety".
- **(b) Visual:** a metric glyph on each priority row. These are the same glyphs as the Report summary, so the user's ranking is visibly carried through.
- **(c) Layout:** add a drag handle (the spec says drag) and keep the up/down buttons as the accessible fallback.

### Food detail
- **(a) Cut:**
  - "85% of your total" → "85% of your omega-3". The current wording reads as 85% of the basket.
  - Delete the top **Swap** button, since the Swap list is on the same screen. Lock and Ban become 2-up.
  - The low-mercury card → one row: "○ Best choice for low mercury · 2–3 servings/week". A "Source" link expands to "FDA/EPA Advice about Eating Fish ●●● strong".
  - Price line → "○ $1.50/can avg · Add your price".
- **(b) Visual:** keep the why-it's-here bars, which are good. Add the group icon beside the title.
- **(c) Layout:** shows the daily average removed from Report rows. "Use" buttons go to 44px.

### My prices
- **(a) Cut:**
  - "Saved on this device. Anything you haven't priced uses national averages (2023)." → "Unpriced foods use 2023 national averages."
  - "These 4 foods are 40% of your total." → "40% of your cost", as the chart caption.
  - The source text → dot plus price, e.g. "○ $1.60/lb" or "● Discount store · $1.99/lb".
  - Move "g protein/$" out of every row into the column header.
- **(b) Charts:**
  - **Price these first:** a bar per row sized to share (15 / 10 / 8 / 7%; 15% = 120px), % at the end.
  - **Best value:** a ranked one-colour bar chart (`#1E6B45`) sized to g protein/$ (70 = 140px, then 52, 31, 30, 28, 21), number at the end.
  - Keep the "Sale" and "4 mo old" badges as text.
- **(c) Layout:**
  - Keep the DIAAS note inline, since lentils top the chart and hiding the caveat would mislead. Add a Source link.
  - The Rank-by select and Add buttons go to 44px.

## 4. Report

### At a glance (replaces the h1, subline, 4 tiles and macro text; about 240px)

1. **Budget row.** "$59.94 of $60" on a range bar where the budget is the target tick. Over budget, the overage segment turns `#C26A12` and the word "over" appears. Under budget, it shows "$0.06 left". At the right, "est. · 2023 avg prices" opens the price note. That keeps the spec's disclosure.
2. **Three rings, each ≥ 72px tall and tappable:**

   | Ring | Shows | Tap goes to |
   |---|---|---|
   | Targets | Segmented 21/24 (3 orange) | Nutrients tab, filtered to what's short |
   | Protein | 128/128 g, label "protein · 15 g per $" | Protein row |
   | Plants | 17/30 | Plant list sheet: "+13 plants ≈ +$6.80/wk" with McDonald 2018 ●○○ emerging |

   The Plants ring replaces the Variety alert card.
3. **Macro bar.** 10px, new palette, with "P 128 g · C 328 g · F 97 g · 2,740 kcal" underneath. Add a target tick only when a macro is off target.
4. **Text equivalent.** Every number is printed. Each ring has `role="img"` and an aria-label such as "Targets: 21 of 24 met; vitamin D, potassium, vitamin E short".

**What changed:** a one-line strip after a re-solve, "Tuna → sardines · +$0.70 · omega-3 met · Undo" (Undo 44px). Drop the prefix and collapse it on the next interaction.

### Heads up (alerts and trade-offs merged)

Each alert is one 56px row: marker · title · chevron. Tapping it expands the message, the action, and the source with its evidence. The first warning starts expanded.

- ● **Vitamin D 62% of target.** Expanded: "Few foods have much. Fortified milk closes it (+$3.20/wk)." NIH ODS ●●● strong.
- ◐ **Sodium near limit: 2,080 / 2,300 mg.** Expanded: "Mostly canned beans and sardines. Rinsing beans lowers it."
- ● **$60 can't cover 3 targets. Protein drives most of the cost.** Three radio rows of 56px each: name · 24-tick strip (met ticks green, short orange) · cost.
  - Protect priorities · 21/24 · $59.94
  - Even out · 21/24, all ≥85% · $59.90
  - Stretch · 24/24 · $66.20

  Only the selected row shows its one-line detail; delete the 3 paragraph bodies.

When the budget causes a shortfall, the alert's action is "See trade-offs", not "Add fortified milk", because "Stretch" already adds the milk.

### Tabs (sticky 44px segmented control: Groceries | Nutrients)

**Groceries**
- Group header: icon + name + subtotal.
- Row: name, qty, cost, price-source dot. Drop the daily average (it moves to Food detail). "Locked" becomes a 16px lock glyph.
- Share becomes an icon button in the tab header.
- **Remove the Checklist view.** It is close to food logging, which is out of v1 scope. The grid also puts one checkbox per day against "×3 servings/day", which doesn't add up, and its cells are ~33px wide. This also removes the 3-way toggle.

**Nutrients**
- "Needs attention" comes first: the 3 short nutrients as range bars, and sodium and added sugar as limit markers.
- Below that, one collapsed row, "18 met", expands into Macros / Vitamins / Minerals / Other.
- Each row shows the name, "9.3 / 15 µg", and its bar. Tapping it opens the rule, citation and evidence. Keep "Targets: National Academies DRIs".

### Adjust as a bottom sheet

A sticky "Adjust" button (52px) opens a half-height sheet containing:
- the budget slider
- the carb/fat slider with preset ticks
- inline priority reorder (instead of linking back to Step 5)
- the planning period
- conservative mode, with copy → "Assume the low end of nutrient ranges"

The summary stays visible above it and updates live.

### Why tabs, not one long scroll

The list is about 1,300px and the nutrients about 1,100px. A shopper now scrolls past alerts and trade-offs, and a planner past 19 foods. With summary and Heads up on top and two tabs below, the four questions still come in order and each tab is about 1.5 screens. This departs from the spec's "one scrolling page", so the owner should sign off.

## 5. Things NOT to add

- **Food photos or per-food illustrations.** See section 2.
- **Pie or donut charts for macros** (a second macro chart type) and **radar charts for 24 nutrients**. They are hard to read and suggest a "shape" to chase.
- **Health scores, letter grades, or traffic-light ratings for foods.** These are shaming scores, which the spec's tone rule forbids.
- **Red or "danger" styling for upper limits**, and warning-triangle or skull icons. Use the neutral hatch.
- **Bars that celebrate going over 100%**, or confetti when 24/24 is met. Past the target, more isn't better.
- **Trend lines or sparklines.** v1 has no history, so any trend would be invented.
- **Per-nutrient icons** (a sun for vitamin D). Decorative, and they edge toward health claims.
- **Any ring or bar that doesn't tap through to its rule and source.**
- **False precision.** Consider "≈$60 est." instead of "$59.94" while national averages are in use.
