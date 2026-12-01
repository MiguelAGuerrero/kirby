# Gap closure: food-pairing ("boosting") and blocking-interaction notes for Kirby

Scope: this file closes the UNVERIFIED and Gaps items in two existing notes files. It does not edit them.
- **[BOOST]** = /home/user/kirby/research_notes/Food pairings and preparation tips/boosting_pairings.md
- **[BLOCK]** = /home/user/kirby/research_notes/Food pairings and preparation tips/blocking_pairings_timing.md

Each item states which file and item it updates and gives a new status: **VERIFIED / PARTIALLY VERIFIED / REFUTED / STILL UNVERIFIED / NEW**.

**How sources were reached this session**
- **Read in full:** Linus Pauling Institute (LPI) Micronutrient Information Center pages, fetched as complete HTML (lpi.oregonstate.edu/mic). The "Reviewed in" date of each page is given in the source register.
- **Read as abstracts:** Europe PMC REST API records (www.ebi.ac.uk), plus one PMC full-text XML (Wuehler et al. 2022) through the same API.
- **Tried and blocked:**
  - ods.od.nih.gov returned 403 (tried once, as instructed).
  - pmc.ncbi.nlm.nih.gov and NCBI Bookshelf returned a reCAPTCHA page, so their content was unreadable.
  - nap.nationalacademies.org returned 403.
  - These hosts failed to resolve or connect: fao.org, efsa.onlinelibrary.wiley.com, eur-lex.europa.eu, legislation.gov.uk, iris.who.int, jandonline.org, izincg.org, dailymed.nlm.nih.gov, diabetesjournals.org, vrg.org and agris.fao.org.
  - Where a claim rests only on a web-search summary, it is labelled **(search snippet only)**.

**Grades:** A = authoritative consensus or strong meta-analyses. B = consistent human studies. C = lab, animal, mechanistic, supplement-dose-only, or a single small study.

---

## Key question 1: Status of each UNVERIFIED and Gap item (verified, refuted or still unverifiable), with exact figures

### Takeaway
- **Now verified, all from LPI full text unless noted:**
  - vegetarian iron 1.8x, from IOM via LPI;
  - vegetarian zinc "up to 50% greater";
  - the 2-hour iron vs calcium separation as an LPI recommendation (no primary timing trial);
  - Mulligan 2010 (+56.7%);
  - the EFSA meat/fish condition (at least 50 g meat or fish eaten with non-haem-iron foods; search snippet of the EU register);
  - the WHO/FAO and IZiNCG phytate:zinc categories, via a 2022 IZiNCG-funded full-text review;
  - broccoli "hack and hold", now with a primary source (Wu 2018: 90 min hold gave 2.8x sulforaphane);
  - raw crucifers as a myrosinase source in humans (raw vs cooked broccoli 37% vs 3.4% bioavailability; fresh sprouts added to a glucoraphanin powder);
  - the kidney-bean 80 °C five-fold lectin rise (Bender & Reaidi 1982 via search snippet; an in-vitro haemagglutination measure);
  - garlic "crush and stand 10 min";
  - psyllium "2 or more hours from other drugs" (US OTC label, search snippet).
- **Still unverified or not supported:**
  - culinary-dose black pepper plus turmeric (no human study exists);
  - allium plus crucifer synergy (no human synergy evidence);
  - avidin in pasteurized egg whites (no direct data; physical chemistry suggests pasteurization temperatures are too low to denature it);
  - Touhamy 2025 numbers, Goldsmith 1956, Serafini 2003 and the bok choy case (no abstracts; hosts blocked);
  - NIH ODS wording (403).
- **Vitamin K2 plus vitamin D:** "partially supported, low quality". One meta-analysis of 8 RCTs found a small BMD gain. LPI calls supplemental K for bone "inconclusive".

### Cited Findings

#### A. Items from [BOOST] UNVERIFIED list and Gaps

**A1. Broccoli "hack and hold" (chop, wait, then cook). [BOOST] §4 Inferences/Gaps + UNVERIFIED list #1. Status: VERIFIED for compound yield (C: food chemistry, no human bioavailability or outcome data). The 40-min figure in the notes is NOT the tested interval; 90 min was tested.**
- Wu et al. 2018, J Agric Food Chem (lab food-chemistry study):
  - During stir-frying, the half-lives were 7.7 min for sulforaphane and 5.9 min for total isothiocyanates.
  - Myrosinase activity fell 80% after 3 min of stir-frying.
  - Letting glucosinolates hydrolyse for 90 min after chopping, then stir-frying, raised sulforaphane 2.8 times and total isothiocyanates 2.6 times compared with stir-frying straight away.
  - Type: lab.
  - [Wu et al. 2018 (PMID 29357241)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:29357241&format=json&resultType=core)
