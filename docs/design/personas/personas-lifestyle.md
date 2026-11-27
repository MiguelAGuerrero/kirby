# Kirby: projected persona walkthrough (budget, household and lifestyle)

These are projections against the mock-ups and SPEC v0.2, not interviews.

**Three problems that came up for several personas:**
- The defaults assume a gym user: "Moderate (training 3–5 days/week)", "Strength", "Lose fat / Build muscle", 2,740 kcal.
- Grocery rows show the cost of what you'll use, not what you'll pay. "Olive oil · 6 tbsp · $1.10" and "Peanut butter · 8 oz" aren't things you can buy, so "$59.94 of $60" will come in under the receipt.
- The Adjust budget slider only runs from $30 to $120 a week.

---

## 1. Maria, 38: parent of two kids (6 and 10) on SNAP
Home health aide. About $780 a month, mostly SNAP. Shops at Aldi and Walmart, uses Propel and Flipp. Android, comfortable with tech. **Success:** a month of food the whole household will eat.

**First 2 min:** The welcome sample looks affordable ("Dried lentils", "Broccoli, frozen"). Step 1 asks for *one* age and weight, and she wonders whose. Her $195 a week is off the end of the Adjust slider.

**Value:** The "$60 can't cover 3 targets" cards are honest about what the money buys. "g protein per $" matches how she already thinks. The Monthly period, with perishables split by week, fits the SNAP cycle.

**Friction:**
- Entering herself gets her one adult's list, and Kirby excludes under-18s.
- She needs the checkout total, not prorated tablespoons.
- "2023 avg prices" are too high for Aldi and too low for 2026.
- Kids won't eat "Canned sardines · 3 cans", and every swap is another fish.
- "Whey protein" in the rankings isn't SNAP-eligible if it carries a Supplement Facts label.
- No way to say what's already in the pantry.

**Verdict: OUT OF SCOPE, deliberately.** Kirby shouldn't calculate children's targets in v1. It can still help: add "Plans for one adult" to the welcome screen and an option to scale the list for several adults.

**Weekly return:** Unlikely. She might come back monthly for the rankings. The risk is the household mismatch on day one.

**Top 3:**
1. "One adult" copy plus an adult multiplier on export (S, fits).
2. A "~$X at checkout" figure with quantities rounded to whole packages; spec §5.3 already rounds (M, fits).
3. Mark foods as SNAP-eligible (S, fits).

## 2. Jordan, 19: dorm room, $30 a week
Mini-fridge with an ice-box freezer, a microwave and a kettle, but no stove. Shops at Target and Walmart by bus. Very comfortable with tech, has never cooked dried beans. **Success:** cheap food he can microwave or eat as is, with gym-level protein.

**First 2 min:** The sample's "Chicken thighs 3 lb, Dried lentils 1 lb" reads as "I can't cook this." No step asks about equipment.

**Value:** The protein ring with "15 g per $". The $30 slider floor matches his budget.

**Friction:**
- Removing what he can't cook means about 40 separate "Never include" bans.
- His fridge can't fit 64 oz of yogurt, 3 lb of raw chicken and 3.5 lb of frozen food. Raw chicken in a dorm fridge is also unsafe.
- At $30 he'll be in compromise mode every week. The competitive report puts a least-cost plan at about $27 a week.

**Verdict: PARTIALLY SERVED, a feature gap.** The food set already has the right foods (canned fish and beans, oats, peanut butter, milk, bread, frozen vegetables). It's missing a prep tag.

**Weekly return:** Plausible, because the list doesn't change much. He churns if the first list is uncookable.

**Top 3:**
1. A "Kitchen: no-cook / microwave / stovetop / full" chip in Step 4 that filters by a new `prep` tag (M, strong fit).
2. A "Small fridge" toggle that favors shelf-stable foods using `shelfDays` (S–M, fits).
3. A one-line prep note on Food detail, such as "microwave 4–5 min" (S). This is borderline: keep it to food information, not recipes.

## 3. Priya, 34: busy PM who shops on Instacart
Orders from Safeway on Instacart twice a week. About $150 a week. Very comfortable with tech. **Success:** "Tell me what to buy."

**First 2 min:** "About 2 minutes · No account" wins her over. She keeps every default.

**Value:** The rings, a list that stays the same each week, and the one-tap "Stretch budget · $66.20".

**Friction:**
- The plain-text export means searching 19 generic items in Instacart and picking a brand and size for each. That's the planning she hates.
- Delivery markups make the 2023 averages too low, and she won't enter prices herself.
- Her $150 is off the slider.
- She'd rather buy rotisserie chicken or bagged salad than "1 head cabbage".

**Verdict: PARTIALLY SERVED.** A retailer API is deliberately out of scope (no server). Convenience foods are a curation gap.

**Weekly return:** Not needed if the list goes into Instacart's "buy it again". The risk is the first time she transfers it.

**Top 3:**
1. An export built for shopping-app search: "plain Greek yogurt, 32 oz × 2" (S, fits).
2. An "I shop via delivery (+__%)" price markup (S, fits).
3. A "Convenience" priority with about 20 ready-to-eat generic foods (M, fits if the foods stay generic).

## 4. Dorothy, 68: retiree on a fixed income
About $250 a month. Her doctor mentioned "thin bones". She takes lisinopril for blood pressure and a calcium + D supplement. Shops at Kroger with coupons on an iPad her daughter set up. Low to medium tech comfort. **Success:** support her bones and heart affordably, without jargon.

