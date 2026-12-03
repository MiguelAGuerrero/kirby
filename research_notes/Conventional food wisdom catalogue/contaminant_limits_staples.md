# Contaminants and natural toxicants in cheap US staples: intake limits a meal-planning optimizer could enforce

Scope note: this file adds intake-level limits and contaminants not already covered in `docs/research/food-pairings.md` (which covers excess-water/parboil-and-absorb rice cooking, rinsing myth, kidney bean lectin, solanine, acrylamide, garlic-in-oil, organic vs conventional residues in §6.11, brown vs white rice rotation in §6.14) or in `src/rules/alerts.ts` (albacore 1/week and 8-12 oz seafood in pregnancy, child seafood sizes, liver vitamin A, Brazil nut selenium, general "rotate fish"). Grades follow the repo scheme: A = authoritative body or strong meta-analysis; B = consistent human/measurement studies; C = lab/animal or single small study.

Access notes for the report writer: fda.gov pages and PDFs were read in full via curl (WebFetch got 401 from fda.gov, curl worked). Consumer Reports (consumerreports.org, advocacy.consumerreports.org, article.images.consumerreports.org), agriculture.ny.gov, health.ny.gov, epa.gov, iarc.who.int, Europe PMC REST and PubMed abstract pages were blocked or behind a bot wall in this session; facts from those are taken from search-result summaries and news coverage and are marked "secondary".

Unit convention used below: ppb = µg/kg; ppm = µg/g. "Per 70 kg adult" figures are my arithmetic (Inferences), not agency numbers.

## 1. Inorganic arsenic in rice: adult positions, levels, servings/week, and whether a weekly rice cap is defensible

### Takeaway
No US agency gives adults a rice limit; FDA's only rice action level is for infant rice cereal (100 ppb), and its adult advice is "eat a variety of grains." But FDA's own 2016 risk model shows adult cancer risk scales almost linearly with servings, EFSA (2024) says current inorganic-arsenic exposure "raises a health concern" for adults, and Consumer Reports' 2026 testing puts adults at about 3 servings (¼ cup dry, ~45 g) a week for most rice and 5 for white basmati/sushi. A weekly rice cap of ~135 g dry (most rice) to ~225 g dry (white basmati or sushi) is defensible as a B-grade "limit + rotate" rule; brown rice should count against the same cap (higher iAs per gram).

