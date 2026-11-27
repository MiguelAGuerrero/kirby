# DASH, US Dietary Guidelines patterns (2020–2025 and 2025–2030), HEI-2020, and the Portfolio diet as starting templates for Kirby

**How these notes were made (read this first).** This session could not fetch pages directly: WebFetch to `www.nhlbi.nih.gov` and `realfood.gov` failed because those hosts are outside the session's allowed network, so, following the session rules, I stopped fetching. Every finding below comes from **web-search result snippets**, which quote or summarize the source pages, or from **my recall of primary documents** that I could not re-open here. Each line is tagged:
- **[S]**: the search snippet showed this value from the cited page, or from a page that copies it.
- **[S-2nd]**: the value came only from a secondary or third-party source.
- **[R]**: recalled from the named primary document, which I did not re-open in this session. Treat it as needing a check before you encode it.

Before Kirby encodes any constraint, check every [R] and [S-2nd] value against the primary PDF. Allowing `nhlbi.nih.gov`, `realfood.gov`, `cdn.realfood.gov`, `dietaryguidelines.gov` and `pubmed.ncbi.nlm.nih.gov` in the network settings would make that check possible.

---

## DASH: NHLBI servings by calorie level, serving sizes, sodium options, trial results, evidence strength, and DASH scores

### Takeaway
DASH has the best evidence of the three for a blood-pressure template (randomized controlled feeding trials). NHLBI publishes a food-group servings table at 7 calorie levels (1,200–3,100 kcal) with a sodium cap of 2,300 mg and a lower 1,500 mg option, plus a set of nutrient goals. The servings table maps directly onto optimizer constraints once each "serving" is converted to grams per food group.

### Cited Findings