**First 2 min:** The headline is clear. Then come the training-centric Steps 1 and 2 ("Strength", "Build muscle"), and Step 3's "g/kg" and "Typical range (AMDR)" slider make her feel the app isn't for her.

**Value:**
- Calcium and vitamin D rows. The engine should apply the targets for women 51+: 1,200 mg calcium, and 20 µg vitamin D from age 71.
- The sodium marker ("2,080 · max 2,300 mg").
- "Sale price (temporary)" for her coupons.
- "Stays on your device".
- Up and down arrows instead of dragging.

**Friction and safety:**
- There's no "bone" or "heart" goal: those packs are v2, and the lint bans "osteoporosis".
- **"Potassium · 3,000 / 3,400 · short" pushes potassium at someone on an ACE inhibitor.** Medication alerts (category F) come in v1.5.
- Kirby doesn't know about her supplement, so "Vitamin D at 62%" pushes fortified milk on top of it.
- Pips, hatching and the small "est. · 2023 avg prices" text are hard to read.
- No way to print.

**Verdict: PARTIALLY SERVED.** Meeting nutrient needs works. Health-outcome goals are deliberately out until v2. Medication awareness is a gap to close before marketing to older adults.

**Weekly return:** Likely, if the list is printable and stable. She churns at the first confusing screen if her daughter isn't there to help.

**Top 3:**
1. A plain-language path: "Not exercising" as the default, Training hidden when sedentary, the macro slider moved under "Advanced" (S, fits).
2. "I take medication or supplements" in Step 1. It shows a standing clinician note, softens nudges toward supplements and potassium, and brings forward the warfarin/vitamin K, grapefruit and ACE/ARB-potassium alerts (M, fits as cited safety rules).
3. A large-print list (S, fits).

## 5. Renee, 45: RD in outpatient practice
Her clients have tight budgets, GI issues, PCOS or a history of disordered eating. She uses Cronometer Pro, the Nutrition Care Manual and Examine. **Success:** a tool she can hand to clients without contradiction or liability.

**First 2 min:** "every rule sourced" means she taps every source.

**Value:**
- The citation model: `verified`, `caveat`, builds that fail on unverified citations, and the claims lint.
- The correct complementary-protein wording and the DIAAS note.
- "Assume the low end of nutrient ranges".
- The "Why it's here" breakdown (sardines supply 85% of omega-3).
- **"Edit targets"**, so she can prescribe and Kirby does the shopping.

**Trust breaks:**
- **Evidence grades mix up different things.** "Vitamin D at 62% · NIH ODS · strong" grades a fact sheet and implies a DRI is graded evidence. "Goal programming · how it works" shows zero pips, which reads as "insufficient". Her question: "strong for *what*?"
- **AI is presented like RDA.** "Potassium 3,000 / 3,400" shows as orange "short", but intake below an AI can't be called inadequate. Vitamin D from food alone also needs context.
- **The 30-plant ring is as prominent as protein**, though it's graded "emerging" and based on observational data.
- **"21 of 24 targets" works as a score** despite the no-scores rule. That's risky for clients with eating-disorder history, as is an unfloored −15% "Lose fat".
- **Spec gap:** `overrides.nutrients` only takes `{min, goal}`, so she can't *tighten* a limit (sodium 1,500, a potassium ceiling).
- The disclaimer for medical conditions covers most of her caseload.
- The JSON export isn't something she can review.

**Verdict: SERVED as an evaluator. Recommendation conditional**: only for clients without medical conditions, after she reviews their targets.

**Weekly return:** No; she evaluates once. A single wrong citation ends any recommendation.

**Top 3:**
1. Separate source type (DRI / guideline / fact sheet / study) from evidence grade, label each target RDA, AI or UL, and add context to AI-only shortfalls (S–M, core fit).
2. Tightening `max` overrides, a "Set by your clinician" label, and a printable summary of targets and citations (M, fits "set targets there, buy here").
3. A "Sensitive mode" with plain lists instead of rings and counts, and no default deficit (S, fits the tone rule).

---

## Synthesis

**Shared strengths:**
- The welcome sample sets the right expectation: a basket, not recipes.
- Trade-off cards are honest about what the budget can and can't buy.
- "Price these first" and the per-$ rankings.
- No account, and data stays on the device.

**Shared limits:**
- Defaults and language assume a gym user.
- Prorated costs differ from the checkout total.
- Price entry is a burden, and national averages don't match where people actually shop.
- No concept of equipment, prep or storage.
- Planning covers one adult only.
- Kirby doesn't know about medications or supplements.

**Conflicts:**
- **Simplicity vs. rigor (Dorothy and Priya vs. Renee).** Use progressive disclosure: keep rows plain and put the rigor in the source panel.
- **Rings vs. sensitivity.** Sensitive mode keeps the rings as the default identity while giving vulnerable users an alternative.
- **Prep help vs. "not a recipe app."** One line per food, never more.
- **Cheapest raw foods (Maria, Jordan) vs. convenience (Priya).** Handle it as a priority setting, not a change of identity.

**Don't target in v1:**
- Families feeding children: give them honest copy and the multiplier, but don't market to them.
- Anyone managing a condition or medication through diet, until category F ships.
- People in eating-disorder recovery.
- Delivery-first convenience shoppers as the *primary* audience.

**Best fit:** budget-minded single adults who cook, then older adults once the plain path ships. Clinicians become a distribution channel after the evidence display is fixed.