### Cited Findings
**FDA (US)**
- FDA's only federal arsenic limits that touch food: 100 ppb inorganic arsenic action level for infant rice cereals; 10 ppb in bottled water. Adult guidance is variety, not limits: "consumers should eat a variety of nutrient-dense foods across and within the main food groups... This is good for nutrition and can also limit exposure to a contaminant from a specific food." For adults, "long-term exposure to inorganic arsenic has been associated with skin disorders and increased risks for skin, bladder, and lung cancers, and for cardiovascular disease." — [FDA, Arsenic in Food and Dietary Supplements](https://www.fda.gov/food/metals-and-your-food/arsenic-food-and-dietary-supplements)
- FDA 2016 risk assessment mean iAs (uncooked): 92 ppb white rice, 154 ppb brown rice (executive summary). By type (combined FDA 2013/2016 + CR 2012 data, Table 4.3): white long-grain regular 102.0 ppb (n=173, range 23-196); white medium-grain 81.5; white short-grain 78.9; white basmati 62.3 (n=58, 20-144); white jasmine 75.1; white parboiled 112.4 (71-182); white instant 57.6; brown long/medium/short regular 156.5 (n=120, 34-249); brown basmati 133.3; brown jasmine 142.4; brown parboiled 191.3 (n=1). — [FDA, Arsenic in Rice and Rice Products Risk Assessment Report, revised March 2016](https://www.fda.gov/media/96071/download)
- Same report: lifetime lung + bladder cancer risk attributable to rice at current US intakes = 39 cases per million (10 bladder, 29 lung), against 90,000 per million from all causes. "The risk increases almost proportionally with increases in daily servings." At 1 serving/day for life, 74-184 per million depending on rice type; doubling to 2 servings/day doubles risk. Most risk comes from white rice because more is eaten. — [FDA 2016 risk assessment](https://www.fda.gov/media/96071/download)
- Table 5.9 (median lifetime cancer cases per million, exposure ages 0-50): white long grain 136 at 1 serving/day, 68 at ½ serving/day, 58 at 3 servings/week, 272 at 2/day; brown rice 162, 81, 70, 330 respectively. A "serving" here is the mean eating-occasion amount: 1.094 g/kg bw (white) and 0.864 g/kg bw (brown) over 0-50 years. — [FDA 2016 risk assessment](https://www.fda.gov/media/96071/download)
- Pregnancy: ~90% of pregnant women eat rice; each serving of rice grain adds ~5.2-7.8 µg inorganic arsenic to a woman's daily exposure; "fetuses may have increased susceptibility"; FDA has not done a quantitative non-cancer assessment. — [FDA 2016 risk assessment](https://www.fda.gov/media/96071/download)
- FDA modelled that a 100 ppb limit on rice would cut risk 2-47% but could reduce market availability 4-93% by rice type; limits ≥200 ppb would not change risk. — [FDA 2016 risk assessment](https://www.fda.gov/media/96071/download)
- FDA press framing: about 4 additional lung/bladder cancers per 100,000 over a lifetime (secondary, via search) — [FDA press release 2016](https://fda.gov/NewsEvents/Newsroom/PressAnnouncements/ucm493740.htm)
- FDA Total Diet Study FY2018-2020 (cooked, total arsenic means): white enriched rice 45 ppb (n=27, 20-75), brown rice 64 ppb (49-88), crisped rice cereal 170 ppb total / 93 ppb inorganic; oatmeal 1.7 ppb; quinoa 3.3 ppb; corn tortilla 1.8 ppb; whole-wheat bread 10 ppb; whole-wheat pasta ND. — [FDA TDS FY2018-2020 Elements Report](https://www.fda.gov/media/159745/download); [TDS Supplement data tables](https://www.fda.gov/media/159751/download)

**EFSA / WHO (international)**
- EFSA 2024 update: reference point BMDL05 = 0.06 µg iAs/kg bw per day (skin cancer, human epidemiology); because iAs is a genotoxic carcinogen it uses margin of exposure (MOE). Adult MOEs 2.0-0.4 (average consumers) and 0.9-0.2 (high consumers); "raise a health concern." — [EFSA plain-language summary, inorganic arsenic 2024](https://www.efsa.europa.eu/lv/node/18193); [EFSA Journal 2024;22:e8488](https://doi.org/10.2903/j.efsa.2024.8488) (numbers via search summary; EFSA page returned 429 to direct fetch)
- WHO: long-term exposure via drinking water and food causes cancer and skin lesions and is associated with cardiovascular disease and diabetes; contaminated irrigation of crops is a main route. — [WHO arsenic fact sheet](https://www.who.int/news-room/fact-sheets/detail/arsenic)

**Origin**
- Rice grown in Texas and Arkansas had significantly higher mean total arsenic than California rice (0.258 and 0.190 vs 0.133 mg/kg) — total, not inorganic (secondary, via search snippet). — [EPA HERO record of the study](https://hero.epa.gov/hero/index.cfm/reference/details/reference_id/1024552)
- Consumer Reports found white rice from Arkansas, Louisiana, Missouri and Texas (76% of US production) generally higher in total and inorganic arsenic than rice from elsewhere; California-grown, basmati (India/Pakistan/California) and sushi rice lower (basmati 55 ppb, sushi 57 ppb average iAs in its earlier testing) (secondary). — [Consumer Reports, How much arsenic is in your rice (2015)](https://www.consumerreports.org/cro/magazine/2015/01/how-much-arsenic-is-in-your-rice/index.htm); [CR 2014 analysis PDF](https://advocacy.consumerreports.org/wp-content/uploads/2019/05/CR_FSASC_Arsenic_Analysis_Nov2014.pdf) (not opened; blocked)
- California OEHHA (2017 proposal) floated "naturally occurring" iAs levels of 80 ppb white and 170 ppb brown rice (secondary). — [OEHHA 2017 document](https://calenviroscreen.oehha.ca.gov/sites/default/files/media/downloads/crnr/07212017arsenicisor.pdf)

**Consumer Reports servings guidance**
- 2026 (testing July-Sept 2025; 52 products, 142 samples; iAs found in all 52): adults ≤5 servings/week of white basmati from California, India or Pakistan, or sushi rice (children 2¾); ≤3 servings/week of other rice for adults (children ~1). Serving = ¼ cup dry rice. CR called on FDA to set limits for all rice (secondary: paywalled; via news coverage). — [Consumer Reports, Reducing the risk from arsenic in rice (2026)](https://www.consumerreports.org/health/food-contaminants/arsenic-in-rice-reducing-risk-a8972350937/); [News4JAX, July 8 2026](https://www.news4jax.com/health/2026/07/08/consumer-reports-finds-concerning-levels-of-arsenic-in-52-rice-products/); [Food Safety Magazine](https://www.food-safety.com/articles/11611-consumer-reports-finds-inorganic-arsenic-in-all-rice-tested-calls-on-fda-to-set-limits)
- 2026 alternative grains: CR tested ten whole grains (barley, farro, quinoa, sorghum, oats among them); even the highest (oats) had "less than a quarter" of the iAs of sushi rice, the lowest-arsenic rice. CR's 5-min parboil, drain, finish in fresh water method removed up to 58% (secondary). — [Consumer Reports 2026](https://www.consumerreports.org/health/food-contaminants/arsenic-in-rice-reducing-risk-a8972350937/)
- 2014/2015 guidance (older): ~4½ servings/week for lower-arsenic rice and ~2 for others for adults; bulgur, barley and farro "very little arsenic" (secondary). — [CR 2015](https://www.consumerreports.org/cro/magazine/2015/01/how-much-arsenic-is-in-your-rice/index.htm)

### Inferences
- Arithmetic (70 kg adult): EFSA BMDL05 0.06 µg/kg/day ≈ 4.2 µg/day ≈ 29 µg/week. One 45 g dry serving delivers ≈4.6 µg (white long grain, 102 ppb), ≈2.8 µg (white basmati, 62 ppb), ≈5.1 µg (parboiled), ≈7.0 µg (brown, 156.5 ppb) before cooking losses. So 3 servings/week of white long-grain ≈14 µg (~47% of the BMDL-equivalent week); 3 of brown ≈21 µg (~72%). A cost-minimizing basket with 1 serving/day of brown rice alone (≈49 µg/week) exceeds the BMDL-equivalent before any other dietary arsenic. This is why the cap matters specifically for an optimizer.
- Proposed Kirby rule (grade B; action "limit + rotate"): all rice combined ≤135 g dry/week per adult (≈3 CR servings; roughly 400-450 g cooked, assuming ~3× weight gain on cooking, not verified here), with brown rice counted 1:1 (or weighted ×1.5 for its higher iAs). If Kirby can distinguish white basmati/sushi, allow ≤225 g dry/week. Same cap in pregnancy (no stricter authority number exists; FDA flags fetal susceptibility qualitatively); add an explain line recommending basmati and excess-water cooking. Optionally relax by ~40-60% when the user opts into excess-water cooking (food-pairings.md §5.8), but note the enrichment loss.
- Rotation targets with near-zero iAs per TDS/CR: oats, quinoa, corn tortillas, whole-wheat bread/pasta, barley/bulgur. Kirby can let the optimizer substitute these without nutrient penalty for most targets.
- Rice-based processed foods (crisped rice cereal 93 ppb iAs, rice noodles) should count toward the same cap if Kirby adds them.

### Gaps
- Could not open CR 2026 PDF or web page directly; the 3 vs 5 servings figures and ¼ cup serving come from search/news summaries. Need to verify CR's underlying risk threshold (2014 used a points system tied to a cancer-risk benchmark; 2026 method not seen).
- FDA's 2016 serving definition (g/kg bw per eating occasion) is not stated as cooked vs dry in the excerpt read; I could not reconcile it exactly with CR's ¼ cup dry.
- No FDA rice limit for adults or any 2025-2026 FDA rice action found; FDA "Closer to Zero" covers infant foods only.

## 2. Lead, cadmium and chromium in dried spices (cinnamon recalls, Closer to Zero, CR 2021, state actions)

### Takeaway
Ground cinnamon is the best-documented US problem: since March 2024 FDA has named 20+ brands (mostly discount/ethnic-market imports) at 2.0-10.7 ppm lead, with additions as recent as November 4, 2026; turmeric from Afghanistan/Bangladesh is on an FDA import alert. At recall-level contamination, a single teaspoon of cinnamon can supply most or all of FDA's daily lead benchmark for women of childbearing age (8.8 µg/day), so culinary doses do matter for adults over months. Cassia cinnamon also carries coumarin, with BfR's TDI reached at about 2 g/day for a 60 kg adult. Kirby should not let the optimizer use spices as nutrient sources, should cap each spice at about 1 teaspoon/day, and should explain brand/origin rather than try to cap by lead content.

### Cited Findings
**FDA cinnamon alerts and recalls**
- March 6, 2024: FDA alert on six brands (La Fiesta, Marcum, MK, Swad, Supreme Tradition, El Chilar) at 2.03-3.4 ppm lead; FDA sent a letter to all cinnamon manufacturers/processors/distributors reminding them of required preventive controls. FDA said these levels are ~2,000-5,000 ppm lower than the WanaBana applesauce cinnamon (2,270-5,110 ppm, with chromium) and "do not pose the same level of risk... but could be unsafe for prolonged use." FDA "does not need action levels or guidance to take action when the level of a contaminant, such as lead, is unsafe." — [FDA press release, FDA takes steps to ensure safety of cinnamon](https://www.fda.gov/news-events/press-announcements/fda-takes-steps-ensure-safety-cinnamon-products-sold-us)
- Public health alert (original July 30, 2024; updated Aug 30 2024, Nov 1 2024, Sept 12 2025, Oct 8/10/30 2025, Nov 7 2025, Dec 10 2025, Sept 28 2026, Nov 4 2026). Listed lead concentrations include Wise Wife 2.118 and 2.49 ppm; Lior Gourmet/Galil 2.18; Lucky Foods 3.00 and 4.17; Venzu Traders 3.00; DEVI 2.92; BaiLiFeng 10.7; Roshni 2.268; HAETAE 4.60; Durra 2.44; Super Brand 7.68 and 6.60; Asli 2.32; El Chilar 3.75 and 7.01; Marcum 2.22/2.14; Supreme Tradition 2.37; Compania Indillor Orientale 2.23; ALB Flavor 3.93; Shahzada 2.03; Spice Class 2.04; La Frontera 2.66. Samples came from state programs (AR, CA, MD, MO, CT, VA, NY) and FDA retail sampling. Retailers named include Save-A-Lot, Dollar Tree, Eurogrocery, Patel-type ethnic groceries, "various supermarkets nationwide." — [FDA, More ground cinnamon products added to public health alert (updated Nov 4, 2026)](https://www.fda.gov/food/alerts-advisories-safety-information/more-ground-cinnamon-products-added-fda-public-health-alert-due-presence-elevated-levels-lead)
- Same alert, health language: "consuming these products could contribute to elevated levels of lead in the blood. Long-term exposure (months to years) to elevated levels of lead in the diet could contribute to adverse health effects, particularly for the portion of the population that may already have elevated blood lead levels." FDA advises eating many different foods and "to alternate how often you provide the same food." FDA continues a Toxic Elements monitoring program that includes "colored spices." No illnesses reported. — [FDA cinnamon alert](https://www.fda.gov/food/alerts-advisories-safety-information/more-ground-cinnamon-products-added-fda-public-health-alert-due-presence-elevated-levels-lead)
- FDA Import Alert 99-42 (toxic elements) Red List includes turmeric from Afghanistan and Bangladesh for lead; page revision 04/07/2026; from 10/23/2026 testing for toxic elements to admit detained foods must meet stated requirements (secondary, via search snippet). — [FDA Import Alert 99-42](https://www.accessdata.fda.gov/cms_ia/importalert_1167.html)
- No FDA action level exists for lead, cadmium or chromium in spices; Closer to Zero action levels cover processed baby food (lead final Jan 6, 2025; cadmium draft Oct 22, 2026). — [FDA Closer to Zero](https://www.fda.gov/food/environmental-contaminants-food/closer-zero-reducing-childhood-exposure-contaminants-foods)

**FDA lead benchmark (interim reference levels)**
- FDA lowered its dietary lead IRLs in 2022 from 3 to 2.2 µg/day for children and from 12.5 to 8.8 µg/day for women of childbearing age, to match CDC's 2021 blood lead reference value of 3.5 µg/dL. IRLs are benchmarks, not binding limits. — [Flannery & Middleton, Updated interim reference levels for dietary lead, Regul Toxicol Pharmacol 2022](https://pubmed.ncbi.nlm.nih.gov/35690180/); numbers via [EDF Health blog, Aug 2022](https://blogs.edf.org/health/2022/08/24/over-7-million-children-exceed-fdas-new-daily-maximum-intake-level-of-lead/)
- FDA's 2020 review of adult IRL evidence — [Regul Toxicol Pharmacol 2020;111:104579](https://pubmed.ncbi.nlm.nih.gov/31945454/) (abstract not readable here)

**Consumer Reports 2021 and NYC data**
- CR (Nov 2021) tested 126 dried herbs/spices from 38 brands for arsenic, cadmium, lead (excluding cinnamon/nutmeg baking spices). All thyme and oregano were of at least "some concern"; metals found in nearly all basil and ginger and about half of paprika and turmeric; 31 products had enough lead that a typical daily amount would exceed CR's daily maximum; organic was no better. High concern: La Flor ground oregano, La Flor ground turmeric, Happy Belly ground thyme. Lower-metal spices: black pepper, coriander, curry powder, garlic powder, saffron, sesame seeds, white pepper. ASTA countered that spices are <0.1% of dietary lead for children 1-6 (secondary: CR page paywalled). — [Consumer Reports 2021](https://www.consumerreports.org/health/food-safety/your-herbs-and-spices-might-contain-arsenic-cadmium-and-lead-a6246621494); [KSAT coverage](https://www.ksat.com/news/local/2021/11/10/your-herbs-and-spices-may-contain-lead-cadmium-arsenic-consumer-reports-finds)
- NYC Health Department 2008-2017: spices were the most frequently lead-contaminated product among >3,000 consumer product samples; 1,496 spice samples from 41 countries; turmeric and kharcho suneli bought in NYC averaged <2 ppm lead but >50 ppm when bought abroad; >50% had detectable lead and >30% exceeded 2 ppm. Spices bought abroad were ~3× as likely to exceed 2 ppm (45% vs 13%) (secondary). — [Hore et al., A Spoonful of Lead, J Public Health Manag Pract 2019](https://scholars.mssm.edu/en/publications/a-spoonful-of-lead-a-10-year-look-at-spices-as-a-potential-source/); [USP presentation (Shumow)](https://usp.org/sites/default/files/usp/document/events-training/02-usp-presentation-heavy-metals-in-spices-laura-shumow.pdf)

**State action**
- New York (Ag & Markets): 2016 Class II recall level 1 ppm for inorganic arsenic, cadmium and lead in spices, Class I 25 ppm lead; >100 spice recalls. In 2021 NY lowered Class II levels "by a factor of almost 5," calling them the strictest in the US, based on NYS DOH health-based guidance values. Sources conflict on the new lead number (0.21 ppm in a 2022 presentation vs a "0.6 ppm" news headline) (secondary; NY sites blocked). — [NY Ag & Markets press release, June 7 2021](https://agriculture.ny.gov/news/new-york-state-institutes-strictest-standards-country-its-testing-spices); [NY Ag & Markets heavy metals presentation 2022](https://agriculture.ny.gov/system/files/documents/2022/11/heavymetalspresentation.pdf); [NYS DOH technical support document](https://Health.NY.Gov/environmental/chemicals/docs/health_based_guidance_for_metals_in_spices_technical_support_document_final.pdf); [Finger Lakes Daily News](https://www.fingerlakesdailynews.com/local/new-york-adopts-new-lead-limits-for-several-spices/)
- Maryland, Connecticut, Missouri, Virginia, Arkansas, California and NY collected samples feeding the FDA cinnamon alerts. — [FDA cinnamon alert](https://www.fda.gov/food/alerts-advisories-safety-information/more-ground-cinnamon-products-added-fda-public-health-alert-due-presence-elevated-levels-lead)

**Natural toxicant: coumarin in cassia cinnamon**
- BfR TDI for coumarin 0.1 mg/kg bw/day (applies to sensitive consumers); cassia averages ~3,000 mg coumarin/kg (up to 10,000); for a 60 kg adult the TDI corresponds to about 2 g cassia per day (6 mg coumarin); Ceylon cinnamon's low coumarin is considered safe; cassia powder taken as a supplement can exceed the TDI. — [BfR FAQ on coumarin in cinnamon](https://www.bfr.bund.de/en/service/frequently-asked-questions/topic/faq-on-coumarin-in-cinnamon-and-other-foods/); [BfR press release](https://www.bfr.bund.de/en/press-release/cassia-cinnamon-with-high-coumarin-contents-to-be-consumed-in-moderation/)

### Inferences
- Arithmetic: at ~2.6 g per teaspoon of ground cinnamon (approximate household weight, not re-verified here), recalled products at 2.0-7.7 ppm deliver ~5-20 µg lead per teaspoon, i.e. 60-230% of the 8.8 µg/day IRL for women of childbearing age. BaiLiFeng at 10.7 ppm ≈ 28 µg/tsp. So "a culinary dose doesn't matter" is wrong for recalled lots used daily (e.g., in oatmeal), though fine for compliant products used occasionally.
- The bigger optimizer risk is structural: dried spices are nutrient-dense per gram and per dollar (iron, manganese, calcium), so an LP could pick tens of grams of cumin, turmeric or cinnamon to meet iron targets. Recommended Kirby rules (grade B; action "limit"): (1) cap each dried spice at ~2-3 g/day (~1 tsp; ~15-20 g/week); (2) cap ground cinnamon at ≤1 tsp/day and note that cassia (the usual US supermarket cinnamon) reaches BfR's coumarin TDI around 2 g/day, so "≤½ tsp/day if eaten daily, prefer Ceylon" for daily users; (3) optionally do not credit spices toward nutrient targets, or exclude them from the cost objective's nutrient matrix.
- Explain-only content: buy from mainstream US brands, check FDA's cinnamon list, be wary of spices bought abroad or in unlabelled bulk; thyme/oregano/basil/turmeric had the most CR flags; black pepper, garlic powder, coriander the fewest.
- Chromium: only documented as lead chromate adulteration in the WanaBana incident; no adult intake limit applies to culinary spices. Explain only.

### Gaps
- No representative data found for lead in non-recalled US retail cinnamon, cumin or chili powder, so a per-gram lead estimate for "typical" spice is not available.
- CR's 2021 daily-maximum threshold and per-spice serving assumptions not seen (CR blocked). No CR spice update after 2021 found.
- NY's current spice lead action level could not be confirmed (0.21 vs 0.6 ppm conflict).
- FDA Import Alert 99-42 details read only via snippet.

## 3. Cadmium in leafy greens, grains, potatoes, sunflower seeds, cocoa: tolerable intakes and which staples dominate

### Takeaway
Cadmium is the contaminant most likely to be concentrated by Kirby's cheap-staple solutions: FDA's Total Diet Study shows the highest US means in sunflower seeds (333 ppb), spinach (222 ppb raw), potato chips/fries and leaf lettuce, with whole-wheat products, potatoes and peanut butter as steady mid-level sources. EFSA's TWI is 2.5 µg/kg bw/week (~175 µg/week at 70 kg); FDA's 2023 toxicological reference value is 0.21-0.36 µg/kg bw/day. Grains and potatoes dominate exposure by volume; spinach and sunflower seeds by concentration. A total-cadmium budget constraint is better than per-food caps, with sunflower seeds and spinach the natural per-food caps if Kirby can only do one.

### Cited Findings
- EFSA (2009) set the cadmium TWI at 2.5 µg/kg bw; vegetarians, children, smokers and people in contaminated areas can reach up to twice the TWI; vegetarians' average exposure reaches 5.4 µg/kg bw/week because of cereals, nuts, oilseeds and pulses; main sources are cereals and cereal products, vegetables, nuts and pulses, starchy roots/potatoes, and meat. — [EFSA news: EFSA sets lower tolerable intake level for cadmium in food](https://www.efsa.europa.eu/en/news/efsa-sets-lower-tolerable-intake-level-cadmium-food)
- EU shares of exposure: cereals and grain products 26.9%, vegetables 16.0%, starchy roots/potatoes 13.2%; toddlers average 4.85 µg/kg bw/week (secondary via search). — [European Parliament EPRS briefing, July 2026](https://eprs.europarl.europa.eu/contents/publications/EPRS/2026/07/EPRS_BRI(2026)791445.html); German BfR meal study: wheat products and potatoes contribute most because eaten often — [BfR MEAL study on cadmium](https://www.bfr.bund.de/en/opinions/bfr-meal-study-on-cadmium-in-food/)
- FDA derived a cadmium toxicological reference value (TRV) of 0.21-0.36 µg/kg bw/day (human-based; animal-derived 0.63-1.8), with decreased bone mineral density and renal tubular effects as the most sensitive endpoints; peer review responses published Nov 2023; EDF criticized the systematic review methods (secondary). — [Food Safety Magazine](https://food-safety.com/articles/8854-fda-toxicology-study-on-dietary-cadmium-exposure-cites-bone-demineralization-kidney-damage); [Schaefer et al. 2023, Regul Toxicol Pharmacol](https://www.pubmed.gov/37640100/); [FDA peer review page](https://www.fda.gov/science-research/peer-review-scientific-information-and-assessments/external-peer-review-fdas-draft-toxicological-reference-value-cadmium); [EDF critique](https://blogs.edf.org/health/2023/11/16/fdas-approach-to-systematic-review-of-chemicals-got-off-on-the-wrong-foot/)
- FDA: "For smokers, smoking is the primary source of exposure to cadmium"; detection does not mean a food should be avoided; eat a variety. Page updated 10/22/2026. — [FDA, Cadmium in Food and Foodwares](https://www.fda.gov/food/environmental-contaminants-food/cadmium-food-and-foodwares)
- Oct 22, 2026: FDA proposed draft action levels for cadmium in processed food for babies and young children (docket FDA-2025-D-4023, comments to Dec 22, 2026) and released a draft Preventive Controls chapter on chemical hazards (comments to Jan 21, 2027). "Low-level cadmium exposure is common and generally not harmful, but too much can pose risks." — [FDA constituent update, FDA advances Closer to Zero](https://www.fda.gov/food/hfp-constituent-updates/fda-advances-closer-zero-initiative-safeguard-food-children)
- TDS FY2018-2020: cadmium detected in 93% of vegetable samples; foods with highest mean cadmium were sunflower seeds, spinach, potato chips, leaf lettuce, French fries; "after leafy greens (e.g., spinach), potatoes and other root vegetables typically have higher levels of cadmium than other foods, such as grain crops"; for non-smokers diet (mostly fruits and vegetables) is the main source. — [FDA TDS FY2018-2020 Elements Report](https://www.fda.gov/media/159745/download)
- TDS mean cadmium (ppb, as eaten) for Kirby foods: sunflower seeds roasted 333 (300-400); spinach raw 222 (100-400); potato chips 130; French fries 58; leaf lettuce 61; peanut butter 52; baked potato with peel 43; peanuts 41; whole-wheat pasta 38; iceberg lettuce 34; kale pan-cooked 30; whole-wheat bread 30; collards 27; enriched spaghetti 28; peeled boiled potato 25; baby carrots 25; canned tuna 25; almonds 15; quinoa 11; brown rice 8.0; white rice 6.5; sweet potato 5.7; black beans 5.5; shrimp 5.7; oatmeal 2.2; corn tortilla 1.5; lentils 1.5; salmon 1.6; walnuts ~0.1; apples, grapes, orange juice ND; cocoa powder 400 (n=1). — [FDA TDS Supplement](https://www.fda.gov/media/159751/download)
- Organic crops had 48% less cadmium in a 343-publication meta-analysis (already in food-pairings.md §6.11 [327]).

### Inferences
- Arithmetic per week (70 kg adult; EFSA TWI ≈175 µg/week; FDA TRV low end ≈103 µg/week): 300 g raw spinach ≈67 µg (38% of TWI); 210 g sunflower seeds (30 g/day) ≈70 µg (40%); 1.4 kg baked potato with peel (200 g/day) ≈60 µg (34%); 224 g peanut butter (2 tbsp/day) ≈12 µg; 7 slices/day-equivalent whole-wheat bread (~350 g/week) ≈11 µg. A cheap basket combining daily spinach, sunflower seeds and potatoes can exceed the TWI from those three foods alone, before cereals and other background intake.
- Recommended Kirby approach (grade A for the limit, C for food-level application because TDS n is small for some foods): add cadmium as a tracked "contaminant nutrient" using TDS means, and constrain weekly total ≤ ~2.5 µg/kg bw/week (or ≤50-60% of it from planned foods, reserving the rest for unplanned food). If only per-food caps are possible: sunflower seeds ≤ ~100-150 g/week (≈33-50 µg) and raw spinach ≤ ~300-400 g/week (≈67-89 µg), with kale/collards (27-30 ppb, ~8× lower) as rotation partners. Potatoes do not need a cap alone but contribute meaningfully. Action: "rotate".
- Smokers: Kirby has no smoking field; explain that smoking is the main cadmium source.

### Gaps
- No US-specific estimate of adult total dietary cadmium (µg/kg/week) or of US source shares was retrieved, so the remaining "headroom" under the TWI for planned foods is uncertain.
- TDS values for frozen spinach (cooked) were not extracted; per-gram cooked values differ from raw.
- EFSA's TWI dates from 2009 (confirmed 2011); no newer EFSA cadmium opinion was checked.

## 4. Lead in root vegetables, sweet potatoes and fruit juice: TDS findings and Closer to Zero action levels; adult relevance

### Takeaway
Outside spices, lead in US staples is low and mostly undetected: TDS found lead in 15% of samples, with sweet potatoes (12 ppb mean, up to 43), raisins (9.7), spinach (6.4), grape juice (5.0) and pineapple juice (5.8) the highest among Kirby-type foods; orange juice, white rice, beans, potatoes (peeled) were ND. The January 2025 final Closer to Zero lead action levels apply only to processed baby foods. For adults, these foods use a small fraction of FDA's 8.8 µg/day benchmark; explain-only, with "rotate" for pregnancy/could-become-pregnant.

### Cited Findings
- FDA issued the final "Action Levels for Lead in Processed Food Intended for Babies and Young Children" on January 6, 2025. — [FDA, Lead in Food and Foodwares](https://www.fda.gov/food/environmental-contaminants-food/lead-food-and-foodwares); [FDA constituent update on final guidance](https://www.fda.gov/food/hfp-constituent-updates/fda-issues-final-guidance-industry-action-levels-lead-processed-food-intended-babies-and-young)
- Other existing FDA levels listed in the TDS report: apple juice 10 ppb lead and 10 ppb inorganic arsenic (draft guidance), chocolate and sugar-based candy 100 ppb lead, infant rice cereal 100 ppb iAs; bottled water 5 ppb lead. FDA has also issued draft action levels for lead in juice. — [FDA TDS Elements Report](https://www.fda.gov/media/159745/download); [FDA draft guidance on lead in juice (constituent update)](https://www.fda.gov/food/hfp-constituent-updates/fda-issues-draft-guidance-industry-action-levels-lead-juice)
- TDS: lead detected in 15% of samples (range ND-164 ppb); highest mean lead were baby-food sweet potatoes, teething biscuits and sandwich cookies (cocoa); highest single results baking powder and cocoa powder (n=1 each); "Like cadmium, lead is found in soil and may get into food through uptake from contaminated soil." Vegetables: lead detected in 10% of samples, ND-12 ppb means. — [FDA TDS Elements Report](https://www.fda.gov/media/159745/download)
- TDS mean lead (ppb) for Kirby foods: sweet potato baked, peeled 12 (ND-43; detected 19/27); raisins 9.7 (5.3-16); spinach raw 6.4 (ND-18); peanut butter 5.6; grape juice 5.0; pineapple juice 5.8; shrimp 4.9; whole-wheat bread 3.9; quinoa 3.7 (n=3); baked potato with peel 2.3; kale 1.8; leaf lettuce 1.9; apple juice 1.4; collards 1.1. ND: orange juice, white and brown rice, oatmeal, corn tortillas, peeled boiled potato, baby carrots, canned beans, canned tuna, salmon, apples, grapes, almonds, whole-wheat pasta. Baby-food sweet potato 21 ppb; baby-food carrots 7.3. — [FDA TDS Supplement](https://www.fda.gov/media/159751/download)
- FDA lead page: "The most serious effects of lead exposure can occur during times of active brain development... in utero, infancy, and early childhood"; eat a variety; good nutrition may protect. — [FDA, Lead in Food and Foodwares](https://www.fda.gov/food/environmental-contaminants-food/lead-food-and-foodwares)
- IRL 8.8 µg/day for women of childbearing age; 2.2 µg/day children. — [Updated IRLs, 2022](https://pubmed.ncbi.nlm.nih.gov/35690180/) (numbers via [EDF](https://blogs.edf.org/health/2022/08/24/over-7-million-children-exceed-fdas-new-daily-maximum-intake-level-of-lead/))
- FDA juice advice is about children (no juice under 1 year; ≤4 oz/day after 12 months; prefer whole fruit). — [FDA, What you can do to limit exposure to arsenic and lead from juices](https://www.fda.gov/food/environmental-contaminants-food/what-you-can-do-limit-exposure-arsenic-and-lead-juices)

### Inferences
- Arithmetic: 1 kg/week of baked sweet potato at the TDS mean ≈12 µg/week ≈1.7 µg/day (≈19% of 8.8 µg/day); at the TDS maximum (43 ppb) ≈6 µg/day (≈70%). 300 g spinach/week ≈1.9 µg/week. 240 mL grape juice/day ≈1.2 µg/day. 40 g raisins/day ≈0.4 µg/day. Orange juice: ND.
- Kirby rule: no cap for generally healthy adults (grade A that levels are low; action "explain only"). For pregnant/could-become-pregnant and households with young children, add a "rotate" rule: don't let sweet potatoes exceed ~1 kg/week or be the sole orange vegetable; alternate with carrots (lead ND), winter squash, etc. Prefer orange juice over grape juice where juice is used.

### Gaps
- TDS samples for juices, raisins and peanut butter are n=3; sweet potato n=27. Not enough for food-specific caps with confidence.
- Text of the 2025 final lead action levels (specific ppb by category) was not extracted; they are for baby foods (reportedly 10 ppb fruits/veg/mixtures, 20 ppb single-ingredient root vegetables and dry cereals) — not verified here.

## 5. Aflatoxin in peanuts, peanut butter and corn in the US

### Takeaway
US exposure is controlled: FDA treats peanuts/peanut products above 20 ppb total aflatoxins as adulterated (industry targets 15 ppb), USDA-AMS grades peanuts under an MOU, and no US outbreak of human aflatoxicosis has been reported. EFSA's European modelling of peanut consumers gave 0.001-0.213 aflatoxin-induced cancers per 100,000 person-years. No cap is warranted for peanut butter or corn tortillas; explain only (buy commercial products; discard moldy or shrivelled nuts and corn).

### Cited Findings
- FDA Compliance Policy Guide Sec. 570.375 (June 2021): guidance for FDA staff on aflatoxins in peanuts and peanut products, including the USDA-AMS/FDA MOU. FDA may consider peanuts/peanut products with total aflatoxins >20 ppb adulterated. — [FDA CPG Sec. 570.375 (PDF)](https://www.fda.gov/media/72073/download); [FDA CPG page](https://www.fda.gov/regulatory-information/search-fda-guidance-documents/cpg-sec-570375-aflatoxins-peanuts-and-peanut-products)
- NCI: aflatoxins occur on corn, peanuts, cottonseed and tree nuts; exposure is associated with increased liver cancer risk; peanuts and peanut butter are among the most rigorously tested foods; no outbreak of human illness from aflatoxins has been reported in the US (secondary, cancer.gov blocked). — [NCI, Aflatoxins](https://www.cancer.gov/about-cancer/causes-prevention/risk/substances/aflatoxins)
- IARC: aflatoxin intake is mainly via maize and peanuts, mostly in tropical countries (secondary). — [IARC Monograph 100F PDF](https://publications.Iarc.Fr/_publications/media/download/4273/bf613502e5552ad634955b331f3d717e716f999e.pdf)
- EFSA 2018: estimated cancer risk from aflatoxins in peanuts under EU limits 0.001-0.213 cancers per 100,000 person-years; peanut/peanut butter consumers are on average 7% (0-36%) of populations surveyed. — [EFSA Journal 2018;16(2):5175](https://efsa.europa.eu/en/efsajournal/pub/5175)
- Nixtamalization reduces aflatoxin in maize (already in food-pairings.md [64]).

### Inferences
- Grade A (regulatory control) / B (low residual risk); action "explain only". Risk is concentrated in hepatitis B carriers and in high-exposure countries, neither of which Kirby models; no peanut butter cap is needed on aflatoxin grounds. (Cadmium in peanut butter, 52 ppb, is the more relevant contaminant for a PB-heavy basket; see §3.)

### Gaps
- No US-specific quantitative aflatoxin exposure or cancer-burden estimate was retrieved; FDA/USDA sampling results for peanut butter (percent above 20 ppb) not found.

## 6. Mercury: current FDA/EPA advice and the selenium-mercury argument

### Takeaway
The FDA/EPA fish advice is unchanged since its October 2021 revision; no 2025-2026 update was found (FDA said in 2024 it is considering a NASEM report). Kirby's existing rules match it. The selenium:mercury ratio / Selenium Health Benefit Value argument is real but not adopted by FDA/EPA; use it only as explanatory text, not to relax caps.

### Cited Findings
- FDA/EPA advice (revised October 2021): adults at least 8 oz seafood/week; pregnant or breastfeeding 8-12 oz/week from lower-mercury choices; 1 serving = 4 oz; "Eat 2 to 3 servings a week from the 'Best Choices' list (OR 1 serving from the 'Good Choices' list)"; albacore/white tuna is on Good Choices; children 2-3 servings at 2 oz (4-7 y), 3 oz (8-10), 4 oz (11+); lowest-mercury list for children includes salmon, sardines, shrimp, tilapia, pollock, catfish. Page current as of 03/05/2024. — [FDA, Advice about Eating Fish](https://www.fda.gov/food/consumers/advice-about-eating-fish)
- FDA technical page (June 2024) says FDA is considering NASEM report findings to inform the joint advice and Closer to Zero; no subsequent revision found (secondary). — [FDA technical information on the development of the FDA/EPA advice](https://www.fda.gov/food/environmental-contaminants-food/technical-information-development-fdaepa-advice-about-eating-fish-those-who-might-become-or-are)
- TDS mean mercury: canned tuna 230 ppb, baked cod 83, baked salmon 21; all below the 1 ppm methylmercury action level; 93% of all samples ND. — [FDA TDS Elements Report](https://www.fda.gov/media/159745/download)
- Ralston et al. proposed updated Selenium Health Benefit Value criteria for mercury risk assessment (most ocean fish have Se in molar excess of Hg). — [Biol Trace Elem Res 2016;171:262-269](https://pubmed.ncbi.nlm.nih.gov/26463749/) (abstract not readable here)
- 2024 risk-benefit assessment of marine fish using Se/Hg molar ratios — [Food Res Int 2024;180:114086](https://pubmed.ncbi.nlm.nih.gov/38395583/) (title only)

### Inferences
- Grade A for the FDA/EPA advice; grade C/B for Se:Hg protection (mechanistic plus measurement studies, not adopted by agencies). Keep current Kirby caps. Optional addition for non-pregnant adults: canned light tuna ~230 ppb Hg in TDS is "Best Choice," but a basket of daily light tuna (~700+ g/week) would exceed the advice's intent; a general adult cap of ~12 oz (340 g)/week for canned tuna (light) is consistent with "2-3 servings/week" framing (grade B, inference).

### Gaps
- Could not confirm EPA pages' 2026 "last updated" changes (EPA blocked). No evidence found of 2025-2026 changes to fish categories.

## 7. Processed meat, nitrates/nitrites, and red-meat weekly limits

### Takeaway
IARC classifies processed meat as Group 1 and red meat as Group 2A; WCRF recommends ≤ about 3 portions of red meat a week (350-500 g cooked, ≈700-750 g raw) and "very little, if any" processed meat, with no intake level free of colorectal-cancer risk. WHO (updated Sept 2026) says it is still developing a guideline on animal-source foods. The 2025-2030 Dietary Guidelines (Jan 2026) endorse red meat as a protein source and set no numeric limit. A red-meat cap of 500 g cooked/week and a low processed-meat cap are defensible (grade A).

### Cited Findings
- WCRF: "If you eat red meat, limit consumption to no more than about three portions per week. This is equivalent to about 350–500g (about 12–18oz) cooked weight. 500g of cooked red meat is equivalent to 700–750 g of raw meat." "Consume very little, if any, processed meat." Strong evidence both cause colorectal cancer; for processed meat "no level of intake associated with a lack of colorectal cancer risk"; heme iron promotes endogenous N-nitroso compound formation and processed meat is a source of exogenous N-nitroso compounds. — [WCRF, Limit red and processed meat](https://www.wcrf.org/research-policy/evidence-for-our-recommendations/limit-red-processed-meat/)
- WHO/IARC Q&A (dated 23 September 2026): processed meat Group 1 (sufficient evidence), red meat Group 2A; processed meat includes ham, salami, bacon, some sausages; "data available... did not permit a conclusion... about whether a safe level exists"; WHO "is currently developing a guideline on the optimal intake of animal-source foods." — [WHO Q&A, Carcinogenicity of red and processed meat](https://www.who.int/news-room/questions-and-answers/item/cancer-carcinogenicity-of-the-consumption-of-red-meat-and-processed-meat)
- Dietary Guidelines 2025-2030 (released Jan 7, 2026): prioritize protein at every meal including red meat; stronger stance on highly processed foods and added sugar; no numeric red/processed meat limit identified; Harvard criticized mixed saturated-fat messages (secondary). — [Harvard Nutrition Source, Jan 9 2026](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/); [AJMC, Jan 7 2026](https://www.ajmc.com/view/usda-and-hhs-update-dietary-guidelines-to-encourage-real-food-less-sugar)

### Inferences
- Kirby rules (grade A; action "limit"): (a) red meat (ground beef + beef liver + pork, cooked weight) ≤500 g/week per adult (≈700 g raw), preferably ≤350 g; liver already capped for vitamin A. (b) ham-deli/processed meat: exclude from cost optimization by default (it is cheap protein and sodium-heavy) and allow only if the user locks it; if allowed, cap at ~1-2 servings (≈50-100 g)/week as a Kirby policy choice, since no authority provides a "safe" number. Explain: "IARC Group 1; WCRF: very little, if any."
- Nitrate from vegetables (spinach, etc.) is not the concern; the evidence and recommendations target processed meat.

### Gaps
- IARC's "18% per 50 g/day processed meat" figure was not retrievable from the current WHO Q&A text (which has been rewritten); I did not cite it.
- DGA 2025-2030 text not read directly (dietaryguidelines.gov not tried/blocked); numeric protein-food pattern amounts not extracted.

## 8. Pesticide residues: EWG lists vs USDA PDP, washing/peeling, and whether a cap is warranted

### Takeaway
USDA's 2024 Pesticide Data Program found >99% of samples below EPA tolerances and ~42% with no detectable residue; earlier work (already in food-pairings.md §6.11) found Dirty Dozen exposures far below chronic reference doses. No cap is warranted; explain only (wash produce; organic is optional).

### Cited Findings
- USDA PDP 2024 (34th annual summary): more than 99% of samples had residues below EPA tolerances; PDP is not an enforcement program and FDA/EPA are notified of any result posing a safety concern. — [USDA AMS, 2024 PDP Annual Summary release](https://www.ams.usda.gov/node/45791); [PDP Annual Summary PDF](https://www.ams.usda.gov/sites/default/files/media/PDPAnnualSummary.pdf)
- About 42% of 2024 samples had no measurable residue (38.8% in 2023, 27.6% in 2022); 76 samples (0.77%) exceeded tolerances (secondary). — [Food Safety Magazine](https://www.food-safety.com/articles/11012-usda-reports-99-percent-of-foods-tested-in-2024-complied-with-pesticide-residue-tolerances)
- FDA also publishes an FY2024 pesticide residue monitoring report. — [FDA constituent update](https://www.fda.gov/food/hfp-constituent-updates/fda-releases-fy-2024-pesticide-residue-monitoring-report)

### Inferences
- Grade A that residues are within tolerances; action "explain only." EWG's lists are a ranking of detection frequency, not of risk; Kirby should not cap any food on residue grounds. Washing under running water is standard food-safety advice (see existing doc) but its residue-reduction size was not researched here.

### Gaps
- EWG site blocked; did not fetch its 2025/2026 Dirty Dozen. Peeling/washing reduction percentages not researched (would be grade B/C anyway).

## 9. PFAS and microplastics in foods

### Takeaway
Both are "unverified / explain only" for a meal planner. FDA has tested >1,900 market foods for PFAS since 2019, is targeting bivalve seafood, and acts case-by-case (2022 recalls, Import Alert 99-48), but has no general-food action levels. FDA says current evidence does not show that microplastics/nanoplastics at levels found in food pose a health risk.

### Cited Findings
- FDA PFAS (page updated 07/09/2026): since 2019 FDA validated a 30-PFAS method, tested over 1,900 market foods and 400+ samples from contaminated areas, ran health assessments, confirmed grease-proofing PFAS are no longer sold (Feb 2024) and revoked 35 food contact notifications (Jan 2025); reviewing bivalve mollusk (clams, oysters, mussels, scallops) testing; 2022 recalls after testing; Import Alert 99-48 (2024); considering action levels as possible future steps. — [FDA, PFAS in food](https://www.fda.gov/food/environmental-contaminants-food/and-polyfluoroalkyl-substances-pfas)
- FDA microplastics (07/24/2024): "Current scientific evidence does not demonstrate that levels of microplastics or nanoplastics detected in foods pose a risk to human health"; insufficient evidence that packaging migration occurs; no standardized detection methods. — [FDA, Microplastics and Nanoplastics in Foods](https://www.fda.gov/food/environmental-contaminants-food/microplastics-and-nanoplastics-foods)

### Inferences
- Grade A for FDA's position; action "none" (optionally a one-line explain for canned clams/oysters if Kirby adds bivalves). No food in Kirby's current list warrants a PFAS or microplastics cap.

### Gaps
- FDA's PFAS analytical results tables (which foods had detections) were not extracted.

## Summary table for implementation (my synthesis of the above)

| Contaminant / food | Grade | Number Kirby could use (adult ~70 kg) | Pregnancy / could become pregnant | Action |
|---|---|---|---|---|
| Inorganic arsenic: all rice (white, brown, parboiled, rice products) | A hazard (FDA/EFSA); B number (CR 2026) | ≤135 g dry/week (~3 × ¼ cup); ≤225 g dry/week if white basmati/sushi; brown counts fully | Same cap; recommend basmati + excess-water cooking | Limit + rotate (oats, quinoa, tortillas, whole wheat) |
| Cadmium: sunflower seeds | A (TWI); C (food cap) | ≤100-150 g/week, or total Cd ≤2.5 µg/kg bw/week | Same | Rotate / budget |
| Cadmium: spinach (raw/fresh) | A (TWI); C (food cap) | ≤300-400 g raw/week; rotate with kale/collards | Same | Rotate / budget |
| Cadmium: potatoes, whole-wheat, peanut butter | A (TWI) | Count in Cd budget; no single-food cap | Same | Budget only |
| Lead + coumarin: ground cinnamon | A (FDA recalls, BfR TDI); B (dose arithmetic) | ≤1 tsp/day; ≤½ tsp/day if daily cassia | ≤½ tsp/day; avoid unlisted imports | Limit + explain |
| Lead/Cd: other dried spices | B | ≤~2-3 g/day each; don't credit toward nutrient targets | Same | Limit + explain |
| Lead: sweet potato, raisins, grape juice | A (TDS low) | None for adults | Rotate; sweet potato ≤~1 kg/week | Explain (rotate in pregnancy) |
| Aflatoxin: peanuts/PB/corn | A/B | None | None | Explain only |
| Mercury: fish | A | Keep existing; light tuna ≤~340 g/week optional | Existing 8-12 oz, albacore 1/week | Limit (existing) |
| Red meat | A (WCRF/IARC 2A) | ≤500 g cooked/week (≈700 g raw), incl. liver | Same | Limit |
| Processed meat (ham-deli) | A (IARC Group 1) | Off by default; if locked ~50-100 g/week (Kirby policy) | Same | Limit |
| Pesticide residues | A (PDP) | None | None | Explain only |
| PFAS / microplastics | A (FDA: no demonstrated risk / no levels) | None | None | Explain only / none |
