# Conventional food wisdom: broad sweep and Kirby coverage check

Scope: a breadth-first list of practical food-choice rules from mainstream consumer authorities and traditional practice, each checked against what Kirby already ships. Protein quality, oxalate/phytate, contaminants and herbs/spices are covered by other researchers. They appear here only as one-line pointers.

**Method and access notes (read first)**
- Kirby inventory read on 2026-12-03:
  - `data/food-pairings.json`: 110 tips (boost-01..24, block-01..25, prep-01..27, store-01..23, safety-01..11) and myths myth-01..43.
  - `data/health-dimensions.json`: 17 dimensions.
  - `src/rules/alerts.ts`: alert IDs.
  - `docs/SPEC.md` §5.1, §5.2, §5.12, §6.
  - `src/engine/quality.ts`: the HEI-2020 gate, including Whole grains, Refined grains, Sodium and "Whole fruits" (juice excluded).
  - `src/engine/labels.ts`: the nutrient list.
  - `data/foods.curated.yaml`: 95 foods.
- What the engine already models, relevant to this sweep:
  - **Limits:** sodium ≤ 2,300 mg as a hard limit; added sugar < 10% kcal; saturated fat < 10% kcal (soft).
  - **Targets:** fiber ≥ 14 g/1,000 kcal; potassium (DRI AI, counted except in scope mode); choline, folate, B12 and vitamin D DRIs; EPA+DHA soft target of 250–500 mg/day; ≥ 30 plants/week (opt-in).
  - **Template rules:** red and processed meat ≤ 350 g/week; olive or canola oil as the main fat; added oils capped at 1.5× the pattern; fruit and vegetables have soft floors at half the pattern; juice is capped at 1 cup/day through maxGPerDay.
  - **Not modelled:** no ALA, linoleic acid, trans fat, dietary cholesterol or per-meal structure (the meal view is parked, SPEC §1.4).
  - **Food set:** the 95 foods include no sugary drinks, sweets or snack foods. Higher-sodium items are salted peanut butter, salted butter, ham-deli, canned beans, white bread and iodized salt.
