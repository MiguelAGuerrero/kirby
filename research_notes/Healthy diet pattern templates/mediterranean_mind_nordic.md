# Mediterranean, MIND and Nordic dietary patterns as starting templates for Kirby

Method note for the report writer: the session network blocked direct fetches of pmc.ncbi.nlm.nih.gov and www.nejm.org (DNS "ENOTFOUND", meaning outside allowed domains). Everything below comes from web-search result summaries of primary sources, abstracts and secondary coverage. I did not read full texts. Items marked **[recalled, verify]** come from my own knowledge of the primary paper. I could not confirm them in a fetched source during this session, so they need a check against the cited DOI before they become an encoded rule. Search date: 2026-11-27.

---

## 1. Quantified definitions: servings and frequencies per food group (MEDAS, Trichopoulou MDS, aMED, MIND, Nordic)

### Takeaway
The best "template-ready" definitions are the PREDIMED 14-item MEDAS and the MIND 15-component score. Both use **absolute** cutoffs (for example ≥4 tbsp olive oil/day, ≥3×30 g nuts/week, ≥6 servings/week of green leafy vegetables), so they translate directly into optimizer constraints. The Trichopoulou MDS and aMED use **cohort-median** cutoffs. They are not portable as absolute targets, but they tell you the direction of each food group. The Nordic pattern is best encoded from Nordic Nutrition Recommendations 2023 (NNR2023) gram targets plus the 6-food Healthy Nordic Food Index (HNFI) food list.

### Cited Findings

