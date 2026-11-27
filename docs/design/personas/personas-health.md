# Kirby: projected persona walkthrough (health, diet pattern and life stage)

Based on SPEC.md v0.2, the 10 mock-ups and the competitive report. These are projections, not observations, so test them in interviews. Effort is marked S/M/L and fit is fit with Kirby's identity.

---

## 1. Maya, 24: new vegan
Vegan for 3 months and worried about anemia. Quit Cronometer logging, uses Daily Dozen. $40/wk, high tech comfort. **Success:** a cheap list she trusts to cover B12, iron and protein.

**First 2 min.** The welcome sample (chicken thighs, eggs, Greek yogurt) reads as "not for me." The Step 2 defaults (Strength, 2,740 kcal) are a lifter's. On Step 3, "Eating pattern → Vegan" sits below a macro slider she doesn't care about.

**Value.** `vegan.b12` ("No plant food reliably supplies B12…") with **Show fortified options**. "Iron target raised 1.8×…" explains why her iron looks short. The complementary-protein myth correction and the Prices DIAAS note answer common Reddit worries. The "NIH ODS · strong" pips are something she can show skeptical parents.

**Friction.**
- **Fortification varies by brand.** Not every "fortified soy milk" has B12, so a met target can be false reassurance.
- **Too many alert rows.** B12, EPA/DHA, iron, iodine, complementary protein, timing, vitamin D and the trade-off make up to 8 Heads up rows, which signals "veganism is risky."
- **Conflicting iodine advice.** "Iodized salt or seaweed in moderation" sits next to "Sodium · Near limit." "In moderation" isn't an amount, and seaweed can exceed the iodine UL.
- **Supplements have no home in v1.** "Consider algae oil" names a supplement v1 can't hold, and the B12 warning repeats weekly even if she already takes one.
- **"Rank by" lacks B12, iron and iodine.**

**SERVED** (golden profile 2), with feature gaps. **Weekly:** likely. Churn risks are alert fatigue and a basket that collapses to oats, lentils and cabbage.

**Top 3**
1. A one-time "I already take a supplement for B12, D or DHA" setting that marks the target "covered outside your basket," with no dosing. S–M, high fit (a setting, not logging).
2. Fortified rows carry a label check ("pick one listing vitamin B12"), and conservative mode uses the unfortified end of the band. M, high fit.
3. One collapsible "Vegan essentials (4)" row, B12, iron and iodine added to Rank by, and a welcome sample that follows the eating pattern. S, high fit.

---

## 2. Dana, 32: pregnant (22 weeks), pescatarian, anxious
First pregnancy with food aversions. Uses an OB handout, a pregnancy app and Instagram. $75/wk. **Success:** "never second-guess anything on the list."

**First 2 min.** Step 1's "Pregnant or breastfeeding?" with trimester pills and the line "Adjusts targets and food-safety alerts" is strong reassurance. Step 2 still offers **"Lose fat −15% kcal"**, and "How we got this" must show the +340 kcal. Because trimester is a static answer, her targets will be wrong once she reaches the 3rd trimester (+452).

**Value.** Food detail shows "Low mercury · 2–3 servings/week · FDA/EPA … 'Best choice' · strong," and the swaps name "Canned light tuna." Liver is excluded and albacore is capped by the engine. On-device storage is a real trust asset for pregnancy data, so say it at Step 1. Conservative mode ("Assume the low end of nutrient ranges") suits her but is buried in Adjust.

**Anxiety and trust breaks.**
- **Already-enforced rule shown as a warning.** `fish.mercury.albacore` is an orange *warning* for a cap Kirby already enforces, so it reads as a threat, not as handled.
- **Unnamed fish.** The what-changed strip says "Tuna → sardines" without saying which tuna.
- **Self-contradicting food-safety alert.** `pregnancy.foodsafety` fires only when a `pregnancyCaution` food is *on* her list, so either the list contradicts "Avoid … raw or undercooked fish…" or the guidance never appears. One avoid-food on her list ends trust.
- **Iron "Short" in orange with no "prenatal vitamins usually cover this" note,** unlike the folate alert.
- **The albacore trigger "could become pregnant" has no stepper input.**

