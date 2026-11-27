# Kirby persona walkthrough: fitness and body-composition goals

Based on SPEC v0.2, the 10 mock-ups and the competitive landscape report. Calorie figures are Mifflin-St Jeor × the mock's activity factors. Citations marked *(verify)* are candidates and have not been checked against the source (§7.3).

---

## 1. Jordan, 27: budget lifter on a lean bulk (the owner's archetype)

**Context:** 175 lb, 5'10". Target is 175 g protein a day (1 g/lb, about 2.2 g/kg). Shops at Aldi and WinCo and freezes family packs bought on sale. Today he uses a protein-per-$ Google Sheet. Budget $65 a week. High tech comfort. **Success:** the cheapest week that hits 175 g at *his* prices. **First 2 minutes:** his protein number, a list, and the cost.

**Delight:** "15 g per $" under the protein ring. "$0.06 left this week." "Price these first · 40% of your cost." In the add-price sheet, "Yours 36 g/$ vs Avg 30 g/$" is his best moment in the app. "Your protein target drives most of the cost" matches how he thinks.

**Friction**
- Step 3 offers 0.8 / 1.4 / 1.6 / 2.0 g/kg. His 2.2 is missing, even though the spec says "2.0–2.2", and so is the 1.8 that golden profile 1 uses. The screen shows only g/kg, and he thinks in g/lb.
- Prices shows his "Chicken breast · Discount store · $1.99/lb · 52 g/$" and his whey. The Report still buys "Chicken thighs 3 lb" at the national average and no whey. His first question will be "why not my chicken?", and nothing answers it. The likely causes, `share_max` (40%) and `cost_share_max` (25%), aren't visible anywhere.
- The add-price sheet has "Per: package" but no field for package size.
- There is no way to record "already in my freezer".

**Verdict:** **Served.** The gaps are about transparency.
**Return:** Weekly, when sale prices change. **Churn:** if his prices don't visibly move the plan, or if the list keeps adding cabbage and peppers he won't buy.

**Top 3 changes**
1. **"Why not X?"** on any food he priced or liked, naming the binding rule ("capped at 40% of your protein: variety rule") and what relaxing it would cost. M. Fits strongly, since it is §5.6 applied to foods left out of the plan.
2. **A g/lb readout and a 2.2 g/kg stop.** S. Fits.
3. **A package-size field, plus an "Already stocked" price source** ($0 this period). S. Fits. This is pricing, not logging.

---

## 2. Priya, 34: cutting, tired of logging

**Context:** 168 → 150 lb. Logged in MyFitnessPal for 14 months and now uses MacroFactor, which gives her 1,650 kcal and 130 g protein and updates them weekly. Budget $90 a week. **Success:** hitting her targets without logging, with food that keeps her full. **First 2 minutes:** paste her targets and get a list.

**Delight:** "No account · Stays on your device" and no logging screen. "Edit targets" on Step 2. Live "21 of 24 targets" in Adjust.

**Friction**
- Step 2 opens on Kirby's estimate (about 1,925 kcal at −15%). That's 275 above MacroFactor, with "Edit targets" as a secondary button. It looks like Kirby disagrees with her coach, which undercuts the spec's own "set your targets there, buy here".
- Adjust has **no kcal or protein fields**. "Edit my answers" goes back to Step 1, which turns her weekly MacroFactor update into five screens.
- Groceries shows weekly quantities ("Peanut butter 8 oz", "Olive oil 6 tbsp"). Without logging she can't portion them. The spec puts a daily average in Food detail, but the mock shows only "3 cans a week".
- The optimizer picks cheap, calorie-dense staples, and "Protect first" has no way to favor filling foods.
- The plan assumes the basket is all she eats. Coffee creamer, meals out and wine break the ±3% energy accuracy.

**Verdict:** **Partially served.** Kirby serves her shopping well. Adaptive TDEE is correctly out of scope. Replacing logging is a gap Kirby could close without becoming a tracker.
**Return:** Only if updating her targets takes under 15 seconds. **Churn:** she goes back to logging because she can't portion the list.

**Top 3 changes**
1. **"I have targets from another app" as the main path on Step 2, plus kcal and macro steppers in Adjust.** S. Fits strongly.
2. **A per-day toggle on Groceries** ("Chicken thighs ≈ 7 oz/day"). S–M. Fits: it's an average, not a meal plan.
3. **A "More filling" priority** based on energy density. M. Fits only if cited and graded honestly (the satiety evidence is moderate).

---

## 3. Elena, 38: endurance athlete (70.3 and marathon)

**Context:** 61 kg. Trains 9–13 hours a week in base, build, peak and taper blocks. Uses Garmin and TrainingPeaks, and Cronometer occasionally. Budget $100 a week. **Success:** fueling hard weeks, keeping iron covered, an easy shop. **First 2 minutes:** enter her training load and get enough carbs.

**Delight:** Cheap carbs at real prices, and "kcal per $" in the Best value ranking. Iron is shown with its source. A weekly basket suits training blocks, because day-to-day variation is a portioning problem, not a shopping one.