**PREDIMED 14-item Mediterranean Diet Adherence Screener (MEDAS)**: 1 point per item, total 0–14 ([Schröder et al., J Nutr 2011, "A short screener is valid…", repository copy](https://diposit.ub.edu/items/5e6a18d6-4941-45de-b794-026ff61affc8/full); [Martínez-González et al., PLoS ONE 2012](https://doaj.org/article/f2a30639ca204df882ff1d8e89da3534))
- Item 1: olive oil is the main culinary fat → 1 point — [diposit.ub.edu PDF](https://diposit.ub.edu/dspace/bitstream/2445/44014/1/621816.pdf)
- Item 2: olive oil ≥4 tbsp/day, counting frying, salads and meals eaten out — [diposit.ub.edu PDF](https://diposit.ub.edu/dspace/bitstream/2445/44014/1/621816.pdf)
- Item 3: vegetables ≥2 servings/day — same source. **[recalled, verify]** 1 serving = 200 g, with at least one serving raw or as salad.
- Item 4: fruit ≥3 units/day — same source
- Item 5: red meat, hamburger or processed meat <1 serving/day — same source. **[recalled, verify]** serving = 100–150 g.
- Item 6: butter, margarine or cream <1 serving/day — same source. **[recalled, verify]** serving = 12 g.
- Item 7: sweetened or carbonated drinks <1/day — same source
- Item 8: wine ≥7 glasses/week — same source. **Kirby should exclude this item** (see Q6).
- Item 9: legumes ≥3 servings/week — same source. **[recalled, verify]** serving = 150 g.
- Item 10: fish or shellfish ≥3 servings/week — same source. **[recalled, verify]** 100–150 g fish or 200 g shellfish.
- Item 11: commercial (not homemade) sweets or pastries, below a weekly limit. The search summary gave "<2/week". My recollection of Schröder 2011 is "<3/week". **Conflict: verify.** — [diposit.ub.edu PDF](https://diposit.ub.edu/dspace/bitstream/2445/44014/1/621816.pdf)
- Item 12: nuts, peanuts included, ≥3 servings/week, 1 serving = 30 g — same source
- Item 13: **[recalled, verify]** preferentially eat chicken, turkey or rabbit instead of veal, pork, hamburger or sausage. The table returned by search skipped this item.
- Item 14: dishes seasoned with sofrito (tomato, garlic, onion or leek simmered in olive oil) ≥2/week — same source
- Validity: the MEDAS score correlated with the full-FFQ PREDIMED score (r = 0.52; ICC = 0.51) — [Schröder 2011 via search of diposit.ub.edu](https://diposit.ub.edu/items/5e6a18d6-4941-45de-b794-026ff61affc8/full)
- Score bands used in analyses: ≥10 vs ≤7 points. In a 2012 PREDIMED analysis, scoring ≥10 was associated with lower odds of a waist-to-height ratio above 0.6 (adjusted OR 0.68 in women, 0.66 in men). These are study comparison groups, not official cutoffs — [Martínez-González 2012, PLoS ONE](https://doaj.org/article/f2a30639ca204df882ff1d8e89da3534)
- PREDIMED intervention dose **[recalled, verify against NEJM 2018 DOI 10.1056/NEJMoa1800389]**: the EVOO arm received about 1 L/week of extra-virgin olive oil per household. The nut arm received 30 g/day of mixed nuts (15 g walnuts, 7.5 g hazelnuts, 7.5 g almonds). Neither arm had a calorie target. — [Harvard Nutrition Source summary of the republication](https://nutritionsource.hsph.harvard.edu/2018/06/22/predimed-retraction-republication)

**Trichopoulou Mediterranean Diet Score (MDS), NEJM 2003**
- Scale 0–9. 22,043 Greek adults (EPIC-Greece). Each 2-point increase → HR 0.75 (95% CI 0.64–0.87) for total mortality over a median 44 months (275 deaths) — [NEJM 2003;348:2599-2608 PDF](https://www.nejm.org/doi/pdf/10.1056/nejmoa025039); [AAFP summary](https://www.aafp.org/pubs/afp/issues/2003/1115/p2043.html)
- Individual components were generally not significantly associated with mortality on their own. The exception was the MUFA:SFA ratio, which means the benefit comes from the overall pattern — [NEJM 2003 PDF mirror](https://www.direct-ms.org/wp-content/uploads/2018/01/Med-diet-and-survival.pdf)
- Scoring **[recalled, verify]**: sex-specific cohort medians. 1 point for intake at or above the median of vegetables, legumes, fruits and nuts, cereals, fish, and the MUFA:SFA ratio. 1 point for intake below the median of meat and dairy. Alcohol scores 1 point at 10–50 g/day for men and 5–25 g/day for women.

**Alternate Mediterranean Diet score (aMED), Fung (Harvard cohorts)**
- 9 components, 1 point each: vegetables (excluding potatoes), fruit, nuts, legumes, whole grains, fish, MUFA:SFA ratio (at or above the cohort median = 1), red and processed meat (below the median = 1), alcohol (5–15 g/day = 1) — [WHI aMED documentation](https://www.whi.org/doc/f60_aMed_ReadMe_inv.pdf); [review table, PMC4887142](https://pmc.ncbi.nlm.nih.gov/articles/PMC4887142/table/T6)
- Cutpoints are medians computed separately for each study population, and in some cohorts separately by sex. An energy-standardised variant (aMED-e) exists — [WHI aMED documentation](https://www.whi.org/doc/f60_aMed_ReadMe_inv.pdf)
- Note: WHI cites Fung et al., Circulation 2009 for the score. **[recalled, verify]** It was first described in Fung et al., Am J Clin Nutr 2005;82:163-73.

**MIND diet score (Morris et al., Alzheimer's & Dementia 2015; DOI 10.1016/j.jalz.2014.11.009)**
- 15 components: 10 "brain-healthy" groups and 5 "unhealthy" groups. Each component scores 0, 0.5 or 1, for a maximum of 15 — [PubMed 25681666](https://pubmed.ncbi.nlm.nih.gov/25681666/); [Wiley abstract](https://alz-journals.onlinelibrary.wiley.com/doi/abs/10.1016/j.jalz.2014.11.009)
- Full-point cutoffs confirmed in search results, mostly from secondary sources:
  - green leafy vegetables ≥6 servings/week
  - berries ≥2 servings/week
  - whole grains ≥3 servings/day
  - poultry (not fried) ≥2 servings/week
  - beans >3 meals/week
  - butter and stick margarine <1 tbsp/day
  - cheese <1 serving/week
  - fried or fast food <1/week
  - pastries and sweets <5 servings/week (5–6 = 0.5; ≥7 = 0)

  Sources: [Salad Power table](https://www.saladpower.com/blogs/answers/what-is-the-mind-diet); [U.S. News MIND page](https://health.usnews.com/best-diet/mind-diet); [U.S. POINTER MIND baseline paper](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11715855/)
- Conflicts: one secondary source gives berries ≥5/week and leafy greens ≥7/week ([wellness.alibaba.com](https://wellness.alibaba.com/nutrition/what-is-the-mind-diet-score-)). This source is low quality and contradicted by the others. Bean cutoffs are quoted as either ">3" or "≥4 meals/week" ([search summary of saladpower/eathealthy365](https://eathealthy365.com/what-foods-are-in-the-mind-diet-a-complete-guide/)).
- Full scoring grid **[recalled from Morris 2015 Table 1, verify]**:

| Component | 0 points | 0.5 points | 1 point |
|---|---|---|---|
| Green leafy vegetables | ≤2/wk | >2 to <6/wk | ≥6/wk |
| Other vegetables | <5/wk | 5 to <7/wk | ≥1/day |
| Berries | <1/wk | 1/wk | ≥2/wk |
| Nuts | <1/mo | 1/mo to <5/wk | ≥5/wk |
| Olive oil | not primary oil | — | primary oil |
| Butter/margarine | >2 tbsp/day | 1–2 tbsp/day | <1 tbsp/day |
| Cheese | ≥7/wk | 1–6/wk | <1/wk |
| Whole grains | <1/day | 1–2/day | ≥3/day |
| Fish (not fried) | rarely | 1–3/mo | ≥1/wk |
| Beans | <1/wk | 1–3/wk | >3/wk |
| Poultry (not fried) | <1/wk | 1/wk | ≥2/wk |
| Red meat and products | ≥7/wk | 4–6/wk | <4/wk |
| Fried/fast food | ≥4/wk | 1–3/wk | <1/wk |
| Pastries and sweets | ≥7/wk | 5–6/wk | <5/wk |
| Wine | >1/day or never | 1/mo–6/wk | 1 glass/day |

- Secondary sources disagree on whether wine counts as a scored "healthy" group or is optional — [search summary](https://www.saladpower.com/blogs/answers/what-is-the-mind-diet). In the original score it is a scored item (**[recalled, verify]**).

**Nordic pattern**
- HNFI (Olsen et al., J Nutr 2011) uses 6 traditional foods scored 0–6: fish, cabbage, rye bread, oatmeal, apples and pears, root vegetables. Cutoffs are sex-specific medians from the Danish Diet, Cancer and Health cohort — [PubMed 21346102](https://pubmed.ncbi.nlm.nih.gov/21346102/); [ScienceNordic](https://www.sciencenordic.com/denmark-food-nutrition/eat-nordic-food-and-live-longer/1459840)
- NNR2023 food-based quantities ([NNR2023 report PDF](https://pub.norden.org/nord2023-003/nord2023-003.pdf); [Norden news release](https://www.norden.org/en/news/less-meat-more-plant-based-here-are-nordic-nutrition-recommendations-2023)):
  - fish 300–450 g/week, of which ≥200 g fatty fish
  - red meat ≤350 g/week, and "considerably lower" for environmental reasons
  - processed meat as low as possible
  - whole grains ≥90 g/day
  - an overall "predominantly plant-based diet high in vegetables, fruits, berries, pulses, potatoes and whole grains"
  - no gram target for legumes ("eat more")
- The healthy Nordic diet used in trials favours plant foods, fish, eggs and vegetable fats (rapeseed/canola oil). It has less meat, dairy fat, sweets and alcohol, more fibre and less sodium — [Today's Dietitian Nordic Diet webinar slides](https://assets.todaysdietitian.com/marketing/webinars/2021/nordicdiet/Presentation.pdf); [HEART UK New Nordic Diet](https://www.heartuk.org.uk/dietary-patterns/new-nordic-diet)

### Inferences
- For Kirby constraints, I propose MEDAS items 1–7 and 9–14 (13 items, wine dropped) plus the MIND full-point cutoffs as the "Mediterranean/MIND core". Expressed per week at about 2,000 kcal:
  - olive oil as the only added fat, with a min and max range (see Q5 on calories)
  - vegetables ≥14 servings/week, of which green leafy ≥6
  - fruit ≥21 units/week, berries ≥2
  - legumes ≥3–4 × 150 g
  - fish ≥3 × 100–150 g (MEDAS) or ≥1 (MIND)
  - nuts ≥3–5 × 30 g
  - whole grains ≥3 servings/day
  - poultry ≥2/week preferred over red meat
  - red/processed meat <4 servings/week (MIND) and <1/day (MEDAS)
  - butter/cream <1 tbsp/day
  - cheese <1/week (MIND only; MEDAS has no cheese rule, so this is a real choice between the two scores)
  - sweets <3–5/week
  - sugar-sweetened beverages <1/day
- MIND's "cheese <1/week" and Trichopoulou's "dairy below median" are in tension with high-protein users, who rely on dairy. Treat dairy limits as adjustable, not hard.
- The Nordic template differs from the Mediterranean one mainly in its fat source (rapeseed/canola instead of olive oil) and its staples (rye and oats, cabbage and root vegetables, apples and pears, berries, fatty fish). Many of these are cheap in the US, so a Nordic-style template could double as a budget template. This is an inference that needs price data.
- MDS and aMED are median-based. They are not portable as absolute targets and should only supply the direction of each group (more or less).

### Gaps
- MEDAS serving sizes in grams, and the exact sweets cutoff (<2 or <3/week), could not be confirmed from a fetched primary text.
- The full MIND scoring grid, including 0.5-point tiers and serving sizes, was not confirmed from the primary text. The PMC full text (PMC4532650) was blocked.
- I found no calorie-level-specific serving tables for any of the three patterns. These scores are frequency-based and not scaled to energy. The Oldways Mediterranean pyramid and U.S. DGA "Healthy Mediterranean-Style Dietary Pattern" tables by calorie level were not retrieved. Those DGA tables are probably the best source for calorie-scaled templates.
- No primary gram-based protocol for the NOPA/OPUS New Nordic Diet (Mithril et al. 2012) was retrieved.

---

## 2. Health outcome evidence and its strength

### Takeaway
The Mediterranean pattern has the strongest evidence of the three. It has two large RCTs with hard CVD endpoints (PREDIMED, primary prevention, flawed randomisation; CORDIOPREV, secondary prevention), the older Lyon secondary-prevention trial, and consistent cohort data. Cochrane still rates certainty as only low to moderate. MIND's benefit is observational only: its 3-year RCT (Barnes, NEJM 2023) was null against a calorie-restricted control diet. Nordic RCTs show modest improvements in risk factors (LDL, weight, insulin sensitivity) but no hard-endpoint trial.

### Cited Findings

**PREDIMED (primary prevention, Spain)**
- NEJM retracted the 2013 paper on 13 June 2018 because of randomisation irregularities. These included household members enrolled without randomisation and, at one site, whole clinics allocated rather than individuals. NEJM published a corrected reanalysis at the same time — [Harvard Nutrition Source](https://nutritionsource.hsph.harvard.edu/2018/06/22/predimed-retraction-republication); [phys.org](https://m.phys.org/news/2018-06-predimed-trial-retraction-reboot-mediterranean.html)
- Republished results (NEJM 2018;378:e34, DOI 10.1056/NEJMoa1800389): composite of MI, stroke and CV death
  - EVOO arm HR 0.69 (95% CI 0.53–0.91), 96 events
  - nuts arm HR 0.72 (95% CI 0.54–0.95), 83 events
  - control (reduced-fat advice) 109 events

  Source: [DocWire summary](https://docwirenews.com/post/revised-estimates-primary-prevention-of-cardiovascular-disease-with-the-mediterranean-diet); [NEJM Journal Watch](https://clinician.nejm.org/nejm-jw.NA46968)
- Critics, including a BMJ commentary by Agarwal and Ioannidis, argue the protocol deviations raise further questions. Some describe the republished work as partly non-randomised — [Hilda Bastian, BMJ blog](https://blogs.bmj.com/bmj/2018/06/22/hilda-bastian-a-mediterranean-diet-trials-retraction-and-republication-leaves-a-trail-of-questions/); [Wikipedia: Predimed](https://en.wikipedia.org/wiki/Predimed)
- **[recalled, verify]** Population: 7,447 people aged 55–80 at high CV risk, but without CVD at baseline. Median follow-up 4.8 years.

**Lyon Diet Heart Study (secondary prevention, France)**
- 605 patients after a first MI (mean age 54, 91% men). 302 were allocated to a Mediterranean-type diet: more bread, cereals, fruit, vegetables, legumes and fish, less meat, and butter and cream replaced by a canola-based margarine rich in oleic acid and alpha-linolenic acid (ALA). Mean follow-up about 4 years. Final report: Circulation 1999;99:779–785 — [Circulation 1999 (Lyon)](https://www.ahajournals.org/doi/10.1161/01.cir.99.6.733); [Marquette e-publication](https://epublications.marquette.edu/cgi/viewcontent.cgi?article=1145&context=nursing_fac)
- Reported a ~72–73% relative reduction in recurrent cardiac death plus nonfatal MI. I could not confirm the primary figure (secondary source). — [forwardfamilymedicine](https://www.forwardfamilymedicine.com/lifestyle/nutrition/mediterranean-diet-evidence/)
- Caveats: the trial was unblinded, and the many differences between arms confound attribution to any one component, such as ALA — [Circulation 2001 Lyon correspondence](https://www.ahajournals.org/doi/10.1161/01.cir.103.13.1823)

**CORDIOPREV (secondary prevention, Lancet 2022)**
- 1,002 patients with coronary heart disease, 7 years of follow-up. Major CV events: 17.3% on the Mediterranean diet vs 22.2% on a low-fat diet. Adjusted HR 0.719 (95% CI 0.541–0.957) to 0.753 (0.568–0.998) across models. The benefit was mainly in men; women showed no difference, possibly because that subgroup was underpowered — [TCTMD](https://www.tctmd.com/news/mediterranean-diet-bests-low-fat-secondary-prevention-cordioprev); [Healio](https://www.healio.com/news/cardiology/20220510/mediterranean-diet-better-than-lowfat-plan-for-secondary-cv-prevention-cordioprev); [Lancet PDF mirror](https://www.colesterolfamiliar.org/web2015/wp-content/uploads/2022/07/Mediterranean-diet-and-secondary-prevention-CVD-CORDIOPREV-Lancet2022.pdf)

**Cochrane systematic review (Rees et al. 2019, CD009825)**
- 30 RCTs (22 primary prevention, 8 secondary). Moderate-quality evidence for fewer strokes in primary prevention. Low-quality evidence for lower total and CVD mortality in secondary prevention. Moderate-quality evidence of improved risk factors in primary prevention. "Still some uncertainty" — [PubMed 30864165](https://pubmed.ncbi.nlm.nih.gov/30864165/); [DOAJ abstract](https://doaj.org/article/904d7421cd2c404e934f284517c4736e)

**Cohort evidence for the Mediterranean pattern**
- Trichopoulou 2003: each 2-point MDS increase → HR 0.75 for all-cause mortality. AAFP's summary also reports 33% lower CHD mortality and 24% lower cancer mortality per 2 points — [NEJM 2003 PDF](https://www.nejm.org/doi/pdf/10.1056/nejmoa025039); [AAFP](https://www.aafp.org/pubs/afp/issues/2003/1115/p2043.html)

**MIND diet**
- Observational: Rush Memory and Aging Project, 923 participants, mean 4.5 years of follow-up. Alzheimer's disease risk by MIND tertile: HR 0.65 (95% CI 0.44–0.98) for T2 and 0.47 (0.26–0.76) for T3 vs T1. In the same paper, MedDiet T3 was associated with a 54% reduction and DASH T3 with 39% — [PubMed 25681666](https://pubmed.ncbi.nlm.nih.gov/25681666/); [ResearchGate](https://www.researchgate.net/publication/272239615_MIND_Diet_Associated_with_Reduced_Incidence_of_Alzheimer's_Disease)
- RCT (Barnes et al., NEJM 2023;389:602–611, DOI 10.1056/NEJMoa2302368):
  - 604 cognitively unimpaired older adults with a family history of dementia, overweight, and a suboptimal diet (301 MIND vs 303 control); both arms had mild caloric restriction
  - 93.4% completed; 3 years
  - global cognition improved by 0.205 SD (MIND) vs 0.170 SD (control), not significantly different
  - MRI outcomes also did not differ

  Source: [PubMed 37466280](https://pubmed.ncbi.nlm.nih.gov/37466280/); [Drugs.com/HealthDay](https://www.drugs.com/news/mind-diet-plus-caloric-restriction-no-better-cognition-113883.html); [WebMD](https://www.webmd.com/brain/news/20230719/study-strengthening-brain-health-with-diet-may-take-many-years)
- Limitations the trial authors and press noted: 3 years may be too short; the control group also improved its diet; participants were well-educated and mostly of European descent — [WebMD](https://www.webmd.com/brain/news/20230719/study-strengthening-brain-health-with-diet-may-take-many-years)

**Nordic diet**
- SYSDIET: an isocaloric healthy Nordic diet vs an average Nordic diet for 18–24 weeks in people with metabolic syndrome. It improved the lipid profile and low-grade inflammation, and lowered blood pressure at stable weight — [SYSDIET, PMC3749468](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3749468/); [Tidsskriftet review](https://tidsskriftet.no/en/2017/05/review-article/recommended-nordic-diet-and-risk-markers-cardiovascular-disease). The enrolment figure conflicts across sources: 200 (review) vs 309 (blog). The review's figure is more credible.
- NORDIET (Sweden): 88 mildly hypercholesterolaemic adults (LDL ≥3.5 mmol/L), 6 weeks. The LDL reduction is quoted as 21% by one review and ~16% by a blog. **Conflict: verify against Adamsson et al., J Intern Med 2011** — [HEART UK](https://www.heartuk.org.uk/dietary-patterns/new-nordic-diet); [Tidsskriftet](https://tidsskriftet.no/en/2017/05/review-article/recommended-nordic-diet-and-risk-markers-cardiovascular-disease)
- New Nordic Diet (OPUS/NOPA, Denmark), 26 weeks, ad libitum, centrally obese adults: −4.7 kg vs −1.5 kg on the average Danish diet — [coppersuncompanion trial index](https://coppersuncompanion.com/nordic/research/nordic-diet-trials) (secondary; primary is Poulsen et al., AJCN 2014)
- One curated index describes the trials as lowering LDL and helping weight "under strong study conditions". It says several markers did not move, one large cohort found no link with heart disease, and a careful review rated overall certainty as low — [coppersuncompanion](https://coppersuncompanion.com/nordic/research/nordic-diet-trials). This is a secondary source; treat with caution.
- Cohort: in the Danish Diet, Cancer and Health cohort (57,053 adults aged 50–64), each 1-point HNFI increase → mortality rate ratio ~0.96 — [PubMed 21346102](https://pubmed.ncbi.nlm.nih.gov/21346102/). Women with high adherence had 35% lower colorectal cancer incidence — [Aprifel summary](https://www.aprifel.com/fr/resume-scientifique/adherence-to-the-healthy-nordic-food-index-and-total-and-cause-specific/)

**AHA**
- The AHA 2023 scientific statement scored the Mediterranean pattern in Tier 1 (score >85, well aligned with the 2021 AHA guidance), alongside DASH, pescetarian and vegetarian patterns. It lost partial credit for its moderate-alcohol advice — [Circulation 2023;147:1715–1730, DOI 10.1161/CIR.0000000000001146](https://www.ahajournals.org/doi/10.1161/CIR.0000000000001146); [ACC key points](https://www.acc.org/Latest-in-Cardiology/ten-points-to-remember/2023/05/01/15/20/popular-dietary-patterns)

### Inferences
Suggested evidence grades for Kirby, as a GRADE-like scale of my own:

| Grade | Rules it covers | Basis |
|---|---|---|
| **A–** | Mediterranean pattern, EVOO as main fat, nuts ~30 g/day, more legumes and fish, less red/processed meat, butter and sweets | Two RCTs with hard CVD endpoints plus cohorts. Cochrane rates the RCT body low–moderate certainty, so not a clean A. |
| **B** | Nordic pattern (canola oil, rye and oats, fatty fish, berries, cabbage, root vegetables) | RCTs on risk factors only; cohort data on mortality |
| **C** | MIND-specific additions (berries ≥2/week, leafy greens ≥6/week for brain health) | Observational benefit only; the RCT was null against a healthy calorie-restricted control. These foods are still well-supported for general health under Mediterranean/DGA evidence, so they are safe to include. |
| **D** | Any claim of a cognitive benefit attributed specifically to MIND | Do not claim it as established |

- PREDIMED's evidence is for older adults at high CV risk in Spain. CORDIOPREV and Lyon are post-MI or CHD patients. Extrapolating to young, healthy US adults is reasonable but indirect.

### Gaps
- Umbrella reviews (for example Dinu et al. 2018, EJCN) and a recent meta-analysis of Mediterranean cohorts were not retrieved.
- No 2024–2026 updates on MIND RCT secondary analyses were retrieved, apart from a PMC title on plasma amyloid-β 42/40 ratio changes ([PMC12742928](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12742928/)), whose results I did not see.
- No hard-endpoint RCT exists for the Nordic diet (absence of evidence from this search).

---

## 3. U.S. News Best Diets ranking (popularity signal only)

### Takeaway
The Mediterranean diet ranked #1 overall in U.S. News Best Diets for 8 consecutive years through 2025. In 2026, DASH was named best heart-healthy diet and #2 overall. I could not confirm the 2026 #1 or the MIND and Nordic placements. This is a popularity and expert-opinion signal only, not evidence.

### Cited Findings
- 2025: the Mediterranean diet topped the list for the 8th consecutive year — [Good Morning America](https://www.goodmorningamerica.com/wellness/story/mediterranean-diet-ranked-best-diet-8th-year-row-117278606); [WebMD](https://www.webmd.com/diet/news/20250106/cm/best-diets-2025-mediterranean-still-tops-rankings)
- 2026: DASH was named best heart-healthy diet and second-best overall. 38 diets were assessed across 21 categories — [Pennington Biomedical (PBRC) news](https://www.pbrc.edu/news/media/2026/dash-diet-us-news-2026.aspx)
- U.S. News moved from numeric best-to-worst rankings to a 5-point rating system in its newer editions — [nutritioninsight](https://www.nutritioninsight.com/news/us-news-reports-2025-best-diet-expands-evaluations-mediterranean-diet-comes-out-on-top-again.html)
- U.S. News maintains a MIND diet page — [U.S. News MIND](https://health.usnews.com/best-diet/mind-diet)

### Inferences
- Since DASH was #2 overall in 2026, the #1 was very likely still the Mediterranean diet. This is unconfirmed.

### Gaps
- The 2026 overall #1 and the 2026 ranks for MIND and Nordic were not found in the search results.

---

## 4. Cost and budget adaptations

### Takeaway
In US modelling, a Mediterranean pattern costs moderately more than the USDA Thrifty Food Plan: about +$1.63/day on average, exceeding the Thrifty Food Plan cost in 4 of 15 age/sex groups. An older USDA-price model put it at $8.73/day at 2,000 kcal, vs $8.27 for the Healthy US-Style pattern and $5.90 for the vegetarian pattern. In European data, higher adherence tracks with higher diet cost. The cost premium is concentrated in a few food groups (olive oil, nuts, fish), which is exactly what an optimizer can substitute.

### Cited Findings
- Nutrients 2025 (DOI 10.3390/nu17213480): compared with the USDA Thrifty Food Plan (the basis for SNAP), the Mediterranean eating pattern cost an average of USD 1.63/day more and exceeded the Thrifty Food Plan cost in 4 of 15 age/sex groups. DASH cost $2.37/day more on average. The authors concluded that SNAP benefits based on 2021 federal data are insufficient for many recipients to adopt MED or DASH — [Nutrients 2025](https://doi.org/10.3390/nu17213480); [PMC12608724](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12608724/); [News-Medical](https://www.news-medical.net/news/20251106/SNAP-benefits-fail-to-fund-healthy-diets-for-many-Americans-study-shows.aspx)
- At 2,000 kcal/day and USDA prices, NHANES 2013–14 modelling: Healthy Vegetarian $5.90/day, Healthy US-Style $8.27/day, Healthy Mediterranean $8.73/day — [PMC6458255](https://pmc.ncbi.nlm.nih.gov/articles/PMC6458255/)
- Systematic review update (2024): higher Mediterranean adherence was directly related to higher diet cost (one estimate €3.16/day). A US model estimated that raising adherence by 20% would save USD 8.2 billion a year in CVD costs — [PMC11206702](https://pmc.ncbi.nlm.nih.gov/articles/PMC11206702/)
- A popular explainer argues the premium comes from a handful of ingredients that have cheaper substitutes. It is not peer-reviewed — [biologyinsights](https://biologyinsights.com/is-the-mediterranean-diet-expensive-a-cost-breakdown/)

### Inferences
- Budget levers for the optimizer:
  - substitute canola/rapeseed oil (Nordic and Lyon precedent) for part of the EVOO
  - use peanuts (counted as nuts in MEDAS item 12) and sunflower seeds instead of tree nuts
  - use canned sardines, salmon and frozen fish
  - use dried or canned legumes
  - use frozen berries and frozen leafy greens
  - use cabbage, carrots, onions, oats and apples (HNFI foods)
- The 2019 finding that the vegetarian pattern cost $5.90/day suggests a "Mediterranean-vegetarian" variant (legumes in place of fish and meat) is the cheapest evidence-aligned template. This is an inference.

### Gaps
- No US study was found that directly costs an RCT-defined Mediterranean diet (PREDIMED-style with ≥4 tbsp EVOO/day) at current 2026 prices.
- Oldways "Mediterranean on a budget" materials and the Goulet cost study were not retrieved.
- No cost studies for MIND or Nordic diets in the US were found.

---

## 5. Compatibility with high-protein lifters (1.6–2.2 g/kg), vegans and low budgets

### Takeaway
None of the three patterns' scores penalises extra protein from fish, poultry, legumes, eggs or (for MEDAS) dairy. So a high-protein target can be layered on, mainly by raising fish, poultry, legumes, soy and low-fat dairy. The friction points are the MIND cheese limit and the Trichopoulou dairy and meat "below median" items. Vegans can meet most items, but not fish, so fish rules must become optional with an ALA/EPA/DHA substitute. Direct trials of "high-protein Mediterranean" or "vegan Mediterranean" diets in healthy lifters are essentially absent.

### Cited Findings
- No trial was found testing a high-protein Mediterranean diet for resistance-training adaptation in athletes. A registered trial (NCT04272073) tests a high-protein Mediterranean diet plus resistance exercise in cardiac rehabilitation. Its rationale is that protein above 1.0–1.5 g/kg/day plus intense resistance training can overcome anabolic resistance — [ClinicalTrials.gov NCT04272073](https://clinicaltrials.gov/study/NCT04272073)
- A 12-week RCT in endurance athletes found a Mediterranean diet increased VO2max more than control, with gut-microbial SCFAs proposed as a mechanism. This is endurance, not strength — [Frontiers in Nutrition 2026](https://www.frontiersin.org/journals/nutrition/articles/10.3389/fnut.2026.1795528/full)
- A high-protein plant-based diet (~1.6 g/kg/day) in habitual vegans gave muscle mass and strength gains similar to protein-matched omnivores in untrained young men (n = 19 vs 19) — [PubMed 33599941](https://pubmed.ncbi.nlm.nih.gov/33599941/)
- Strict vegetarian women showed no difference in resistance-training adaptations vs non-vegetarians — [PMC12902596](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12902596/)
- The only "vegan Mediterranean" trial found was 14 active men switched for 4 weeks. It was non-randomised, had no control and no performance outcome; fibre rose from 31 to 41 g/day — [Vegan Health sports nutrition review](https://veganhealth.org/sports-nutrition/)
- The AHA 2023 statement places pescetarian and vegetarian patterns in the same Tier 1 as the Mediterranean pattern — [Circulation 2023](https://www.ahajournals.org/doi/10.1161/CIR.0000000000001146)

### Inferences
- **High protein:** at 1.6–2.2 g/kg (for example 130–175 g/day for 80 kg), the optimizer will need protein-dense foods within the template. Options include fish ≥3/week (MEDAS), poultry ≥2/week (MIND), legumes daily, eggs, Greek yogurt or skyr, cottage cheese, tofu and tempeh. Relax MIND "cheese <1/week" to "full-fat cheese limited", and allow low-fat dairy. MEDAS has no dairy limit apart from butter and cream, so the MEDAS-based template is the more protein-compatible one. Keep red/processed meat caps; they are evidence-backed.
- **Vegans:** drop or zero the fish and poultry items and replace them with legumes, soy, walnuts, flax/chia and canola oil (ALA). Optionally flag an algal-oil supplement, outside the grocery basket. B12, which is outside the food templates, needs a flag. The MEDAS white-meat item (13) is not applicable to vegans, so score it as satisfied or remove it.
- **Low budget:** see Q4. The olive-oil rule (≥4 tbsp/day) is the single biggest cost and calorie lever. About 4 tbsp of oil is roughly 480 kcal, about 24% of a 2,000 kcal diet (my arithmetic at ~120 kcal/tbsp, not sourced in this session). At 1,400–1,600 kcal this crowds out protein, so treat "≥4 tbsp" as an upper anchor for higher-calorie levels and use "olive oil as the main fat" as the hard rule.

### Gaps
- No published "high-protein Mediterranean" serving template for lifters was found.
- No validated vegan adaptation of MEDAS or MIND was retrieved.

---

## 6. Legitimacy and safety as defaults for general healthy adults; populations to exclude

### Takeaway
Using the Mediterranean pattern, without wine, as the default template for general healthy adults is well supported. It is Tier 1 in the AHA alignment statement and has the strongest RCT and cohort base. Nordic and MIND are reasonable alternative or flavour templates with weaker evidence. The wine and alcohol items must be removed, because AHA advises against starting alcohol for heart health. Several groups need exclusion or clinician flags; mostly these are inferences from food content rather than sourced contraindications.

### Cited Findings
- AHA 2021 Dietary Guidance: "If you do not drink alcohol, do not start; if you choose to drink alcohol, limit intake." AHA does not support starting alcohol at any level to improve CVD health — [AHA 2021 Dietary Guidance, Circulation (DOI 10.1161/CIR.0000000000001031)](https://www.ahajournals.org/doi/10.1161/cir.0000000000001031)
- In the 2023 AHA scoring, patterns advising moderate alcohol (Mediterranean) received only partial credit on that item — [Circulation 2023](https://www.ahajournals.org/doi/10.1161/CIR.0000000000001146)
- AHA recommends that personalised counselling consider food–drug interactions, notably grapefruit juice and alcohol — [AHA 2021 dietary guidance consensus review, PMC10574096](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10574096/)
- CORDIOPREV showed benefit mainly in men, with no significant difference in women (possibly underpowered). Sex-specific effects remain uncertain — [TCTMD](https://www.tctmd.com/news/mediterranean-diet-bests-low-fat-secondary-prevention-cordioprev)
- The MIND RCT population was well-educated and mostly of European descent, which limits generalisability — [WebMD](https://www.webmd.com/brain/news/20230719/study-strengthening-brain-health-with-diet-may-take-many-years)

### Inferences
These are flags for Kirby to verify with clinical sources before encoding as rules:
- **Alcohol:** always exclude wine from scoring and from the basket. This is a hard rule for pregnancy, people under 21 in the US, alcohol use disorder and liver disease.
- **Pregnancy:** fish ≥3/week must respect FDA/EPA low-mercury fish guidance.
- **Chronic kidney disease:** high legume, nut, vegetable and fruit intake raises potassium and phosphorus, and high protein is a concern. Exclude or require a clinician override.
- **Warfarin users:** MIND's ≥6 leafy-green servings per week raises vitamin K intake. Intake should be consistent rather than high, so flag it.
- **Tree-nut, peanut, fish or shellfish allergies:** substitute seeds and legumes. This is already handled by the allergy filter.
- **Children and adolescents, and adults with eating disorders:** these frequency scores were validated in adults, mostly older ones. Do not apply the calorie-restricted MIND trial context to them.
- The evidence base is mostly older, high-risk Mediterranean or European adults. Applying it to healthy US adults is a reasonable extrapolation, consistent with AHA and DGA endorsement, but it is indirect.

### Gaps
- No primary sources were retrieved in this session for pregnancy, CKD or anticoagulant contraindications specific to these patterns. They need nephrology, obstetric and FDA fish-advice sources.
- I found no source formally declaring any of these patterns unsafe for healthy adults (absence of evidence from this search).