**SERVED** (golden profile 3), and this is Kirby's differentiator. **Must not serve:** gestational weight-gain targets, gestational diabetes, supplement dosing. **Weekly:** high, through to "Nursing." Churn risks are aversions, trimester drift and one safety slip.

**Top 3**
1. Hide "Lose fat" for Pregnant and Nursing, ask for a due date so targets auto-advance, and show "+340 kcal (2nd trimester)." S, high fit.
2. A **"Handled"** alert state: one calm card listing what Kirby already capped or excluded, with sources. Reserve *warning* for things she must act on. M, high fit.
3. Never list `pregnancyCaution` foods for a pregnant user, and name the safe form ("pasteurized," "canned light tuna"). M (data), high fit.

---

## 3. Ray, 54: type 2 diabetes, on metformin (variant: Lena, 41, prediabetes)
His doctor said to "cut carbs, lose 15 lb." Uses a glucose meter and MyFitnessPal free. $90/wk, low–medium comfort. **Success:** "my numbers come down."

**First 2 min.** He looks for "blood sugar" and finds only the footer disclaimer. No step asks about conditions. He picks "Lose fat" and **Low carb** and reads "Outside the typical range. **Fine for many people.**" That reassurance is wrong for anyone on insulin or a sulfonylurea (hypoglycemia risk), and the medication case is Category F, deferred to v1.5.

**Value (as a healthy-adult list).** The fiber target, "Added sugar 4% · max 10% kcal," the deficit, and **Edit targets**, where `overrides.carbG` could hold his dietitian's numbers. For Lena (no meds), this is close to genuinely useful, provided the copy never names her condition.

**Friction.**
- **Default carbs alarm him.** The Balanced default shows "C 334 g."
- **The output doesn't fit his need.** There's no per-meal carb distribution and no glycemic information.
- **Unsafe pushes with kidney disease.** The Potassium "Short" alert and the "Very high" protein option can harm someone with CKD, which often comes with T2D, and Kirby can't know.
- **The claims lint blocks the honest message.** It bans "diabetes," so an honest scope sentence can only live inside the disclaimer string.

**OUT OF SCOPE, must not serve** for blood-sugar management. That is medical nutrition therapy, disease references risk FDA General Wellness status, and the FTC requires substantiation. **PARTIALLY SERVED** as a general list (Lena closer to served). **Graceful handling:** add to Step 1: "Kirby plans for generally healthy adults. If a clinician guides your diet or medication, use their targets (Edit targets) and check big changes with them." Never imply "diabetes-friendly," "low-GI," A1c effects, or that Low carb is therapeutic. **Weekly:** unlikely. The worse risk is that he stays and runs Low carb without supervision.

**Top 3**
1. A scope notice at Step 1 and on welcome, plus a lint exemption class for scope and disclaimer copy. S, high fit.
2. Carb and fat gram overrides in "Edit targets," labeled "Targets from your clinician or coach." S–M (the model exists), high fit ("set targets there, buy here").
3. Replace "Fine for many people" with "If you take medication affected by what you eat, check with your clinician before changing carbs a lot." This pulls one Category F rule into v1. S, high fit.

---

## 4. Jess, 38: buys for herself; her 7-year-old has severe peanut and tree-nut allergies
The house is nut-free. Jess lifts 3×/wk and reads every label. $70/wk for herself ($220 family). **Success:** "zero nut items to scrub out, no surprises at the store."

**First 2 min.** The Step 4 Peanuts and Tree nuts chips are fast, but there's no helper text saying what they do and don't cover.

**Value.** Exclusion is a hard constraint everywhere (golden profile 6), along with Ban, Swaps and protein-per-$ from her own prices.

