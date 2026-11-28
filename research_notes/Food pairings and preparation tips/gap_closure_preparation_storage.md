# Gap closure: food preparation/cooking and buying/storage (follow-up verification pass, 2026-11-28)

Scope and access note for the report writer:
- This file updates two notes files, which were left unedited: `preparation_cooking.md` (cited as **PC**, with its section number, e.g. PC §9, or its UNVERIFIED-list item, e.g. PC-U8) and `buying_storage.md` (cited as **BS**, with its section number or UNVERIFIED-list item, e.g. BS-U4).
- Status labels: **VERIFIED** (confirmed in a fetched primary or authoritative source), **PARTLY VERIFIED** (direction or part of the claim confirmed; exact figure or wording not), **REFUTED** (a fetched source contradicts it), **STILL UNVERIFIED** (no fetched primary source), **NEW** (not in the earlier notes).
- Grades: A = agency or authoritative consensus (USDA/FDA/NCI/WHO/EFSA) or strong meta-analysis; B = consistent, replicated human studies or food-chemistry measurements; C = lab, animal or single study.
- **Reachable this session (fetched with curl):** ars.usda.gov (Retention Factors PDF and ASCII file), cancer.gov, nchfp.uga.edu (static pages), ers.usda.gov (including the CSV data), lpi.oregonstate.edu, fdc.nal.usda.gov (bulk SR Legacy download), fda.gov, and the Europe PMC REST API (abstracts).
- **Still blocked:**
  - www.fsis.usda.gov: Akamai "Access Denied" to curl, and DNS failure in WebFetch. This blocked FoodKeeper JSON as well.
  - foodsafety.gov, food.gov.uk (proxy 403; tried once as instructed), sciencedirect.com, sheffield.ac.uk, ucce.ucdavis.edu (Rickman PDF), todaysdietitian.com, americastestkitchen.com, bushbeans.com, hsph.harvard.edu, api.nal.usda.gov, eutils.ncbi.nlm.nih.gov.
  - pmc.ncbi.nlm.nih.gov is reachable but returns a reCAPTCHA page, so no full text could be read there.
  - One NCHFP page (infused oils) renders its body with JavaScript and gave no text.
- Where a figure comes only from a search-engine summary, it is labeled "snippet-only".

---

## Key question 1: For each unverified item, is it verified, refuted, or still unverifiable? With exact numbers and source.

### Takeaway
- **Closed with primary or authoritative sources:**
  - USDA retention factors: full table pulled.
  - NCI meat-cooking advice: flip often, microwave first, remove char, avoid drippings gravy. Marinating is **not** in the NCI sheet.
  - NCHFP sauerkraut parameters.
  - FDA egg, leftover, freezer-time, date-label and safe-temperature rules. These are FDA equivalents of the FSIS pages, which stayed blocked.
  - ERS 2023 prices per cup equivalent.
  - FDA-authored rice "excess water" magnitudes.
  - Menon PBA removal percentages.
  - Hack-and-hold, from a primary study (90 min, not 40 min).
  - FoodData Central per-serving values for canned salmon, sardines and UV mushrooms.
  - Draining and rinsing canned beans: magnitude independently confirmed with USDA composition data.