- Press coverage of this study describes chopping into 2 mm pieces and a 4-min stir-fry, and notes the authors suggested 30 min might help but did not test it (search snippet only). — [ScienceAlert](https://www.sciencealert.com/scientists-identified-a-healthier-way-to-cook-broccoli-but-theres-a-catch)
- Related: Ghawi, Methven & Niranjan 2013, Food Chem, is the "Ghawi 2013" kinetics paper the [BOOST] notes could not locate. It is lab work.
  - Boiling broccoli in water "prevented the formation of any significant levels of sulforaphane due to inactivated myrosinase".
  - Sous-vide cooking at 100 °C for 8 to 12 min degraded less than 12% of glucoraphanin.
  - Adding powdered mustard seed (Sinapis alba) to heat-processed broccoli "significantly increased the formation of sulforaphane".
  - [Ghawi et al. 2013 (PMID 23411305)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:23411305&format=json&resultType=core)

**A2. Raw crucifers as a myrosinase source in humans. [BOOST] §4 Gaps + UNVERIFIED #2. Status: PARTIALLY VERIFIED (B for "raw broccoli gives more sulforaphane than cooked"; C for adding raw crucifers to cooked broccoli. Only fresh broccoli sprouts plus a myrosinase-free powder was tested, n = 4. No study tested arugula, cabbage or radish on cooked broccoli in humans).**
- Vermeulen et al. 2008, J Agric Food Chem (randomized open crossover, free-living; 8 men; 200 g crushed broccoli, raw or cooked, with a warm meal):
  - Sulforaphane bioavailability was 37% from raw broccoli vs 3.4% from cooked (P = 0.002).
  - Plasma peak came at 1.6 h for raw vs 6 h for cooked (P = 0.001).
  - [Vermeulen et al. 2008 (PMID 18950181)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:18950181&format=json&resultType=core)
- Conaway et al. 2000, Nutr Cancer (crossover; 12 men; 200 g fresh vs steamed broccoli):
  - 24-h urinary isothiocyanate equivalents were 32.3 ± 12.7% of the ingested amount from fresh broccoli vs 10.2 ± 5.9% from steamed.
  - Measured after myrosinase treatment, isothiocyanate content was virtually identical in fresh and steamed broccoli (1.1 vs 1.0 µmol/g).
  - [Conaway et al. 2000 (PMID 11525594)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:11525594&format=json&resultType=core)
- Cramer, Teran-Garcia & Jeffery 2012, Br J Nutr (4 participants; 4 meals 1 week apart):
  - Meals were cereal and yogurt with fresh broccoli sprouts (equivalent to 70 µmol sulforaphane), a myrosinase-free glucoraphanin powder (equivalent to 120 µmol), both, or neither.
  - 24-h urinary SF-NAC recovery was 65% for the combination, 60% for sprouts alone and 24% for the powder alone.
  - The combination "synergistically enhanced the early appearance" of sulforaphane.
  - Grade C (n = 4).
  - [Cramer et al. 2012 (PMID 21910945)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:21910945&format=json&resultType=core)
- New confirmatory RCT on mustard myrosinase: Mastaloudis et al. 2026, Sci Rep (randomized double-blind crossover; n = 16, 9 F and 7 M).
  - Glucoraphanin from broccoli seed extract taken with mustard-seed powder roughly doubled sulforaphane bioavailability: 39.8 ± 3.1% vs 18.6 ± 3.1%.
  - Conversion in the first 8 h was 25.4% vs 8.0%.
  - This is a supplement form, not a food. Grade B for the mechanism.
  - [Mastaloudis et al. 2026 (PMID 41692762, PMC12996352)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:41692762&format=json&resultType=core)
- LPI context:
  - "Since most cruciferous vegetables are cooked prior to eating, bacterial myrosinase in the gut, rather than plant myrosinase, is responsible for the initial step."
  - In 45 healthy subjects, mean 24-h conversion of glucosinolates to dithiocarbamates was about 12% (range 1.1 to 40.7%), against 70 to 75% for preformed isothiocyanates.
  - "Boiling cruciferous vegetables has also been found to reduce their glucosinolate content to a much greater extent than steam cooking, microwaving, and stir-frying."
  - Supplements without myrosinase gave peak sulforaphane metabolites 8 times lower in plasma and 5 times lower in urine than fresh broccoli sprouts.
  - [LPI Isothiocyanates](https://lpi.oregonstate.edu/mic/dietary-factors/phytochemicals/isothiocyanates); [LPI Cruciferous Vegetables](https://lpi.oregonstate.edu/mic/food-beverages/cruciferous-vegetables)

**A3. Allium + crucifer synergy. [BOOST] UNVERIFIED #3. Status: STILL UNVERIFIED. No human study of synergy was found.**
- The closest human study is Livingstone et al. 2022, Nutrients:
  - Design: randomized, double-blind, 2×2 factorial, 4-week supplement trial; 42 men recruited and 39 completed.
  - Arms were broccoli glucoraphanin (BroccoMax) and/or garlic alliin (Kwai).
  - Sulforaphane was significantly higher in prostate tissue with glucoraphanin (P < 0.0001).
  - Alliin metabolites in prostate tissue did **not** differ with the garlic supplement.
  - No interaction or synergy was reported in the abstract, and there were no clinical outcomes.
  - [Livingstone et al. 2022 (PMID 36014767, PMC9415180)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:36014767&format=json&resultType=core)
- Europe PMC title and abstract searches for garlic/allium + broccoli/cruciferous + synergy/combination returned 0 hits.
- Kirby should present "eat both" only, with no synergy claim.

**A4. Iodized salt + selenium as a meal pairing. [BOOST] UNVERIFIED #4. Status: REFUTED as a "meal pairing"; VERIFIED only as a status-level interaction (B/C).**
- LPI says selenium-dependent deiodinases convert T4 to T3.
- In children with coexisting deficiencies, "correcting only the selenium deficiency may have a deleterious effect on thyroid hormone metabolism".
- Iron deficiency impairs thyroid metabolism. Iodized salt plus 60 mg iron 4 times per week shrank goiter more than placebo in iron-deficient children.
- None of this concerns same-meal co-ingestion.
- [LPI Iodine (reviewed June 2024)](https://lpi.oregonstate.edu/mic/minerals/iodine)

**A5. Vitamin K2 + vitamin D synergy (bone and arteries). [BOOST] §7 Gaps + UNVERIFIED #5. Status: PARTIALLY VERIFIED, weak (C/B−). Do not promote as a pairing.**
- Kuang et al. 2020, Food Funct (meta-analysis of 8 RCTs, n = 971):
  - Vitamin K plus vitamin D raised total BMD (pooled effect size 0.316; 95% CI 0.031 to 0.601).
  - It lowered undercarboxylated osteocalcin (−0.945; −1.113 to −0.778).
  - In subgroups, K2 or unspecified vitamin K at under 500 µg/d plus D raised BMD (0.479, 0.101 to 0.858 and 0.570, 0.196 to 0.945).
  - The abstract reports no fracture outcome.
  - [Kuang et al. 2020 (PMID 32219282)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:32219282&format=json&resultType=core)
- LPI (reviewed July 2022), conflicting:
  - "Intervention trials have been inconclusive regarding the role of supplemental vitamin K (vitamin K1 or vitamin K2) in further reducing bone loss in otherwise calcium- and vitamin D-replete adults."
  - In a 3-year placebo-controlled trial in osteopenic postmenopausal women, adding MK-7 375 µg/d to calcium plus vitamin D did not change BMD, although it lowered ucOC.
  - Vitamin D supplementation "failed to decrease ucOC/OC ratios or show any additive effect" on K-induced ucOC lowering in RCTs in girls and postmenopausal women.
  - Arteries: in 401 adults aged 60 to 80, a multivitamin plus calcium plus D with phylloquinone for 3 years limited coronary calcification progression. LPI writes "500 mg", which is almost certainly a typo for 500 µg (inference). Smaller K2 trials in high-risk groups showed "no benefit".
  - [LPI Vitamin K](https://lpi.oregonstate.edu/mic/vitamins/vitamin-K)
- Haghighat et al. 2026 (dose-response meta-analysis of 6 observational studies, 93,776 participants, 1,394 fractures):
  - Dietary vitamin K showed only a trend: overall fracture RR 0.83 (0.68 to 1.01); hip fracture RR 0.76 (0.56 to 1.02).
  - [Haghighat et al. 2026 (PMID 40947710)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:40947710&format=json&resultType=core)

**A6. EFSA meat/fish and non-haem iron claim conditions. [BOOST] §1 + Gaps + UNVERIFIED #6, and summary-table row 2. Status: VERIFIED (search snippet of the EU register and retained Regulation 432/2012 annex; the EFSA PDF itself was unreachable). Grade A that the effect exists.**
- The claim "Meat or fish contributes to the improvement of iron absorption when eaten with other foods containing iron" may be used only for food containing **at least 50 g of meat or fish in a single quantified portion**.
- The consumer must be told that "the beneficial effect is obtained by consuming 50 g of meat or fish together with food(s) containing non-haem iron".
- Basis: EFSA J 2011;9(4):2040 (ID 1223).
- [Search snippet: Open University health-claims page](https://www.open.edu/openlearncreate/mod/page/view.php?id=237686); [legislation.gov.uk Reg 432/2012 annex (not fetched; blocked)](https://www.legislation.gov.uk/eur/2012/432/annex/data.pdf)
- This matches Bæch 2003 ([BOOST] §1): 50 g pork gave +44% absorption and 25 g had no significant effect.
- The EFSA *vitamin C* claim conditions remain unread.

**A7. Academy of Nutrition and Dietetics wording on protein combining. [BOOST] §6 Gaps + UNVERIFIED #7. Status: STILL UNVERIFIED for exact wording. The AND position itself was UPDATED: a 2025 position paper supersedes the 2016 one cited in [BOOST].**
- Raj et al. 2025, J Acad Nutr Diet, "Vegetarian Dietary Patterns for Adults": "appropriately planned vegetarian and vegan dietary patterns can be nutritionally adequate and can offer long-term health benefits." The abstract does not mention protein combining.
  - [Raj et al. 2025 (PMID 39923894)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:39923894&format=json&resultType=core)
  - Per search snippet, the position was approved January 2025 and is effective until 31 Dec 2032.
- The 2009 ADA position (Craig & Mangels) abstract also does not mention same-meal combining. — [PMID 19562864](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:19562864&format=json&resultType=core)
- Secondary sources (search snippet only) say the 2003, 2009 and 2016 papers each stated that complementary proteins need not be eaten at the same meal. The full texts (jandonline.org) and vrg.org were blocked.
- The myth flag in [BOOST] still stands on Young & Pellett 1994.

**A8. Goldsmith 1956 (lime-treated corn and pellagra). [BOOST] §5 + UNVERIFIED #8. Status: STILL UNVERIFIED.** The Europe PMC record has no abstract; the title is confirmed. — [PMID 13302163](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:13302163&format=json&resultType=core)

**A9. Tea or coffee at least 1 h from iron meals. [BOOST] §1b Inferences/Gaps + UNVERIFIED #9. Status: VERIFIED. The source studies are already in [BLOCK] §1, so [BOOST] should cite them.**
- Morck 1983: coffee 1 h *before* a meal caused no inhibition; coffee 1 h *after* inhibited as much as coffee with the meal.
- Ahmad Fuzi 2017 (n = 12 iron-replete women): tea with the meal gave 3.6% absorption, tea 1 h after gave 5.7%, and water gave 5.7%.
- LPI Tea (reviewed Jan 2016):
  - "One cup of tea with a meal has been found to decrease the absorption of nonheme iron in that meal by about 70%."
  - "subjects with poor iron status should not consume tea at the same time."
  - "healthy individuals at no risk of iron deficiency do not need to restrict their consumption of tea."
  - Tea flavonoids "can also inhibit intestinal heme iron absorption".
  - [LPI Tea](https://lpi.oregonstate.edu/mic/food-beverages/tea)
- The best evidence-based wording is "before the meal, or at least 1 h after". Data for 2 h or longer still do not exist.

**A10. Touhamy 2025 "carbohydrates-last" numbers. [BOOST] §12 + UNVERIFIED #10. Status: STILL UNVERIFIED.** The Europe PMC record (PMC11770160, Diabetes Care research letter) has no abstract. The full-text XML returned HTTP 500 and diabetesjournals.org was blocked. — [PMID 39688621](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:39688621&format=json&resultType=core)

**A11. NIH ODS iron fact-sheet wording. [BOOST] §1 + UNVERIFIED #11. Status: STILL UNVERIFIED (403 again).** Replace it with the LPI Iron equivalent (A13 below), which says the same thing in full text.

**A12. Black pepper + turmeric at culinary doses. [BOOST] §3 Gaps + UNVERIFIED #12. Status: STILL UNVERIFIED. No human culinary-dose study exists; keep C and the OVERSTATED flag.**
- Europe PMC searches for piperine or black pepper with turmeric in humans found only a Caco-2 cell study and a lung-cancer cell-line study:
  - [Pratti 2024 (PMID 38312742)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:38312742&format=json&resultType=core)
  - [Cho 2024 (PMID 38921003)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:38921003&format=json&resultType=core)
- LPI Curcumin (reviewed March 2016):
  - Oral curcumin "is poorly absorbed and rapidly metabolized".
  - Serum curcumin peaked at only 0.41 to 1.75 µM after 4 to 8 g doses.
  - Piperine "may increase the bioavailability of curcumin by inhibiting its metabolism", but it also slows elimination of drugs such as phenytoin, propranolol, theophylline and carbamazepine. That is a safety caveat for piperine *supplements*.
  - [LPI Curcumin](https://lpi.oregonstate.edu/mic/dietary-factors/phytochemicals/curcumin)

**A13. Vegetarian iron 1.8x and zinc 1.5x (IOM). [BLOCK] §4 Inferences + UNVERIFIED #4; [BOOST] §1 snippet. Status: VERIFIED via LPI full text, which cites IOM 2001. The IOM/NAP text itself returned 403.**
- Iron: IOM "estimated that the bioavailability of iron from a vegetarian diet was only 10% versus 18% from a mixed Western diet. Therefore, the RDA of iron for individuals consuming a completely vegetarian diet may be 1.8 times higher." LPI adds that a vegetarian diet "does not appear to be associated with an increased risk of iron deficiency when it includes whole grains, legumes, nuts, seeds, dried fruit, iron-fortified cereal, and green leafy vegetables." — [LPI Iron](https://lpi.oregonstate.edu/mic/minerals/iron)
- Zinc: "The requirement for dietary zinc may be as much as 50% greater for vegetarians whose major food staples are grains and legumes." — [LPI Zinc](https://lpi.oregonstate.edu/mic/minerals/zinc)

**A14. Mulligan & Licata 2010 vitamin D with the largest meal. [BLOCK] §14 + UNVERIFIED #8; [BOOST] §7. Status: VERIFIED. [BOOST] numbers are confirmed; [BLOCK]'s "cut off" note can be closed.**
- Design: prospective uncontrolled cohort of 17 non-responders (13 F, 4 M) at a Cleveland Clinic bone clinic; mean age 64.5 ± 11.0 years; doses 1,000 to 50,000 IU daily.
- 25(OH)D rose from 30.5 ± 4.7 to 47.2 ± 10.9 ng/mL after 2 to 3 months (P < 0.01), a mean increase of 56.7 ± 36.7%.
- Grade: weak B/C, because there was no control group, and regression to the mean and adherence changes cannot be excluded (inference).
- [PMID 20200983](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:20200983&format=json&resultType=core)

**A15. Food-level synbiotic synergy (yogurt + fiber). [BOOST] UNVERIFIED #13. Status: STILL UNVERIFIED.** No new searches beyond [BOOST] were run. Keep grade C.

#### B. Items from [BLOCK] UNVERIFIED list and Gaps

**B1. Phytate:zinc molar-ratio thresholds (WHO/FAO 2004 and IZiNCG 2004). [BLOCK] §4 + UNVERIFIED #5. Status: VERIFIED via full-text table in a peer-reviewed IZiNCG-group review. The primary FAO and IZiNCG documents were still blocked.**
- Wuehler et al. 2022, Nutrients (systematic review), Table 1 footnotes reproduce both schemes.
- **WHO/FAO, three classes:**
  - **High availability:** refined diets low in cereal fibre and phytic acid; phytate:zinc molar ratio <5; adequate protein mainly from non-vegetable sources such as meat and fish.
  - **Moderate availability:** mixed diets with animal or fish protein, and lacto-ovo, ovo-vegetarian or vegan diets not based mainly on unrefined cereals; ratio 5 to 15, or not over 10 if more than 50% of energy comes from unfermented, unrefined cereals and the diet is fortified with inorganic calcium salts (over 1 g Ca/day).
  - **Low availability:** ratio over 15, or high-phytate soya-protein products as the primary protein source.
- **IZiNCG, two classes:**
  - "Mixed" (refined vegetarian or mixed diets): ratio ≤18.
  - "Unrefined" (unrefined cereal-based diets): ratio >18.
- Source: [Wuehler et al. 2022, Nutrients 14:1938 (PMC9102402), full text via Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC9102402/fullTextXML)
- WHO/FAO absorption rates for these classes are 50%, 30% and 15%; for example, infant 0 to 6 month RNIs are 1.1, 2.8 and 6.6 mg/d. This is a search snippet of another review's table. — [Nutrients 12:2464 table (search snippet)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7468694/table/nutrients-12-02464-t001)
- Conflict note: the two schemes use different cut-offs (15 vs 18). For Kirby modelling, pick one and state it. IZiNCG ≤18 vs >18 is simpler; WHO/FAO <5, 5 to 15 and >15 matches EFSA-style tiers better (inference).
- Adult IZiNCG EAR/RDA values were not readable; the table covers children only.

**B2. Heating kidney beans to 80 °C raises toxicity about 5-fold. [BLOCK] §12 Inferences + UNVERIFIED #2. Status: VERIFIED as a lab finding, from the primary abstract via search snippet. Grade C for "more toxic than raw".**
- Bender & Reaidi 1982, J Plant Foods (search snippet of the abstract): heating at 80 °C "increases the amount of lectin (as determined by in vitro haemagglutination) about five-fold, so that incompletely cooked beans may be more toxic than when eaten raw."
- The older FDA Bad Bug Book (1st edition) phrasing is "heating to 80°C may potentiate the toxicity five-fold".
- So the figure is haemagglutinating activity in vitro, not measured human toxicity.
- The 2nd-edition Bad Bug Book text held locally (another agent's download) contains no 80 °C or five-fold statement (grep checked).
- Sources: [Bender & Reaidi 1982 (AGRIS record, not fetched)](https://agris.fao.org/search/en/records/65de28280f3e94b9e5cb39b1); [FDA Bad Bug Book 1st ed., archived (search snippet only)](https://webarchive.library.unt.edu/eot2008/20090512012540/http:/vm.cfsan.fda.gov/~mow/chap43.html)
- The practical rule is unchanged (A, FDA 2nd ed.): soak, discard the water, and boil at least 30 min; never slow-cook from raw.

**B3. Iron vs calcium supplement separation interval. [BLOCK] §2 Inferences/Gaps + UNVERIFIED #3. Status: VERIFIED as authoritative advice (LPI); still no primary trial of time gaps.**
- LPI Iron: "Individuals taking iron supplements should take them two hours apart from calcium-rich food or supplements to maximize iron absorption."
- LPI Iron also says calcium decreases absorption of both nonheme and heme iron, but "calcium supplementation up to 12 weeks has not been found to change iron nutritional status, probably due to a compensatory increase in iron absorption."
- The same 2-hour sentence appears on LPI Calcium.
- [LPI Iron](https://lpi.oregonstate.edu/mic/minerals/iron); [LPI Calcium](https://lpi.oregonstate.edu/mic/minerals/calcium)
- Grade: B/C. It is expert recommendation; the underlying same-meal inhibition is B.

**B4. Avidin in pasteurized egg whites and fully hard-boiled eggs. [BLOCK] §8 Gaps + UNVERIFIED #7. Status: STILL UNVERIFIED (no direct measurement found). The physical-chemistry evidence leans toward "pasteurization does not inactivate avidin" (C, inference).**
- Free avidin's thermal denaturation midpoint is 83 °C in phosphate buffer. Biotin-bound avidin's is 117 °C. — [González et al. 1999 (PMID 10796986)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:10796986&format=json&resultType=core); see also [Donovan & Ross 1973 (PMID 4683493)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:4683493&format=json&resultType=core)
- A consumer site claims pasteurization at 134 °F (56.7 °C) for 3.5 min "denatures avidin". This is unreliable (search snippet), and it contradicts the 83 °C denaturation midpoint. Inference: pasteurized liquid egg whites drunk raw probably retain much of their avidin activity. — [ntro.it.com (low quality)](https://ntro.it.com/does-pasteurization-neutralize-avidin-in-eggs)
- LPI Biotin: "Cooking egg white denatures avidin, rendering it susceptible to digestion and therefore unable to block the absorption of dietary biotin." Deficiency follows "consumption of raw egg white for a prolonged period (many weeks to years)." — [LPI Biotin](https://lpi.oregonstate.edu/mic/vitamins/biotin)
- Kirby wording: "Pasteurized egg whites are safer from Salmonella but may still bind biotin if eaten uncooked; cook them." (C)

**B5. Fiber or psyllium supplement separation from medicines and minerals. [BLOCK] §6 Gaps + UNVERIFIED #10. Status: PARTIALLY VERIFIED.**
- Medicines: the US OTC psyllium label (Metamucil, DailyMed) says to take the product "2 or more hours before or after other drugs" and to mix with at least 8 oz of fluid (search snippet only; DailyMed blocked). FDA's 2007 final rule mandated the choking/fluid warning. — [DailyMed Metamucil label (search snippet)](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=12d030b0-df97-4dd6-88ba-e9fe863c95ea); [Federal Register 2007](https://www.federalregister.gov/documents/2007/03/29/E7-5740/laxative-drug-products-for-over-the-counter-human-use-psyllium-ingredients-in-granular-dosage-forms)
- Minerals (REFUTES a strong mineral warning for psyllium): Heaney & Weaver 1995, J Am Geriatr Soc (3-way randomized crossover; 15 postmenopausal women; 219 mg Ca from fortified OJ).
  - Fractional calcium absorption was 0.341 with no fibre, 0.317 with 3.4 g psyllium (Metamucil) and 0.354 with cellulose. Neither differed from no fibre.
  - "Psyllium ... makes little practical difference to availability of co-ingested calcium."
  - [PMID 7884114](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:7884114&format=json&resultType=core)
- LPI Magnesium: "Large increases in the intake of dietary fiber have been found to decrease magnesium utilization in experimental studies. However, the extent ... in individuals with a varied diet ... is not clear." — [LPI Magnesium](https://lpi.oregonstate.edu/mic/minerals/magnesium)
- Kirby: give the 2-hour rule for medicines (label-level, A-like regulatory). Give no specific rule for minerals (B, null calcium study; magnesium unclear).

**B6. Serafini 2003 (milk and chocolate epicatechin). [BLOCK] UNVERIFIED #1. Status: STILL UNVERIFIED.** The record has no abstract. — [PMID 12944955](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:12944955&format=json&resultType=core)

**B7. Raw bok choy case intake. [BLOCK] UNVERIFIED #6. Status: STILL UNVERIFIED.** The record has no abstract. — [PMID 20484407](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:20484407&format=json&resultType=core)

**B8. "Fruit on an empty stomach". [BLOCK] UNVERIFIED #9. Status: STILL UNVERIFIED.** Not re-searched; no primary research known. Keep as MYTH with "no evidence".

#### C. Full-text upgrades of findings previously based on abstracts or snippets (LPI MIC, read in full)

**C1. Iron enhancers and inhibitors (LPI Iron, reviewed May 2016). Upgrades [BOOST] §1 and §1b and [BLOCK] §1, 2, 4 and 14. Status: VERIFIED (A-level synthesis).**
- Enhancers:
  - Vitamin C reduces Fe³⁺ to Fe²⁺ and forms "an absorbable, iron-ascorbic acid complex".
  - "Citric, malic, tartaric, and lactic acids have some enhancing effects."
  - Meat, poultry and fish enhance nonheme absorption; "the mechanism ... is not clear".
- Inhibitors:
  - "Small amounts of phytic acid (5 to 10 mg) can reduce nonheme iron absorption by 50%", and legume iron absorption can be "as low as 2%". "Soaking, germination, fermentation, and cooking" help.
  - Polyphenols in coffee, black tea and herbal tea "markedly inhibit" absorption, an effect "reduced by the presence of vitamin C".
  - Soy protein inhibits "only partly related to its phytic acid content".
  - Calcium affects heme and nonheme iron, but "its effect appears to be limited when one consumes a wide variety of food".
- Heme iron is 10 to 15% of dietary iron but up to one-third (elsewhere on the page, "up to 40%") of absorbed iron.
- Note: LPI's "5 to 10 mg" is phytic acid, whereas Hallberg 1989's 2 to 250 mg is phytate-P. The units are not interchangeable, since phytate-P is about 28% of phytic-acid mass (inference from chemistry).
- [LPI Iron](https://lpi.oregonstate.edu/mic/minerals/iron)

**C2. Zinc (LPI Zinc, reviewed May 2019). Upgrades [BOOST] §10 and [BLOCK] §4 and §7. Status: VERIFIED.**
- Meat, eggs and seafood give relatively high zinc bioavailability because they lack inhibitors and contain "sulfur-containing amino acids (cysteine and methionine) that improve zinc absorption".
- "Leavened whole-grain breads have more bioavailable zinc than unleavened whole-grain breads."
- Iron: "Supplemental (38-65 mg/day of elemental iron) but not dietary levels of iron may decrease zinc absorption."
- Calcium: "uncertain whether this occur[s] in humans".
  - 1,000 mg/d calcium citrate malate in adolescent girls did not affect zinc absorption.
  - About 1,800 mg/d dietary calcium in 10 women did not impair zinc absorption "regardless of the phytate content".
- Discrepancy flag: LPI describes Wood & Zheng 1997 as "+890 mg/day" calcium, but the abstract ([BLOCK] §7) says +468 mg on an 890 mg basal diet, giving the same total of 1,360 mg. LPI appears to have misstated the increment.
- Copper: zinc at 50 mg/d or more for weeks interferes with copper absorption via metallothionein. A total of 60 mg/d (50 mg supplemental) for up to 10 weeks caused signs of copper deficiency. "High copper intakes do not affect zinc absorption."
- [LPI Zinc](https://lpi.oregonstate.edu/mic/minerals/zinc)

**C3. Carotenoids + fat (LPI Carotenoids, reviewed Oct 2023). Upgrades [BOOST] §2. Status: VERIFIED.**
- "As little as 3 to 5 g of fat in a meal appears sufficient to ensure carotenoid absorption", although the minimum may differ by carotenoid.
- "Chopping, puréeing, and cooking carotenoid-containing vegetables in oil generally increase the bioavailability."
- β-carotene from food converts at 12:1 RAE, against 2:1 for β-carotene in oil supplements.
- [LPI Carotenoids](https://lpi.oregonstate.edu/mic/dietary-factors/phytochemicals/carotenoids)
- Note: the LPI floor (3 to 5 g) is lower than the 15 to 20 g "clearly better" range in [BOOST]. Both are consistent: the floor allows absorption and more fat gives more.

**C4. Garlic "crush, stand 10 min" (LPI Garlic, reviewed Dec 2016). Upgrades [BOOST] §4 and table row 11. Status: VERIFIED as an expert recommendation (C evidence base).**
- Alliinase is irreversibly inhibited by acid in the stomach, and thiosulfinate formation is "complete within 10 to 60 seconds of crushing".
- Microwaving unpeeled, uncrushed garlic destroyed alliinase completely.
- In rats, 60 s of microwaving or 45 min of convection heating of uncrushed cloves blocked garlic's protection against carcinogen DNA damage. Crushing, or cutting the tops off, and standing 10 min before heating "partially conserved" it.
- "Some scientists recommend that crushed or chopped garlic be allowed to 'stand' for at least 10 minutes prior to cooking."
- [LPI Garlic](https://lpi.oregonstate.edu/mic/food-beverages/garlic)

**C5. Curcumin (LPI). Upgrades [BOOST] §3. Status: VERIFIED that bioavailability is low and piperine raises it at supplement doses.** See A12.

**C6. Flavonoids.** The page was fetched but not mined in detail this session; no new pairing claims were extracted.

### Inferences
- [BOOST] summary row 2 can change from "B (EFSA opinion exists, unread)" to **A (EU-authorized claim: at least 50 g meat or fish with non-haem-iron food)**.
- [BOOST] row 9 can add "or chop broccoli and wait (tested 90 min; 2.8x sulforaphane, lab)". The 40-min figure in [BOOST] should be dropped, as it is not supported.
- Steaming, microwaving or stir-frying briefly beats boiling for glucosinolate retention (LPI). Kirby could add "steam, don't boil, broccoli" (B/C).
- "Vegetarians need 1.8x iron and up to 1.5x zinc" can be shown with an IOM attribution. LPI's caveat that varied vegetarian diets are not linked to more iron deficiency should go with it.
- Kirby's phytate:zinc model should implement one named scheme: WHO/FAO <5, 5 to 15 and >15 (absorption about 50%, 30% and 15%), or IZiNCG ≤18 vs >18.

### Gaps
- Primary documents still unread because the hosts were blocked: WHO/FAO 2004 zinc chapter, IZiNCG 2004 Technical Document #1 (adult EAR/RDA by diet type), EFSA ID 1223 PDF, Regulation 432/2012 text, IOM DRI 2001 chapters, NIH ODS fact sheets, AND 2016 and 2025 full texts, DailyMed label, and Touhamy 2025.
- No human study of culinary turmeric plus pepper, of allium plus crucifer synergy, or of raw arugula, cabbage or radish added to cooked broccoli.
- No direct avidin assay of pasteurized liquid egg white was found.

---

## Key question 2: Important pairing or blocking interactions still missing (systematic LPI pass plus targeted searches)

### Takeaway
Six interactions missing from both notes files are well enough supported to add:
1. **Alternate-day, single-morning-dose iron supplements** absorb better than daily or split doses (B, 2 RCTs plus a crossover study).
2. **A calcium supplement with a tomato meal** cut lycopene bioavailability by 83% (B, single crossover, n = 10). Calcium supplements are therefore a carotenoid blocker as well as an iron blocker.
3. **High-dose zinc (142 mg/d) cuts magnesium absorption** (C, supplement-only).
4. **High-dose vitamin E or vitamin A antagonizes vitamin K** (B/C; relevant to warfarin users).
5. **Calcium supplements: no more than 500 mg elemental per dose; carbonate with meals, citrate any time** (LPI, A/B).
6. **Sodium and protein effects on calcium balance**, and **"kale-family" greens have calcium as bioavailable as milk** (LPI; positive pairing for scoring).

Calcium-rich vs low-oxalate greens and leavened vs unleavened breads are already covered in [BLOCK].

### Cited Findings

**N1. Iron supplement timing: alternate days and single morning doses. Status: NEW. Applies to [BLOCK] §2 and §7 and [BOOST] §1 (supplement users). Grade B.**
- Stoffel et al. 2017, Lancet Haematol (two open-label RCTs; iron-depleted women aged 18 to 40, serum ferritin ≤25 µg/L; Zurich; stable-isotope ferrous sulfate).
- Study 1 (n = 40: 21 consecutive-day vs 19 alternate-day; 60 mg Fe at 08:00 for 14 consecutive days vs alternate days over 28 days):
  - Cumulative fractional absorption was 16.3% vs 21.8% (P = 0.0013).
  - Total iron absorbed was 131.0 vs 175.3 mg (P = 0.0010).
  - Hepcidin was higher with consecutive-day dosing (P = 0.0031).
- Study 2 (n = 20: 120 mg once daily vs 60 mg twice daily for 3 days):
  - Fractional absorption did not differ: 11.8% vs 13.1% (P = 0.33).
  - Split dosing raised hepcidin (P = 0.013).
- Conclusion: "Providing iron supplements on alternate days and in single doses optimises iron absorption."
- [Stoffel et al. 2017 (PMID 29032957)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:29032957&format=json&resultType=core)
- Stoffel et al. 2020, Haematologica (crossover; 19 women with iron-deficiency anemia; median Hb 11.5; mean ferritin 10; 100 or 200 mg FeSO₄ at 08:00 on days 2, 3 and 5):
  - Fractional absorption on days 2 and 5 was 40 to 50% higher than on day 3 (P < 0.001).
  - 200 mg on alternate days gave about twice the total absorbed iron of 100 mg on consecutive days.
  - Hepcidin rose after a dose and "persists for 24 hours".
  - [Stoffel et al. 2020 (PMID 31413088, PMC7193469)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:31413088&format=json&resultType=core)
- LPI: taking iron with food rather than on an empty stomach may relieve GI side effects. The adult UL is 45 mg/day, based on GI distress, and it does not apply under medical supervision. — [LPI Iron](https://lpi.oregonstate.edu/mic/minerals/iron)
- Kirby tip (supplement users, B): "One morning dose every other day absorbs better than daily or split doses. Avoid tea, coffee and calcium at that time." Treatment regimens belong to clinicians, so flag this as "discuss with your doctor".

**N2. Calcium supplement taken with a carotenoid meal blocks lycopene. Status: NEW. Applies to [BOOST] §2 and table rows 5 and 6, and [BLOCK] §2. Grade B− (single small crossover plus in vitro mechanism).**
- Borel et al. 2016, Br J Nutr (randomized two-way crossover; 10 healthy adults):
  - Meals provided 19 mg all-E lycopene from tomato paste, with or without 500 mg calcium carbonate.
  - Lycopene bioavailability was "diminished by 83%".
  - In vitro, calcium did not change micellarisation but cut micelle charge by 39%.
  - [Borel et al. 2016 (PMID 28069089)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:28069089&format=json&resultType=core)
- LPI Calcium repeats this: supplemental calcium "has been found to prevent the absorption of lycopene ... from tomato paste in 10 healthy adults." — [LPI Calcium](https://lpi.oregonstate.edu/mic/minerals/calcium)
- Kirby tip: "Take calcium supplements at a different meal from your tomato or carrot dishes." Grade B−. Whether dietary dairy calcium has the same effect is untested here.

**N3. Calcium supplement dosing and form. Status: NEW (A/B, LPI consensus).**
- "To maximize absorption, take no more than 500 mg of elemental calcium at one time."
- "Most calcium supplements should be taken with meals, although calcium citrate and calcium citrate malate can be taken anytime."
- Citrate is preferred with achlorhydria or acid-reducing drugs.
- [LPI Calcium](https://lpi.oregonstate.edu/mic/minerals/calcium)
- This creates a tension Kirby must resolve. Calcium carbonate is best absorbed *with* meals, yet calcium in a meal blocks iron (B) and lycopene (B−). Practical rule (inference): take calcium carbonate with a low-iron, low-carotenoid meal, such as a breakfast that is not iron-fortified.

**N4. Calcium-bioavailable greens; oxalate and phytate potency. Status: NEW detail (A/B, LPI). Updates [BLOCK] §3 Gap "collards/kale" and Tip 1.**
- "The calcium content in calcium-rich plants in the kale family (broccoli, bok choy, cabbage, mustard, and turnip greens) is as bioavailable as that in milk."
- "Oxalic acid ... is the most potent inhibitor of calcium absorption", found at high levels in spinach and rhubarb and at "somewhat lower concentrations in sweet potatoes and dried beans."
- "Phytic acid (phytate) is a less potent inhibitor ... Only concentrated sources of phytate, such as wheat bran or dried beans, substantially reduce calcium absorption."
- [LPI Calcium](https://lpi.oregonstate.edu/mic/minerals/calcium)
- Collards were not named by LPI, so they remain unverified.

**N5. Sodium, protein, phosphorus and caffeine vs calcium balance. Status: NEW, plus a VERIFIED upgrade of [BLOCK] §10 caffeine. Grade B.**
- Sodium: "Every 1-gram increment in sodium (2.5 g NaCl) excreted ... draw[s] about 26.3 mg of calcium into the urine."
- Protein "enhances intestinal calcium absorption, as well as urinary calcium excretion", and most observational studies show no association or a positive one with BMD.
- Diets with Ca:P ≤0.5 raise PTH and urinary calcium.
- Caffeine: a systematic review of 14 studies concluded that 400 mg/d or less "was unlikely to interfere with calcium homeostasis, impact negatively bone mineral density, or increase the risks of osteoporosis and fracture" in people with adequate calcium intake. This confirms the [BLOCK] OVERSTATED flag.
- [LPI Calcium](https://lpi.oregonstate.edu/mic/minerals/calcium)

**N6. High-dose zinc vs magnesium. Status: NEW. Grade C (single supplement study at 3.5 times the UL).** "Zinc supplements of 142 mg/day ... significantly decreased magnesium absorption and disrupted magnesium balance in healthy adult males." Not relevant to food. — [LPI Magnesium (reviewed Oct 2025)](https://lpi.oregonstate.edu/mic/minerals/magnesium)

**N7. Vitamin E and vitamin A vs vitamin K. Status: NEW. Grade B/C; a supplement-only safety interaction.**
- "Excess vitamin A appears to interfere with vitamin K absorption, whereas vitamin E may inhibit vitamin K-dependent carboxylase activity."
- 1,000 IU/day vitamin E for 12 weeks lowered γ-carboxylation of prothrombin in adults with normal coagulation.
- Warfarin users should not take vitamin E supplements without medical supervision.
- [LPI Vitamin K](https://lpi.oregonstate.edu/mic/vitamins/vitamin-K)

**N8. Folic acid vs food folate bioavailability (context for [BLOCK] §10 tea–folic acid). Status: NEW context (A, DFE basis).** Supplemental folic acid is "assumed to be 100%" bioavailable, folic acid in fortified food "about 85%", and natural food folates show "incomplete bioavailability". This underpins the DFE conversion. — [LPI Folate](https://lpi.oregonstate.edu/mic/vitamins/folate)

**N9. Vitamin A + iron (updates [BOOST] §11, "unresolved"). Status: PARTIALLY VERIFIED at status level (B in deficient populations).** "Vitamin A supplementation has beneficial effects on iron deficiency anemia and improves iron nutritional status among children and pregnant women ... The combination of supplemental vitamin A and iron seems to reduce anemia more effectively than either ... alone." This is not a same-meal absorption finding in replete US adults. — [LPI Vitamin A](https://lpi.oregonstate.edu/mic/vitamins/vitamin-A)

**N10. Metformin–B12 and calcium (cross-reference only). Status: NEW cross-reference.** A meta-analysis of 4 short trials found metformin lowered serum B12 by 57 pmol/L. Calcium supplementation "is not currently prescribed" to reverse it. — [LPI Vitamin B12](https://lpi.oregonstate.edu/mic/vitamins/vitamin-B12)

**N11. Thiamin: alcohol as the main US cause. Status: VERIFIED upgrade of [BLOCK] §10.** "Chronic alcohol consumption is the primary cause of thiamin deficiency in industrialized countries." The LPI page gave no new dietary blocker data on thiaminase or tea. — [LPI Thiamin](https://lpi.oregonstate.edu/mic/vitamins/thiamin)

#### Source register (new sources used in this file)

| # | Title | Org/authors | Year | URL | Type |
|---|---|---|---|---|---|
| 1 | Iron (MIC article; reviewed May 2016) | Linus Pauling Institute, Oregon State Univ. | 2016 | https://lpi.oregonstate.edu/mic/minerals/iron | review (agency-level) |
| 2 | Zinc (reviewed May 2019) | LPI | 2019 | https://lpi.oregonstate.edu/mic/minerals/zinc | review |
| 3 | Calcium (reviewed Sept 2017) | LPI | 2017 | https://lpi.oregonstate.edu/mic/minerals/calcium | review |
| 4 | Magnesium (reviewed Oct 2025) | LPI | 2025 | https://lpi.oregonstate.edu/mic/minerals/magnesium | review |
| 5 | Iodine (reviewed June 2024) | LPI | 2024 | https://lpi.oregonstate.edu/mic/minerals/iodine | review |
| 6 | Carotenoids (reviewed Oct 2023) | LPI | 2023 | https://lpi.oregonstate.edu/mic/dietary-factors/phytochemicals/carotenoids | review |
| 7 | Curcumin (reviewed Mar 2016) | LPI | 2016 | https://lpi.oregonstate.edu/mic/dietary-factors/phytochemicals/curcumin | review |
| 8 | Isothiocyanates (reviewed Apr 2017) | LPI | 2017 | https://lpi.oregonstate.edu/mic/dietary-factors/phytochemicals/isothiocyanates | review |
| 9 | Cruciferous Vegetables (reviewed Apr 2017) | LPI | 2017 | https://lpi.oregonstate.edu/mic/food-beverages/cruciferous-vegetables | review |
| 10 | Garlic (reviewed Dec 2016) | LPI | 2016 | https://lpi.oregonstate.edu/mic/food-beverages/garlic | review |
| 11 | Tea (reviewed Jan 2016) | LPI | 2016 | https://lpi.oregonstate.edu/mic/food-beverages/tea | review |
| 12 | Vitamin K (reviewed July 2022) | LPI | 2022 | https://lpi.oregonstate.edu/mic/vitamins/vitamin-K | review |
| 13 | Biotin (reviewed Mar 2023) | LPI | 2023 | https://lpi.oregonstate.edu/mic/vitamins/biotin | review |
| 14 | Folate (reviewed Dec 2023) | LPI | 2023 | https://lpi.oregonstate.edu/mic/vitamins/folate | review |
| 15 | Vitamin A (reviewed Feb 2024) | LPI | 2024 | https://lpi.oregonstate.edu/mic/vitamins/vitamin-A | review |
| 16 | Vitamin B12 (reviewed Nov 2023) | LPI | 2023 | https://lpi.oregonstate.edu/mic/vitamins/vitamin-B12 | review |
| 17 | Thiamin (reviewed Oct 2021) | LPI | 2021 | https://lpi.oregonstate.edu/mic/vitamins/thiamin | review |
| 18 | Hydrolysis before stir-frying increases the isothiocyanate content of broccoli | Wu Y et al. | 2018 | PMID 29357241 | lab |
| 19 | The potential to intensify sulforaphane formation in cooked broccoli using mustard seeds | Ghawi, Methven, Niranjan | 2013 | PMID 23411305 | lab |
| 20 | Bioavailability and kinetics of sulforaphane in humans after cooked vs raw broccoli | Vermeulen et al. | 2008 | PMID 18950181 | RCT (crossover, n=8) |
| 21 | Disposition of glucosinolates and sulforaphane in humans after steamed and fresh broccoli | Conaway et al. | 2000 | PMID 11525594 | RCT (crossover, n=12) |
| 22 | Enhancing sulforaphane absorption ... fresh broccoli sprouts and a glucoraphanin-rich powder | Cramer, Teran-Garcia, Jeffery | 2012 | PMID 21910945 | RCT (crossover, n=4) |
| 23 | Exogenous myrosinase from mustard seed increases bioavailability of sulforaphane ... | Mastaloudis et al. | 2026 | PMID 41692762 | RCT (crossover, n=16) |
| 24 | Accumulation of sulforaphane and alliin in human prostate tissue | Livingstone et al. | 2022 | PMID 36014767 | RCT (2×2 factorial, n=39) |
| 25 | The combination effect of vitamin K and vitamin D on human bone quality: MA of RCTs | Kuang et al. | 2020 | PMID 32219282 | meta-analysis |
| 26 | Dietary vitamin K intake and fracture risk: dose-response MA | Haghighat et al. | 2026 | PMID 40947710 | meta-analysis (observational) |
| 27 | Vegetarian Dietary Patterns for Adults: Position Paper of the AND | Raj et al. (AND) | 2025 | PMID 39923894 | guideline |
| 28 | Position of the ADA: vegetarian diets | Craig, Mangels (ADA) | 2009 | PMID 19562864 | guideline |
| 29 | Reconsidering the Tolerable Upper Levels of Zinc Intake among Infants and Young Children (Table 1: WHO/FAO and IZiNCG phytate:zinc definitions) | Wuehler et al. | 2022 | https://www.ebi.ac.uk/europepmc/webservices/rest/PMC9102402/fullTextXML | review (systematic) |
| 30 | Taking vitamin D with the largest meal improves absorption | Mulligan, Licata | 2010 | PMID 20200983 | cohort (uncontrolled) |
| 31 | Effect of psyllium on absorption of co-ingested calcium | Heaney, Weaver | 1995 | PMID 7884114 | RCT (crossover, n=15) |
| 32 | Iron absorption from oral iron supplements: consecutive vs alternate days; single vs split dosing | Stoffel et al. | 2017 | PMID 29032957 | RCT (2 trials) |
| 33 | Iron absorption from supplements is greater with alternate-day dosing in IDA women | Stoffel et al. | 2020 | PMID 31413088 | RCT (crossover, n=19) |
| 34 | Dietary calcium impairs tomato lycopene bioavailability in healthy humans | Borel et al. | 2016 | PMID 28069089 | RCT (crossover, n=10) + lab |
| 35 | Extremely high thermal stability of streptavidin and avidin upon biotin binding | González, Argaraña, Fidelio | 1999 | PMID 10796986 | lab |
| 36 | Toxicity of kidney beans with particular reference to lectins (search snippet of abstract) | Bender, Reaidi | 1982 | https://agris.fao.org/search/en/records/65de28280f3e94b9e5cb39b1 | lab |
| 37 | Bad Bug Book 1st ed., phytohaemagglutinin chapter (archived; search snippet) | US FDA | ~1992–2009 | https://webarchive.library.unt.edu/eot2008/20090512012540/http:/vm.cfsan.fda.gov/~mow/chap43.html | agency |
| 38 | EU health-claims register entry, meat or fish and iron absorption, Reg 432/2012 (search snippet) | European Commission / EFSA ID 1223 | 2012 (opinion 2011) | https://www.open.edu/openlearncreate/mod/page/view.php?id=237686 | agency |
| 39 | Metamucil OTC label (search snippet) | DailyMed / FDA OTC monograph | n.d. | https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=12d030b0-df97-4dd6-88ba-e9fe863c95ea | agency |
| 40 | Laxative drug products for OTC use; psyllium in granular dosage forms (final rule) | FDA, Federal Register | 2007 | https://www.federalregister.gov/documents/2007/03/29/E7-5740/laxative-drug-products-for-over-the-counter-human-use-psyllium-ingredients-in-granular-dosage-forms | agency |
| 41 | Scientists identified a healthier way to cook broccoli (press coverage of Wu 2018) | ScienceAlert | n.d. | https://www.sciencealert.com/scientists-identified-a-healthier-way-to-cook-broccoli-but-theres-a-catch | press (secondary) |

PMID links resolve through `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:<PMID>&format=json&resultType=core`.

### Inferences
- **Summary rows to add to Kirby's tip table:**

| Tip | Who | Grade | Status |
|---|---|---|---|
| Iron supplement: one morning dose, alternate days (with clinician) | Iron-supplement users | B | NEW |
| Calcium supplement ≤500 mg per dose; carbonate with a meal, citrate any time | Calcium-supplement users | A/B | NEW |
| Keep calcium supplements away from tomato/carotenoid and iron meals | Supplement users | B− (lycopene), B (iron) | NEW |
| Chop broccoli and wait before cooking (tested 90 min) or add mustard powder; steam rather than boil | Everyone | C (yield) / B (mustard bioavailability) | VERIFIED |
| Raw or lightly cooked broccoli gives about 10x more sulforaphane than fully cooked | Everyone | B (n = 8 and 12) | VERIFIED |
| Crush garlic and let it stand 10 min before cooking | Everyone | C | VERIFIED (LPI recommends) |
| Kale-family greens count fully for calcium; spinach, rhubarb and chard do not | Everyone (scoring) | A/B | VERIFIED |
| Meat or fish at least 50 g with plant iron | Iron-vulnerable users | A (EU claim) | VERIFIED |
| Take medicines 2 h apart from psyllium | Fiber-supplement users | Label (regulatory) | VERIFIED (snippet) |
| Vitamin K2 + D for bone | — | C/B− | Do not promote |
| Black pepper + turmeric in food | — | C | Still unverified; overstated |
| Garlic + broccoli synergy | — | none | Still unverified |
| Pasteurized egg whites are "avidin-safe" | — | C (inference: probably not) | Still unverified |

- High-dose supplement interactions (zinc vs magnesium; vitamin E vs vitamin K) belong in the supplement-safety section, cross-referenced with health-dimensions.md. They are not food-pairing tips.

### Gaps
- Not completed this session:
  - LPI Flavonoids and Vitamin C pages were fetched but not systematically mined for interactions.
  - LPI Copper, Vitamin D and Vitamin E pages were not mined for food interactions beyond what is above.
  - Vitamin C vs B12 (old myth), manganese vs iron, and eggs/phosvitin vs iron, all listed in the [BLOCK] §14 Gaps, were not researched.
- The calcium–lycopene result is a single 10-person study. No study tested dairy-food calcium against carotenoids.
- No time-gap trials exist for iron vs calcium, iron vs zinc, or tea vs iron beyond 1 h.
- To finish the remaining agency checks, the network would need to allow fao.org, iris.who.int, nap.nationalacademies.org (or NCBI Bookshelf without reCAPTCHA), ods.od.nih.gov, efsa.onlinelibrary.wiley.com, eur-lex.europa.eu, dailymed.nlm.nih.gov and jandonline.org.