**Trust risks.**
- **Leftover nut cues.** The group header still says "Fats & nuts."
- **A cross-contact-prone suggestion.** The Stretch option "Adds … sunflower seeds."
- **Generics hide what matters.** Granola, pesto, bread, chocolate and bulk-bin items vary by product, and Kirby can't see "may contain" labels.
- **The shared list goes to her partner with no allergen line.**
- **Which tree-nut list?** FDA revised its tree-nut list in 2025 (coconut was removed), so state which list Kirby uses and let her ban coconut separately.

**SERVED** for her basket. **Deliberately out of scope:** household quantities. **Must not serve:** the child (under 18, pediatric DRIs, clinical allergy care). If age < 18, show "Kirby plans for adults 18+. For a child, ask their pediatrician or a registered dietitian." Never say "nut-free" or "safe." **Weekly:** moderate. She has to merge Kirby's list into the family shop, and one allergen slip is fatal to trust.

**Top 3**
1. Allergen honesty copy on Step 4, the Groceries tab and the shared list: "Leaves out foods that are or usually contain these. Kirby can't see brands or 'may contain' labels; check every label." S, high fit.
2. Review allergen-prone generics ("cross-contact common: check label") and make group names adapt ("Fats & seeds"). M, high fit.
3. Log demand for a household multiplier (quantities only, never child targets), and keep it out of v1. M–L, partial fit.

---

## 5. Sam, 29: wants "gut health, skin, better sleep"
Listens to wellness podcasts, uses ZOE's free plant counter, takes magnesium and collagen gummies. $80/wk. **Success** is defined by outcomes: "I feel better, my skin clears."

**First 2 min.** The welcome copy ("nutrition math," "targets") reads as being for lifters. There's no outcomes step (v2 step 6). He picks Maintain and None.

**Value.** The **17/30 plants ring** is honestly graded "emerging, associated with greater gut-microbiome diversity." But in the mock the plants ring has no `onClick`, so his favorite element is a dead end. Fiber and vitamin C are met.

**Friction.** "Why it's here" shows nutrient shares, so "what's good for skin?" goes unanswered, and there's no feedback loop.

**PARTIALLY SERVED.** Outcome packs are **deliberately out of scope** for v1. **Must not:** imply outcomes, recommend supplements, or tease "skin coming soon" as a promise. **Weekly:** low, with churn in about 2 weeks. He may come back for v2.

**Top 3**
1. A tappable plants ring: the plant list, "+3 plants for +$1.10," and an evidence card that states the caveat (fiber alone didn't raise diversity in the Stanford RCT). S, high fit (already in spec).
2. A "What Kirby can and can't tell you" card: nutrients yes, outcomes no. S, high fit.
3. Draft v2 chip copy under the lint now ("Nutrients researched for skin," never "for better skin"). M, conditional fit.

---

## Cross-persona synthesis

**Shared strengths.** Cited, graded life-stage and diet alerts (unclaimed by competitors) land hardest with anxious users. The source lines in Food detail, the honest trade-offs ("$60 can't cover 3 targets"), the calm visuals (orange, never red, no scores) and on-device data all do real work.

**Shared limits.**
- "Generic, not brands" hides the attribute that matters (fortified, pasteurized, light vs albacore, cross-contact). Kirby needs a "generic plus label attribute" naming rule.
- There's no "I take a supplement" setting, so alerts repeat until users tune them out.
- Defaults are tuned for lifters.
- Kirby plans for one adult by the week, with no meal-level view.

**Safety and honesty under-handled.**
- "Lose fat" is offered when pregnant.
- "Fine for many people" on Low carb.
- There's no medical-condition scope gate (the potassium and protein pushes are risky with CKD), and the lint blocks the honest scope sentence.
- There's no allergen cross-contact note, including on the export.
- `pregnancyCaution` foods can appear on the list while the alert says to avoid them.
- Under-18 entry is unhandled.
- The "could become pregnant" trigger has no input.
- "Seaweed in moderation" isn't an amount.

**Over-handled.**
- Enforced caps shown as orange warnings.
- Stacked diet-pattern rows that imply a diet is risky.
- The 0-pip "Goal programming · how it works" line, which reads as "no evidence."

The tone rules hold at the sentence level. The failures are in **severity and aggregation**.