- **Refuted:** onion "crush and wait". Crushing onions before heating makes them lose antiplatelet activity *faster*.
- **Still unverified:**
  - From primary sources: FSIS-specific wording (egg washing and cuticle, "Best if Used By" phrase, rice/*B. cereus*, FoodKeeper pantry times), Carwile BPA numbers, Heaney calcium settling, Rickman table values, the De Alzaa EVOO numbers, exact PBA step volumes and times, and the UK FSA potato reversal.
  - The FSA potato reversal is strongly corroborated by snippets of the FSA page itself.

### Cited Findings

#### Status ledger (one line per earlier item)

| # | Notes file → item | New status | Grade | One-line result |
|---|---|---|---|---|
| 1 | PC-U9; PC §5 Gaps ("no specific USDA retention values") | **VERIFIED** | A (agency database; coarse categories) | Full USDA Release 6 factors pulled; compact table below. No microwave category exists in the table. |
| 2 | PC-U8; PC §9 (NCI flip/microwave/char/gravy) | **VERIFIED** (marinating: **not in NCI**) | A (NCI agency page; underlying data lab) | NCI page reviewed July 11, 2017: avoid open flame/hot metal and long cooking, microwave first, turn continuously, remove char, skip drippings gravy. |
| 3 | PC-U10; PC §16 (sauerkraut) | **VERIFIED** (salt % is a derived estimate) | A (USDA/NCHFP tested procedure) | 3 Tbsp canning salt per 5 lb cabbage; 70–75 °F for 3–4 wk; 60–65 °F for 5–6 wk; <60 °F may not ferment; >75 °F soft; do not cut salt. |
| 4 | PC-U13 (2-hour rule; Salmonella); BS-U6 (eggs) | **VERIFIED via FDA** (FSIS cuticle/washing wording STILL UNVERIFIED) | A | FDA: 2 h (1 h above 90 °F); fridge ≤40 °F; eggs used within 3 weeks for best quality; egg dishes 160 °F; reheat 165 °F. |
| 5 | BS-U5; BS §11 (product dating) | **PARTLY VERIFIED** (FDA) | A | FDA: "use by" is a quality date, not a safety date; infant formula (and some baby foods) is the exception. FSIS "Best if Used By" recommendation still blocked. |
| 6 | BS §11 (fridge/freezer times; leftovers) | **VERIFIED via FDA chart** | A | Cooked meat leftovers 3–4 days fridge / 2–3 months freezer; raw ground meat 1–2 days / 3–4 months; and more (see below). |
| 7 | PC-U13 (raw sprout risk) | **VERIFIED** | A | FDA: sprouts are grown in warm, humid conditions; vulnerable groups should avoid raw or lightly cooked sprouts of any kind. |
| 8 | PC §7 (cook-and-cool rice: 2 h; "few days") | **PARTLY VERIFIED** (general FDA rules; rice-specific *B. cereus* page STILL UNVERIFIED) | A | Refrigerate within 2 h, in shallow containers; leftovers 3–4 days. |
| 9 | BS-U9; BS §5 (FoodKeeper flour/nuts/oils) | **STILL UNVERIFIED** | — | FSIS/FoodKeeper blocked. |
| 10 | BS-U4; BS §1 (ERS prices) | **VERIFIED** (2022 snippet figures and 2023 counts) | A (agency data) | 2023 data: cheapest are dried pinto beans $0.23, watermelon $0.26, dried black beans $0.26 per cup eq.; 9 fruit and 19 vegetable products at ≤$0.50. |
| 11 | BS-U10; BS §14 (FDA rice excess-water advice) | **PARTLY VERIFIED** | B (FDA-authored lab study; FDA lists it, no consumer advice wording found) | Gray et al. 2016 (FDA): excess water cuts inorganic As 40% (polished long grain), 60% (parboiled), 50% (brown), but enriched Fe, folate, niacin and thiamin fall 50–70%. Rinsing barely lowers As and washes off enrichment. |
| 12 | PC-U4; PC §8 (PBA steps) | **PARTLY VERIFIED** | C (single lab study) | Menon 2021 abstract: PBA removed 54% (brown) and 73% (white) of iAs. Step volumes/times STILL UNVERIFIED (full text blocked). |
| 13 | PC-U1; PC §4 (hack and hold) | **VERIFIED** for 90 min; "40 min" STILL UNVERIFIED | C (single lab study) | Wu et al. 2018: 90-min hydrolysis before stir-frying raised sulforaphane 2.8× and total ITCs 2.6× vs immediate stir-frying. |
| 14 | PC-U2; PC §1 (onion/leek crush-and-wait) | **REFUTED** for onion (leek untested) | C (in vitro) | Crushed onions lost in-vitro antiplatelet activity after 10 min of oven heating, vs 20 min (quarters) and 30 min (whole). |
| 15 | PC §1 (garlic crush and wait) | **VERIFIED** (LPI plus primary) | C (in vitro/animal), summarized by LPI | Thiosulfinate formation is complete 10–60 s after crushing. A 10-min stand partly protects activity during 60 s of microwaving. |
| 16 | PC-U5; PC §11; BS-U7 (canned beans sodium) | **PARTLY VERIFIED** (Duyff 36%/41% snippet-only; USDA composition data independently confirm magnitude) | B | USDA SR Legacy: draining removes about 44–45% of the sodium in a whole can; drain plus rinse removes about 50–54%. |
| 17 | BS-U12 (FDC per-serving values) | **VERIFIED** | A (USDA database) | Sardines (Atlantic, in oil, with bone): 351 mg Ca and 4.4 µg vitamin D per 92 g can. Pink salmon drained (with bones): 241 mg Ca and 12.3 µg D per 3 oz. UV crimini: 23 µg D per cup sliced. |
| 18 | BS §8 (UV mushrooms) | **VERIFIED** (composition) | A (USDA database) | Untreated white mushrooms 0.2 µg D/100 g vs UV crimini 31.9 µg and UV portabella 28.4 µg/100 g raw. |
| 19 | BS-U1 (Carwile BPA) | **STILL UNVERIFIED from primary** (consistent snippets) | B if confirmed (RCT crossover) | Snippets: 12 oz/day for 5 days; 20.8 vs 1.1 µg/L; +1,221%; n=75 analyzed (84 enrolled in one summary). |
| 20 | BS-U2 (Heaney settling) | **STILL UNVERIFIED** | — | Only the citation is confirmed (JADA 2006;106:1753, doi 10.1016/j.jada.2006.08.008). "Up to 85% lower" is a trade-press snippet. |
| 21 | BS-U3 (Rickman 2007 tables) | **STILL UNVERIFIED** | — | Full text and UC Davis PDF blocked. |
| 22 | PC-U6; PC §12 (De Alzaa EVOO) | **STILL UNVERIFIED** | — | Not indexed in Europe PMC; host blocked. |
| 23 | PC-U7; PC §10; BS-U11 (UK FSA potato fridge reversal vs FDA) | FDA side **VERIFIED**; FSA side **STILL UNVERIFIED (snippet-only but consistent)** | FDA A; FSA A if confirmed | FDA (03/05/2024) still says store potatoes outside the fridge. Snippets of the FSA page say fridge storage "doesn't materially increase acrylamide forming potential" (COT-reviewed), and that people can choose either. |
| 24 | PC-U3 (garlic-in-oil botulism) | **STILL UNVERIFIED** | — | The NCHFP "How to Safely Make Infused Oils" page exists, but its body is rendered by JavaScript and could not be read. |
| 25 | PC-U11, U12 (cut size), U14 (cold brew, tea), U15 (oil discard signs); BS-U8 (flax); avidin (PC §15) | **STILL UNVERIFIED** | — | Not reachable or not searched further this pass. The USDA table gives partial evidence on cut/peel and on holding (see below). |

#### 1. USDA Table of Nutrient Retention Factors, Release 6 (Dec 2007) — updates PC-U9, PC §5, PC §6, PC §7 (VERIFIED)

Method notes (from the PDF introduction):
- "True retention" %TR = (Nc×Gc)/(Nr×Gr)×100. This is the nutrient remaining in the cooked food relative to the raw food, accounting for weight change.
- Factors are reported to the nearest 5%, and factors calculated above 100% are reported as 100.
- The table covers about 290 foods, 16 vitamins, 8 minerals and alcohol.
- Release 6 only added choline; the other 25 components are unchanged from Release 5 (2003). Choline factors range from 70% to 100%, and many are imputed.
- Worked example in the document: boiled greens retain 85% vitamin C, so raw spinach at 28 mg/100 g gives 23.8 mg/100 g boiled. (Note: in the ASCII file, the "VEG,GREENS,BOILED" rows give 55–70% depending on the amount of water, so the PDF example's 85% does not match any single boiled-greens row. Treat the example as illustrative.)
- Many entries carry 1975 dates (e.g. eggs and milk show 09/1975).
- **There is no microwave category for vegetables. Microwaving vs steaming cannot be compared from this table.**
- Sources: [USDA Table of Nutrient Retention Factors, Release 6 (PDF)](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/retn/retn06.pdf); [ASCII data file](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/retn/retn06.txt)

Compact table: % retained vs raw. Vit C = total ascorbic acid; Folate = food folate; K = potassium; Mg = magnesium; β-car = beta-carotene. Source: retn06.txt.

| Retn code | Category and method | Vit C | Thiamin | Ribo | Niacin | B6 | Folate | K | Mg | Fe | Zn | β-car |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3015 | Greens, stir-fry | 85 | 90 | 95 | 95 | 95 | 85 | 100 | 100 | 100 | 100 | 90 |
| 3001 | Greens, baked | 70 | 90 | 95 | 95 | 95 | 75 | 100 | 100 | 100 | 100 | 95 |
| 3006 | Greens, boiled, water used | 70 | 90 | 95 | 95 | 95 | 75 | 100 | 100 | 100 | 100 | 95 |
| 3004 | Greens, boiled, little water, drained | 60 | 85 | 95 | 90 | 90 | 65 | 90 | 95 | 95 | 95 | 95 |
| 3005 | Greens, boiled, water to cover, drained | 55 | 80 | 90 | 85 | 85 | 60 | 85 | 95 | 95 | 95 | 95 |
| 3019 | Greens, cooked from frozen, drained | 60 | 90 | 95 | 90 | 90 | 55 | 100 | 100 | 100 | 100 | 95 |
| 3784 | Other veg (e.g. broccoli-type), steamed | 85 | 90 | 95 | 95 | 90 | 85 | 100 | 100 | 100 | 100 | 95 |
| 3785 | Other veg, stir-fry | 85 | 90 | 95 | 95 | 95 | 80 | 100 | 100 | 100 | 100 | 90 |
| 3771 | Other veg, baked | 85 | 90 | 95 | 95 | 95 | 85 | 100 | 100 | 100 | 100 | 95 |
| 3776 | Other veg, boiled, water used | 85 | 90 | 95 | 95 | 90 | 85 | 100 | 100 | 100 | 100 | 95 |
| 3774 | Other veg, boiled, little water, drained | 80 | 85 | 95 | 90 | 90 | 70 | 90 | 95 | 95 | 95 | 90 |
| 3775 | Other veg, boiled, water to cover, drained | 75 | 80 | 90 | 85 | 85 | 65 | 90 | 95 | 95 | 95 | 90 |
| 3780 | Other veg, fried | 85 | 85 | 95 | 90 | 90 | 70 | 100 | 100 | 100 | 100 | 85 |
| 3464 | Roots, steamed | 75 | 90 | 95 | 95 | 95 | 80 | 100 | 100 | 100 | 100 | 90 |
| 3451 | Roots, baked | 75 | 90 | 95 | 95 | 95 | 80 | 100 | 100 | 100 | 100 | 95 |
| 3455 | Roots, boiled, water to cover, drained | 65 | 80 | 90 | 90 | 90 | 65 | 90 | 95 | 95 | 95 | 90 |
| 3301 | Potatoes, baked in skin | 80 | 85 | 95 | 95 | 95 | 90 | 100 | 100 | 100 | 100 | 100 |
| 3307 | Potatoes, boiled in skin | 75 | 80 | 95 | 95 | 95 | 90 | 90 | 95 | 95 | 95 | 100 |
| 3308 | Potatoes, boiled pared, drained | 75 | 80 | 95 | 95 | 95 | 75 | 90 | 95 | 95 | 95 | 100 |
| 3309 | Potatoes, boiled pared, water used | 80 | 80 | 95 | 95 | 95 | 90 | 100 | 100 | 100 | 100 | 100 |
| 3310 | Potatoes, boiled then browned | 60 | 65 | 90 | 90 | 90 | 65 | 90 | 95 | 95 | 95 | 100 |
| 3311 | Potatoes, boiled, **stored**, browned | **25** | 40 | 85 | 80 | 90 | 65 | 90 | 95 | 95 | 95 | 100 |
| 3751 | Tomatoes, boiled/baked | 95 | 95 | 95 | 95 | 95 | 70 | 100 | 100 | 100 | 100 | 95 (lycopene 95) |
| 0501 | Legumes, cooked 15–20 min, boiled, drained | 65 | 65 | 75 | 70 | 70 | 60 | 75 | 80 | 85 | 85 | 85 |
| 0521 | Legumes, cooked 45–75 min, boiled, drained | 65 | 60 | 70 | 65 | 65 | 45 | 70 | 75 | 80 | 85 | 85 |
| 0541 | Legumes, cooked 2–2.5 h, boiled, drained | 65 | **40** | 75 | 55 | 50 | **30** | 65 | 70 | 75 | 85 | 85 |
| 0542 | Legumes, cooked 2–2.5 h, water used | 70 | 45 | 80 | 60 | 55 | 35 | 70 | 75 | 80 | 90 | 90 |
| 0431 | Rice (white/brown), cooked, drained | 75 | 75 | 90 | 95 | 90 | 60 | 85 | 95 | 90 | 95 | 95 |
| 0432 | Rice, cooked, water used (absorption) | 80 | 80 | 90 | 100 | 95 | 70 | 95 | 100 | 95 | 100 | 95 |
| 0381 | Pasta, boiled, drained | 70 | 65 | 75 | 65 | 80 | 70 | **30** | 85 | 75 | 100 | 95 |
| 0384 | Pasta, boiled, not drained | 80 | 80 | 90 | 90 | 90 | 70 | 100 | 100 | 100 | 100 | 95 |
| 0352 | Oatmeal, regular/quick, cooked | 80 | 80 | 90 | 90 | 90 | 70 | 95 | 100 | 95 | 100 | 90 |
| 0301 | Flour/meal, baked | 80 | 80 | 90 | 90 | 90 | 70 | 100 | 100 | 100 | 100 | 90 |
| 0602 | Beef, broiled cut | 80 | 70 | 90 | 80 | 60 | 85 | 85 | 85 | 95 | 100 | 75 |
| 0601 | Beef, roasted | 80 | 55 | 95 | 75 | 50 | 95 | 80 | 85 | 100 | 100 | 75 |
| 0752 | Ground beef, browned+simmered, **with** drippings | 85 | 60 | 100 | 90 | 50 | 70 | 100 | 100 | 100 | 100 | 80 |
| 0751 | Ground beef, browned+simmered, **without** drippings | 80 | 45 | 85 | 55 | 35 | 65 | 55 | 65 | 100 | 100 | 75 |
| 0805 | Chicken, roasted | 80 | 70 | 90 | 80 | 80 | 60 | 80 | 75 | 90 | 100 | 75 |
| 0855 | Chicken, simmered, without drippings | 80 | 55 | 95 | 60 | 50 | 60 | 60 | 65 | 90 | 100 | 75 |
| 1254 | Pork, fresh, roasted | 80 | 60 | 95 | 85 | 85 | 95 | 80 | 75 | 100 | 100 | 75 |
| 2451 | Fish >5% fat, baked, without drippings | 80 | 95 | 100 | 100 | 90 | 90 | 100 | 100 | 100 | 100 | 85 |
| 0105 | Eggs, hard cooked | 80 | 85 | 95 | 95 | 95 | 75 | 100 | 100 | 100 | 100 | 100 |
| 0156 | Fruits, frozen | 70 | 95 | 100 | 100 | 100 | 95 | 90 | 100 | 100 | 100 | 95 |
| 0154 | Fruits, canned | 50 | 80 | 90 | 90 | 90 | 50 | 90 | 100 | 100 | 100 | 75 |
| 3788 / 0550 / 0434 | Reheated (veg / legumes / rice) | 90 / 95 / 95 | 95 / 95 / 95 | 100 / 95 / 100 | 100 / 95 / 100 | 100 / 95 / 100 | 95 / 95 / 95 | 100 | 100 | 100 | 100 | 100 |
| 2153 | Milk heated ~1 h | 45 | 60 | 100 | 100 | 55 | 70 | 100 | 100 | 100 | 100 | 100 (B12 30) |

Key readings for Kirby (all from the table above; grade A as database values, but they are coarse category factors):
- **Water is the main lever, more than method.** Greens boiled in water to cover and drained keep 55% vitamin C and 60% folate. Stir-fried greens keep 85% and 85%. Boiled greens where the water is eaten keep 70% and 75%, with 100% potassium.
- **Steaming vs boiling (other vegetables):** steamed keeps 85% vitamin C and 85% folate. Boiled in water to cover and drained keeps 75% and 65%. Potassium is 100% vs 90%.
- **Legume cooking time matters a lot for B vitamins.** Thiamin falls from 65% (15–20 min) to 40% (2–2.5 h); folate from 60% to 30%; B6 from 70% to 50%. Minerals change little (Zn stays 85%).
- **Draining pasta leaves 30% potassium retained** (cooking water drained), vs 100% when not drained. Rice drained vs absorption: folate 60 vs 70, K 85 vs 95.
- **Meat drippings hold water-soluble nutrients.** Ground beef without drippings keeps 45% thiamin, 35% B6 and 55% K, vs 60%, 50% and 100% with drippings. This is a **trade-off with the NCI advice** to avoid gravy made from drippings (HCA/PAH). See item 2.
- **Holding and storing cooked starch costs vitamin C.** Potatoes boiled, stored, then browned keep 25% vitamin C, vs 60% when boiled then browned without storage. A simple reheat retains about 90–95%.
- **Peel on vs pared** (potatoes, boiled, drained): vitamin C is the same (75), folate is 90 vs 75, and potassium is equal (90). Skin-on mainly protects folate in this table. This is partial evidence for PC-U12 (cut size and peel).

#### 2. NCI fact sheet "Chemicals in Meat Cooked at High Temperatures and Cancer Risk" — updates PC-U8, PC §9 (VERIFIED; marinating NOT in NCI)
- Page "Reviewed: July 11, 2017." HCAs and PAHs form when muscle meat (beef, pork, fish, poultry) is cooked at high temperatures. Meats cooked at high temperatures, "especially above 300 ºF (as in grilling or pan frying)", or for a long time "tend to form more HCAs". PAHs form when fat and juices drip onto the fire, causing flames and smoke. — [NCI 2017](https://www.cancer.gov/about-cancer/causes-prevention/risk/diet/cooked-meats-fact-sheet)
- Exact recommendations (all citing NCI ref 29) — [NCI 2017](https://www.cancer.gov/about-cancer/causes-prevention/risk/diet/cooked-meats-fact-sheet):
  - "Avoiding direct exposure of meat to an open flame or a hot metal surface and avoiding prolonged cooking times (especially at high temperatures) can help reduce HCA and PAH formation."
  - "Using a microwave oven to cook meat prior to exposure to high temperatures can also substantially reduce HCA formation by reducing the time that meat must be in contact with high heat to finish cooking."
  - "Continuously turning meat over on a high heat source can substantially reduce HCA formation compared with just leaving the meat on the heat source without flipping it often."
  - "Removing charred portions of meat and refraining from using gravy made from meat drippings can also reduce HCA and PAH exposure."
- Context: "no Federal guidelines address the consumption of foods containing HCAs and PAHs". Population studies "have not established a definitive link". IARC (2015) classed red meat Group 2A but "did not conclude that HCAs and PAHs were associated with cancer incidence." — [NCI 2017](https://www.cancer.gov/about-cancer/causes-prevention/risk/diet/cooked-meats-fact-sheet)
- **Marinating is not mentioned on the NCI page.** Kirby should not attribute marinade advice to NCI. Marinade evidence stays grade C (PC §9 lab studies).
- Grade: A as agency advice on exposure reduction. The health benefit itself is unproven in humans (the evidence is lab and animal).

#### 3. NCHFP sauerkraut and fermentation — updates PC-U10, PC §16 (VERIFIED)
- Recipe ("adapted from the Complete Guide to Home Canning, AIB No. 539, USDA, revised 2015") — [NCHFP Sauerkraut](https://nchfp.uga.edu/how/ferment/sauerkraut):
  - Ingredients: 25 lb cabbage; canning or pickling salt, "3 tablespoons for every 5 pounds of cabbage; about 1 cup total".
  - Start kraut 24–48 h after harvest. Shred to about 1/4 inch (the page text reads "a thickness of a quarter"). Pack until the salt draws juice.
  - If juice does not cover the cabbage, add boiled and cooled brine of "1-1/2 tablespoons of salt per quart of water". Rim at least 4–5 in above the cabbage.
  - Temperature and time: "USDA recommendation is to store at 70º to 75ºF while fermenting … fully fermented in about 3 to 4 weeks; at 60º to 65ºF, fermentation may take 5 to 6 weeks. At temperatures lower than 60ºF, kraut may not ferment. Above 75ºF, kraut may become soft."
  - With a brine-bag weight, do not disturb until bubbling stops. With jar weights, check 2–3 times a week and remove scum.
  - Fully fermented kraut "may be kept tightly covered in the refrigerator for several months", or canned.
- Boiling-water canning times for kraut (NCHFP Table 1), by altitude band 0–1,000 / 1,001–3,000 / 3,001–6,000 / >6,000 ft — [NCHFP Sauerkraut](https://nchfp.uga.edu/how/ferment/sauerkraut):
  - Hot pack, pints: 10 / 15 / 15 / 20 min
  - Hot pack, quarts: 15 / 20 / 20 / 25 min
  - Raw pack, pints: 20 / 25 / 30 / 35 min
  - Raw pack, quarts: 25 / 30 / 35 / 40 min
- Salt safety rule: "the salt used in making fermented sauerkraut and brined pickles not only provides characteristic flavor but also is vital to safety and texture … Caution: Do not attempt to make sauerkraut or fermented pickles by cutting back on the salt required." Use canning or pickling salt; flake salt varies in density and is not recommended. — [NCHFP General Information on Fermenting](https://nchfp.uga.edu/how/ferment/general-information-on-fermenting/general-information-on-fermenting/)
- Acidity rule (for pickles): "There must be a minimum, uniform level of acid throughout the mixed product to prevent the growth of botulinum bacteria." Use 5% acidity vinegar. Do not alter vinegar, food or water proportions. — [NCHFP General Information](https://nchfp.uga.edu/how/ferment/general-information-on-fermenting/general-information-on-fermenting/)
- Spoilage: "Soft or slippery pickles. (If spoilage is evident, do not eat.)" — [NCHFP Problems with Fermented Pickles](https://nchfp.uga.edu/how/ferment/general-information-on-fermenting/causes-and-possible-solutions-for-problems-with-fermented-pickles/)
- Blanching before freezing "helps retard loss of vitamins". Meat can be cooked from frozen, allowing up to 1.5× the time for large roasts. Never thaw at room temperature or in a conventional oven. — [NCHFP FAQ panel on same pages](https://nchfp.uga.edu/how/ferment/sauerkraut)
- Grade: A (USDA-tested procedure).
- Derived (inference, not stated by NCHFP): 3 Tbsp of canning salt is roughly 50–55 g, depending on the brand's density, against 2.27 kg of cabbage. That gives about 2.2–2.4% salt by weight, which is consistent with the "~2–2.5%" in PC-U10.

#### 4. Eggs, leftovers, freezer times, dating, safe temperatures (FDA equivalents; FSIS blocked) — updates PC-U13, BS-U5, BS-U6, BS §7, BS §11, PC §7, PC §15

**Eggs** — [FDA, What You Need to Know About Egg Safety, current as of 03/05/2024](https://www.fda.gov/food/buy-store-serve-safe-food/what-you-need-know-about-egg-safety). FDA says:
- Buy eggs only from a refrigerated case. Store at 40 °F or below, in the original carton. "Use them within 3 weeks for best quality."
- Hard-cooked eggs: use within 1 week.
- Frozen eggs: use within 1 year; "should not be frozen in their shells".
- Leftover egg dishes: 3–4 days, cooled in shallow containers.
- Egg dishes: cook to 160 °F. Reheat to 165 °F.
- "Never leave cooked eggs or egg dishes out of the refrigerator for more than 2 hours or for more than 1 hour when temperatures are above 90° F"; the danger zone is 40–140 °F.
- Use pasteurized eggs for dishes served raw or undercooked.

**Conflict on raw shell egg storage time.** FDA's [Refrigerator & Freezer Storage Chart (March 2018)](https://www.fda.gov/media/74435/download) gives fresh eggs in the shell "3–5 weeks" in the fridge and "Don't freeze". This differs from the egg page's "3 weeks for best quality". Kirby could use "about 3 weeks for best quality; up to 3–5 weeks".

Eggs should go in the main fridge, not the door: "Store eggs in their carton in the refrigerator itself rather than on the door, where the temperature is warmer." — [FDA, Are You Storing Food Safely? (01/18/2023)](https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely)

**Still unverified:** FSIS wording on US egg washing and cuticle removal, and the "sweating" rationale (BS-U6).

**Fridge, freezer and dates** — [FDA 2023](https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely):
- Fridge at or below 40 °F (4 °C); freezer at 0 °F (−18 °C).
- Two-hour rule (1 h above 90 °F), which also applies to leftovers, doggie bags and take-out.
- Freezing at 0 °F keeps food "safe indefinitely"; quality declines over time. Freezer burn is a quality issue, not a safety issue.
- Power outage: an unopened fridge keeps food cold about 4 h; a full freezer about 48 h. Discard perishables held above 40 °F for 4 h or more. Food that still has ice crystals or is at or below 40 °F can be refrozen.
- Dates: a "use by" date "is not a food safety date … The exception to this is infant formula. Infant formula and some baby foods are unique in that they must be used by the use-by date."
- Marinate in the fridge. Never reuse marinade unless boiled.
- Freezing: the page states "Freezing does not reduce nutrients. There is little change in a food's protein value during freezing". This is overstated for vitamin C: USDA gives frozen fruit 70% vitamin C retention (see item 1).

**Refrigerator / freezer quality times** — [FDA Storage Chart, March 2018](https://www.fda.gov/media/74435/download):

| Food | Refrigerator | Freezer |
|---|---|---|
| Raw yolks or whites | 2–4 days | 1 year |
| Hard-cooked eggs | 1 week | don't freeze |
| Soups and stews | 3–4 days | 2–3 months |
| Raw hamburger, ground and stew meat | 1–2 days | 3–4 months |
| Steaks | 3–5 days | 6–12 months |
| Chops | 3–5 days | 4–6 months |
| Roasts | 3–5 days | 4–12 months |
| Cooked meat and meat dishes | 3–4 days | 2–3 months |
| Gravy and meat broth | 1–2 days | 2–3 months |
| Whole chicken or turkey (raw) | 1–2 days | 1 year |
| Poultry parts (raw) | 1–2 days | 9 months |
| Cooked poultry dishes | 3–4 days | 4–6 months |
| Lean fish | 1–2 days | 6–8 months |
| Fatty fish | 1–2 days | 2–3 months |
| Cooked fish | 3–4 days | 4–6 months |
| Bacon | 7 days | 1 month |
| Lunch meats, opened | 3–5 days | 1–2 months |
| Lunch meats, unopened | 2 weeks | 1–2 months |
| Hot dogs, opened | 1 week | 1–2 months |
| Hot dogs, unopened | 2 weeks | 1–2 months |
| Store-prepared egg, chicken, tuna, ham or macaroni salads | 3–5 days | don't freeze |
| Canned seafood, after opening | 3–4 days | 2 months out of can (pantry 5 years) |

**Safe minimum internal temperatures** — [FDA Safe Food Handling, 03/05/2024](https://www.fda.gov/food/buy-store-serve-safe-food/safe-food-handling):

| Food | Minimum internal temperature |
|---|---|
| Beef, pork, veal, lamb (chops, roasts, steaks) | 145 °F with a 3-min rest |
| Ground meat | 160 °F |
| Ham, uncooked | 145 °F with a 3-min rest |
| Ham, fully cooked (reheat) | 140 °F |
| Poultry (all) | 165 °F |
| Egg dishes | 160 °F |
| Eggs | until yolk and white are firm |
| Fin fish | 145 °F, or flesh opaque and separates easily with a fork |
| Leftovers and casseroles | 165 °F |

Other rules on the same page:
- Refrigerate within 2 h of cooking or purchase (1 h if above 90 °F).
- Divide large amounts of leftovers into shallow containers.
- Three safe thawing methods: fridge, cold water, microwave. Cook immediately after cold-water or microwave thawing.
- In the microwave: cover, stir and rotate, and allow standing time before checking temperature.

**Cooked rice (PC §7):** the general FDA rules above (2 h, shallow containers, 3–4 days for cooked leftovers) apply. The rice-specific FSIS or FDA *Bacillus cereus* guidance was not fetched, so rice-specific wording is **STILL UNVERIFIED**.

**Sprouts (PC-U13)** — [FDA, Selecting and Serving Produce Safely, 03/05/2024](https://www.fda.gov/food/buy-store-serve-safe-food/selecting-and-serving-produce-safely):
- Sprouts are grown "under warm and humid conditions … ideal for the growth of bacteria, including Salmonella, Listeria, and E. coli … even if you are growing your own sprouts under sanitary conditions at home."
- "People who are more vulnerable to foodborne illness … should avoid eating raw or lightly cooked sprouts of any kind (including onion, alfalfa, clover, radish, and mung bean sprouts)."
- **VERIFIED.**

Grade for all of item 4: A (agency).

#### 5. USDA ERS Fruit and Vegetable Prices — updates BS-U4, BS §1, BS §12 (VERIFIED)
- The page was "Updated: 12/9/2025". It covers more than 150 products, with average price per edible cup equivalent from Circana retail scanner data for 2013, 2016, 2020, 2022 and 2023. ERS says the years "are not suitable for making year-to-year comparisons." The current CSVs are the 2023 data, since the 2022 tables are listed as archived. — [ERS Fruit and Vegetable Prices](https://www.ers.usda.gov/data-products/fruit-and-vegetable-prices); [Documentation](https://www.ers.usda.gov/data-products/fruit-and-vegetable-prices/documentation)
- **2023 data** (my parse of [all-fruits CSV](https://www.ers.usda.gov/media/6210/all-fruits-average-prices-csv-format.csv) and [all-vegetables CSV](https://www.ers.usda.gov/media/6240/all-vegetables-average-prices-csv-format.csv); 155 products):
  - Cheapest per cup equivalent: dried pinto beans $0.23; fresh watermelon $0.26; dried black beans $0.26; dried navy $0.27; dried great northern $0.29; cucumbers with peel $0.30; fresh potatoes $0.30; dried lentils $0.31; raw whole carrots $0.31; dried kidney beans $0.31; bananas $0.31; dried black-eyed peas $0.32; frozen apple juice concentrate $0.33; green cabbage $0.35; iceberg lettuce $0.38; frozen lima beans $0.40; onions $0.42.
  - At or below $0.50: 9 fruit products (8 below $0.50, plus fresh apples at $0.501) and 19 vegetable products. This confirms the BS-U4 count for 2023.
  - Most expensive: canned cherries $4.28; fresh raspberries $2.65; fresh okra $2.60; frozen asparagus $2.60.
- **Fresh vs frozen vs canned, same food (2023, $ per cup eq.):**

| Food | Fresh | Frozen | Canned | Dried |
|---|---|---|---|---|
| Pinto beans | — | — | 0.72 | 0.23 |
| Black beans | — | — | 0.78 | 0.26 |
| Kidney beans | — | — | 0.71 | 0.31 |
| Green beans | 0.87 | 0.72 | 0.54 | — |
| Corn | 1.42 | 0.69 | 0.68 | — |
| Carrots | 0.31 raw whole; 0.39 cooked | 0.66 | 0.65 | — |
| Spinach | 0.69 eaten raw; 1.93 boiled | 1.19 | 0.96 | — |
| Broccoli | 1.05 florets; 1.32 heads | 1.00 | — | — |
| Kale | 0.97 | 0.92 | — | — |
| Collards | 0.61 | 1.12 | 0.79 | — |
| Blueberries | 1.73 | 1.39 | — | — |
| Blackberries | 2.28 | 1.56 | — | — |
| Raspberries | 2.65 | 2.05 | — | — |
| Strawberries | 1.05 | 1.15 | — | — |
| Peaches | 0.87 | 1.24 | 1.34 in juice | — |
| Tomatoes | 0.51 Roma; 0.88 large round | — | 0.65 | — |
| Potatoes | 0.30 | 1.11 french fries | 0.58 | — |

  - Median by form: fresh $0.80 (n=66), canned $0.84 (n=36), frozen $1.11 (n=25), dried $0.72 (n=17), juice $0.58 (n=11). (Computed from the ERS CSVs; inference-level summary.)
- **2022 figures** (ERS Amber Waves, Sept 2024; 2022 data):
  - Fresh watermelon 24¢ and frozen apple juice concentrate 30¢ were the cheapest fruits.
  - 19 of 93 vegetables were under 50¢, including baked white potatoes 27¢, iceberg 32¢ and onions 43¢.
  - Spinach: frozen $1.10 and canned $0.90 vs fresh $1.77. Fresh carrots $0.38.
  - Recommendations could be met for "about $2.50 to $3.00 per day". Fresh potatoes lose about 19% of retail weight when baked (a cooking-loss adjustment).
  - "Fresh products are not necessarily more or less expensive than processed ones."
  - This confirms the 2022 snippet figures in BS-U4. Dried pinto at $0.22 was not in the article text fetched.
  - — [ERS Amber Waves 2024](https://www.ers.usda.gov/amber-waves/2024/september/satisfying-fruit-and-vegetable-recommendations-possible-for-under-3-a-day-data-analysis-shows)
- **Cost per nutrient: ERS does not report it** (only price per cup equivalent). See Gaps.
- Grade: A (agency data).

#### 6. Rice arsenic: FDA excess-water study and Menon PBA — updates BS-U10, BS §14, PC-U4, PC §8
- FDA's arsenic page (current as of 03/05/2024) lists, under FDA research, "Cooking rice in excess water reduces both arsenic and enriched vitamins in the cooked grain (2015)". — [FDA Arsenic in Food](https://www.fda.gov/food/metals-and-your-food/arsenic-food-and-dietary-supplements)
- Gray, Conklin, Todorov & Kasko (FDA scientists), 2016, *Food Addit Contam A* (PMID 26515534; doi 10.1080/19440049.2015.1103906) — [Gray et al. 2016](https://europepmc.org/article/MED/26515534):
  - "Rinsing rice before cooking has a minimal effect on the arsenic (As) content of the cooked grain, but washes enriched iron, folate, thiamin and niacin from polished and parboiled rice."
  - "Excess water cooking reduces average inorganic As by 40% from long grain polished, 60% from parboiled and 50% from brown rice. Iron, folate, niacin and thiamin are reduced by 50–70% for enriched polished and parboiled rice, but significantly less so for brown rice."
  - The water-to-rice ratio (6:1–10:1 in BS-U10) is not in the abstract: STILL UNVERIFIED.
  - Status: PARTLY VERIFIED. The magnitudes are confirmed. No FDA consumer-advice wording telling people to cook this way was found.
- Menon, Dong, Chen, Hufton & Rhodes, 2021, *Sci Total Environ* (PMID 33153748; doi 10.1016/j.scitotenv.2020.143341) — [Menon et al. 2021](https://europepmc.org/article/MED/33153748):
  - Four absorption variants were tested (unwashed, washed, pre-soaked, parboiled-and-absorbed) on 3 brown and 3 white rices.
  - "PBA was the optimum approach assessed, removing 54% and 73% of inorganic arsenic (iAs) for brown and white rice respectively". This raised the margin of exposure 3.7× (white) and 2.2× (brown).
  - "No significant loss of Zn"; other element losses (P, K, Mg, Mn) were "similar or less" than those reported for excess-water cooking.
  - The other treatments reduced iAs only in white rice.
  - Step parameters (boil time, water volumes) were not in the abstract. The full text (ScienceDirect) and the Sheffield press release were blocked, so PC-U4 stays STILL UNVERIFIED for the steps.
- Grades: B for direction (two independent labs agree that excess or parboil water removes 40–73% of iAs). C for PBA-specific numbers.
- **NEW, important:** do **not** recommend rinsing *enriched* white rice to lower arsenic. It does little for As and strips added folate, iron, thiamin and niacin (Gray 2016).

#### 7. Hack-and-hold (crucifers) — updates PC-U1, PC §4 (VERIFIED at 90 min; grade C)
- Wu Y et al. 2018, *J Agric Food Chem* 66:3509 (PMID 29357241; doi 10.1021/acs.jafc.7b05913) — [Wu et al. 2018](https://europepmc.org/article/MED/29357241):
  - During stir-frying, the half-lives of sulforaphane and total isothiocyanates were 7.7 and 5.9 min.
  - "Myrosinase activity decreased by 80% after stir-frying for 3 min".
  - "Hydrolysis of glucosinolates in broccoli for 90 min followed by stir-frying increased the SF and total ITC concentration by 2.8 and 2.6 times, respectively", compared with stir-frying directly.
- Popular coverage says the authors suggested about 30 min might also help but did not test it (snippet-only) — [ScienceAlert summary](https://www.sciencealert.com/scientists-identified-a-healthier-way-to-cook-broccoli-but-theres-a-catch).
- The "40 min" figure in PC-U1 is **not** from this study: STILL UNVERIFIED.
- Mechanism context: in intact plant cells myrosinase is physically separated from glucosinolates. Most crucifers are eaten cooked, so gut bacterial myrosinase-like activity does the initial conversion. — [LPI Cruciferous Vegetables (reviewed April 2017)](https://lpi.oregonstate.edu/mic/food-beverages/cruciferous-vegetables)

#### 8. Garlic vs onion crush-and-wait — updates PC §1 (garlic VERIFIED) and PC-U2 (onion REFUTED)
- **Garlic** (LPI, updated Sept 2016, reviewed Dec 2016) — [LPI Garlic](https://lpi.oregonstate.edu/mic/food-beverages/garlic):
  - Alliinase is released when garlic is crushed, chopped or chewed. "The formation of thiosulfinates is very rapid and has been found to be complete within 10 to 60 seconds of crushing garlic." Allicin's half-life in crushed garlic at 23 °C is 2.5 days.
  - "Microwave cooking of unpeeled, uncrushed garlic totally destroyed alliinase enzyme activity."
  - In rats, heating uncrushed cloves for 60 s in a microwave or 45 min in a convection oven blocked garlic's protection against carcinogen-induced DNA damage. Protection was "partially conserved by crushing garlic and allowing it to stand for 10 minutes prior to microwave heating for 60 seconds".
  - "Some scientists recommend that crushed or chopped garlic be allowed to 'stand' for at least 10 minutes prior to cooking."
- **Garlic primary study:** Cavagnaro et al. 2007 (PMID 17256959) — [Cavagnaro 2007](https://europepmc.org/article/MED/17256959):
  - Oven heating at 200 °C, or immersion in boiling water, for 3 min or less did not affect in-vitro antiplatelet activity.
  - 6 min "completely suppressed IVAA in uncrushed, but not in previously crushed, samples". More than 10 min suppressed all activity.
  - Microwaved garlic had no effect on platelets.
  - Grade C (in vitro).
- **Onion: REFUTED as a transfer of the garlic rule.** Cavagnaro & Galmarini 2012 (PMID 22881190) — [Cavagnaro & Galmarini 2012](https://europepmc.org/article/MED/22881190):
  - "'Whole', 'quarters', and 'crushed' onions lost their IVAA after 30, 20, and 10 min of oven heating, respectively."
  - The longer retention in intact bulbs "was attributed to a later alliinase inactivation".
  - The most intense oven and microwave treatments were pro-aggregatory: "extensively cooked onions may stimulate rather than inhibit platelet aggregation."
- Hansen, Folts & Goldman 2012 (Nutr J; PMID 22992282) — [Hansen 2012](https://europepmc.org/article/MED/22992282):
  - Steamed onion quarters lost antiplatelet activity between 3 and 6 min. At 10 min they *stimulated* platelet activity, and extracts could reverse the inhibitory effect by 25%. This was consistent across 12 donors.
  - Polyphenols were unaffected by steaming.
- Kirby guidance:
  - Garlic: crush, wait about 10 min, and cook briefly.
  - Onion: there is no evidence for crush-and-wait. Raw or lightly cooked onion keeps antiplatelet activity, and crushing before long heating speeds the loss.
  - Leeks are untested.
  - All grade C (in-vitro platelet assays; no clinical endpoint).

#### 9. Canned beans: draining and rinsing sodium — updates PC-U5, PC §11, BS-U7 (PARTLY VERIFIED)
- Duyff, Mount & Jones (April 2011), DOI 10.1080/15428052.2011.582405 (J Culinary Sci Technol). Snippet-only: draining alone cut sodium 36%, and draining plus rinsing 41%, with no significant difference between the two methods. All varieties and brands showed significant reductions. — [Today's Dietitian](https://www.todaysdietitian.com/reducing-sodium-in-canned-beans-easier-than-1-2-3/); [Bohrium record](https://www.bohrium.com/paper-details/sodium-reduction-in-canned-beans-after-draining-rinsing/811656840877178881-17010) (both snippet-only; hosts blocked)
- **Independent USDA check** (SR Legacy 2018, FoodData Central bulk CSV) — [FDC SR Legacy download](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip):

| Food (SR Legacy ID) | Na mg/100 g | Can mass | Na per can |
|---|---|---|---|
| Kidney, red, canned, solids and liquids (175195) | 256 | 436 g | ≈1,116 mg |
| Kidney, red, canned, drained solids (174285) | 231 | 266 g | ≈614 mg (−45%) |
| Kidney, red, canned, drained and rinsed (175243) | 208 | 266 g assumed (the drained can mass) | ≈553 mg (−50%) |
| Pinto, canned, solids and liquids (175201) | 268 | 442 g | ≈1,185 mg |
| Pinto, canned, drained solids (174286) | 239 | 277 g | ≈662 mg (−44%) |
| Pinto, canned, drained and rinsed (173797) | 212 | 258 g | ≈547 mg (−54%) |

  - Per 100 g of beans eaten, rinsing after draining cuts a further 10–11% (231→208; 239→212).
  - Low-sodium canned versions per 100 g: kidney 117 mg, pinto 146 mg, black 138 mg, great northern 177 mg, vs 256–384 mg regular. No-salt-added baked beans: 1 mg.
  - Caveat: different SR entries may come from different samples; the per-can figures are my calculation.
- Grade: B. Duyff and USDA composition data agree on direction and rough size. Draining does most of the work; rinsing adds a little.

#### 10. FoodData Central per-serving values — updates BS-U12, BS §3, BS §8 (VERIFIED)
Source for all rows: [FDC SR Legacy 2018-04](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip). Per-serving values are my calculations from per-100 g values and USDA portion weights.

| Food (FDC ID) | Calcium | Vitamin D | EPA+DHA | Sodium |
|---|---|---|---|---|
| Sardine, Atlantic, canned in oil, drained solids with bone (175139): 1 can 92 g | 351 mg (382/100 g) | 4.4 µg (4.8/100 g) | ≈0.90 g | 282 mg |
| Sardine, Pacific, in tomato sauce, drained with bone (175140): 1 sardine 38 g | 91 mg (240/100 g) | 4.8 µg/100 g | — | — |
| Salmon, pink, canned, drained solids, bones in (175175): 3 oz 85 g | 241 mg (283/100 g) | 12.3 µg (14.5/100 g) | ≈0.92 g | 324 mg |
| Salmon, pink, canned, drained, **without skin and bones** (173724): 3 oz | 51 mg (60/100 g) | 12.0 µg | — | — |
| Salmon, sockeye, canned, drained solids (173693): 3 oz | 197 mg | 17.9 µg (21/100 g) | ≈1.08 g | — |
| Salmon, chum, canned, drained with bone (175135): 3 oz | 212 mg | 8.2 µg | — | — |
| No-salt-added canned salmon (174224, 174226) | — | — | — | 75 mg/100 g vs about 380–410 mg regular |
| Tuna, light, canned in water, drained (173709): 3 oz | 14 mg | 1.0 µg | ≈0.19 g | 210 mg |

  - **Eating the bones is what makes canned salmon a calcium source** (about 241 vs 51 mg per 3 oz).
- **UV mushrooms** (vitamin D2):
  - Crimini, UV-exposed, raw (168557): 31.9 µg/100 g, so 1 cup sliced (72 g) ≈ 23 µg.
  - Portabella, UV-exposed, raw (170143): 28.4 µg/100 g, so 1 cup diced (86 g) ≈ 24 µg.
  - Portabella, UV-exposed, grilled (169377): 13.1 µg/100 g, so 1 cup sliced (121 g) ≈ 16 µg.
  - White, untreated, raw (169251): 0.2 µg/100 g.
  - The raw vs grilled UV entries are separate samples, so the grilling drop cannot be attributed to cooking loss alone (inference).
- Grade: A (USDA database). UV dose varies by product, so in-app values should use the specific FDC/label entry.

#### 11. Potato storage: FDA vs UK FSA — updates PC-U7, PC §10, BS-U11
- **FDA (current as of 03/05/2024)** — [FDA Acrylamide and Diet](https://www.fda.gov/food/process-contaminants-food/acrylamide-and-diet-food-storage-and-food-preparation):
  - "Storing potatoes in the refrigerator can result in increased acrylamide during cooking. Therefore, store potatoes outside the refrigerator, preferably in a dark, cool place, such as a closet or a pantry, to prevent sprouting."
  - "Soaking raw potato slices in water for 15-30 minutes before frying or roasting helps reduce acrylamide formation" (drain and blot dry).
  - "Frying causes the highest acrylamide formation. Roasting potato pieces causes less … followed by baking whole potatoes. Boiling potatoes and microwaving whole potatoes with skin on … does not produce acrylamide."
  - Cook fries "to a golden yellow color rather than a brown color".
  - Status: VERIFIED.
- **UK FSA (snippet-only):**
  - The FSA acrylamide page states that "a recent study, which has been reviewed by the Committee on the Toxicity of Chemicals in Food, Consumer Products and the Environment (COT), has shown that home storage of potatoes in the fridge doesn't materially increase acrylamide forming potential". It says consumers can store potatoes either in the fridge or in a cool, dark place.
  - Press coverage dates the change to around February 2023. An older FSA leaflet PDF still says "above 6 °C. Do not store in the fridge".
  - A COT 2020 paper on a WRAP potato/acrylamide study appears in search results.
  - food.gov.uk is proxy-refused here (tried once). — [FSA acrylamide page (not fetched)](https://www.food.gov.uk/safety-hygiene/acrylamide); [COT 2020 WRAP minutes (not fetched)](https://cot.food.gov.uk/sites/default/files/2020-10/May%20reserved%20minutes%20for%20WRAP%20study%20on%20potatoes%20and%20acrylamide%20-%20TOX%202020%2027.pdf); [Telegraph via PressReader, 27 Feb 2023](https://www.pressreader.com/uk/the-daily-telegraph/20230227/281921662242792)
  - Status: STILL UNVERIFIED from primary, but consistent across several snippets.
- **This is a live agency conflict.** For a US app, follow FDA, and optionally note the UK finding.

#### 12. Items still not reachable (STILL UNVERIFIED; snippet detail recorded)
- **Carwile et al. 2011 JAMA** (PMID 22110104; PMC3367259, behind a reCAPTCHA page) — [Harvard press release (not fetched)](https://www.hsph.harvard.edu/news/press-releases/canned-soup-bpa/); [MedicalXpress](https://medicalxpress.com/news/2011-11-bpa-spikes-percent-canned-soup.html); [Relias Media](https://reliasmedia.com/articles/77472-bisphenol-a-and-canned-soup) (snippets):
  - Design: randomized single-blind 2×2 crossover. 12 oz of canned vs fresh soup daily for 5 days, with a 2-day washout.
  - Results: urinary BPA 20.8 vs 1.1 µg/L; +1,221%.
  - n=75 per AFP, while one summary gives 84 enrolled.
  - Authors' caveats: the spike is likely transient; one school; one soup brand.
  - Updates BS-U1: STILL UNVERIFIED (snippets consistent).
- **Heaney & Rafferty 2006** — [Creighton record](https://researchworks.creighton.edu/esploro/outputs/journalArticle/The-settling-problem-in-calcium-fortified-soybean/991005931856702656); [NutraIngredients 2005](https://www.nutraingredients.com/Article/2005/02/21/Could-functional-food-makers-be-delivering-better-products):
  - The citation is confirmed as a short JADA letter, Nov 2006, p. 1753.
  - "Up to 85% lower than labeled" and "hand shaking wasn't enough" come from 2005 trade press about a Nutrition Today paper (vol. 40, Jan/Feb 2005). Snippet-only.
  - Updates BS-U2: STILL UNVERIFIED.
- **Rickman 2007** (both parts identified in Europe PMC without abstracts or PMIDs). Updates BS-U3: STILL UNVERIFIED.
- **De Alzaa 2018 EVOO.** Updates PC-U6: STILL UNVERIFIED. Europe PMC search found only newer EVOO deep-frying papers, which were not assessed this pass.
- **Garlic-in-oil.** NCHFP has a "How to Safely Make Infused Oils: Best Practices for Food Safety" page (/resources/entry/how-to-safely-infuse-oil), but its text is rendered client-side. Updates PC-U3: STILL UNVERIFIED.
- **FSIS items:** egg washing and cuticle, "Best if Used By", leftovers page wording, *B. cereus* and rice, and FoodKeeper pantry times for flour, nuts and oils. Updates BS-U5 (partly), BS-U6 (partly), BS-U9, PC §7: STILL UNVERIFIED (FSIS blocked).

### Inferences
- USDA retention factors can drive automatic adjustments in Kirby.
  - Steamed, stir-fried or "water used" methods should beat "boiled, water to cover, drained" by about 10–15 percentage points for vitamin C and about 15–20 for folate.
  - Long legume boiling (2 h or more) roughly halves thiamin and folate retention compared with short cooking. This plausibly favors pressure cooking or soaked, shorter cooking, but the table has no pressure-cook row.
- There is a direct conflict between nutrient retention and toxicant avoidance for meat drippings. USDA shows drippings carry much of the potassium and B vitamins, while NCI advises against gravy from drippings. A reasonable synthesis: use drippings from moist, low-temperature methods such as braising or simmering (low HCA formation), and avoid drippings from grilling or pan-searing, which carry HCA/PAH.
- On a budget, dried pulses are the cheapest produce-group item per cup equivalent, by about 3× vs canned. Frozen berries and frozen broccoli are cheaper than fresh. Canned is cheapest for green beans and corn.
- The garlic "wait 10 min" rule should not be generalized to onions. For onions, the advice is "raw or briefly cooked".

### Gaps
- FSIS (FoodKeeper pantry times for flour, nuts, oils and whole grains; egg-washing rationale; "Best if Used By" recommendation; *B. cereus* rice guidance) needs fsis.usda.gov to be reachable. Akamai blocks curl, and WebFetch cannot resolve the host.
- Full texts behind blocked hosts: Carwile, Heaney, Rickman, Menon (PBA steps), Duyff and De Alzaa. pmc.ncbi.nlm.nih.gov serves a reCAPTCHA page, and eutils.ncbi.nlm.nih.gov is blocked.
- The UK FSA potato page was proxy-refused, so its wording is snippet-only.
- The USDA retention table has no microwave, pressure-cook or sous-vide categories, and many factors date from the 1970s or are imputed. Microwave-vs-steam comparisons still rest on the conflicting studies in PC §4.

---

## Key question 2: Are there important preparation, buying or storage effects still missing?

### Takeaway
The systematic pass adds 14 NEW, sourced items. The most important are:
- keep the cooking liquid (USDA);
- shorten legume cooking (USDA);
- don't rinse enriched rice (FDA study);
- drain pasta water costs about 70% of its potassium (USDA);
- eat the bones in canned fish (FDC);
- dried pulses are the cheapest produce item (ERS);
- frozen often beats fresh on price for berries and broccoli (ERS);
- the FDA power-outage, marinade, produce-washing and microwave-standing rules;
- FDA's cooking-method ranking for acrylamide;
- a retention-vs-toxicant trade-off for meat drippings.

### Cited Findings
- **NEW (PC §5): keep or use cooking liquid.**
  - Greens boiled with the water used retain 70% vitamin C, 75% folate and 100% K, vs 55%, 60% and 85% when covered with water and drained.
  - Other vegetables: 85/85/100 vs 75/65/90.
  - Guidance: soups, stews, or "little water" cooking.
  - Grade A (database). — [USDA Retention Factors R6](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/retn/retn06.txt)
- **NEW (PC §6): legume cooking time.**
  - Retention by boiling time (15–20 min / 45–75 min / 2–2.5 h): thiamin 65/60/40%, folate 60/45/30%, B6 70/65/50%. Zinc stays at 85%.
  - Grade A (database); the inference to pressure cooking is C. — [USDA R6](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/retn/retn06.txt)
- **NEW (PC §5/§8): draining pasta and rice.**
  - Pasta boiled and drained retains 30% K, 65% thiamin and 75% Fe, vs 100/80/100 when not drained.
  - Rice drained vs absorption: folate 60 vs 70, K 85 vs 95.
  - This conflicts with arsenic-lowering, excess-water cooking of rice, which is the documented trade-off in Gray 2016. — [USDA R6](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/retn/retn06.txt); [Gray et al. 2016](https://europepmc.org/article/MED/26515534)
- **NEW (BS §14 / PC §8): don't rinse enriched rice for arsenic.**
  - Rinsing has "minimal effect" on As but "washes enriched iron, folate, thiamin and niacin" from polished and parboiled rice.
  - Grade B (FDA lab). — [Gray et al. 2016](https://europepmc.org/article/MED/26515534)
- **NEW (PC §7): warm-holding and storing cooked potatoes.**
  - Vitamin C retention is 25% for boiled, stored, then browned potatoes vs 60% without storage. A simple reheat of vegetables, legumes or rice keeps about 90–95%.
  - This partly answers PC-U12 (warm-holding magnitude).
  - Grade A (database). — [USDA R6](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/retn/retn06.txt)
- **NEW (PC §9): drippings trade-off.**
  - Ground beef browned and simmered without drippings retains 45% thiamin, 35% B6 and 55% K, vs 60%, 50% and 100% with drippings.
  - NCI advises "refraining from using gravy made from meat drippings".
  - Conflict, flagged. — [USDA R6](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/retn/retn06.txt); [NCI 2017](https://www.cancer.gov/about-cancer/causes-prevention/risk/diet/cooked-meats-fact-sheet)
- **NEW (BS §1): processed-fruit vitamin C.**
  - The USDA retention category "Fruits, frozen" retains 70% vitamin C and 95% folate. "Fruits, canned" retains 50% vitamin C, 50% folate and 75% β-carotene.
  - This contradicts FDA's blanket "freezing does not reduce nutrients" statement for vitamin C.
  - Grade A (database); conflict flagged. — [USDA R6](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/retn/retn06.txt); [FDA 2023](https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely)
- **NEW (BS §3): canned fish bones.**
  - Pink salmon has 283 mg Ca/100 g with bones vs 60 mg without.
  - Canned sardines with bone give 351 mg Ca per 92 g can.
  - Grade A. — [FDC SR Legacy](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip)
- **NEW (BS §1/§12): price by form (ERS 2023).**
  - Dried beans cost $0.23–0.32 per cup eq., vs $0.69–0.82 for canned.
  - Frozen is cheaper than fresh for blueberries ($1.39 vs $1.73), blackberries ($1.56 vs $2.28), raspberries ($2.05 vs $2.65) and corn ($0.69 vs $1.42).
  - Canned green beans ($0.54) are cheapest among green bean forms.
  - Fresh spinach costs $0.69 per cup eq. eaten raw but $1.93 cooked (cooking shrinkage).
  - Grade A. — [ERS vegetables CSV](https://www.ers.usda.gov/media/6240/all-vegetables-average-prices-csv-format.csv); [ERS fruits CSV](https://www.ers.usda.gov/media/6210/all-fruits-average-prices-csv-format.csv)
- **NEW (BS §11): power outages.**
  - An unopened fridge stays cold about 4 h; a full freezer about 48 h.
  - Discard perishables above 40 °F for 4 h or more. Food that is at or below 40 °F, or still has ice crystals, can be refrozen.
  - Grade A. — [FDA 2023](https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely)
- **NEW (PC §9, BS §2): marinade and produce handling.**
  - Marinate in the fridge; never reuse marinade unless boiled.
  - Do not wash produce with soap, detergent or commercial produce washes; rinse under running water and dry with a clean towel.
  - Refrigerate all pre-cut produce. Store eggs in the fridge body, not the door.
  - Grade A. — [FDA 2023](https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely); [FDA Produce 2024](https://www.fda.gov/food/buy-store-serve-safe-food/selecting-and-serving-produce-safely)
- **NEW (PC §5): microwave food safety.**
  - Cover, stir and rotate, and allow standing time before checking temperature.
  - Grade A. — [FDA Safe Food Handling](https://www.fda.gov/food/buy-store-serve-safe-food/safe-food-handling)
- **NEW (PC §10): acrylamide ranking by method.**
  - Frying is highest, then roasting pieces, then baking whole potatoes. Boiling and microwaving whole skin-on potatoes produce none.
  - FDA does not recommend cutting whole-grain foods to lower acrylamide.
  - Grade A. — [FDA Acrylamide](https://www.fda.gov/food/process-contaminants-food/acrylamide-and-diet-food-storage-and-food-preparation)
- **NEW (PC §2 cross-check): fat for carotenoid absorption.**
  - LPI: "As little as 3 to 5 g of fat in a meal appears sufficient to ensure carotenoid absorption". "Chopping, puréeing, and cooking carotenoid-containing vegetables in oil generally increase the bioavailability."
  - USDA retains 95% of lycopene in boiled or baked tomatoes.
  - Grade B. — [LPI Carotenoids (updated Sept 2023)](https://lpi.oregonstate.edu/mic/dietary-factors/phytochemicals/carotenoids); [USDA R6](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/retn/retn06.txt)
- **NEW (PC §16): home canning of kraut and fermented foods.** See the NCHFP altitude-adjusted process times in KQ1 item 3. — [NCHFP](https://nchfp.uga.edu/how/ferment/sauerkraut)
- **Nutrient retention in home canning (asked in brief):** no NCHFP page on nutrient retention was found. The only quantitative proxy is the USDA "Fruits, canned" retention category (vitamin C 50%, folate 50%, thiamin 80%). This is NEW as a proxy, with low specificity.

#### Source registry (title | org/authors | year | URL | type)
- USDA Table of Nutrient Retention Factors, Release 6 | USDA ARS Nutrient Data Laboratory | 2007 | https://www.ars.usda.gov/ARSUserFiles/80400525/Data/retn/retn06.pdf (data: …/retn06.txt) | agency
- Chemicals in Meat Cooked at High Temperatures and Cancer Risk | National Cancer Institute | reviewed 2017 | https://www.cancer.gov/about-cancer/causes-prevention/risk/diet/cooked-meats-fact-sheet | agency
- Sauerkraut (from USDA Complete Guide to Home Canning, rev. 2015) | NCHFP, Univ. of Georgia | 2015/current | https://nchfp.uga.edu/how/ferment/sauerkraut | guideline
- General Information on Fermenting | NCHFP | current | https://nchfp.uga.edu/how/ferment/general-information-on-fermenting/general-information-on-fermenting/ | guideline
- Causes and Possible Solutions for Problems with Fermented Pickles | NCHFP | current | https://nchfp.uga.edu/how/ferment/general-information-on-fermenting/causes-and-possible-solutions-for-problems-with-fermented-pickles/ | guideline
- Fruit and Vegetable Prices (2023 data; CSVs) | USDA ERS | updated 12/9/2025 | https://www.ers.usda.gov/data-products/fruit-and-vegetable-prices | agency
- Satisfying Fruit and Vegetable Recommendations Possible for Under $3 a Day | USDA ERS (Amber Waves) | 2024 | https://www.ers.usda.gov/amber-waves/2024/september/satisfying-fruit-and-vegetable-recommendations-possible-for-under-3-a-day-data-analysis-shows | agency
- FoodData Central SR Legacy (CSV) | USDA ARS | 2018 | https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip | agency (database)
- What You Need to Know About Egg Safety | FDA | current 03/05/2024 | https://www.fda.gov/food/buy-store-serve-safe-food/what-you-need-know-about-egg-safety | agency
- Are You Storing Food Safely? | FDA | 01/18/2023 | https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely | agency
- Refrigerator & Freezer Storage Chart | FDA | March 2018 | https://www.fda.gov/media/74435/download | agency
- Safe Food Handling (incl. safe minimum internal temperatures) | FDA | 03/05/2024 | https://www.fda.gov/food/buy-store-serve-safe-food/safe-food-handling | agency
- Selecting and Serving Produce Safely | FDA | 03/05/2024 | https://www.fda.gov/food/buy-store-serve-safe-food/selecting-and-serving-produce-safely | agency
- Acrylamide and Diet, Food Storage, and Food Preparation | FDA | 03/05/2024 | https://www.fda.gov/food/process-contaminants-food/acrylamide-and-diet-food-storage-and-food-preparation | agency
- Arsenic in Food and Dietary Supplements | FDA | 03/05/2024 | https://www.fda.gov/food/metals-and-your-food/arsenic-food-and-dietary-supplements | agency
- Cooking rice in excess water reduces both arsenic and enriched vitamins in the cooked grain | Gray PJ, Conklin SD, Todorov TI, Kasko SM (FDA) | 2016 | https://europepmc.org/article/MED/26515534 (doi 10.1080/19440049.2015.1103906) | lab
- Improved rice cooking approach to maximise arsenic removal while preserving nutrient elements | Menon M et al. | 2021 | https://europepmc.org/article/MED/33153748 (doi 10.1016/j.scitotenv.2020.143341) | lab
- Hydrolysis before Stir-Frying Increases the Isothiocyanate Content of Broccoli | Wu Y et al. | 2018 | https://europepmc.org/article/MED/29357241 (doi 10.1021/acs.jafc.7b05913) | lab
- Effect of processing and cooking conditions on onion induced antiplatelet activity and thiosulfinate content | Cavagnaro PF, Galmarini CR | 2012 | https://europepmc.org/article/MED/22881190 | lab
- Steam-cooking rapidly destroys and reverses onion-induced antiplatelet activity | Hansen EA, Folts JD, Goldman IL | 2012 | https://europepmc.org/article/MED/22992282 | lab (ex vivo human blood, n=12 donors)
- Effect of cooking on garlic antiplatelet activity and thiosulfinates content | Cavagnaro PF et al. | 2007 | https://europepmc.org/article/MED/17256959 | lab
- Garlic | Linus Pauling Institute MIC | updated 2016 | https://lpi.oregonstate.edu/mic/food-beverages/garlic | review
- Cruciferous Vegetables | Linus Pauling Institute MIC | reviewed 2017 | https://lpi.oregonstate.edu/mic/food-beverages/cruciferous-vegetables | review
- Carotenoids | Linus Pauling Institute MIC | updated 2023 | https://lpi.oregonstate.edu/mic/dietary-factors/phytochemicals/carotenoids | review
- Canned soup consumption and urinary BPA: randomized crossover trial | Carwile JL et al. | 2011 | https://europepmc.org/article/MED/22110104 (numbers snippet-only) | RCT
- The settling problem in calcium-fortified soybean drinks | Heaney RP, Rafferty K | 2006 | https://europepmc.org/article/MED/17081823 (no text) | lab/letter
- Sodium reduction in canned beans after draining, rinsing | Duyff RL, Mount JR, Jones JB | 2011 | doi 10.1080/15428052.2011.582405 (snippet-only) | lab
- Acrylamide (consumer page) | UK Food Standards Agency | c. 2023 | https://www.food.gov.uk/safety-hygiene/acrylamide (not fetched; snippet-only) | agency

### Inferences
- Kirby's preparation engine can use USDA categories directly: greens, "other" vegetables, roots, potatoes, legumes by cook time, rice, pasta, and meats with or without drippings. A reasonable default is to show a "keep the liquid" or "steam or stir-fry instead of boil-and-drain" tip whenever a recipe boils and drains vegetables.
- Cost-per-nutrient could be computed in-app by joining ERS price per cup equivalent with FDC nutrient values per cup equivalent. ERS does not publish such figures. This is an engineering inference, not a sourced figure.

### Gaps
- Cost per nutrient: ERS gives only price per cup equivalent. No authoritative cost-per-nutrient table was found.
- Not addressed this pass: pressure-cooking retention, sous-vide, air-frying acrylamide, produce ethylene separation, crisper humidity, reusable bags, and kidney-bean lectin under slow cookers (FDA Bad Bug Book not fetched).
- Leek preparation effects remain untested in fetched sources.
- Cold-brew diterpenes, tea steeping times, flax storage (Malcolmson 2000), oil discard signs, cast-iron (Cheng & Brittin 1991) and avidin remain unverified.