- **Blocked hosts in this session** (ENOTFOUND, so not fetched): nhs.uk, canada.ca, aafp.org, usda.gov, odphp.health.gov, realfood.gov, dlapiper.com.
  - The 2025–2030 DGA wording therefore comes from search-result snippets and from Harvard's critique, which was fetched.
  - These must be re-verified against the DGA PDF (https://www.realfood.gov/documents/DGA.pdf) before anything is encoded.
  - For NHS Eat Well, eatright.org and Canada's Food Guide, the rules listed come from search snippets only or are marked as gaps.
- **Grading:**
  - A = authoritative body or strong meta-analyses.
  - B = consistent human studies.
  - C = lab/animal or a single small study.
  - folk/myth = contradicted.
- **Action types:**
  - **model:** changes what counts toward a target.
  - **limit:** a cap.
  - **round-out:** spend leftover Balanced-basket budget on a helper food.
  - **explain only:** text, with no change to the basket.
- **Priority** = how often a cheap optimizer basket would violate or miss the rule:
  - H = likely in most Cheapest-week baskets.
  - M = sometimes.
  - L = rarely, or not applicable to Kirby's food set.

---

## Q1. What practical food-choice rules do mainstream authorities teach, and which does Kirby already cover?

### Takeaway
Most nutrient-level rules are already in Kirby: sodium, added sugar, saturated fat, fiber, the DRIs, the EPA/DHA target and the red/processed meat cap. Kirby also has many prep and storage tips. The gaps that matter for a least-cost basket are at the food-form and food-choice level:
- whole vs refined grains: the cheapest week will pick enriched white rice, bread and pasta;
- sodium coming in through convenience forms (salted peanut butter, deli ham, canned beans, salted butter);
- unsaturated-for-saturated swaps and the 2025–2030 DGA full-fat dairy tension;
- nuts and seafood frequency for non-pregnant adults;
- B12 from fortified foods or supplements after age 50;
- per-meal protein distribution;
- vegetable subgroup and colour variety;
- the folic-acid rule for anyone who could become pregnant (Kirby only alerts once pregnant);
- an honest "what the cheapest week leaves out" explanation.

The 2025–2030 DGA, released 2026-01-07, changes several consumer rules: protein 1.2–1.6 g/kg, 3 servings of dairy including full-fat, "no amount" of added sugar is recommended, avoid highly processed foods, and B12 for people 65+. Harvard says several of these conflict with the retained 10% saturated-fat cap.

### Cited Findings

**Source-level facts (used in the table below)**
- **DGA 2025–2030 release and themes.** The DGA 2025–2030 were released January 7, 2026. They emphasize prioritizing protein, limiting "highly processed foods" (a category named for the first time) and cutting added sugar. The USDA fact sheet wording is: "avoid highly processed packaged, prepared, ready-to-eat, or other foods that are salty or sweet". — [AJMC, Jan 7 2026](https://www.ajmc.com/view/usda-and-hhs-update-dietary-guidelines-to-encourage-real-food-less-sugar); [USDA DGA fact sheet (search snippet; host blocked)](https://www.usda.gov/sites/default/files/documents/dga-fact-sheet.pdf)
- **DGA 2025–2030 protein.** Protein at every meal, 1.2–1.6 g/kg/day (AAFP summary, search snippet). — [AAFP 2026 (blocked; snippet)](https://www.aafp.org/pubs/afp/issues/2026/0700/practice-guidelines-dietary-guidelines.html). Harvard says this is 50–100% above the prior minimum, that the guidance doesn't distinguish protein sources, and that many Americans already eat enough. — [Harvard Nutrition Source, Jan 9 2026](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/)
- **DGA 2025–2030 added sugar.**
  - "No amount" of added sugar or non-nutritive sweetener is considered part of a healthy diet.
  - Meals should contain no more than 10 g of added sugar, replacing the old 10%-of-kcal (about 50 g) limit.
  - Children should avoid added sugar until age 10.
  - Sources: [Harvard Nutrition Source](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/); [AJMC](https://www.ajmc.com/view/usda-and-hhs-update-dietary-guidelines-to-encourage-real-food-less-sugar)
- **DGA 2025–2030 product-level caps.** Product caps are tied to the FDA "healthy" claim, for example dairy snacks such as yogurt ≤ 2.5 g added sugar per ⅔ cup-eq (search snippet). — [USDA DGA fact sheet (blocked)](https://www.usda.gov/sites/default/files/documents/dga-fact-sheet.pdf)
- **DGA 2025–2030 dairy.** 3 servings/day for 2,000 kcal, including full-fat dairy with no added sugars (search snippet). The AHA still encourages low-fat and fat-free dairy. — [Harvard Nutrition Source](https://nutritionsource.hsph.harvard.edu/dietary-guidelines/)
- **DGA 2025–2030 saturated fat.**
  - The 10%-of-kcal cap is retained, about 22 g on 2,000 kcal.
  - Harvard's example: whole milk (5 g), ¾ cup full-fat Greek yogurt (6 g) and 1 oz cheddar (6 g) already total 17 g. One tablespoon of butter (7 g) or tallow (6 g) then breaks the cap.
  - The pyramid shows steak, cheese, whole milk and butter, while the text says "Limit butter" and to limit red meat and cheese.
  - Stanford calls the guidelines internally inconsistent on saturated fat.
  - Sources: [Harvard Nutrition Source](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/); [Stanford Nutrition](https://med.stanford.edu/nutrition/news/press/2025_2030_Dietary_Guidelines.html)
- **DGA 2025–2030 grains.** Whole grains 2–4 servings/day, adjusted for calories; refined grains and refined carbohydrates should be limited. — [DGA 2025–2030 PDF, via Kirby's earlier notes](https://www.realfood.gov/documents/DGA.pdf). The 2020–2025 rule was "at least half of total grains should be whole grains". — [DGA 2020–2025](https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf)
- **DGA 2025–2030 older adults.** It is "especially important for older adults (age 65 and over) to prioritize vitamin B12". People 71+ "may benefit from discussing vitamin B12 supplementation… even if dietary intake appears adequate" (search snippet of the DGA adults PDF). — [ODPHP DGA adults PDF (blocked; snippet)](https://odphp.health.gov/sites/default/files/2026-10/dga-adults.pdf)
- **DGA 2025–2030 alcohol.** "Consume less alcohol for better overall health". The numeric limits from 2020–2025 are not restated, and Harvard calls the advice too vague to act on. — [Harvard Nutrition Source](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/)
- **Plant oils over butter and tropical fats.** Frank Hu: soybean and canola oil "have been shown to lower LDL cholesterol and cardiovascular risk" compared with butter, coconut oil and palm oil. Olive oil holds about 2 g saturated fat per tablespoon and little of the essential fatty acids. — [Harvard Nutrition Source](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/)
- **Lentils vs steak.** A 4 oz sirloin has about 33 g protein and 5 g saturated fat. A cup of cooked lentils has about 18 g protein, 15 g fiber and almost no saturated fat. — [Harvard Nutrition Source](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/)
- **WHO healthy diet fact sheet.** — [WHO fact sheet](https://www.who.int/news-room/fact-sheets/detail/healthy-diet)
  - Fruit and vegetables at least 400 g/day; fresh, frozen and canned all count if there is no added sugar or excess salt.
  - Fiber at least 25 g/day.
  - Free sugars < 10% of energy, with < 5% giving extra benefit; limit fruit juice, which has free sugars even when unsweetened.
  - Do not replace sugar with non-sugar sweeteners.
  - Total fat ≤ 30% of energy; saturated fat < 10%; trans fat < 1%.
  - Steam or boil rather than fry. Replace butter, lard and ghee with polyunsaturated-rich oils (soybean, canola, corn, safflower, sunflower). Choose reduced-fat dairy and lean meats, and trim visible fat.
  - Salt < 5 g/day (about 2 g sodium). Don't put salt or salty sauces on the table, limit salty snacks, and use iodized salt.
  - Potassium at least 3,510 mg/day. Low-sodium salt substitutes help people not at risk of hyperkalaemia.
  - Protein at 10–15% of energy is generally enough, and shifting toward plant protein away from red meat may benefit health.
- **Harvard Healthy Eating Plate.** — [Harvard Healthy Eating Plate](https://nutritionsource.hsph.harvard.edu/healthy-eating-plate/)
  - Drink water, tea or coffee with little or no sugar; avoid sugary drinks.
  - Limit milk and dairy to 1–2 servings/day and juice to one small glass/day.
  - Fill half the plate with vegetables and fruit, in a variety of colours; potatoes and fries don't count.
  - Fill a quarter with whole grains, limiting white rice and white bread.
  - Fill a quarter with healthy protein (fish, poultry, beans, nuts); limit red meat and cheese; avoid bacon, cold cuts and processed meat.
  - Use olive or canola oil; limit butter; avoid trans fat.
- **AHA on older adults.** — [AHA News, Dec 18 2024](https://www.heart.org/en/news/2024/12/18/the-changing-nutritional-needs-of-older-adults-and-how-to-meet-them)
  - "Make every calorie count": choose nutrient-dense, lower-calorie foods.
  - Protein 5–6.5 oz-eq/day, but people 71+ average about 4.5 oz, and about half of women and 30% of men 71+ fall short.
  - Vitamin D rises from 15 to 20 µg at 71+.
  - Calcium is 1,200 mg for women 51+ and men 71+.
  - B12 absorption declines with age, so fortified foods help.
  - Thirst declines with age, so drink plenty of unsweetened fluids.
- **CDC folic acid.** Every woman who could become pregnant should get 400 µg folic acid daily, starting at least 1 month before conception, because neural tube defects form in the first weeks of pregnancy, often before a woman knows she is pregnant. Fortified cereals and corn masa flour contribute. — [CDC, Folic Acid: Sources and Recommended Intake](https://www.cdc.gov/folic-acid/about/intake-and-sources.html); [CDC Folic Acid: Facts for Clinicians](https://www.cdc.gov/folic-acid/hcp/clinical-overview/index.html)

**Primary-study facts (Europe PMC)**
- **Linoleic acid.** The AHA science advisory supports omega-6 (linoleic) intake of at least 5–10% of energy and says reducing it would more likely raise CHD risk than lower it. — [Harris et al., Circulation 2009, PMID 19171857](https://europepmc.org/article/MED/19171857). A meta-analysis of prospective cohorts found higher dietary linoleic acid linked to lower CHD risk. — [Farvid et al., Circulation 2014, PMID 25161045](https://europepmc.org/article/MED/25161045). The direction of effect is from my knowledge of these papers; the titles were verified.
- **Protein distribution.** Spreading protein evenly across 3 meals (about 30 g each) gave about 25% higher 24-h muscle protein synthesis than a skewed, dinner-heavy pattern in healthy adults (small crossover study). — [Mamerow et al., J Nutr 2014, PMID 24477298](https://europepmc.org/article/MED/24477298)
- **Nuts.** A dose-response meta-analysis found about 28 g/day nuts associated with lower CVD, cancer and all-cause mortality. — [Aune et al., BMC Med 2016, PMID 27916000](https://europepmc.org/article/MED/27916000)
- **Whole grains.** A dose-response meta-analysis found about 90 g/day whole grains associated with lower CVD and all-cause mortality. — [Aune et al., BMJ 2016, PMID 27301975](https://europepmc.org/article/MED/27301975)
- **Sugar-sweetened beverages.** Associated with type 2 diabetes and metabolic syndrome in a meta-analysis. — [Malik et al., Diabetes Care 2010, PMID 20693348](https://europepmc.org/article/MED/20693348)
- **Ultra-processed diets.** In an inpatient RCT, an ultra-processed diet led to about 500 kcal/day more ad-libitum intake and weight gain than an unprocessed diet matched for presented nutrients. — [Hall et al., Cell Metab 2019, PMID 31105044](https://europepmc.org/article/MED/31105044)
- **Eggs.** Moderate egg intake (up to 1/day) was not associated with CVD in 3 US cohorts plus an updated meta-analysis. — [Drouin-Chartier et al., BMJ 2020, PMID 32132002](https://europepmc.org/article/MED/32132002)
- **Breakfast.** In an RCT meta-analysis, adding breakfast did not aid weight loss; breakfast eaters had slightly higher total energy intake. — [Sievert et al., BMJ 2019, PMID 30700403](https://europepmc.org/article/MED/30700403)
- **Time-restricted eating.** In the TREAT RCT, 16:8 time-restricted eating gave no significant weight loss over 12 weeks vs a consistent-meal control. — [Lowe et al., JAMA Intern Med 2020, PMID 32986097](https://europepmc.org/article/MED/32986097)
- **Fruit juice.** 100% juice intake was associated with small weight gain in Women's Health Initiative women. — [Auerbach et al., Prev Med 2018, PMID 29330029](https://europepmc.org/article/MED/29330029)
- **Salt substitution.** The SSaSS trial (Neal et al., NEJM 2021) found that a 75% NaCl / 25% KCl salt substitute lowered stroke, cardiovascular events and death. — editorial verified: [Ingelfinger, NEJM 2021, PMID 34459568](https://europepmc.org/article/MED/34459568). The trial's own PMID was not retrieved; the findings are from my knowledge of the trial. A later trial in stroke survivors: [Ding et al., JAMA Cardiol 2025, PMID 39908026](https://europepmc.org/article/MED/39908026).
- **Potassium caution for kidney disease.** NIDDK tells people with CKD to use herbs and spices instead of potassium-based salt substitutes. — [NIDDK, via Kirby's earlier notes](https://www.niddk.nih.gov/health-information/kidney-disease/chronic-kidney-disease-ckd/eating-nutrition)
- **Caffeine.** 400 mg/day is "an amount not generally associated with negative effects" in healthy adults. — [FDA, Spilling the Beans](https://www.fda.gov/consumers/consumer-updates/spilling-beans-how-much-caffeine-too-much). Already in health-dimensions (slp-01).

#### Candidate catalogue (prioritized; H items first within each category)

Legend for **Kirby**:
- `tip-id`, `alert-id` or `§` = already covered.
- **NEW** = not covered.
- **PARTIAL** = the engine does it implicitly but the user is never told, or it only covers some users.

**A. Nutrient balance and swaps**

| # | One-line rule | Authority (source above) | Grade | Kirby | Action | Pri |
|---|---|---|---|---|---|---|
| 1 | Keep sodium ≤ 2,300 mg/day (WHO: ≤ 2,000 mg) | DGA; WHO | A | §5.1 hard limit; HEI Sodium component | limit (done) | — |
| 2 | Eat more potassium (fruit, vegetables, beans, dairy) to offset sodium; WHO ≥ 3,510 mg | WHO; DASH | A | §5.1 potassium DRI counted (off in scope mode) | model (done); **NEW** explain line on the sodium:potassium "why" | M |
| 3 | Reduce sodium through food *forms*: unsalted nuts, no-salt-added canned goods, less deli meat | WHO; Harvard Plate | A | **PARTIAL**: prep-22 (rinse beans) and store-07 (NSA tomatoes); no NSA variants in the food set. Salted PB, salted butter and ham-deli are in the set | model: add NSA/unsalted variants as foods; explain why a salted item was chosen | H |
| 4 | Low-sodium salt substitute (KCl blend) for people without kidney disease or K-sparing drugs | WHO; SSaSS (NEJM 2021) | A (efficacy) / A caution (CKD) | **NEW** | explain only (CKD/medication gate required; Kirby has no condition data, see scope.condition) | L |
| 5 | Don't put salt on the table; salt at the end of cooking | WHO | B | **NEW** | explain only | M |
| 6 | Saturated fat < 10% kcal | DGA 2020 and 2025; WHO; AHA | A | §5.1 soft, high weight | limit (done) | — |
| 7 | Swap butter, lard and tropical oils for soybean, canola or olive oil (the replacement matters, not just the cut) | WHO; Harvard (Hu) | A | §5.2 template "olive or canola as main fat"; butter (salted) is in the set | model (done via template); **NEW** explain line when butter appears | M |
| 8 | Don't fear omega-6 linoleic acid: ≥ 5–10% energy is cardioprotective | AHA 2009 advisory; Farvid 2014 | A | **NEW** (no LA target; health-dimensions mention omega-6 only in passing) | explain only (and myth row M3) | L |
| 9 | Get ALA (walnuts, flax, canola, soy) to meet the AI (1.1/1.6 g) | NASEM DRI | A | **NEW**: no ALA target in labels.ts; flax and walnut exist as foods | model (add ALA AI target) | M |
| 10 | Avoid industrial trans fat (< 1% energy) | WHO; Harvard | A | N/A: no partially hydrogenated foods in the set (US PHO ban 2018) | explain only | L |
| 11 | Added sugar: DGA 2025 "no amount recommended", ≤ 10 g per meal; WHO < 10%, ideally < 5% | DGA 2025; WHO | A | §5.1 < 10% kcal (SPEC flags re-verification against 2025–2030) | limit: consider tightening to WHO 5%. The current set has few sugary foods (fortified cereal, peaches in juice, flavored items) | M |
| 12 | Don't swap sugar for non-nutritive sweeteners | WHO; DGA 2025 | A (WHO conditional rec) | **NEW** | explain only | L |
| 13 | Free sugars include honey, syrups and fruit juice | WHO | A | **PARTIAL**: juice is capped (maxGPerDay 1 cup) and excluded from HEI Whole fruits; juice sugar is not counted as added/free sugar | model: count juice sugar as free sugar, or keep the cap and explain | M |
| 14 | Total fat 20–35% (AMDR); WHO ≤ 30% | NASEM; WHO | A | macro.outside_amdr; §5.1 fat floor 20% | done | — |
| 15 | Dietary cholesterol: no numeric limit, but "as little as possible within a healthy pattern" (DGA 2020) | DGA 2020; Drouin-Chartier 2020 | A/B | **NEW** (eggs are in the set, uncapped) | explain only (eggs up to about 1/day not linked to CVD) | L |
| 16 | Shift some protein from red meat to plants and fish | WHO; Harvard | A | §5.2 red/processed ≤ 350 g/week; cancer dimension | limit (done) | — |
| 17 | Avoid processed meat (bacon, cold cuts) | Harvard; WHO/IARC | A | §5.2 extra penalty; ham-deli is in the set. Contaminants researcher covers this | limit (done); explain when ham-deli is chosen | M |

**B. Fiber and grains**

| # | One-line rule | Authority | Grade | Kirby | Action | Pri |
|---|---|---|---|---|---|---|
| 18 | At least half of grains whole (2025: 2–4 servings of whole grains/day) | DGA 2020 and 2025; Aune 2016 | A | **PARTIAL**: HEI gate scores Whole grains and Refined grains; template groups grain_whole/grain_refined act only as a tie-breaker. **Cheapest week (2% cost slack) will typically pick enriched white rice, pasta and bread** | model: a whole-grain floor (e.g. ≥ 50% of grain oz-eq) as a soft target above cost, or round-out in Balanced mode; explain in "what Cheapest week leaves out" | **H** |
| 19 | Enriched refined grains still supply folic acid, iron and B vitamins; keep some if whole grains dominate (whole grains usually aren't fortified with folic acid) | DGA 2020 (enrichment); CDC (fortified masa/cereal) | A | store-17 (fortified grains as backstop); prep-17 (don't rinse enriched rice) | explain only | M |
| 20 | Fiber 14 g/1,000 kcal (WHO ≥ 25 g) | NASEM; WHO | A | §5.1 | done | — |
| 21 | Increase fiber gradually and drink more water as you do | AND/eatright and NHS consumer advice (not fetched: hosts blocked) | B (consumer consensus) | SPEC §6: "fiber ramp-up" planned for v1.5 | explain only: trigger when plan fiber exceeds the user's stated current intake by a lot | **H** (cheap baskets are bean- and oat-heavy) |
| 22 | Mix fiber types: soluble (oats, barley, beans) for LDL; insoluble (bran, vegetables) for regularity | FDA authorized claims (beta-glucan); NIH | A | boost-16 (beta-glucan); gut dimension | explain only | L |
| 23 | Psyllium and medicines 2 h apart | — | A | block-10 | done | — |
| 24 | Choose breads with whole grain listed first; "multigrain" and "wheat" aren't whole grain | DGA consumer label tips (2020) | A | **NEW** | explain only (shopping-list note on whole-wheat-bread) | M |
| 25 | Rotate grains (rice, oats, barley, bulgur, quinoa, corn) | DGA variety; Kirby store-23 | B | store-23 | done | — |

**C. Fruit, vegetables and variety**

| # | One-line rule | Authority | Grade | Kirby | Action | Pri |
|---|---|---|---|---|---|---|
| 26 | Half the plate fruit and vegetables; ≥ 400 g/day (WHO) | WHO; Harvard; MyPlate | A | §5.2 soft floors at **half** of the pattern amounts | model: Balanced mode could raise toward the full pattern amount as a round-out | **H** |
| 27 | Eat across vegetable subgroups: dark green, red/orange, beans, starchy, other | DGA pattern | A | **PARTIAL**: depends on template subgroup rows (veg_starchy is visible in templates.ts); a cheap basket leans on cabbage, carrots, potatoes and frozen mixed vegetables | model: subgroup soft floors; explain | **H** |
| 28 | "Eat the rainbow": colour variety | Harvard Plate | B | 30-plants target (opt-in, §5.1) | explain only | M |
| 29 | Potatoes and fries don't count as vegetables | Harvard Plate | B (Harvard; DGA counts potatoes as starchy vegetables) | Kirby follows DGA (veg_starchy) | explain only: note the disagreement | M |
| 30 | Whole fruit over juice; juice ≤ 1 small glass | Harvard; WHO; DGA | A | juice capped at 1 cup/day; HEI Whole fruits | done | — |
| 31 | Frozen and canned count; pick no salt or sugar added and fruit packed in water or juice, not syrup | WHO; DGA | A | store-01, store-07; peaches in 100% juice in the set | done (add explicit "juice/water not syrup" line when user prices are scanned) | L |
| 32 | Drain and rinse canned beans (about 40% less sodium) | — | B | prep-22 | done; **NEW**: is the canned-bean sodium in the model already the drained, rinsed value? (black-beans-canned is not labelled "drained") | M |
| 33 | Include a vitamin C fruit or vegetable daily (no body store) | NIH ODS | A | DRI target | done | — |
| 34 | Dark leafy greens for folate, vitamin K, vitamin A | WHO (vitamin A) | A | DRIs; block-05 (calcium) | done via DRIs | — |

**D. Protein, satiety and meal structure**

| # | One-line rule | Authority | Grade | Kirby | Action | Pri |
|---|---|---|---|---|---|---|
| 35 | Protein at every meal; about 25–30 g/meal for muscle (older and active adults) | DGA 2025; Mamerow 2014 | B (C for the exact split) | **NEW** (no meal view; musc-* claims exist) | explain only; a meal view is parked | M |
| 36 | DGA 2025 protein 1.2–1.6 g/kg | DGA 2025 | A (official), contested by Harvard/Stanford | §5.1 levels (Standard 0.8 default) | explain: state that Kirby's default is the RDA and that DGA 2025 suggests more; offer the Active level. **Decision needed** | M |
| 37 | Vary protein sources: fish, poultry, beans, nuts, eggs; protein quality and complementarity (other researcher) | Harvard | A | protein.complementary; boost-10; myth-05 | done | — |
| 38 | Eat fish ≥ 2×/week (about 8 oz), mostly oily | DGA; AHA | A | §5.1 EPA+DHA soft target; HEI quality check "≥ 3 servings fish"; seafood floor only for pregnancy | model: a soft seafood floor for all omnivores/pescatarians in Balanced mode | **H** (canned tuna is cheap, so EPA/DHA may be met by one food; diversity exempt) |
| 39 | A handful of unsalted nuts most days (about 28 g) | Aune 2016; Mediterranean | A/B | **PARTIAL**: nuts in the set and template nuts_seeds; no floor | round-out | M |
| 40 | Legumes several times a week | Harvard; WHO | A | template legumes; cheap baskets already include them | done (implicit) | — |
| 41 | Protein and fiber increase satiety; lower energy density helps weight control | Hall 2019 (UPF); consumer guidance | B | "More filling" parked (SPEC §1.4) | explain only | L |
| 42 | Breakfast is optional for weight; skipping is fine if needs are met | Sievert 2019 BMJ | A (RCT meta) | **NEW** (myth row) | explain only | L |
| 43 | Older adults: "make every calorie count" (nutrient-dense foods) | AHA 2024; DGA | A | DRIs scale to calories | explain only | L |

**E. Beverages**

| # | One-line rule | Authority | Grade | Kirby | Action | Pri |
|---|---|---|---|---|---|---|
| 44 | Water as the default drink; avoid sugary drinks | Harvard; WHO; Canada's Food Guide | A | N/A: no sugary drinks in the food set | explain only | L |
| 45 | Coffee and tea, unsweetened, are fine; caffeine ≤ 400 mg | FDA; Harvard | A | slp-01, prep-24, block-01 | done | — |
| 46 | Limit milk to 1–2 servings (Harvard) vs 3 servings, full-fat OK (DGA 2025) | Harvard vs DGA 2025 | conflict | Kirby uses milk-1pct and DGA pattern dairy | explain only: **official sources disagree**; cite DGA 2025 and Harvard per SPEC §6.1 | M |
| 47 | Fortified soy milk is the only plant milk counted as dairy-equivalent | DGA 2020 | A | soy-milk-fortified in set; store-19 | done | — |
| 48 | Alcohol: less is better; DGA 2025 gives no numeric limit | DGA 2025; AHA 2023 | A | block-21 (folate/thiamin) | explain only | L |
| 49 | Older adults: drink regularly even without thirst | AHA 2024 | B | **NEW** | explain only (age ≥ 65) | L |

**F. Fortified foods worth choosing**

| # | One-line rule | Authority | Grade | Kirby | Action | Pri |
|---|---|---|---|---|---|---|
| 50 | Iodized salt for the salt you do use | WHO | A | store-18; vegan.iodine; salt-iodized food | done | — |
| 51 | Folic acid 400 µg/day for anyone who could become pregnant, from fortified foods or a supplement, starting ≥ 1 month before conception | CDC/USPSTF | A | **PARTIAL**: pregnancy.folate fires only when pregnant; "could become pregnant" exists as a profile state (used for seafood). The folate DRI counts DFE from all food but does not require *folic acid* | model: a folic-acid sub-target (fortified cereal, enriched grains, masa) for the could-become-pregnant profile, or an explain alert | **H** |
| 52 | Over 50: get B12 mainly from fortified foods or supplements (crystalline B12) | NASEM DRI (the B12 RDA note); DGA 2025 (65+); AHA 2024 | A | **NEW**: the B12 target counts meat and dairy B12 equally for every age | model: for age ≥ 51 count only fortified/supplement B12 toward a share, or alert | **H** |
| 53 | Vitamin D is hard to meet from food: fatty fish, fortified milk, UV mushrooms | NASEM; AHA 2024 | A | store-16; DRI; infeasible.nutrient | done | — |
| 54 | Fortified cereal as a cheap micronutrient backstop | — | B | store-17 | done | — |
| 55 | Calcium-fortified OJ or calcium-set tofu for non-dairy eaters | DGA | A | OJ fortified, tofu in set | done | — |

**G. Life-stage rules**

| # | One-line rule | Authority | Grade | Kirby | Action | Pri |
|---|---|---|---|---|---|---|
| 56 | Pregnancy: choline (AI 450 mg; eggs are the top source); most prenatals lack it | NASEM; DGA 2020 | A (AI) | DRI choline target counted | explain: "eggs chosen for choline" | M |
| 57 | Pregnancy: iodine 220 µg, prenatal with iodine | NASEM; ATA | A | prenatal dose includes 150 µg iodine (§5.13) | done | — |
| 58 | Pregnancy: 8–12 oz low-mercury fish | FDA/EPA | A | §5.2 floor and cap; seafood.lifestage | done | — |
| 59 | Pregnancy: avoid listeria-risk foods | FDA/CDC | A | pregnancy.foodsafety; household.pregnancy | done | — |
| 60 | Women 51+ and men 71+: calcium 1,200 mg; vitamin D 20 µg at 71+ | NASEM; AHA 2024 | A | DRI by age group | done | — |
| 61 | Older adults: higher protein (1.0–1.2 g/kg, PROT-AGE) | ESPEN/PROT-AGE (in health-dimensions musc-*) | B | **PARTIAL**: default Standard 0.8 | model: default the Active level at ≥ 65 | M |
| 62 | Women of reproductive age: iron 18 mg plus vitamin C pairing | NASEM | A | DRI; boost-01; plant.iron | done | — |

**H. Food safety habits (beyond safety-01..11)**

| # | One-line rule | Authority | Grade | Kirby | Action | Pri |
|---|---|---|---|---|---|---|
| 63 | Clean, separate, cook, chill (the four steps) | FDA/USDA | A | safety-03 partially | explain only | L |
| 64 | Don't wash raw chicken (spreads bacteria) | USDA FSIS | A | **NEW** (chicken in set; safety-09 is about produce) | explain only | M |
| 65 | Thaw in the fridge, cold water or microwave, never on the counter | USDA FSIS | A | **NEW** (frozen fish and vegetables in set) | explain only | M |
| 66 | Leftovers within 3–4 days; reheat to 165 °F | USDA FSIS | A | safety-04 | done | — |
| 67 | Avoid raw milk | FDA | A | **NEW** (an FDA raw-milk URL exists in the earlier notes) | explain only | L |

**I. Budget wisdom**

| # | One-line rule | Authority | Grade | Kirby | Action | Pri |
|---|---|---|---|---|---|---|
| 68 | Dried beans are about a third the price of canned | USDA ERS | A | store-02, store-08 | done | — |
| 69 | Frozen produce is cheaper, keeps and wastes less | USDA ERS | A | store-01, store-02 | done | — |
| 70 | Store brands are typically cheaper with equivalent nutrition | consumer guidance (no authoritative source fetched) | B | **NEW** (prices are ERS/BLS averages) | explain only | M |
| 71 | Whole chicken or bone-in thighs cost less per gram of meat than breasts | USDA ERS/BLS prices | B | **PARTIAL**: thighs in set, no whole chicken; refusePct supports it | model: add whole chicken / bone-in thighs | M |
| 72 | Compare unit prices, not package prices | consumer guidance | B | price-per-gram engine; trip stage | done (engine) | — |
| 73 | Plan meals, use leftovers, cook in batches to cut waste | MyPlate "Shop Simple" | B | perishable.period; storage.ts | done | — |
| 74 | Buy seasonal produce | consumer guidance | B | **NEW** (prices are static averages) | explain only | L |
| 75 | Oats, eggs, peanut butter, cabbage, carrots, bananas and canned fish are among the cheapest nutrient sources | ERS | B | engine discovers these | done | — |

**J. Food processing level**

| # | One-line rule | Authority | Grade | Kirby | Action | Pri |
|---|---|---|---|---|---|---|
| 76 | Limit highly processed, packaged, ready-to-eat foods | DGA 2025; Hall 2019 | A (DGA) / B (trial) | **PARTIAL**: the food set is mostly minimally processed; the health-dimensions file mentions UPF; fortified cereal, white bread, deli ham and PB are "processed" | explain only (no FDA UPF definition yet) | L |
| 77 | Read labels for sodium and added sugar (5% DV low / 20% DV high) | FDA | A | **NEW** | explain only (user-entered products) | M |

**K. Cultural combinations with a nutritional rationale (breadth; depth by others)**

| # | One-line rule | Authority | Grade | Kirby | Action | Pri |
|---|---|---|---|---|---|---|
| 78 | Mexican: corn nixtamalized with lime plus beans (niacin, calcium) | — | B | boost-09 (other researcher) | done | — |
| 79 | Mediterranean: olive oil with vegetables and legumes; tomato with oil | — | B | boost-06; prep-12 | done | — |
| 80 | Japanese: fermented soy, seaweed (iodine variable), fish | — | B | vegan.iodine (seaweed) | done | — |
| 81 | South Asian: dal plus rice plus yogurt; lemon on dal | — | B | boost-10; boost-01 | done | — |
| 82 | Fermented foods: yogurt, kefir, kimchi, sauerkraut | DGA 2025 mentions them (snippet; unverified) | B/C | boost-20; safety-11 | explain only | L |
| 83 | Eat meals with others; cook at home more | Canada's Food Guide (not fetched) | B | **NEW** | explain only | L |

### Inferences
- **Items that most affect a Cheapest-week basket** (marked H):
  - #18 whole-grain share;
  - #26/#27 half-pattern vegetable floors and subgroups;
  - #38 seafood frequency outside pregnancy;
  - #51 folic acid before pregnancy;
  - #52 B12 form for adults over 50;
  - #21 fiber ramp-up;
  - #3 sodium-carrying convenience forms.
- **Best candidates for "what the cheapest week leaves out" text:** these are exactly the rules the cost stage trades away, because the targets are already met at lower cost. The 2% cost slack in Cheapest week means template tie-breakers rarely act.
- **Two modelling gaps are cheap to close:**
  - an ALA AI target, as the DRI data is already in NASEM tables;
  - an age-gated B12 rule.
- **The 2025–2030 DGA shifts on full-fat dairy, protein 1.2–1.6 g/kg and the 10 g/meal added-sugar limit** create explicit disagreement with Harvard, AHA and WHO. SPEC §6.1 already says to "cite the most current US authority and say so" where official sources disagree. The protein default and dairy fat level need an owner decision. My inference is to keep the 10% saturated-fat cap, which both DGA editions retain, and treat full-fat dairy as user-selectable.

### Gaps
- No DGA 2025–2030 primary text was fetched (realfood.gov, odphp.health.gov and usda.gov are blocked here). Unconfirmed: the 2,300 mg sodium wording, the exact "10 g added sugar per meal" text, the fermented-food mention and the vegetable/fruit serving counts.
- NHS Eat Well (8 tips, 6 g salt, 6–8 glasses of fluid), Canada's Food Guide habits, Dietitians of Canada and eatright.org could not be fetched (hosts blocked). Rules attributed to them (#21, #44, #83) rely on consensus knowledge, not fetched text.
- No authoritative source was found for "store brands are nutritionally equivalent" (#70).
- The SSaSS trial (Neal 2021) PMID was not retrieved; only the accompanying editorial was verified.
- Not checked in code: whether the canned-bean nutrient row is the drained-and-rinsed value (#32), and whether template subgroups enforce dark-green or red/orange vegetables (#27).

---

## Q2. Which popular "wisdom" is a myth or overstated and should be explicitly not adopted? (excluding myth-01..43)

### Takeaway
About 12 additional myths are worth adding. The strongest-evidence ones contradict common grocery decisions:
- seed oils as harmful;
- egg and cholesterol fear;
- breakfast being needed for weight control;
- time-restricted eating beating calorie control;
- 100% juice as equal to fruit;
- sweeteners as a healthy sugar swap;
- "more protein is always better";
- sea salt being healthier than iodized salt;
- moderate alcohol being heart-protective.

### Cited Findings

| # | Myth | Verdict | Grade | Source |
|---|---|---|---|---|
| M1 | "Seed oils (soybean, canola) are toxic and inflammatory; cook in butter or tallow" | Myth: they lower LDL and CVD risk vs butter | A | [Harris 2009 AHA advisory](https://europepmc.org/article/MED/19171857); [Farvid 2014](https://europepmc.org/article/MED/25161045); [Harvard (Hu), 2026](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/) |
| M2 | "Eggs raise heart risk; keep under 300 mg cholesterol/day" | Overstated: about 1 egg/day not linked to CVD; the numeric limit was dropped | B | [Drouin-Chartier 2020 BMJ](https://europepmc.org/article/MED/32132002) |
| M3 | "Breakfast is the most important meal / kick-starts metabolism for weight loss" | Not supported in RCTs | A | [Sievert 2019 BMJ](https://europepmc.org/article/MED/30700403) |
| M4 | "When you eat (16:8) matters more than what or how much" | Overstated: no extra weight loss in TREAT | B | [Lowe 2020 JAMA IM](https://europepmc.org/article/MED/32986097) |
| M5 | "100% fruit juice is as good as fruit" | Myth: it is free sugar; the limit is 1 small glass | A | [WHO](https://www.who.int/news-room/fact-sheets/detail/healthy-diet); [Harvard Plate](https://nutritionsource.hsph.harvard.edu/healthy-eating-plate/); [Auerbach 2018](https://europepmc.org/article/MED/29330029) |
| M6 | "Diet sweeteners are the healthy way to cut sugar" | Not recommended by WHO or DGA 2025 | A | [WHO](https://www.who.int/news-room/fact-sheets/detail/healthy-diet); [Harvard on DGA 2025](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/) |
| M7 | "Honey, agave or maple syrup are healthier than sugar" | Myth: all count as free/added sugar | A | [WHO](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) (free-sugar definition) |
| M8 | "More protein is always better" | Overstated: needs vary, most adults meet them, and the source matters | A/B | [Harvard 2026](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/); [Stanford](https://med.stanford.edu/nutrition/news/press/2025_2030_Dietary_Guidelines.html) |
| M9 | "Sea salt / pink salt is healthier than table salt" | Myth: same sodium, usually not iodized | A (iodized-salt rec) | [WHO](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) |
| M10 | "A drink a day is good for your heart" | Overstated: DGA 2025 says less is better; AHA 2023 scoring docked moderate-alcohol advice | A | [Harvard on DGA 2025](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/); [AHA Circulation 2023](https://www.ahajournals.org/doi/10.1161/CIR.0000000000001146) |
| M11 | "Full-fat dairy and butter are now officially healthy, so saturated fat doesn't matter" | Overstated: DGA 2025 keeps the 10% cap | A | [Harvard 2026](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/) |
| M12 | "Potatoes count as your vegetable" | Contested: DGA counts them as starchy vegetables, Harvard does not | conflict | [Harvard Plate](https://nutritionsource.hsph.harvard.edu/healthy-eating-plate/) |
| M13 | "Everything processed is bad (including frozen or canned vegetables, fortified cereal)" | Overstated: WHO counts frozen and canned produce; fortification fills gaps | A | [WHO](https://www.who.int/news-room/fact-sheets/detail/healthy-diet); [CDC folic acid](https://www.cdc.gov/folic-acid/about/intake-and-sources.html) |
| M14 | "Drink 8 glasses of water a day" | Overstated: needs vary and food supplies water | B | Gap: Yamada et al. doubly-labelled-water work found only as a preprint ([PPR313122](https://europepmc.org/article/PPR/PPR313122)); the Science 2022 paper was not retrieved |

### Inferences
- M1, M2, M5, M9 and M11 bear directly on Kirby's food set (canola oil, eggs, OJ, iodized salt, butter/milk). They are the most useful additions to `myths[]`.
- M4 and M3 matter only if a meal view or timing feature is built.

### Gaps
- No authoritative source was fetched for "8 glasses" (M14), "gluten-free is healthier", "eat every 2–3 hours to stoke metabolism" or "carbs at night cause weight gain". They are left out rather than graded.
