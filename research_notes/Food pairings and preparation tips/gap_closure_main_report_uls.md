# Gap closure: US Tolerable Upper Intake Levels (ULs) and other unverified nutrient-reference items in the main health report

Scope: every entry in `data/health-dimensions.json` `nutrients[]` (41 entries), plus the related rows of the "Unverified claims" table in `docs/research/health-dimensions.md`. Neither file was edited.

Method: all values below were read from pages fetched on 2026-11-28. The main sources were the National Academies Press (NAP) "read online" pages: the 2019 Sodium and Potassium report's Appendix J summary tables, plus the individual DRI report chapters for the critical adverse effects. Values were not filled in from memory. Where a page could not be fetched, the item stays STILL UNVERIFIED.

Host status during this session:
- Reachable: nap.nationalacademies.org (text-based report pages), lpi.oregonstate.edu, www.cancer.gov and the Europe PMC REST API.
- Not usable: www.ncbi.nlm.nih.gov/books (reCAPTCHA page); ods.od.nih.gov (HTTP 403).
- www.iarc.who.int does not resolve in this session, so it has to be allowed in the session's network settings.
- Also not reachable: thelancet.com (proxy 403), and emro.who.int, uicc.org and sciencedaily.com (connection failed).
- The who.int Q&A page returned only its navigation shell, because the content is rendered by JavaScript.
- Some NAP books are image-only in OpenBook: "DRI: The Essential Guide" (11537) and the 2002/2005 Macronutrients report (10490). No text could be extracted from them.

### Source records

| ID | Title | Org / Authors | Year | URL | Type |
|---|---|---|---|---|---|
| NA-J | Appendix J: Dietary Reference Intakes Summary Tables (in *Dietary Reference Intakes for Sodium and Potassium*) | National Academies of Sciences, Engineering, and Medicine (NASEM), Food and Nutrition Board | 2019 | https://nap.nationalacademies.org/read/25353/chapter/28 | agency (official DRI summary tables) |
| NA-NaK-S | Summary, *DRI for Sodium and Potassium* | NASEM | 2019 | https://nap.nationalacademies.org/read/25353/chapter/2 | agency report |
| NA-K-tox | Ch. 5 "Potassium: Dietary Reference Intakes for Toxicity" | NASEM | 2019 | https://nap.nationalacademies.org/read/25353/chapter/9 | agency report |
| NA-Na-tox | Ch. 9 "Sodium: Dietary Reference Intakes for Toxicity" | NASEM | 2019 | https://nap.nationalacademies.org/read/25353/chapter/14 | agency report |
| IOM-CaD | Summary, *DRI for Calcium and Vitamin D* | Institute of Medicine (IOM) | 2011 | https://nap.nationalacademies.org/read/13050/chapter/2 (UL chapter: /chapter/8) | agency report |
| IOM-P | Ch. 5 Phosphorus, *DRI for Calcium, Phosphorus, Magnesium, Vitamin D, and Fluoride* | IOM | 1997 | https://nap.nationalacademies.org/read/5776/chapter/7 | agency report |
| IOM-Mg | Ch. 6 Magnesium (same report) | IOM | 1997 | https://nap.nationalacademies.org/read/5776/chapter/8 | agency report |
| IOM-Nia | Ch. 6 Niacin, *DRI for Thiamin, Riboflavin, Niacin, B6, Folate, B12, Pantothenic Acid, Biotin, and Choline* | IOM | 1998 | https://nap.nationalacademies.org/read/6015/chapter/8 | agency report |
| IOM-B6 | Ch. 7 Vitamin B6 (same report) | IOM | 1998 | https://nap.nationalacademies.org/read/6015/chapter/9 | agency report |
| IOM-Fol | Ch. 8 Folate (same report) | IOM | 1998 | https://nap.nationalacademies.org/read/6015/chapter/10 | agency report |
| IOM-B12 | Ch. 9 Vitamin B12 (same report) | IOM | 1998 | https://nap.nationalacademies.org/read/6015/chapter/11 | agency report |
| IOM-Cho | Ch. 12 Choline (same report) | IOM | 1998 | https://nap.nationalacademies.org/read/6015/chapter/14 | agency report |
| IOM-C | Ch. 5 Vitamin C, *DRI for Vitamin C, Vitamin E, Selenium, and Carotenoids* | IOM | 2000 | https://nap.nationalacademies.org/read/9810/chapter/7 | agency report |
| IOM-E | Ch. 6 Vitamin E (same report) | IOM | 2000 | https://nap.nationalacademies.org/read/9810/chapter/8 | agency report |
| IOM-Se | Ch. 7 Selenium (same report) | IOM | 2000 | https://nap.nationalacademies.org/read/9810/chapter/9 | agency report |
| IOM-A | Ch. 4 Vitamin A, *DRI for Vitamin A, Vitamin K, Arsenic, Boron, Chromium, Copper, Iodine, Iron, Manganese, Molybdenum, Nickel, Silicon, Vanadium, and Zinc* | IOM | 2001 | https://nap.nationalacademies.org/read/10026/chapter/6 | agency report |
| IOM-Cu | Ch. 7 Copper (same report) | IOM | 2001 | https://nap.nationalacademies.org/read/10026/chapter/9 | agency report |
| IOM-I | Ch. 8 Iodine (same report) | IOM | 2001 | https://nap.nationalacademies.org/read/10026/chapter/10 | agency report |
| IOM-Fe | Ch. 9 Iron (same report) | IOM | 2001 | https://nap.nationalacademies.org/read/10026/chapter/11 | agency report |
| IOM-Mn | Ch. 10 Manganese (same report) | IOM | 2001 | https://nap.nationalacademies.org/read/10026/chapter/12 | agency report |
| IOM-Mo | Ch. 11 Molybdenum (same report) | IOM | 2001 | https://nap.nationalacademies.org/read/10026/chapter/13 | agency report |
| IOM-Zn | Ch. 12 Zinc (same report) | IOM | 2001 | https://nap.nationalacademies.org/read/10026/chapter/14 | agency report |
| IARC-114 | Red Meat and Processed Meat (IARC Monographs Vol. 114), Europe PMC record with abstract | IARC Working Group on the Evaluation of Carcinogenic Risks to Humans | 2018 | https://europepmc.org/abstract/MED/29949327 (REST: https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:29949327%20AND%20SRC:MED&resultType=core&format=json) | agency monograph (abstract only) |
| Bouvard-2015 | Carcinogenicity of consumption of red and processed meat. Lancet Oncol (PMID 26514947, doi 10.1016/S1470-2045(15)00444-1) | Bouvard V, Loomis D, Guyton KZ, et al.; IARC Monograph Working Group | 2015 | https://doi.org/10.1016/S1470-2045(15)00444-1 | journal summary (Europe PMC has no abstract; full text 403) |
| NCI-Diet | Diet (Cancer Causes and Prevention: Risk Factors) | National Cancer Institute | updated 2024-01-31 | https://www.cancer.gov/about-cancer/causes-prevention/risk/diet | agency |
| LPI-K | Vitamin K (Micronutrient Information Center) | Linus Pauling Institute, Oregon State Univ. (last update May 2022, V.J. Drake) | 2022 | https://lpi.oregonstate.edu/mic/vitamins/vitamin-K | academic reference |
| LPI-B12 | Vitamin B12 | Linus Pauling Institute (updated Oct 2023, V.J. Drake; reviewed Nov 2023, J.W. Miller) | 2023 | https://lpi.oregonstate.edu/mic/vitamins/vitamin-B12 | academic reference |
| LPI-EFA | Essential Fatty Acids | Linus Pauling Institute (updated May 2019, B. Delage) | 2019 | https://lpi.oregonstate.edu/mic/other-nutrients/essential-fatty-acids | academic reference |
| LPI-Se | Selenium | Linus Pauling Institute (updated Nov 2024) | 2024 | https://lpi.oregonstate.edu/mic/minerals/selenium | academic reference |
| LPI-I | Iodine | Linus Pauling Institute (updated May 2024) | 2024 | https://lpi.oregonstate.edu/mic/minerals/iodine | academic reference |