**Calorie levels and servings table**
- NHLBI plans exist at 1,200, 1,400, 1,600, 1,800, 2,000, 2,600 and 3,100 kcal/day. NHLBI says the right number of servings depends on daily calorie needs. [S] — [NHLBI, Description of the DASH Eating Plan](https://www.nhlbi.nih.gov/education/dash-eating-plan); [NHLBI Following DASH](https://www.nhlbi.nih.gov/health/dash/following-dash)
- 1,200 to 2,600 kcal rows, as reproduced from NHLBI. [S-2nd, adapted from NHLBI] — [Texas A&M Howdy Health](https://howdyhealth.tamu.edu/dash-diet-benefits-and-guidelines)

  | Food group | 1,200 | 1,400–1,600 | 1,800–2,000 | 2,600 |
  |---|---|---|---|---|
  | Grains (mostly whole) | 4–5 | 5–6 | 6–8 | 10–11 |
  | Vegetables | 3–4 | 3–4 | 4–5 | 5–6 |
  | Fruits | 3–4 | 4 | 4–5 | 5–6 |
  | Low-fat/fat-free dairy | 2–3 | 2–3 | 2–3 | 3 |

- The 1,600/2,600/3,100 columns from NHLBI's older table: grains 6 / 10–11 / 12–13; vegetables 3–4 / 5–6 / 6; fruits 4 / 5–6 / 6; fat-free or low-fat milk products 2–3 / 3 / 3–4. [S] — [NHLBI-derived table, Today's Dietitian](https://www.todaysdietitian.com/newarchives/images/DASH_Table.pdf); [NHLBI "Following DASH"](https://www.nhlbi.nih.gov/health/dash/following-dash)
- 2,000 kcal per MedlinePlus: vegetables 4–5, fruits 4–5, low-fat dairy 2–3, grains 6–8 (with 3 of these whole grains). Mayo Clinic's 1,600 kcal column: grains 6, vegetables 3–4, fruits 4, dairy 2–3. [S-2nd] — [MedlinePlus](https://medlineplus.gov/ency/patientinstructions/000770.htm); [Mayo Clinic](https://www.mayoclinic.org/healthy-lifestyle/nutrition-and-healthy-eating/in-depth/dash-diet/art-20050989)
- Full NHLBI table including the remaining groups. [R, from the NHLBI DASH eating plan page and "Your Guide to Lowering Your Blood Pressure with DASH", NIH Pub. 06-4082] The 3,100 kcal lean-meat value of 6–9 oz did **not** come through clearly in search, so it is unconfirmed.

  | kcal | Grains | Veg | Fruit | Dairy (low/fat-free) | Lean meat/poultry/fish (1-oz servings) | Nuts/seeds/legumes | Fats/oils | Sweets/added sugars |
  |---|---|---|---|---|---|---|---|---|
  | 1,200 | 4–5 | 3–4 | 3–4 | 2–3 | ≤3 | 3/wk | 1 | ≤3/wk |
  | 1,400 | 5–6 | 3–4 | 4 | 2–3 | ≤3–4 | 3/wk | 1 | ≤3/wk |
  | 1,600 | 6 | 3–4 | 4 | 2–3 | ≤3–4 | 3–4/wk | 2 | ≤3/wk |
  | 1,800 | 6 | 4–5 | 4–5 | 2–3 | ≤6 | 4/wk | 2–3 | ≤5/wk |
  | 2,000 | 6–8 | 4–5 | 4–5 | 2–3 | ≤6 | 4–5/wk | 2–3 | ≤5/wk |
  | 2,600 | 10–11 | 5–6 | 5–6 | 3 | ≤6 | 1/day | 3 | ≤2/day |
  | 3,100 | 12–13 | 6 | 6 | 3–4 | 6–9 | 1/day | 4 | ≤2/day |

**Serving sizes** [R, NHLBI DASH page and Pub. 06-4082]
- Grains: 1 slice bread; 1 oz dry cereal; ½ cup cooked rice, pasta or cereal.
- Vegetables: 1 cup raw leafy greens; ½ cup cut-up raw or cooked vegetables; ½ cup vegetable juice.
- Fruits: 1 medium fruit; ¼ cup dried fruit; ½ cup fresh, frozen or canned fruit; ½ cup fruit juice.
- Dairy: 1 cup milk or yogurt; 1½ oz cheese.
- Lean meat/poultry/fish: 1 oz cooked; 1 egg.
- Nuts/seeds/legumes: ⅓ cup (1½ oz) nuts; 2 Tbsp peanut butter; 2 Tbsp (½ oz) seeds; ½ cup cooked legumes.
- Fats/oils: 1 tsp soft margarine or oil; 1 Tbsp mayonnaise; 2 Tbsp salad dressing.
- Sweets: 1 Tbsp sugar, jelly or jam; ½ cup sorbet; 1 cup lemonade.

**Sodium**
- NHLBI gives two sodium levels: 2,300 mg/day (standard) and 1,500 mg/day (lower, for a greater blood-pressure effect). [S] — [Texas A&M summary of NHLBI](https://howdyhealth.tamu.edu/dash-diet-benefits-and-guidelines); [NHLBI](https://www.nhlbi.nih.gov/education/dash-eating-plan)

**Nutrient goals used in the DASH studies** (for a 2,100 kcal plan)
- [S]: potassium 4,700 mg; calcium 1,250 mg; magnesium 500 mg; sodium 2,300 mg. — [NHLBI-derived DASH table](https://www.todaysdietitian.com/newarchives/images/DASH_Table.pdf); [NHLBI](https://www.nhlbi.nih.gov/health/dash/following-dash)
- [R, same NHLBI table]: total fat 27% kcal; saturated fat 6% kcal; protein 18% kcal; carbohydrate 55% kcal; cholesterol 150 mg; fiber 30 g.

**DASH trial (Appel et al., NEJM 1997; 336:1117–24; DOI [10.1056/NEJM199704173361601](https://doi.org/10.1056/NEJM199704173361601))**
- Design: a multicenter randomized controlled feeding trial testing whole dietary patterns. [S] — [Harvard DASH repository copy of the NEJM paper](https://dash.harvard.edu/bitstream/1/30147220/1/nejm199704173361601.pdf)
- [R, from the same paper]: 459 adults with systolic BP below 160 and diastolic BP 80–95 mm Hg; 3-week run-in, then 8 weeks on a control diet, a fruits-and-vegetables diet, or the combination ("DASH") diet. Sodium (about 3 g/day) and body weight were held constant.
- [R, same paper]: compared with control, DASH lowered BP by 5.5/3.0 mm Hg (systolic/diastolic) and the fruits-and-vegetables diet by 2.8/1.1. In participants with hypertension (n=133), DASH lowered BP by 11.4/5.5; in those without, by 3.5/2.1.
- Search did not return these numbers, so the 5.5 and 11.4 figures are **unverified this session**.

**DASH-Sodium trial (Sacks et al., NEJM 2001; 344:3–10; DOI [10.1056/NEJM200101043440101](https://doi.org/10.1056/NEJM200101043440101))**
- Sodium levels: high 150 mmol/day (about 3.5 g), intermediate 100 mmol/day (about 2.3 g), low 50 mmol/day; each lasted 30 days, crossed over within each diet. [S] — [NEJM PDF copy](https://people.uncw.edu/imperialm/uncw/PLS_506/NEJM200101043440101_DASH_Salt_Study.pdf); [Johns Hopkins record](https://pure.johnshopkins.edu/en/publications/effects-on-blood-pressure-of-reduced-dietary-sodium-and-the-dieta-3/)
- Going from intermediate to low sodium lowered systolic BP by a further 4.6 mm Hg on the control diet and by a further 1.7 mm Hg on DASH. [S] — [AAFP summary](https://aafp.org/pubs/afp/issues/2001/0915/p1062.html); [NEJM PDF](https://people.uncw.edu/imperialm/uncw/PLS_506/NEJM200101043440101_DASH_Salt_Study.pdf)
- DASH with low sodium, compared with the control diet with high sodium, lowered systolic BP by 7.1 mm Hg in people without hypertension and by 11.5 mm Hg in people with hypertension. [S] — same sources.
- Note: the trial's "low" arm was 50 mmol/day, about 1,150 mg sodium at 2,100 kcal, and the amount was scaled to energy intake. NHLBI's 1,500 mg public target is a rounded guideline figure, **not** a level the trial tested directly. [S, search noted no 1,500 mg arm] Sample size: 412 participants [R].

**Evidence strength**
- [R, could not re-check]: the 2017 ACC/AHA hypertension guideline rates a DASH-type diet as Class I, Level of Evidence A for lowering BP.
- [R, could not re-check]: the umbrella review by Chiavaroli et al., *Nutrients* 2019; 11:338 (DOI [10.3390/nu11020338](https://doi.org/10.3390/nu11020338)) reports high-quality evidence for BP lowering (about −5.2/−2.6 mm Hg). Prospective cohorts link DASH to about 20% lower CVD, CHD, stroke and diabetes risk, at moderate-to-low certainty.
- Suggested grade for Kirby: **A (randomized controlled feeding trials) for BP**; **B (cohort) for hard outcomes**.

**DASH adherence scores**
- **Fung DASH score** (Fung et al., *Arch Intern Med* 2008; 168(7):713–720; DOI 10.1001/archinte.168.7.713) [S]. It has 8 food components, each scored 1–5 by quintile of the study population's intake, giving a total of 8–40. — [WHI DASH scoring readme](https://www.whi.org/doc/f60_dash_ReadMe_inv.pdf)
  - [R]: higher intake scores higher for fruits, vegetables, nuts and legumes, low-fat dairy, and whole grains; lower intake scores higher for sodium, red and processed meat, and sweetened beverages.
- **Mellen DASH index** (Mellen et al., *Arch Intern Med* 2008; 168(3):308–314) [S]. It scores 9 nutrient targets on a 0–9 scale: saturated fat, total fat, protein, cholesterol, fiber, magnesium, calcium, potassium and sodium. — [CDC stacks document](https://stacks.cdc.gov/view/cdc/34145/cdc_34145_DS1.pdf); [Cambridge](https://www.cambridge.org/core/product/B9E6036B9518CAA1461F81B4EA5AE586)
  - [R]: targets per 1,000 kcal are saturated fat 6% kcal, total fat 27% kcal, protein 18% kcal, cholesterol 71.4 mg, fiber 14.8 g, magnesium 238 mg, calcium 590 mg, potassium 2,238 mg and sodium 1,143 mg. Meeting a target earns 1 point and an intermediate value earns 0.5.

### Inferences
- The Mellen index fits Kirby better than the Fung score. It uses absolute, energy-adjusted nutrient targets, which can be written directly as optimizer constraints. The Fung score depends on population quintiles, so it has no fixed targets and cannot be used as constraints without reference cutpoints.
- NHLBI's calorie levels step from 2,000 to 2,600 and then 3,100. Kirby will need to interpolate at levels such as 2,200 or 2,400, or borrow the DGA 200-kcal steps.
- DASH "servings" are mixed units (slices, ounces, ½ cups). A gram-per-serving table for each food group will be needed. One DASH vegetable serving (½ cup) is roughly half a DGA cup-equivalent.

### Gaps
- I could not open the current NHLBI page, so the exact current columns for every food group, especially lean meat at 3,100 kcal and sweets at 2,600–3,100 kcal, are unverified.
- I found no source on NHLBI updates to the DASH tables after 2020.
- The Appel 1997 headline numbers and the guideline Class/LOE ratings are recalled, not verified this session.

---

## US Dietary Guidelines: the three 2020–2025 patterns and what the 2025–2030 edition changed

### Takeaway
The 2020–2025 DGA (Appendix 3) published three USDA Food Patterns (Healthy U.S.-Style, Mediterranean-Style, Vegetarian) at 12 calorie levels (1,000–3,200 kcal), in cup-equivalents and ounce-equivalents. The 2025–2030 DGA (released Jan 7, 2026, at realfood.gov) **still publishes a calorie-level table**: a supplement called *Daily Servings by Calorie Level*, with 12 levels from 1,000 to 3,200 kcal. The table now uses "servings", appears to drop the three named patterns, raises protein (1.2–1.6 g/kg) and dairy (3 servings, full-fat allowed), lowers grains (2–4 whole-grain servings at 2,000 kcal), keeps saturated fat at ≤10% of kcal, and adds per-meal added-sugar limits and "highly processed food" language. I could not verify most of the new table's numbers from the primary PDF.

### Cited Findings

**2020–2025 DGA (primary: [DGA 2020–2025 PDF](https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf), Appendix 3; [USDA CNPP Dietary Patterns](https://www.fns.usda.gov/cnpp/dietary-patterns))**
- [S]: the Healthy U.S.-Style pattern is "based on the types and proportions of foods Americans typically consume, but in nutrient-dense forms". The patterns are described in Appendix 3, and calorie needs in Appendix 2. Calorie levels run from 1,000 to 3,200 kcal in 200-kcal steps for ages 2 and over. — [USDA CNPP](https://www.fns.usda.gov/cnpp/dietary-patterns); [health.gov Appendix E3.1 Table A1](https://health.Gov/sites/default/files/2020-01/Appendix-E3-1-Table-A1.pdf)
- **Healthy U.S.-Style, ages 2+, daily amounts** [R, DGA 2020–2025 Appendix 3, Table A3-2; search did not return the table, so verify]:

  | kcal | 1000 | 1200 | 1400 | 1600 | 1800 | 2000 | 2200 | 2400 | 2600 | 2800 | 3000 | 3200 |
  |---|---|---|---|---|---|---|---|---|---|---|---|---|
  | Vegetables (cup-eq) | 1 | 1½ | 1½ | 2 | 2½ | 2½ | 3 | 3 | 3½ | 3½ | 4 | 4 |
  | Fruits (cup-eq) | 1 | 1 | 1½ | 1½ | 1½ | 2 | 2 | 2 | 2 | 2½ | 2½ | 2½ |
  | Grains (oz-eq) | 3 | 4 | 5 | 5 | 6 | 6 | 7 | 8 | 9 | 10 | 10 | 10 |
  | Dairy (cup-eq) | 2 | 2½ | 2½ | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 |
  | Protein foods (oz-eq) | 2 | 3 | 4 | 5 | 5 | 5½ | 6 | 6½ | 6½ | 7 | 7 | 7 |
  | Oils (g) | 15 | 17 | 17 | 22 | 24 | 27 | 29 | 31 | 34 | 36 | 44 | 51 |

  - Subgroups at 2,000 kcal [R]:
    - Vegetables per week: dark green 1½ cup-eq; red/orange 5½; beans, peas and lentils 1½; starchy 5; other 4.
    - Grains: whole grains ≥3 oz-eq/day and refined grains ≤3.
    - Protein per week: meats, poultry and eggs 26 oz-eq; seafood 8; nuts, seeds and soy 5.
    - "Limit on calories for other uses" is 240 kcal (12%) at 2,000 kcal.
    - Values at other calorie levels are not reproduced here and should be taken from Table A3-2.
- **Healthy Mediterranean-Style at 2,000 kcal** [R, Table A3-4]: the same as Healthy U.S.-Style except fruits 2½ cup-eq, dairy 2 cup-eq, protein 6½ oz-eq/day, and seafood about 15 oz-eq/week. Verify before use.
- **Healthy Vegetarian (lacto-ovo) at 2,000 kcal** [R, Table A3-6]:
  - Daily: vegetables 2½ cup-eq; fruits 2; grains 6½ oz-eq; dairy 3; protein foods 3½ oz-eq/day.
  - Protein per week: eggs 3 oz-eq; beans, peas and lentils 6; soy products 8; nuts and seeds 7.
  - The vegan adaptation substitutes fortified soy beverage and soy yogurt for dairy.
  - Verify all of these.
- **2020–2025 limits** [R]: added sugars <10% kcal from age 2 and none before age 2; saturated fat <10% kcal; sodium <2,300 mg/day for ages 14+; alcohol ≤2 drinks/day for men and ≤1 for women.

**2025–2030 DGA (released January 7, 2026, by USDA/HHS; primary: [DGA 2025–2030 PDF](https://www.realfood.gov/documents/DGA.pdf), [Daily Servings by Calorie Level PDF](https://cdn.realfood.gov/Daily%20Serving%20Sizes.pdf), [Scientific Foundation report](https://cdn.realfood.gov/Scientific%20Report.pdf))**
- Release date January 7, 2026 [S]. — [Medical Economics](https://www.medicaleconomics.com/view/-eat-real-food-what-physicians-need-to-know-about-the-new-u-s-dietary-guidelines-2025-2030); [National CACFP Association](https://www.cacfp.org/2026/01/08/2025-2030-dietary-guidelines-for-americans-released/); [MedlinePlus](https://medlineplus.gov/ency/article/002093.htm)
- **Calorie-level tables are retained.** The supplement *Daily Servings by Calorie Level* "includes 12 calorie levels intended for ages 2 and older, ranging from 1,000 to 3,200 calories per day". It was released alongside *The Scientific Foundation for the Dietary Guidelines for Americans, 2025–2030* and its appendices. [S, USDA FNS/CNPP page text] — [USDA CNPP Dietary Patterns](https://www.fns.usda.gov/cnpp/dietary-patterns); [realfood.gov Daily Servings PDF](https://cdn.realfood.gov/Daily%20Serving%20Sizes.pdf)
- **Named patterns.** The 2020–2025 edition offered 3 named patterns. The new tables are reported to be based on an "Eat Healthy Your Way" 2,000 kcal pattern instead of a pattern named Healthy U.S.-Style. [S, from a search summary drawing on the CSPI and FNS pages; wording not confirmed] — [CSPI "Uncompromised DGA" report](https://www.cspi.org/sites/default/files/2026-01/20260107_CSPI_uncompromisedDGA_report_4_FINAL.pdf); [USDA CNPP](https://www.fna.usda.gov/cnpp/dietary-patterns). I could not confirm whether the Mediterranean and Vegetarian patterns survive as separate tables.
- **Protein:** a goal of 1.2–1.6 g per kg of body weight per day, with protein prioritized at every meal. This is above the RDA of 0.8 g/kg. [S] — [The Conversation](https://theconversation.com/new-us-dietary-guidelines-recommend-more-protein-and-whole-milk-less-ultraprocessed-foods-272990); [Harvard Nutrition Source](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/)
  - Secondary sources report 3–4 protein servings/day at 2,000 kcal. One serving is described as 3 oz cooked meat, poultry or seafood, 1 egg, ½ cup beans, or 1 oz nuts. [S-2nd] — [dieticiansworldwide](https://dieticiansworldwide.com/blog/new-food-pyramid-explained/); [rockthenewfoodpyramid](https://rockthenewfoodpyramid.com/nutrition/daily-servings)
  - This serving definition is internally inconsistent: 3 oz of meat and 1 egg are not equivalent amounts of protein. **Verify the serving definitions in the primary PDF.**
- **Dairy:** 3 servings/day at 2,000 kcal, full-fat allowed, with no added sugars. This departs from the earlier low-fat/fat-free advice. [S] — [The Conversation](https://theconversation.com/new-us-dietary-guidelines-recommend-more-protein-and-whole-milk-less-ultraprocessed-foods-272990); [MedlinePlus](https://medlineplus.gov/ency/article/002093.htm)
- **Vegetables and fruits:** 3 servings of vegetables and 2 servings of fruit per day at 2,000 kcal, at roughly 1 cup per serving. [S-2nd; the official snippet did not show these numbers clearly] — [signalakron copy of the DGA](https://signalakron.org/wp-content/uploads/2026/02/Dietary_Guidelines_For_Americans.pdf); [rockthenewfoodpyramid](https://rockthenewfoodpyramid.com/nutrition/daily-servings)
- **Whole grains:** 2–4 servings/day, "adjusting as needed based on your individual caloric requirements". Refined grains and refined carbohydrates should be limited. [S, official PDF snippet] — [DGA 2025–2030 PDF](https://www.realfood.gov/documents/DGA.pdf); [Guideline Central](https://www.guidelinecentral.com/guideline/4984997/)
  - Secondary reproductions of the calorie-level chart give:
    - Protein 1–1½ servings at 1,000 kcal.
    - Dairy 2 servings at 1,000 kcal, rising to 3 servings from 1,600 kcal upward.
    - Vegetables from 1¼ servings (1,000 kcal) to 4¾ servings (3,000–3,200 kcal).
    - Fruit from 1 serving (1,000 kcal) to 2½ servings (2,800 kcal and above).

    [S-2nd] — [antiviscerafat.com reproduction](https://www.antiviscerafat.com/guides/daily-serving-sizes?lang=en)
  - I found no reliable full table of grains or protein servings at each calorie level.
- **Saturated fat:** the limit stays at ≤10% of total daily calories. [S] — [Harvard Nutrition Source](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/); [ACC](https://www.acc.org/latest-in-cardiology/articles/2026/01/27/16/22/how-do-the-2025-2030-dietary-guidelines-for-americans-measure-up-for-cardiovascular-health)
- **Added sugars:**
  - "No amount of added sugars or non-nutritive sweeteners is recommended or considered part of a healthy or nutritious diet". [S, quoted in a Guideline Central summary] — [Guideline Central](https://www.guidelinecentral.com/guideline/4984997/)
  - One meal should contain no more than 10 g of added sugars. [S-2nd, not found in the official snippet] — same source.
  - Snack limits: grain snacks ≤5 g added sugar per ¾ oz whole-grain equivalent; dairy snacks such as yogurt ≤2.5 g per ⅔ cup-equivalent. [S, official PDF snippet] — [DGA 2025–2030 PDF](https://www.realfood.gov/documents/DGA.pdf)
  - The 2025 advisory committee (DGAC) had proposed a stricter limit of <6% of kcal; the final text uses the per-meal framing. [S-2nd] — [Guideline Central](https://www.guidelinecentral.com/guideline/4984997/); [CACFP](https://www.cacfp.org/2026/01/08/2025-2030-dietary-guidelines-for-americans-released/)
  - Sources disagree on the age before which children should have no added sugar (under 2 vs under 10). [S-2nd, conflict]
- **Sodium:**
  - <2,300 mg/day for ages 14 and over; "highly active individuals may benefit from increased sodium intake to offset sweat losses". [S-2nd] — [Brown Health](https://www.brownhealth.org/be-well/2025-2030-dietary-guidelines-and-heart-health-what-know); [Guideline Central patient summary](https://www.guidelinecentral.com/guideline/4984997/patient-summary/4985021/)
  - One source gives <1,800 mg for ages 9–13. [S-2nd]
- **Highly processed foods:** advice to avoid "highly processed packaged, prepared, ready-to-eat, or other foods that are salty or sweet". Harvard calls this the first DGA to call out "highly processed foods" as a category, but finds the terminology "somewhat vague"; Stanford says the processed-food language lacks clarity. [S] — [Guideline Central](https://www.guidelinecentral.com/guideline/4984997/); [Harvard](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/); [Stanford](https://med.stanford.edu/nutrition/news/press/2025_2030_Dietary_Guidelines.html)
- **Alcohol:** "consume less alcohol for better overall health", with a list of people who should avoid it entirely. The numeric daily limits from 2020–2025 are not restated. [S-2nd] — [DLA Piper](https://www.dlapiper.com/en/insights/publications/2026/01/2025-2030-dietary-guidelines-for-americans-top-points); [CACFP](https://www.cacfp.org/2026/01/08/2025-2030-dietary-guidelines-for-americans-released/)
- **Pyramid graphic:** the new pyramid replaces MyPlate in public messaging. [S-2nd, news] — [U.S. News](https://health.usnews.com/wellness/food/articles/new-dietary-guidelines-for-americans-2025-2030-reimagining-the-food-pyramid); [myplate.food](https://myplate.food/realfood-gov)
- **Process:** instead of relying only on the DGAC's Scientific Report (Dec 2024), the departments commissioned a separate review, *The Scientific Foundation for the DGA 2025–2030*. [S] — [Harvard](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/); [DGAC Scientific Report](https://www.dietaryguidelines.gov/sites/default/files/2024-12/Scientific_Report_of_the_2025_Dietary_Guidelines_Advisory_Committee_508c.pdf)
  - The DGAC's own modeling still used modified Healthy U.S.-Style patterns. [S] — [DGAC simulations report](https://www.dietaryguidelines.gov/sites/default/files/2024-12/2025%20DGAC%20Simulations%20Report.pdf)

**Controversies** (these are critics' views, presented as views, not established fact)
- **ACC:** if the newly recommended amounts of animal protein and whole-fat dairy are adopted, saturated fat intake will exceed 10% of kcal. — [ACC](https://www.acc.org/latest-in-cardiology/articles/2026/01/27/16/22/how-do-the-2025-2030-dietary-guidelines-for-americans-measure-up-for-cardiovascular-health)
- **Harvard:**
  - The "healthy fats" guidance groups meat and full-fat dairy with plant fats.
  - Adding 1 Tbsp of butter (7 g saturated fat) or beef tallow (6 g), both suggested cooking fats, pushes the example pattern over the saturated-fat limit.
  - The guidelines ignore environmental and socioeconomic impacts.
  - Harvard credits progress on added sugar.

  — [Harvard](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/)
- **Stanford and a DGAC member:** the protein targets are hard to meet without exceeding the saturated-fat and sodium limits. — [Stanford](https://med.stanford.edu/nutrition/news/press/2025_2030_Dietary_Guidelines.html)
- **Academy of Nutrition and Dietetics:** "grave concerns" about the emphasis on butter, beef tallow, red meat and full-fat dairy. [S-2nd, reported] — [Stanford/GWU coverage](https://stop.publichealth.gwu.edu/LFD-jan26)
- **Physicians Committee for Responsible Medicine (PCRM) petition:** it alleges that 8 of the 9 Scientific Foundation authors received funding from the National Cattlemen's Beef Association or other industry groups. This is an advocacy group's allegation, not an adjudicated finding. — [GWU STOP](https://stop.publichealth.gwu.edu/LFD-jan26)
- **CSPI** published an alternative "Uncompromised DGA" on the same day. — [CSPI](https://www.cspi.org/sites/default/files/2026-01/20260107_CSPI_uncompromisedDGA_report_4_FINAL.pdf)

### Inferences
- For Kirby, the 2020–2025 Appendix 3 tables are still the most complete, internally consistent, nutrient-modeled set of food-group amounts. They have 12 calorie levels, subgroup amounts and oils in grams, and they underpin the Thrifty Food Plan (see the cost section). They are the safest default seed.
- The 2025–2030 *Daily Servings by Calorie Level* should be offered as an alternative "DGA 2025" template once its numbers are verified from the PDF. Its serving units appear to differ from the earlier cup-equivalents and ounce-equivalents (protein "servings" of about 3 oz), so the two editions cannot be compared column by column without converting units.
- The protein target of 1.2–1.6 g/kg combined with saturated fat ≤10% kcal is a real tension. An optimizer will expose it, since it has to select lean or plant proteins to satisfy both. That makes it a good check that Kirby's constraint set is consistent.
- Kirby's citations should carry the edition, because the two editions conflict on dairy fat, grain quantity and alcohol.

### Gaps
- The full 2025–2030 *Daily Servings by Calorie Level* table could not be read: the primary PDF was not fetchable and its search snippet was garbled. The grains and protein rows by calorie level, the serving-size definitions, and whether vegetarian or Mediterranean variants exist all remain unverified.
- The ≤10 g added sugar per meal figure is unconfirmed in the primary text.
- The 2020–2025 Appendix 3 numbers in the tables above are recalled, not verified this session. The Mediterranean and Vegetarian rows at calorie levels other than 2,000 are not reproduced.
- I found no information on any revisions or errata published between January and November 2026.

---

## Healthy Eating Index (HEI-2020) components and scoring standards

### Takeaway
HEI-2020 scores how closely a diet matches the 2020–2025 DGA, on a 0–100 scale. It has 13 components, and every standard is set per 1,000 kcal or as a percentage of energy, so each one converts directly into a linear constraint or a piecewise-linear term in the optimizer's objective.

### Cited Findings
- Primary reference: Shams-White et al., *J Acad Nutr Diet* 2023; 123(9):1280–1288; DOI [10.1016/j.jand.2023.05.015](https://doi.org/10.1016/j.jand.2023.05.015) [R]. Scoring tables: [NCI HEI-2020 Table 1](https://epi.grants.cancer.gov/hei/hei-2020-table1.html); [USDA "How the HEI is scored"](https://www.fns.usda.gov/cnpp/how-hei-scored).
- Scores between the maximum and minimum standards are prorated linearly. [S] — [NCI](https://epi.grants.cancer.gov/hei/hei-2020-table1.html)
- Sodium (10 points): full score at ≤1.1 g per 1,000 kcal; zero at ≥2.0 g per 1,000 kcal. [S] — [NCI](https://epi.grants.cancer.gov/hei/hei-2020-table1.html)
- Refined grains (10 points): full score at ≤1.8 oz-eq per 1,000 kcal; zero at ≥4.3. These standards are unchanged from HEI-2015. [S] — [NCI comparison](https://epi.grants.cancer.gov/hei/comparing.html)
- Fatty acids (10 points): scored on (PUFA+MUFA)/SFA; full score at ≥2.5; zero at ≤1.2. [S] — [NCI](https://epi.grants.cancer.gov/hei/hei-2020-table1.html)
- Remaining components [R, NCI HEI-2020 Table 1; not shown in snippets]:
  - Adequacy components (minimum score of zero at zero intake):
    - Total fruits: 5 points at ≥0.8 cup-eq per 1,000 kcal.
    - Whole fruits: 5 points at ≥0.4.
    - Total vegetables: 5 points at ≥1.1.
    - Greens and beans: 5 points at ≥0.2.
    - Whole grains: 10 points at ≥1.5 oz-eq.
    - Dairy: 10 points at ≥1.3 cup-eq.
    - Total protein foods: 5 points at ≥2.5 oz-eq.
    - Seafood and plant proteins: 5 points at ≥0.8 oz-eq.
  - Moderation components:
    - Added sugars: 10 points at ≤6.5% of energy; zero at ≥26%.
    - Saturated fats: 10 points at ≤8% of energy; zero at ≥16%.
  - Total: 100 points.
- HEI-Toddlers-2020 (ages 12–23 months) uses different standards, for example refined grains ≤1.5 / ≥3.4 oz-eq per 1,000 kcal and sodium ≤1.1 / ≥1.7 g. [S] — [NCI](https://epi.grants.cancer.gov/hei/comparing.html)

### Inferences
- Every HEI-2020 component standard is linear in nutrient or food-group amount per 1,000 kcal, so the score can be added to a mixed-integer model (piecewise-linear with a cap at the maximum). That makes HEI a defensible tie-breaker or secondary objective that is independent of the template.
- HEI-2020 is aligned with the 2020–2025 DGA (low-fat dairy, refined grains limited, saturated fat ≤8% for full points). It does not reflect the 2025–2030 shifts toward full-fat dairy, fewer grains and more protein. I found no evidence that NCI has issued a revision aligned with the 2025–2030 DGA.

### Gaps
- I did not see the full NCI table in a snippet; the adequacy values and the added-sugar and saturated-fat standards are recalled.
- I found no information on whether an HEI aligned with the 2025–2030 DGA is planned.

---

## Portfolio diet (Jenkins): components, amounts, and LDL evidence

### Takeaway
The Portfolio diet adds four cholesterol-lowering food groups (plant sterols, viscous fiber, soy or plant protein, nuts) to a diet low in saturated fat. Metabolically controlled trials show LDL reductions of about 29%, similar to a first-generation statin. Meta-analysis of trials pooling free-living advice and metabolic studies shows about 17%. It is a natural "LDL-lowering" overlay for Kirby and is vegan-compatible by design.

### Cited Findings
- **Jenkins et al., JAMA 2003; 290(4):502–510** (DOI [10.1001/jama.290.4.502](https://doi.org/10.1001/jama.290.4.502)) compared a dietary portfolio of cholesterol-lowering foods with lovastatin. [S, title] — [Ovid/JAMA record](https://www.ovid.com/journals/jama/fulltext/00005407-200307230-00025~effects-of-a-dietary-portfolio-of-cholesterol-lowering-foods)
  - [R]: 46 hyperlipidemic adults, 1 month, metabolic diets. LDL fell 8.0% on a very-low-saturated-fat control diet, 30.9% on control plus lovastatin 20 mg, and 28.6% on the Portfolio diet.
  - [R]: doses per 1,000 kcal were plant sterols 1.0 g (in margarine), soy protein 21.4 g, viscous fiber 9.8 g (oats, barley, psyllium, okra, eggplant) and almonds 14 g.
  - A related crossover in the same participants reported about 33% LDL reduction on the statin and about 29.6% on Portfolio at 4 weeks. [S] — [McMaster record](https://experts.mcmaster.ca/scholarly-works/411627)
  - The search did not confirm the 28.6% figure, so it is flagged.
- **Typical daily amounts as now taught** [R, from Jenkins group and Canadian Cardiovascular Society materials; not confirmed in search]: plant sterols about 2 g/day; viscous fiber 10–25 g/day; soy or other plant protein 35–50 g/day; nuts about 45 g/day (about 1.5 oz); and, in later versions, monounsaturated fat (for example olive or canola oil, avocado) at about 13% of energy. All of this sits within a diet low in saturated fat and dietary cholesterol.
- **Jenkins et al., JAMA 2011; 306(8):831–839** (DOI [10.1001/jama.2011.1202](https://doi.org/10.1001/jama.2011.1202)) [R]: 351 participants at 4 Canadian centres, 6 months of free-living dietary advice. LDL fell about 13.8% with intensive counselling and about 13.1% with routine counselling, vs about 3.0% on low-saturated-fat advice alone.
- **Chiavaroli et al., Prog Cardiovasc Dis 2018; 61(1):43–53** (DOI [10.1016/j.pcad.2018.05.004](https://doi.org/10.1016/j.pcad.2018.05.004)): meta-analysis of 7 controlled trials, 439 participants. [S] — [National Geographic](https://www.nationalgeographic.com/health/article/portfolio-diet-heart-disease-cholesterol); [U of Toronto news](https://www.utoronto.ca/news/portfolio-diet-helps-lower-many-risk-factors-heart-disease-u-t-study-finds)
  - LDL reduction was about 17%. [S-2nd; the search could not tie this figure firmly to the paper] — [News-Medical](https://www.news-medical.net/health/Portfolio-Diet-Evidence-Based-Steps-to-Reduce-LDL-Cholesterol.aspx)
  - [R]: LDL −0.73 mmol/L, with reductions in non-HDL cholesterol, apoB, triglycerides, BP and CRP; estimated 10-year CHD risk −13%; certainty of evidence rated high for LDL (GRADE).
  - U of Toronto describes an LDL reduction of about 30% when combined with a low-saturated-fat diet. [S] — [U of Toronto](https://www.utoronto.ca/news/portfolio-diet-helps-lower-many-risk-factors-heart-disease-u-t-study-finds)
- [R, not checked]: the Canadian Cardiovascular Society dyslipidemia guidelines endorse Portfolio-style diets. No US government body publishes Portfolio servings by calorie level.

### Inferences
- Portfolio is best treated as an **overlay of additional constraints**, not as a full template.
  - Minimums such as nuts ≥45 g/day, soy or plant protein ≥35–50 g/day, and viscous-fiber foods (oats, barley, beans, psyllium) high enough to supply ≥10 g/day of viscous fiber, all scaled per 1,000 kcal.
  - These sit on top of a DASH or Healthy U.S.-Style base with saturated fat ≤7% kcal.
- Plant sterols at 2 g/day are hard to reach from generic whole foods (typical intake is a few hundred mg). It requires fortified spreads or supplements, which may sit outside Kirby's "generic foods" scope. Flag this as optional.
- Suggested evidence grade for LDL lowering: A (randomized controlled trials plus meta-analysis). For hard outcomes: C, since the support is from cohorts using Portfolio scores and I have no randomized outcome trials to cite.

### Gaps
- The exact daily amounts and the 28.6% LDL figure were not confirmed against the JAMA papers this session.
- I found no cost data specific to Portfolio.

---

## Cost: the Thrifty Food Plan's relationship to DGA patterns, and DASH cost studies

### Takeaway
The USDA Thrifty Food Plan (TFP) 2021 is itself an optimization model, the same type of tool Kirby is building. It requires market baskets to meet the Healthy U.S.-Style food-group amounts and nutrient standards at minimum deviation from current consumption. The 2021 reevaluation raised the TFP cost by 21%. Evidence that DASH costs more comes mainly from observational studies, which I could not verify this session.

### Cited Findings
- The TFP was reevaluated in 2021 using updated food price, food composition and consumption data and the 2020–2025 DGA. Its nutritional basis includes the Healthy U.S.-Style food-group quantities. Consumption data came from 2013–16 and price data from 2015–16, inflated to current dollars with CPI. The reevaluation found that the cost of a "nutritious, practical, cost-effective diet is 21% higher than the current Thrifty Food Plan". [S] — [USDA, Thrifty Food Plan: what it is and why it matters](https://www.usda.gov/about-usda/news/blog/thrifty-food-plan-what-it-and-why-it-matters); [USDA FNS TFP 2021 summary (Nevada copy)](https://www.dpbh.nv.gov/uploadedFiles/dpbhnvgov/content/Programs/OFS/GCFS_Meetings/2022/Thrifty%20Food%20Plan%202021.pdf)
- A GAO review found that USDA conducted the reevaluation without key project-management elements in place. The next reevaluation is anticipated in 2026. [S] — [GAO-23-105450](https://www.gao.gov/assets/d23105450.pdf)
- Monthly cost reports for the TFP are published by USDA FNS. [S] — [FNS Cost of Food, Nov 2021](https://fns-prod.azureedge.us/sites/default/files/media/file/CostofFoodNov2021Thrifty.pdf)
- [R, not confirmed]: the TFP 2021 cost was $835.57/month for a reference family of four (June 2021 dollars).
- [R, not confirmed]: the 2025 budget reconciliation law reportedly requires future TFP reevaluations to be cost-neutral.
- [R, not confirmed]:
  - Monsivais et al. (*Am J Prev Med* 2015) found UK diets most consistent with DASH cost about 18% more than the least consistent.
  - Rao et al. (*BMJ Open* 2013) meta-analysis: the healthiest diets cost about $1.50 per person per day more than the least healthy.

### Inferences
- The TFP is the best-documented precedent for Kirby's design: a mixed-integer or quadratic model, Healthy U.S.-Style food-group targets, DRI/UL constraints, and a cost cap. The TFP 2021 technical report's constraint list would be a strong source for Kirby to cite.
- Because the TFP is built on the 2020–2025 Healthy U.S.-Style pattern, a "low budget" mode seeded from that pattern can cite USDA evidence that it is achievable at TFP cost. No such evidence exists yet for the 2025–2030 servings. The higher protein and full-fat dairy in the 2025–2030 servings will likely cost more, though this is untested.

### Gaps
- I could not verify the $835.57 TFP figure, current 2026 TFP costs, the status of a 2026 reevaluation, or the DASH cost studies.
- I found no US cost study of the 2025–2030 pattern.

---

## Compatibility with high-protein lifters, vegans and low budgets

### Takeaway
None of the three templates is designed for high-protein lifters. DASH supplies about 18% of energy from protein, and the 2025–2030 DGA target of 1.2–1.6 g/kg reaches the low end of sports-nutrition ranges. Vegans are served well by Portfolio and by the vegetarian pattern with fortified soy in place of dairy. Low budgets are best served by the Healthy U.S.-Style pattern, which has a USDA cost precedent.

### Cited Findings
- DASH protein is about 18% of energy (Mellen target), roughly 90 g/day at 2,000 kcal. [R, Mellen index; see the DASH section]
- The 2025–2030 DGA protein goal is 1.2–1.6 g/kg/day. [S] — [The Conversation](https://theconversation.com/new-us-dietary-guidelines-recommend-more-protein-and-whole-milk-less-ultraprocessed-foods-272990)
- Critics say these protein levels strain the saturated-fat and sodium limits. [S] — [Stanford](https://med.stanford.edu/nutrition/news/press/2025_2030_Dietary_Guidelines.html); [ACC](https://www.acc.org/latest-in-cardiology/articles/2026/01/27/16/22/how-do-the-2025-2030-dietary-guidelines-for-americans-measure-up-for-cardiovascular-health)
- DGA 2020–2025 Healthy Vegetarian pattern [R]: it is lacto-ovo, and it notes that vegans can substitute fortified soy beverage and soy yogurt for dairy.
- The original 2003 Portfolio diet was vegan, built on soy foods, viscous fiber, almonds and sterol margarine. [R, Jenkins 2003]

### Inferences
- **Lifters:** seed from Healthy U.S.-Style or DASH, then raise the protein-foods and dairy constraints to the user's target (for example 1.6–2.2 g/kg). Hold saturated fat ≤10% kcal by favouring legumes, soy, poultry, fish, eggs and nonfat dairy. DASH's 2,600–3,100 kcal columns, which allow 1 serving of nuts and legumes per day and up to 9 oz of lean meat, give the most room. Label this "outside the pattern's evidence base" with a lower grade.
- **Vegans:** Portfolio is natively vegan. For DASH and Healthy U.S.-Style, replace the dairy group with fortified soy milk or soy yogurt and the meat group with legumes, tofu and nuts. Watch B12, which has no whole-food vegan source, as well as calcium, vitamin D, iodine and EPA/DHA in the DRI constraints.
- **Low budgets:** use the 2020–2025 Healthy U.S.-Style pattern with the TFP as the cost benchmark. Within DASH, the large fruit and vegetable servings (8–10/day at 2,000 kcal) drive cost, and canned and frozen forms are allowed in the NHLBI serving definitions.

### Gaps
- I found no trial data on DASH or Portfolio adapted for high protein.
- I found no costed vegan DGA basket.
