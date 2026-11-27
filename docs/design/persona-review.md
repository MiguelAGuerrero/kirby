# Persona review: summary

These are projected walkthroughs of the v0.2 mock-ups by 14 personas in three groups. They are hypotheses to test with real people, not interview findings. Each group's full walkthrough is in `personas/`:

| Group | File | Personas |
|---|---|---|
| Fitness | `personas/personas-fitness.md` | budget lifter, cutting (MacroFactor user), endurance athlete, GLP-1 user |
| Health & life stage | `personas/personas-health.md` | new vegan, pregnant pescatarian, type 2 diabetes, allergy parent, wellness seeker |
| Budget & lifestyle | `personas/personas-lifestyle.md` | SNAP family of four, dorm student, delivery professional, retiree (68), registered dietitian |

## Verdicts

| Persona | Verdict | Main reason |
|---|---|---|
| Budget lifter | **Served** | Protein per $, "Price these first", your price vs average. Gets confused when cheap foods are left out by caps it can't see |
| New vegan | **Served** | B12 alert with fortified options; iron explanation |
| Pregnant pescatarian | **Served**, strongest differentiator | Cited mercury and food-safety guidance |
| Allergy parent (own basket) | **Served** | Needs an allergen cross-contact note |
| Cutting (logging-fatigued) | Partial | Can't update kcal/protein from Adjust; no daily portions |
| Endurance athlete | Partial, **safety** | Calories estimated too low (~2,260 vs ~3,000 needed); hard sodium cap is wrong advice for this user |
| GLP-1 user | Partial, by design | Works only with clinician-set targets; no calorie floor |
| Wellness seeker | Partial | Plants ring is the only hook until v2 outcome packs |
| Dorm student | Partial | No filter for kitchen equipment, cooking effort or storage |
| Delivery professional | Partial | Export and delivery markups |
| Retiree | Partial, **safety** | Pushes more potassium without knowing about medications; doesn't know about the supplements she takes |
| Dietitian | Conditional | Evidence grades rate the source, not the claim; "short" against an Adequate Intake (AI) overstates the gap |
| Type 2 diabetes | **Out of scope, must not serve** for glucose management | Medical condition |
| SNAP family of four | **Out of scope by design** | Plans for one adult; children excluded |

**Best fit for v1:** budget-minded single adults who cook (lifters, vegans, pregnant users). Older adults fit once a plain path exists. **Don't target in v1:** families feeding children, anyone managing a condition or medication through diet, people in eating-disorder recovery, and people who mainly shop by delivery.

## What already works
- No product in the competitive matrix combines protein per $, "Price these first", no logging, no account and cited alerts.
- Trade-off cards are honest about what the budget can't buy.
- The tone of individual sentences holds up for anxious users. The failures are in **severity and aggregation** (see P0).

## Changes, by priority

### P0: safety and honesty (mostly small)
1. **Pregnancy:** hide "Lose fat" for pregnant or nursing users. Foods tagged `pregnancyCaution` are **excluded** from the plan, not just flagged. Add a "could become pregnant" input, which the FDA/EPA mercury caps depend on.
2. **Medical-condition scope gate** in Step 1: "Do you manage a health condition with diet or medication?" Yes → general information only, with a clinician note, and no pushes on potassium or protein. Allow this sentence through the claims lint as an approved scope statement. Remove "Fine for many people" from the low-carb note.
3. **Allergen cross-contact note** on the plan and on the shared list ("Check labels: may contain").
4. **Under-18 entry** gets a clear stop screen, not just a minimum value on the age field.
5. **Severity calibration:**
   - When a cap is already enforced (albacore, Brazil nuts), show an info row saying so ("Kept to 1 serving/week"), not an orange warning.
   - Group all notes for an eating pattern into **one** row ("3 things to know as a vegan").
   - Don't show evidence pips on "how it works" lines.
6. **Evidence display:** grade the *claim*, not the source document. Show "below the Adequate Intake (AI)" instead of "short" when the target is an AI rather than an RDA.

### P1: accuracy
7. **"Calories not from this list" allowance** (meals out, shakes, training fuel), so the basket isn't assumed to be the whole diet.
8. **"I already take…"** setting (B12, vitamin D, prenatal, calcium) so alerts stop repeating and upper limits account for supplements.
9. **Checkout cost vs. this week's share:** show "≈ $X at checkout; $Y carries over" so the total matches the receipt (oil, peanut butter, spices last more than a week).
10. **Explain caps per food:** "Why isn't chicken breast here? Kept under 25% of cost for variety · Allow more (+$0)."
11. **Targets editable in Adjust:** kcal, protein in g or g/kg (show g/lb too), 2.2 g/kg option, endurance activity level (endurance needs a higher activity multiplier), and a cited sodium exception for heavy endurance training.
12. **Neutral defaults:** don't preselect "Strength" or "Moderate (training 3–5 days)". Choose defaults from the person's answers.
13. **Naming rule: generic name plus the label attribute that matters:** "Soy milk, fortified", "Cheese, pasteurized", "Tuna, canned light".
14. **Budget slider range** scales with the period (up to about $300/week; monthly figures to match).
15. Mock data: make Report and Prices agree on which foods have user prices.

### P2: features to consider (v1.5+)
16. **Kitchen filter:** no oven / microwave only / minimal cooking; one prep line per food, never a recipe.
17. **Daily portion view** (comes with the v1.5 meal view).
18. **Household multiplier** with honest copy (not for children's nutrient needs).
19. **"More filling ↔ More compact"** energy-density control (cutting vs. GLP-1 and endurance users).
20. **Sensitive mode:** hide rings and numbers, plan without scores. Kirby still doesn't target ED recovery.

## Conflicts to keep in mind
- **Simplicity vs. dietitian-level rigor:** keep rows plain and put the rigor in the source panel.
- **Variety rules vs. users who want few foods:** keep the defaults, explain them for each food, and allow softening with the cost shown.
- **Cheapest raw foods vs. convenience:** a priority setting, not a change of identity.