---

## For each nutrient in nutrients[]: what is the US UL by age and life stage, what does it apply to, and does it match the JSON?

### Takeaway
Every adult US UL the JSON lists matches the National Academies summary tables (NA-J). Most were marked `ul_verified: false` and can now be marked verified.

There are no wrong UL values. The actual mismatches are:
- Three US ULs are missing from the JSON: phosphorus (4,000 mg; 3,000 mg over 70; 3,500 mg in pregnancy) and manganese (11 mg). Copper and molybdenum hold EFSA values in `ul` (5 mg and 0.6 mg), not the US ULs (10 mg and 2 mg).
- One scope wording is wrong. The vitamin E UL covers synthetic/supplemental α-tocopherol from supplements *and fortified foods*, not "supplements only".

Several US "no UL" statements are now confirmed: potassium, sodium (CDRR instead), vitamin K, thiamin, B12 and carotenoids.

### Cited Findings

General definitions (all from [NA-J](https://nap.nationalacademies.org/read/25353/chapter/28)):
- "Unless otherwise specified, the UL represents total intake from food, water, and supplements."
- ULs "could not be established for vitamin K, thiamin, riboflavin, vitamin B12, pantothenic acid, biotin, and carotenoids", nor "for arsenic, chromium, potassium, silicon, sulfate, or sodium".
- Footnotes: vitamin A is "As preformed vitamin A only". Vitamin E is "As α-tocopherol; applies to any form of supplemental α-tocopherol". "The ULs for vitamin E, niacin, and folate apply to synthetic forms obtained from supplements, fortified foods, or a combination of the two." "The ULs for magnesium represent intake from a pharmacological agent only and do not include intake from food and water."
- The adult UL rows (19–30, 31–50, 51–70, >70, pregnancy 19–30/31–50, lactation 19–30/31–50) are identical for men and women for every nutrient, so they are given once below.

#### Master table

Key to the "Basis/scope" column:
- "Total" means food + water + supplements, per the NA-J default note.
- 19+ means 19–30, 31–50, 51–70 and >70.
- P/L means pregnancy/lactation at ages 19–30 and 31–50.

| nutrient_id | age / life stage | US UL | unit | basis / scope | critical adverse effect | source | matches JSON? |
|---|---|---|---|---|---|---|---|
| protein | all adults | none listed in NA-J UL tables (macronutrients are not in the UL tables) | g | n/a | n/a | NA-J | yes: JSON `ul` null. But "no UL" could not be read in the primary macronutrient report (NAP 10490 is image-only), so it stays unverified from primary text |
| fiber | all adults | none listed | g | n/a | n/a | NA-J | yes (null) |
| calcium | 19–30, 31–50 | 2,500 | mg | total | kidney stones (nephrolithiasis), "largely from work conducted with postmenopausal women who use calcium supplements" (2011) | NA-J; [IOM-CaD](https://nap.nationalacademies.org/read/13050/chapter/2) | yes (JSON 2500) |
| calcium | 51–70, >70 | 2,000 | mg | total | same | NA-J; IOM-CaD | yes (JSON `ul_51_plus` 2000) |
| calcium | P/L 19–50 | 2,500 (14–18: 3,000) | mg | total | same | NA-J | not encoded. JSON has no pregnancy/lactation UL field, and its note lists only the RDA (1,000/1,300) for pregnancy/lactation. The P/L UL is 2,500 mg |
| iron | 19+ and P/L | 45 | mg | total | gastrointestinal distress ("Gastrointestinal side effects were selected as the critical adverse effects") | NA-J; [IOM-Fe](https://nap.nationalacademies.org/read/10026/chapter/11) | yes (45) |
| magnesium | 19+ and P/L (applies from age 9) | 350 | mg | pharmacological agents / supplements only; excludes food and water ("350 mg … of supplementary magnesium"; UL set "from nonfood sources") | diarrhea (LOAEL 360 mg/day, UF ≈1.0) | NA-J; [IOM-Mg](https://nap.nationalacademies.org/read/5776/chapter/8) | yes (350, "supplements only"). The JSON note says "supplements and fortificants". "Fortificants" is not in the FNB wording fetched ("pharmacological agent", "nonfood sources", "supplementary magnesium") |
| phosphorus | 19–30, 31–50, 51–70 | 4,000 | mg | total | hyperphosphatemia. The UL is derived from the upper boundary of the normal adult serum Pi range: NOAEL 10.2 g/day ÷ UF 2.5 | NA-J (4 g/d); [IOM-P](https://nap.nationalacademies.org/read/5776/chapter/7) | **NO: JSON `ul` null** |
| phosphorus | >70 | 3,000 | mg | total | same; larger UF (3.3) "Because of an increasing prevalence of impaired renal function after age 70" | NA-J; IOM-P | **NO: JSON null** |
| phosphorus | pregnancy 14–50 | 3,500 | mg | total | absorption rises about 15% in pregnancy, so the UL is about 15% lower | NA-J; IOM-P | **NO: JSON null** |
| phosphorus | lactation 14–50 | 4,000 | mg | total | same as non-lactating | NA-J | **NO: JSON null** |
| potassium | all | no UL ("ND"; "without a specific indicator of a toxicological effect of high potassium intake, a potassium UL cannot be established") | mg | n/a | n/a. Short-term supplementation of about 2,500 mg/d on top of the usual diet "appears to be safe for generally healthy individuals"; CKD, diabetes, heart failure, adrenal insufficiency and ACE-I/ARB users are named as vulnerable | NA-J; [NA-K-tox](https://nap.nationalacademies.org/read/25353/chapter/9) | yes (null). The JSON's "'no UL' status unverified" can now be marked verified |
| sodium | all adults | no UL (insufficient evidence; "the committee concluded that a sodium UL cannot be established"). CDRR: "Reduce intakes if above 2,300 mg/day" for adults ≥19 (also 14–18) | mg | CDRR, total intake | chronic disease risk (CDRR), not toxicity | NA-J (CDRR table); [NA-Na-tox](https://nap.nationalacademies.org/read/25353/chapter/14); [NA-NaK-S](https://nap.nationalacademies.org/read/25353/chapter/2) | yes (2300, `ul_basis` correctly says CDRR). It must not be described as a "UL" |
| zinc | 19+ and P/L (14–18: 34) | 40 | mg | total ("total daily intake of zinc from food, water, and supplements") | reduced copper status (reduced erythrocyte Cu-Zn superoxide dismutase activity) | NA-J; [IOM-Zn](https://nap.nationalacademies.org/read/10026/chapter/14) | yes (40, total) |
| selenium | 19+ and P/L (from age 14) | 400 | µg | total | selenosis: "hair and nail brittleness and loss" | NA-J; [IOM-Se](https://nap.nationalacademies.org/read/9810/chapter/9) | yes (400, total) |
| iodine | 19+ and P/L (14–18: 900) | 1,100 | µg | total | elevated serum TSH (thyroid dysfunction) | NA-J; [IOM-I](https://nap.nationalacademies.org/read/10026/chapter/10) | yes (1100, total) |
| copper | 19+ and P/L (14–18: 8,000 µg) | 10,000 µg = 10 | mg | total | liver damage | NA-J; [IOM-Cu](https://nap.nationalacademies.org/read/10026/chapter/9) | **NO (by design): JSON `ul` 5 = EFSA value, `ul_basis` "EFSA". The US UL is 10 mg** |
| vitamin_a | 19+ and P/L (14–18: 2,800) | 3,000 | µg (preformed) | preformed vitamin A only, "from food, fortified food, and/or supplements" | teratogenicity for women of childbearing age; liver abnormalities for all other adults | NA-J; [IOM-A](https://nap.nationalacademies.org/read/10026/chapter/6) | yes (3000, preformed only) |
| vitamin_d | 19+ and P/L (from age 9) | 100 µg = 4,000 | IU | total | starting point: 10,000 IU/day "not associated with classic toxicity" (hypercalcemia), adjusted for uncertainty because of "emerging data on adverse outcomes (e.g., all-cause mortality)" | NA-J; IOM-CaD | yes (4000) |
| vitamin_e | 19+ and P/L (14–18: 800) | 1,000 | mg α-tocopherol | "any form of supplemental α-tocopherol"; applies to "synthetic forms obtained from supplements, fortified foods, or a combination" | hemorrhagic effects ("increased tendency to hemorrhage") | NA-J; [IOM-E](https://nap.nationalacademies.org/read/9810/chapter/8) | value yes (1000). **Scope partly no: JSON says "supplements only"; FNB also covers fortified foods** |
| vitamin_c | 19+ and P/L (14–18: 1,800) | 2,000 | mg | total | osmotic diarrhea and gastrointestinal disturbances | NA-J; [IOM-C](https://nap.nationalacademies.org/read/9810/chapter/7) | yes (2000, total) |
| niacin | 19+ and P/L (14–18: 30) | 35 | mg | synthetic forms from supplements, fortified foods, or both | flushing | NA-J; [IOM-Nia](https://nap.nationalacademies.org/read/6015/chapter/8) | yes (35, "supplements and fortified foods") |
| thiamin | all | no UL (ND) | mg | n/a | n/a | NA-J | yes (null) |
| vitamin_b6 | 19+ and P/L (14–18: 80) | 100 | mg | total (no scope footnote in NA-J) | sensory neuropathy | NA-J; [IOM-B6](https://nap.nationalacademies.org/read/6015/chapter/9) | yes (100, total) |
| vitamin_b12 | all | no UL (ND) | µg | n/a | n/a | NA-J | yes (null) |
| folate | 19+ and P/L (14–18: 800) | 1,000 | µg | synthetic folic acid from fortified food or supplements, "exclusive of food folate" | precipitating or exacerbating neuropathy in vitamin B12-deficient people | NA-J; [IOM-Fol](https://nap.nationalacademies.org/read/6015/chapter/10) | yes (1000) |
| choline | 19+ and P/L (14–18: 3.0 g) | 3.5 g = 3,500 | mg | total | hypotension; fishy body odor as the secondary consideration | NA-J; [IOM-Cho](https://nap.nationalacademies.org/read/6015/chapter/14) | yes (3500) |
| vitamin_k | all | no UL (ND) | µg | n/a | n/a. LPI: "No tolerable upper intake level (UL) has been established for vitamin K" | NA-J; [LPI-K](https://lpi.oregonstate.edu/mic/vitamins/vitamin-K) | yes (null) |
| linoleic_acid | all | none in UL tables | g | n/a | n/a | NA-J | yes (null) |
| ala | all | none in UL tables | g | n/a | n/a | NA-J | yes (null) |
| saturated_fat | adults | no UL. FNB recommendation: "As low as possible while consuming a nutritionally adequate diet" | % kcal | n/a | n/a | NA-J (Additional Macronutrient Recommendations) | JSON's 10% is the DGA limit, correctly labeled; no conflict |
| added_sugars | adults | no UL. FNB: "Limit to no more than 25% of total energy" (footnote: "Not a recommended intake") | % kcal | n/a | n/a | NA-J | JSON's 10% is the DGA limit, correctly labeled. FNB's separate 25% ceiling is not in the JSON |
| molybdenum | 19+ and P/L (14–18: 1,700 µg) | 2,000 µg = 2 | mg | total | impaired reproduction and growth in animals (reproductive effects in rats) | NA-J; [IOM-Mo](https://nap.nationalacademies.org/read/10026/chapter/13) | **NO (by design): JSON `ul` 0.6 = EFSA. The US UL is 2 mg** |
| manganese | 19+ and P/L (14–18: 9) | 11 | mg | total | elevated blood manganese and neurotoxicity (UL from a NOAEL for Western diets) | NA-J; [IOM-Mn](https://nap.nationalacademies.org/read/10026/chapter/12) | **NO: JSON `ul` null; the US UL is 11 mg** |
| water | adults | none in UL tables | L | n/a | n/a | NA-J | yes (null) |
| epa_dha, epa | adults | not a DRI nutrient; no UL in NA-J | mg / g | n/a | n/a | NA-J | yes (null) |
| beta_glucan, psyllium_fiber, soy_protein, cereal_fiber, lutein_zeaxanthin | adults | not in the DRI UL tables | — | n/a | n/a | NA-J | yes (null) |
| beta_carotene | adults | no UL ("carotenoids" ND). NA-J footnote: "β-Carotene supplements are advised only to serve as a provitamin A source for individuals at risk of vitamin A deficiency" | mg | n/a | n/a | NA-J | yes (null) |
| carbohydrate, caffeine, alcohol | adults | not in the DRI UL tables | — | n/a | n/a | NA-J | yes (null) |

#### Explicit mismatch list (JSON vs National Academies)
1. **phosphorus**: JSON `ul` null. The US UL is 4,000 mg (19–70), 3,000 mg (>70), 3,500 mg (pregnancy) and 4,000 mg (lactation), on a total-intake basis. Sources: [NA-J](https://nap.nationalacademies.org/read/25353/chapter/28), [IOM-P](https://nap.nationalacademies.org/read/5776/chapter/7).
2. **manganese**: JSON `ul` null. The US UL is 11 mg/day (total). Source: [IOM-Mn](https://nap.nationalacademies.org/read/10026/chapter/12).
3. **copper**: JSON `ul` 5 mg is the EFSA value. The US UL is 10 mg/day (10,000 µg, total; critical effect liver damage). Source: [IOM-Cu](https://nap.nationalacademies.org/read/10026/chapter/9). Not an error if Kirby deliberately uses EFSA, but `ul_basis` must stay "EFSA".
4. **molybdenum**: JSON `ul` 0.6 mg is the EFSA value. The US UL is 2 mg/day (2,000 µg). Source: [IOM-Mo](https://nap.nationalacademies.org/read/10026/chapter/13). Same caveat as copper.
5. **vitamin_e scope**: JSON says "supplements only". FNB says "any form of supplemental α-tocopherol" and that the UL applies to "synthetic forms obtained from supplements, fortified foods, or a combination". Fortified foods should be included. Sources: [NA-J](https://nap.nationalacademies.org/read/25353/chapter/28), [IOM-E](https://nap.nationalacademies.org/read/9810/chapter/8).
6. **calcium pregnancy/lactation**: the UL at ages 19–50 is 2,500 mg (14–18: 3,000 mg) per [NA-J](https://nap.nationalacademies.org/read/25353/chapter/28). The JSON has no P/L UL, and its note mentions only P/L RDAs. This is an omission, not a contradiction.
7. **magnesium note wording**: "supplements and fortificants" vs FNB's "pharmacological agent only and do not include intake from food and water". The value (350) and `ul_scope` match. This is a wording issue only.
8. **potassium**: the JSON says "No lactation value given". NA-J gives the lactation AI as 2,800 mg/d (19–50; 14–18: 2,500) and the pregnancy AI as 2,900 mg/d (19–50; 14–18: 2,600). The JSON's pregnancy 2,900 matches. Source: [NA-J](https://nap.nationalacademies.org/read/25353/chapter/28).

All other JSON US UL values match NA-J exactly: calcium 2,500/2,000; iron 45; magnesium 350; zinc 40; selenium 400; iodine 1,100; vitamin A 3,000; vitamin D 4,000 IU; vitamin E 1,000; vitamin C 2,000; niacin 35; B6 100; folate 1,000; choline 3,500. Their `ul_verified: false` flags can be set to true, citing NA-J plus the chapter in the table above.

#### RDA/AI cross-checks for entries whose JSON `rda_ai` is empty or partial
From the [NA-J](https://nap.nationalacademies.org/read/25353/chapter/28) elements RDA/AI table. These are offered for filling in the JSON, not as mismatches:
- copper RDA: 900 µg (19+); pregnancy 1,000 µg; lactation 1,300 µg.
- molybdenum RDA: 45 µg (19+); P/L 50 µg.
- manganese AI: men 2.3 mg, women 1.8 mg; pregnancy 2.0 mg; lactation 2.6 mg.

### Inferences
- If the optimizer applies `ul` as a hard cap, it should honor `ul_scope`, because five ULs exclude food sources:
  - Magnesium: nonfood/pharmacological sources only.
  - Vitamin A: preformed only.
  - Vitamin E, niacin and folate: synthetic forms from supplements and fortified foods only.
- Applying any of these to whole-food totals would wrongly penalize foods such as leafy greens, legumes, liver-free plant foods, and food-folate sources.
- Copper and molybdenum: Kirby uses the stricter EFSA values, which is the conservative choice. If US values are wanted, they are 10 mg and 2 mg.
- Phosphorus at 3,000–4,000 mg/day and manganese at 11 mg/day are well above typical whole-food intakes, so adding them is unlikely to bind except with supplements.
- The age >70 phosphorus UL (3,000 mg) is the one age-specific UL besides calcium. Age-specific ULs therefore exist for calcium (51+) and phosphorus (>70) only.

### Gaps
- Protein, fiber, water, linoleic acid and ALA: there is no UL in the NA-J UL tables. The primary macronutrient report (NAP 10490) and the Essential Guide (NAP 11537) are image-only in OpenBook, so no UL text could be extracted. ODS (403) and NCBI Bookshelf (captcha) were unavailable.
- No EFSA values were re-checked. Out of scope.

---

## What are the selenium and iodine RDAs?

### Takeaway
Selenium RDA is 55 µg/day for all adults 19+ (pregnancy 60 µg, lactation 70 µg). Iodine RDA is 150 µg/day for all adults 19+ (pregnancy 220 µg, lactation 290 µg). Both report items are now VERIFIED. The JSON's iodine pregnancy (220) and lactation (290) values match.

### Cited Findings
- Elements RDA table, rows 19–30, 31–50, 51–70 and >70, men and women: selenium 55 µg/d; pregnancy 60 µg/d (14–50); lactation 70 µg/d (14–50) — [NA-J](https://nap.nationalacademies.org/read/25353/chapter/28)
- Same table: iodine 150 µg/d for all adults; pregnancy 220 µg/d; lactation 290 µg/d. Values are RDAs (shown in bold, no asterisk) — [NA-J](https://nap.nationalacademies.org/read/25353/chapter/28)
- Corroboration: "The current recommended dietary allowance (RDA) set by the US National Academy of Medicine is 55 μg/day for adolescents and most adults" — [LPI-Se](https://lpi.oregonstate.edu/mic/minerals/selenium)
- Corroboration: LPI gives the selenium UL as 400 µg/day "and includes both selenium obtained from food … and selenium from supplements". Its table lists Brazil nuts at 544 µg per 1 oz (6 kernels) "from selenium-rich soil" — [LPI-Se](https://lpi.oregonstate.edu/mic/minerals/selenium)
- Corroboration: "long-term iodine intake above the tolerable upper intake level (UL) of 1,100 μg/day may increase the risk of thyroid disorders, including iodine-induced goiter and hypothyroidism" — [LPI-I](https://lpi.oregonstate.edu/mic/minerals/iodine)

### Inferences
- JSON `selenium.rda_ai` can take adults 55, pregnancy 60, lactation 70. `iodine.rda_ai` can add all adult bands at 150.
- A single ounce of Brazil nuts (544 µg, per LPI) exceeds the 400 µg UL. So the optimizer's selenium cap will bind on Brazil nuts at about 0.7 oz/day, assuming selenium-rich-soil nuts.

### Gaps
- Nothing was found on documented selenosis cases from Brazil nuts, the related report item. LPI's page gave the content figure only.

---

## Which items in the report's "Unverified claims" table are now verified, refuted or still unverifiable?

### Takeaway
- **Now VERIFIED** from primary or official sources:
  - All of the listed US UL values.
  - Selenium and iodine RDAs.
  - Adult zinc UL 40 mg.
  - The +35 mg vitamin C for smokers.
  - The vegetarian iron 1.8× multiplier, from the primary IOM report.
  - The IOM advice that adults over 50 get B12 mainly from fortified foods or supplements, plus the "10 to 30 percent" of older people figure.
  - IARC's "more than 800" studies.
- **REFUTED**: nothing.
- **STILL UNVERIFIED**:
  - The remaining IARC Monograph 114 figures (18% per 50 g processed meat, 17% per 100 g red meat, 22 experts from 10 countries, about 34,000 deaths), because iarc.who.int, thelancet.com and the WHO Q&A text were not reachable.
  - Agency (as opposed to LPI) warfarin guidance.
  - Vegan algal DHA as an explicit recommendation (only partly supported).

### Cited Findings

| Item text as it appears in the report | New status | Evidence |
|---|---|---|
| "US National Academies ULs: calcium 2,500/2,000; iron 45; magnesium 350 (supplements); zinc 40; selenium 400; iodine 1,100; preformed vitamin A 3,000; vitamin D 4,000 IU; vitamin E 1,000 (supplements); vitamin C 2,000; niacin 35 (supplements); B6 100; folate 1,000 (supplements); choline 3,500" | **VERIFIED** (all values). Scope nuance: the vitamin E, niacin and folate ULs cover supplements *and fortified foods*; magnesium covers pharmacological/nonfood sources | [NA-J](https://nap.nationalacademies.org/read/25353/chapter/28) plus the chapter sources in the master table |
| "Selenium RDA 55 µg; iodine RDA 150 µg" | **VERIFIED** | [NA-J](https://nap.nationalacademies.org/read/25353/chapter/28); [LPI-Se](https://lpi.oregonstate.edu/mic/minerals/selenium) |
| "ODS values for vitamin C, D, zinc and selenium RDAs and ULs" (remaining part: "zinc UL 40 and selenium values unverified") | **VERIFIED** via FNB tables (ODS itself still 403): zinc UL 40 mg; selenium RDA 55 µg, UL 400 µg | [NA-J](https://nap.nationalacademies.org/read/25353/chapter/28) |
| "Adult zinc UL of 40 mg (AREDS 80 mg = 2× UL)" | **VERIFIED** (40 mg, total intake; so 80 mg is 2× the UL) | [IOM-Zn](https://nap.nationalacademies.org/read/10026/chapter/14) |
| "Vitamin C RDA 75/90 mg and +35 mg for smokers" (remaining part: "smoker increment unverified") | **VERIFIED**: "the requirement for smokers is increased by 35 mg/day" | [IOM-C](https://nap.nationalacademies.org/read/9810/chapter/7) |
| "Vegetarian iron multiplier of 1.8 (primary IOM report)" | **VERIFIED** from the primary report: vegetarian diet bioavailability "approximately 10 percent, rather than the 18 percent from a mixed Western diet. Hence the requirement for iron is 1.8 times higher for vegetarians" | [IOM-Fe](https://nap.nationalacademies.org/read/10026/chapter/11) |
| "B12 deficiency symptoms; IOM advice that adults over 50 use synthetic B12; 10-30% of older adults have atrophic gastritis; US B12 deficiency prevalence" | **PARTLY VERIFIED** (details after this table) | [IOM-B12](https://nap.nationalacademies.org/read/6015/chapter/11); [LPI-B12](https://lpi.oregonstate.edu/mic/vitamins/vitamin-B12) |
| "B12 malabsorption in adults 50+ (atrophic gastritis, PPIs, metformin) and NIA/NIH advice" | **PARTLY VERIFIED**: atrophic gastritis, acid-secretion inhibitors and metformin are confirmed by LPI. NIA/NIH advice is STILL UNVERIFIED | [LPI-B12](https://lpi.oregonstate.edu/mic/vitamins/vitamin-B12) |
| "Agency guidance that warfarin users should keep vitamin K intake consistent" | **STILL UNVERIFIED as agency guidance**; non-agency corroboration found (details after this table) | [LPI-K](https://lpi.oregonstate.edu/mic/vitamins/vitamin-K) |
| "Vegans' DHA/EPA from algal oil" and "EPA/DHA for vegans (algal oil) unverified" | **PARTLY VERIFIED** (details after this table) | [LPI-EFA](https://lpi.oregonstate.edu/mic/other-nutrients/essential-fatty-acids) |
| "Vitamin C supplements and kidney stone risk" | **STILL UNVERIFIED** as a risk claim. The FNB 2000 report found that "in vivo data do not clearly show a causal relationship between excess vitamin C intake by apparently healthy individuals and other adverse effects (i.e., kidney stone formation …)". NIDDK and newer cohorts were not checked | [IOM-C](https://nap.nationalacademies.org/read/9810/chapter/7) |
| "IARC Monograph 114 figures: 18% higher CRC risk per 50 g/day processed meat; 17% per 100 g/day red meat; 22 experts from 10 countries; more than 800 studies; about 34,000 cancer deaths/year" | **"more than 800 studies" VERIFIED.** 18%, 17%, 22 experts/10 countries and 34,000 deaths are **STILL UNVERIFIED** (details after this table) | [IARC-114](https://europepmc.org/abstract/MED/29949327) |
| "WCRF alcohol threshold (>30 g/day for colorectal); alcohol convincing for mouth, pharynx, larynx, esophagus, breast, liver and stomach cancers" | **STILL UNVERIFIED** as a WCRF statement; NCI corroborates most sites but lists colon/rectum, not stomach (details after this table) | [NCI-Diet](https://www.cancer.gov/about-cancer/causes-prevention/risk/diet) |
| "Documented selenosis cases from Brazil nuts" | **STILL UNVERIFIED** (no case reports fetched; LPI gives 544 µg/oz only) | [LPI-Se](https://lpi.oregonstate.edu/mic/minerals/selenium) |
| "US 'no UL' status" for potassium (JSON note) | **VERIFIED**: no potassium UL can be established | [NA-K-tox](https://nap.nationalacademies.org/read/25353/chapter/9) |
| "Vitamin K AI of 90 µg (women) / 120 µg (men)" (already verified elsewhere) | Additional support: LPI cites 90–120 µg/day and says no UL exists | [LPI-K](https://lpi.oregonstate.edu/mic/vitamins/vitamin-K) |

Details for the partial and unverified rows:
- **B12, older adults (IOM advice and the 10–30% figure).** The IOM advice and the 10–30% figure are VERIFIED. IOM says: "Because 10 to 30 percent of older people may be unable to absorb naturally occurring vitamin B12, it is advisable for those older than 50 years to meet their RDA mainly by consuming foods fortified with vitamin B12 or a vitamin B12-containing supplement" ([IOM-B12](https://nap.nationalacademies.org/read/6015/chapter/11)).
- **B12, atrophic gastritis wording.** LPI says "Atrophic gastritis is thought to affect 10%-30% of people over 60 years of age" ([LPI-B12](https://lpi.oregonstate.edu/mic/vitamins/vitamin-B12)). So the "10-30%" is right, but the primary source frames it as malabsorption in "older people", and LPI says over 60, not over 50.
- **B12, still unverified.** Deficiency symptoms and US deficiency prevalence were not checked.
- **Warfarin and vitamin K.** LPI (not an agency) says: "It is generally recommended that individuals using warfarin try to consume the AI for vitamin K (90-120 μg/day) and avoid large fluctuations in vitamin K intake that might interfere with the adjustment of their anticoagulant dose." It also says the "anticoagulant effect of vitamin K antagonists (e.g., warfarin) may be compromised by very high dietary or supplemental vitamin K intake" ([LPI-K](https://lpi.oregonstate.edu/mic/vitamins/vitamin-K)).
- **Vegan algal DHA.** LPI says "DHA supplements derived from algal and fungal sources are also available". DHA retroconverts to EPA at an estimated 7.4%–13.8%, "with no significant difference between omnivores and vegetarians", so "DHA supplementation may represent an alternative to fish oil" ([LPI-EFA](https://lpi.oregonstate.edu/mic/other-nutrients/essential-fatty-acids)). No source was found that explicitly *recommends* algal oil for vegans.
- **IARC Monograph 114.**
  - Verified: the Monograph 114 abstract states "The Working Group assessed more than 800 epidemiological studies that investigated the association of cancer (more than 15 types) with consumption of red meat or processed meat" ([IARC-114](https://europepmc.org/abstract/MED/29949327)).
  - Why the rest is unverified: Bouvard 2015 has no abstract in Europe PMC, and the Lancet full text returned 403. The IARC press release pr240 was blocked (iarc.who.int DNS), and the WHO Q&A rendered no text.
  - A web-search summary repeated the 18%, 22 experts/10 countries and 800 studies figures, but its pages were not fetched, so it is not counted.
  - One open-access secondary paper (PMC11101510) attributes "18% higher risk" per 50 g/day processed meat to the WCRF/AICR meta-analyses, together with 12% per 100 g/day red meat. This conflicts with the attribution of these numbers to IARC.
- **WCRF alcohol and cancer sites.** NCI says: "alcohol is a known cause of cancer. Heavy or regular alcohol consumption increases the risk of developing cancers of the oral cavity (excluding the lips), pharynx (throat), larynx (voice box), esophagus, liver, breast, colon, and rectum" ([NCI-Diet](https://www.cancer.gov/about-cancer/causes-prevention/risk/diet)). So NCI corroborates mouth, pharynx, larynx, esophagus, breast and liver. It lists colon/rectum and does not list stomach. The >30 g/day threshold was not found.

Other NCI diet-page statements, in case the report wants them:
- On charred meat: "Exposure to high levels of HCAs and PAHs can cause cancer in animals; however, whether such exposure causes cancer in humans is unclear."
- On red wine: "Although red wine has been suspected of reducing cancer risk, there is no scientific evidence for such an association."

Source: [NCI-Diet](https://www.cancer.gov/about-cancer/causes-prevention/risk/diet)

LPI older-adult B12 dose (useful context, not a report item): "the Linus Pauling Institute (LPI) recommends that adults older than 50 years take 100 to 400 μg/day of supplemental vitamin B12." This is an institute recommendation, not a DRI. Source: [LPI-B12](https://lpi.oregonstate.edu/mic/vitamins/vitamin-B12)

### Inferences
- The report's statement that "US (National Academies) Tolerable Upper Intake Levels could not be confirmed from the primary source" is now out of date. All US ULs it lists were read from the National Academies' own summary tables and source chapters.
- For IARC figures, the report should keep WCRF's 16% per 50 g/day as the working number until IARC's own text can be fetched. A secondary source attributes the 18% figure to WCRF/AICR, which suggests the IARC-vs-WCRF attribution needs care.
- NCI's alcohol list includes colorectal cancer and omits stomach. If Kirby cites NCI instead of WCRF, the stomach site should be dropped.

### Gaps
- IARC press release pr240, the IARC Q&A and the Bouvard 2015 full text could not be fetched: iarc.who.int is not resolvable in this session (it needs allowing in network settings), and thelancet.com returned 403. NCBI Bookshelf NBK507971, which has the full monograph, hit a captcha.
- ODS fact sheets (vitamin K/warfarin agency wording, B12 prevalence) returned 403 again.
- NIA/NIH B12 advice, B12 deficiency symptoms and prevalence, and Brazil-nut selenosis case reports were not searched further, to stay within the tool budget.
- Whether DGA 2025-2030 supersedes the 2020-2025 values was not checked (out of scope).