**Friction**
- Activity stops at "Very active" (the mock drops the spec's "extra"). "Moderate (training 3–5 days/week)" overlaps with Step 2's Training row, so she can't tell how her training is counted. The result is about **2,260 kcal**, against a real need of about 2,900–3,200. Kirby would build an underfueling basket, which is a **safety issue** for female endurance athletes (IOC REDs consensus, Mountjoy 2023 *(verify)*).
- Her training is labeled "Cardio" rather than endurance.
- Carbs are set only as a share of the remainder. At Kirby's energy number, "Higher" gives about 5.7 g/kg, against the 6–10+ g/kg sports guidance she knows (Thomas, Erdman & Burke 2016, ACSM/AND/DC). If she pushes carbs higher, she sees "Outside the typical range", which treats normal athletic fueling as unusual.
- "Sodium 2,080 of 2,300 mg · Near limit… Rinsing canned beans lowers it" is the wrong advice for someone who salts food on long-run days. The sodium cap is a hard limit in §5.1.
- The fiber target (about 45 g/day) clashes with low-fiber eating before races, and gels would trip the added-sugar limit.

**Verdict:** **Partially served.** Energy, carbs and sodium are *gaps Kirby could add* with cited rules. Day-type and race-day fueling are *deliberately out of scope* (meal-by-meal is v1.5). Underfueling is a *safety reason* to fix energy before marketing to athletes.
**Return:** Per training block. **Churn:** right away, on the first wrong sodium or energy number.

**Top 3 changes**
1. **Training hours per week (or an "Extra" level) that adds exercise energy, plus a cited low-energy caution** when kcal is lowered. M. Fits, if worded around nutrients and never as a diagnosis.
2. **An endurance rule set:** carbs in g/kg by training load, sodium soft instead of hard for endurance training *(verify the DRI's note on sweat losses)*, and iron raised for intense training *(verify ~30%)*. M. Fits, using the same mechanism as the vegetarian iron ×1.8 rule.
3. **A "This week" selector in Adjust** (base, build, peak, taper) that rescales kcal and carbs, plus a "training fuel bought separately" allowance. S–M. Fits strongly, because the week is Kirby's unit.

---

## 4. Denise, 56: on semaglutide, preserving muscle

**Context:** 238 → 206 lb, 5'4". Eats 1,100–1,400 kcal a day because she has little appetite. Her dietitian said "about 90–100 g protein, and lift twice a week." Budget $70 a week, squeezed by her copay. Moderate tech comfort. **Success:** hitting protein in small portions, keeping muscle, avoiding nausea and wasted food. **First 2 minutes:** enter her dietitian's numbers.

**Delight:** Protein per $ shows that the yogurt, eggs and canned fish she already eats are good value. No logging. The micronutrient check matters for her, because low intake makes shortfalls likely.

**Friction**
- The footer says "If you… take medication, check with a clinician." She reads it as "not for me."
- The defaults are inflated for her. −15% gives about 1,765 kcal, roughly 500 above what she can eat. "High 1.6 g/kg" × 93 kg gives **about 150 g protein**, which is half her calories.
- It's unclear whether "Edit targets" or the protein buttons on Step 3 win, because the spec has both `overrides` and `proteinLevel`.
- **There is no calorie floor.** An override of 900 kcal would be optimized silently.
- At 1,250 kcal, "≥15 foods, ≥2 per group" means many small packages that spoil. The orange "17 of 30 plants" ring nags someone who can't eat more.

**Verdict:** **Partially served, by design.** Kirby *can* build the cheapest basket that meets clinician-set targets and covers micronutrients, and that is general nutrition. GLP-1-specific guidance (eating protein first, managing GI symptoms, protein dosing) should *stay out for safety*, because it is condition guidance that belongs with clinicians (2025 ACLM/ASN/OMA/TOS advisory *(verify)*).
**Return:** Monthly at best. **Churn:** wasted food, and rings that never turn green.

**Top 3 changes**
1. **A "Targets from my clinician" mode:** skip the −15% estimate, let the override clearly win, and add a cited calorie-floor caution for every "lose" user *(verify the source)*. S. Fits, as a safety rule. Don't name GLP-1 in the UI.
2. **Protein based on a reference weight** (goal weight or an editable value) rather than current weight. M. Fits if cited. This also helps Priya.
3. **A "small appetite / compact" preference** that softens the food-count and plant targets and favors dense foods in small packages. M. Fits as a preference, not a medical rule.

---

## Cross-persona synthesis

**Shared strengths:** Protein per $, "Price these first", no logging and no account, cited alerts, and the compromise cards. No product in the competitive matrix combines these. "Edit targets" is the only reason personas 2–4 can use Kirby at all.

**Shared limits**
- **Defaults are built for the average adult.** Four activity levels and g/kg of total weight underfuel athletes and overshoot protein at higher body weight. The override path that fixes this is hidden and missing from Adjust.
- **"The basket is your whole diet."** All four eat things the basket doesn't cover: meals out, training fuel, shakes, alcohol. A **"kcal not from this list" allowance** would fix the energy accuracy for all four. M. Fits.
- **Weekly amounts, no daily view.** This blocks Priya and Denise.
- **Hidden caps.** `share_max`, the 25% cost/kcal shares and the 15-food minimum cause most of the "why isn't it buying X?" moments.

**Conflicts between personas**
- **Energy density:** Priya wants filling food, and Denise and Elena want compact food. One "More filling ↔ More compact" control serves both ends.
- **Variety rules:** these protect novices but fight Jordan (wants few foods), Denise (can't eat 15) and Elena (low fiber before races). Explain them per food and allow softening with the cost shown, but keep the defaults.
- **Sodium:** a hard 2,300 mg cap is right for most users and wrong for Elena. Make a cited exception for endurance training, not a global change.
- **Protein:** Jordan wants 2.2 g/kg, and Denise needs a fixed number of grams. Support both, and show g/lb.

**Mock data to reconcile before testing:** the Report and Prices disagree about which foods are user-priced, including the yogurt price.
