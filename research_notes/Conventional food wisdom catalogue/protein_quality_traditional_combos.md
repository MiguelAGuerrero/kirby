# Protein quality, complementary proteins and traditional food processing

Scope: notes for Kirby's "conventional food wisdom catalogue". Kirby currently counts only total protein grams. Grades follow the repo scheme: A = authoritative body or strong meta-analysis; B = consistent human studies or replicated measurements; C = lab, animal, mechanistic or single small study. Each item ends with a suggested Kirby action: **model**, **limit**, **round-out** or **explain only**. Existing coverage in `docs/research/food-pairings.md` (sections 3.6, 3.7, 4.5, 4.9, 5.6, 5.8) is referenced, not repeated.

Method note: several primary sources (andeal.org, lenews.ch/WHO IRIS PDFs, fda.gov pages, pmc.ncbi.nlm.nih.gov) were blocked from this session. Full texts were read through the Europe PMC REST API. The USDA FDC SR Legacy April 2018 CSV release (the same release Kirby already ingests, `data/raw/fdc-sr-legacy/2018-04/source.json`) was downloaded in full and analysed locally for amino acid coverage and scores. Those calculations are labelled "computed here".

## 1. Limiting amino acids and whether "complementary proteins" must be combined

### Takeaway
Cereals are lysine-limited and most legumes are sulfur-amino-acid (methionine + cysteine) limited, so grain + legume mixtures really do score higher. Current expert reviews say the combining does not have to happen at the same meal: a varied plant diet with enough total protein covers amino acid needs. It matters little for omnivores. It matters only for vegans whose intake is low in total protein, low in energy, or monotonous (for example grain-dominated). A 2025-2026 New Zealand research group argues for meal-level complementation in vegans, but that is a minority, single-group view (C).

### Cited Findings
- **Limiting amino acids by food class (A/B).** In a pooled growing-pig dataset, using the 0.5-3 y pattern, lysine was first-limiting for corn (DIAAS 36), rice (47), wheat (48), oat (57), hemp and canola, while Met+Cys was first-limiting for fava bean (55), lupin (68), pea (70) and soy (91). Potato protein reached 100 with no limiting amino acid. — [Herreman et al. 2020, Food Sci Nutr, Table 2](https://europepmc.org/article/MED/33133540)
- In cooked Chinese pulses (pigs, adult pattern), valine was first-limiting for mung bean and SAA for adzuki bean, while lysine limited millet and adlay. Blends "are complementary for most, but not all of the indispensable amino acids." — [Han, Moughan et al. 2021, Plants](https://europepmc.org/article/MED/34685808)
- **Composition in Kirby's own foods (computed here, B for SR measurements).** Scored against the FAO 2013 older-child/adolescent/adult pattern, *before* digestibility correction: grains are lysine-limited (white rice 0.75, brown rice 0.84, enriched pasta 0.48, bulgur 0.57, corn tortillas 0.60, oats 1.01). Nuts and seeds are also lysine-limited (peanut butter 0.64, almonds 0.56, walnuts 0.58, tahini 0.67, pumpkin seeds 0.85). Legumes are SAA-limited (lentils 0.94, pinto 0.91, split peas 0.88, kidney 0.98, tofu 0.67, tempeh 0.79). Quinoa scores 0.98 (leucine), chia 1.22. Meat, fish, eggs and most dairy score 1.16-1.55. Source data: [USDA FDC SR Legacy 2018-04 CSV](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip)
- **No same-meal requirement (B, expert consensus).** "Mixtures of plant proteins can serve as a complete and well-balanced source of amino acids for meeting human physiological requirements." The review ends with a myths-and-realities list. — [Young & Pellett 1994, Am J Clin Nutr 59:1203S](https://europepmc.org/article/MED/8172124)
- "There is ultimately no evidence yet that isolated single plant proteins (which can be low in lysine only and very occasionally in methionine) need to be supplemented with other proteins in the same meal, and a reasonable variety of sources over the course of the day appears to be appropriate... Mixing complementary protein sources within the same meal may simply be a practical way to secure long-term adequacy if and when the total protein intake is low." — [Mariotti & Gardner 2019, Nutrients 11:2661](https://europepmc.org/article/MED/31690027)
- The same review says that "when diets are at least slightly varied, suggestions that vegetarians... achieve a higher total protein intake than the RDA, or... pay strict attention to choosing plant foods with complementary amino acid patterns are simply over-precautious." It also calls the terms "complete" and "incomplete" "misleading". — [Mariotti & Gardner 2019](https://europepmc.org/article/MED/31690027)
- **Lysine intakes in real vegans exceed need (B).** EPIC-Oxford intakes, recalculated at 65 kg body weight, give lysine of 58 mg/kg/day in lacto-ovo vegetarians and 43 mg/kg/day in vegans, against an estimated average requirement of 30 mg/kg/day. Lysine "might only be limiting in vegan individuals who have a low protein intake... from, for example, grains alone." — [Mariotti & Gardner 2019](https://europepmc.org/article/MED/31690027)
- **AND position (A, but complementation wording not verified).** "It is the position of the Academy of Nutrition and Dietetics that, in adults, appropriately planned vegetarian and vegan dietary patterns can be nutritionally adequate." The position was approved in January 2025 and is valid to 31 December 2032. — [AND 2025 position paper, PubMed 39923894](https://pubmed.ncbi.nlm.nih.gov/39923894/); [eatrightpro.org brief](https://www.eatrightpro.org/news-center/research-briefs/new-position-paper-on-vegetarian-and-vegan-diets). The full-text wording on complementation could not be fetched (andeal.org blocked). This repeats the gap in food-pairings.md.
- **Dissent (C).** In 4-day diaries from 193 New Zealand vegans, lower-DIAAS meals had more fruit, grain foods, potatoes and sugary condiments, and higher-DIAAS meals had "a ~2:1 legume: grain profile". Low-quality meals also occurred "when daily protein was high". The authors conclude that "deliberate meal-level complementation... is necessary". — [Soh et al. 2026, Front Nutr](https://europepmc.org/article/MED/41769645). A companion analysis found 11.1 g protein per eating occasion, with 93.5% of the cohort under 20 g per occasion. — [Soh et al. 2025, Nutrients](https://europepmc.org/article/MED/40507075). Both rest on the assumption that per-meal IAA delivery drives outcomes; no outcome trial was cited.
- **Omnivores.** Western adult intake averages about 1.3 g/kg/day, roughly twice the EAR of 0.66 g/kg/day. — [Mariotti & Gardner 2019](https://europepmc.org/article/MED/31690027). In a Dutch model, replacing all meat with plant-based alternatives cut median utilizable (PDCAAS-adjusted) protein from 0.94 to 0.86 g/kg/day, and adequacy from 93% to 86%. Adequacy was driven by "total protein content, lysine content, and protein digestibility" of the alternatives. — [Wanders et al. 2025, Curr Dev Nutr](https://europepmc.org/article/MED/40125476)

### Inferences
- **Grade of "rice and beans make a complete protein":** true as composition (B). "Must be in the same meal" is a myth for adults eating enough protein (B, expert consensus). Kirby action: **explain only**, plus an optional "nice pairing" badge as food-pairings.md 3.7 already proposes.
- For Kirby's weekly basket the optimizer already chooses across a whole week, so daily or weekly amino acid sufficiency is the relevant test. Meal timing is outside the model. A weekly lysine and SAA check (section 3) captures the real risk, which is a cheap grain-heavy vegan basket, better than any pairing rule.
- **Vegan edge case:** a min-cost vegan solve can lean on enriched pasta, white rice and peanut butter, all lysine-poor (computed AAS 0.48-0.75). This is exactly the "grains-only" pattern Mariotti flags. A lysine floor would push legumes in. **Model** (lysine as a nutrient) or **limit** (minimum legume share for vegan profiles).

### Gaps
- Verbatim AND 2025 (or 2016) text on complementation timing: andeal.org and jandonline blocked.
- No randomized outcome trial (lean mass or nitrogen balance) comparing same-meal versus same-day complementation in adults was found.

## 2. Scoring protein quality: PDCAAS vs DIAAS, staple values, mixtures and reference patterns

### Takeaway
FAO (2013) recommends DIAAS, which uses true ileal digestibility per amino acid and is not truncated at 100. US labeling still uses PDCAAS. Animal proteins score about 100-120 DIAAS. Soy scores about 85-117 depending on the food, pulses about 60-90, and cereals and nuts about 40-60 (wheat and corn lowest). Published values vary widely by species model, cooking and reference pattern, so treat them as bands, not point values. Mixing grains and legumes raises the score of the mixture. Many 2-3-protein blends reach 85-100 in modeling.

### Cited Findings
- **FAO 2013 recommendation (A).** "A new protein quality measure known as digestible indispensable amino acid score (DIAAS) is recommended to replace protein digestibility corrected amino acid score (PDCAAS)." "Values above 100% should not be truncated except where calculating DIAAS for protein or amino acid intakes for mixed diets or sole source foods." The consultation also said digestibility should be true ileal per amino acid, with reactive lysine used for processed foods. — quoted in [Moughan & Lim 2024, Front Nutr, "DIAAS: 10 years on"](https://europepmc.org/article/MED/39021594)
- The FAO authors say DIAAS was designed for single foods; for meals or diets "it is possible to calculate... but it is not necessary". — [Moughan & Lim 2024](https://europepmc.org/article/MED/39021594)
- **Claim cut-offs (FAO 2013 as summarized, A).** Below 75 = no quality claim; 75-99 = "high quality protein"; 100 or more = "excellent quality protein". There are three reference patterns: 0-6 months, 0.5-3 years, and older than 3 years (the rest of the population). — [Herreman et al. 2020](https://europepmc.org/article/MED/33133540)
- **Reference pattern for adults (A, partly verified).** FAO 2013 lists lysine at 57 mg/g protein (0.5-3 y) and 48 mg/g (older child, adolescent, adult), and leucine at 66 and 61 mg/g. — [Han, Moughan et al. 2020, Nutrients](https://europepmc.org/article/MED/33333894). The rest of the >3 y pattern used in the calculations here (His 16, Ile 30, Leu 61, Lys 48, SAA 23, AAA 41, Thr 25, Trp 6.6, Val 40 mg/g protein) comes from the FAO 2013 table as widely reproduced; only Lys and Leu were confirmed in a fetched source.
- **Adult requirement (A).** WHO/FAO/UNU 2007 (TRS 935) sets the adult lysine EAR at 30 mg/kg/day (as cited in [Mariotti & Gardner 2019](https://europepmc.org/article/MED/31690027)) and the adult safe protein level at 0.83 g/kg/day (as cited in [Moughan & Lim 2024](https://europepmc.org/article/MED/39021594)). The report is [WHO TRS 935 (IRIS record)](https://iris.who.int/handle/10665/43411); its PDF was not reachable. The 2007 adult scoring pattern is commonly quoted as Lys 45 / Leu 59 / SAA 22 / Thr 23 / Trp 6 / Val 39 / Ile 30 / His 15 / AAA 38 mg/g. Those figures are not verified here, which is a gap. A BJN critique notes that the higher 2007 adult values "identify some cereal-based diets as being inadequate for lysine" (search snippet; Millward 2012, BJN 108:S3).
- **Staple values, older child/adolescent/adult pattern, DIAAS vs PDCAAS (B; animal-model data).** The table below compiles human data where available, then pig, then rat, from [Burd et al. 2019, Sports Med, Table 1](https://europepmc.org/article/MED/30671904). The rat food values come from [Rutherfurd et al. 2015, J Nutr](https://europepmc.org/article/MED/25644361) and the pig ingredient values from [Mathai et al. 2017, BJN](https://europepmc.org/article/MED/28382889).

| Food | DIAAS | PDCAAS | Model |
|---|---|---|---|
| Whey protein isolate | 1.00 | 0.99 | pig |
| Whey concentrate | 1.07 | 1.00 | pig |
| Milk protein concentrate | 1.20 | 1.00 | pig |
| Whole milk powder / cow milk | 1.16 | 1.00 | pig |
| Whole egg, boiled | 1.13 | 1.00 | pig |
| Beef | 1.12 | 1.00 | pig |
| Pork | 1.14 | 1.00 | pig |
| Chicken breast | 1.08 | 1.00 | pig |
| Tilapia | 1.00 | — | human |
| Soy protein isolate | 0.84 | 0.93 | pig |
| Soy flour | 0.89 | 0.98 | pig |
| Peas | 0.65 | 0.79 | pig |
| Cooked peas | 0.58 | 0.60 | rat |
| Cooked kidney beans | 0.59 | 0.65 | rat |
| Cooked rice | 0.60 | 0.62 | rat |
| Cooked rolled oats | 0.54 | 0.67 | rat |
| Wheat (whole grain) | 0.45 | 0.50 | pig |
| Roasted peanuts | 0.43 | 0.51 | rat |
| Rice protein concentrate | 0.37 | 0.42 | rat |
| Corn-based breakfast cereal | 0.01 | 0.08 | rat (heat damage to lysine) |

- **Other measurements (B/C).**
  - Cooked pulses in pigs (adult pattern): kidney bean 88, mung 86, chickpea 76, pea 68, adzuki 64, broad bean 60. — [Han et al. 2020](https://europepmc.org/article/MED/33333894)
  - Nine cooked cereals in rats: oats 43, brown rice 42, polished rice 37, whole wheat 20. — [Han et al. 2019, BJN](https://europepmc.org/article/MED/30396372). These are lower than other datasets, which illustrates model spread.
  - Minipigs: tofu 97, soy milk 117, with lower SAA digestibility in tofu; seitan (wheat) and a pea emulsion were lower. — [Reynaud et al. 2021, Food Chem](https://europepmc.org/article/MED/32932087)
  - Flours (calculated): white bean 77, quinoa 50, wheat 34. — [Bassett et al. 2025, Plant Foods Hum Nutr](https://europepmc.org/article/MED/40388026)
  - Unprocessed soy products: DIAAS 86 vs PDCAAS 92. — [Moughan & Lim 2024](https://europepmc.org/article/MED/39021594), citing [van den Berg et al. 2022](https://europepmc.org/article/MED/36238463)
  - Potato protein (pig, 0.5-3 y pattern): DIAAS about 100. — [Herreman et al. 2020](https://europepmc.org/article/MED/33133540)
- **Processing damages lysine (B).** Reactive versus total digestible lysine differed by 57-58% in popped-rice and grain-based breakfast cereals, 34% in toasted wheat bread, 14% in cooked black beans and 0.1% in whey isolate. — [Moughan & Lim 2024, Table 2](https://europepmc.org/article/MED/39021594)
- **Mixtures (B for measured; C for modeled).**
  - Measured in pigs: mung bean + millet scored 66 (mung alone 93, millet 22); adzuki + adlay scored 51. — [Han et al. 2021](https://europepmc.org/article/MED/34685808)
  - Modeled optimal blends (0.5-3 y pattern): pea/rice maximum 84 at 41% rice protein; pea/wheat 85 at 60/40; soy/wheat 90 at 90/10; corn/soy 88 at 15/85; corn/potato 100 at 25/75; wheat/potato 100 at 30/70. — [Herreman et al. 2020, Table 3 and Fig 3](https://europepmc.org/article/MED/33133540)
  - Bean-wheat-quinoa muffin flour 25/50/25: DIAAS 72. — [Bassett et al. 2025](https://europepmc.org/article/MED/40388026)
- **Rice + beans, computed here from SR Legacy composition only (no digestibility correction; C).** Protein-weighted AAS against the FAO 2013 adult pattern:

| Mix (dry weight) | Score | Limiting |
|---|---|---|
| White rice alone | 0.75 | Lys |
| Black beans alone | 1.13 | SAA |
| Rice:beans 3:1 | 1.09 | Lys |
| Rice:beans 2:1 | 1.16 | Lys |
| Rice:beans 1:1 | 1.26 | Lys (best) |
| Rice:beans 1:2 | 1.24 | SAA |
| Brown rice:lentils 1:1 | 1.09 | SAA |
| 150 g corn tortillas + 50 g dry pinto | 1.00 | Lys |
| 30 g tahini + 50 g dry chickpeas (hummus-like) | 1.16 | Lys |
| 32 g peanut butter + 56 g enriched pasta | 0.56 | Lys |

  Peanut butter + pasta is a poor "complement": both are lysine-limited. Ileal digestibility of about 80-90% for these foods (pulse TID 73-87%, [Han et al. 2020](https://europepmc.org/article/MED/33333894)) would lower each figure by roughly 10-25%. A 1:1 rice-bean mix would then land around 0.95-1.1 and a 3:1 mix around 0.85-0.95.
- **Caveats on the metric (B).** The reference pattern "is not an empirically derived ideal amino acid balance"; requirement estimates are "dynamic rather than static". — [Moughan & Lim 2024](https://europepmc.org/article/MED/39021594). Cultivar and anti-nutritional factors create "considerable DIAAS variation within the same protein source". — [Herreman et al. 2020](https://europepmc.org/article/MED/33133540). The choice of reference pattern changes claims: lentils qualify for a "good source" claim under PDCAAS and US rules but not under DIAAS and FAO patterns. — [Sá et al. 2023](https://doi.org/10.1002/sfp2.1008), via Moughan & Lim 2024.
- **US regulation (A, not fetched).** FDA requires the %DV for protein on the Nutrition Facts label, when declared, to be corrected by PDCAAS (21 CFR 101.9(c)(7)). — [eCFR 21 CFR 101.9](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101/subpart-A/section-101.9). One secondary source notes that US rules use the 1991 FAO/WHO preschool-child pattern (search snippet, [Moughan & Lim 2024](https://europepmc.org/article/MED/39021594)).

### Inferences
- Kirby should not hard-code single DIAAS points per food. Use quality bands (animal and soy-isolate about 1.0; tofu, tempeh and pulses about 0.6-0.9; grains, nuts and seeds about 0.4-0.6) for **explain only**. For **model**, compute digestible IAA from SR amino acids × a per-food-class digestibility factor (section 3).
- Protein supplied by a grain-legume mix should not be discounted to the worse food's score. A diet-level score (the FAO-sanctioned use, truncated at 100) over the weekly basket is the correct object.
- Best grain-to-bean ratio in a mix (computed): about 1:1 by dry weight. The traditional 2:1 or 3:1 plate is still above 1.0 on composition but is lysine-limited.

### Gaps
- No human ileal DIAAS for a cooked rice + bean meal was found. Published mixture values are pig measurements or calculations.
- No fetched source gave a verified complete WHO 2007 adult pattern or the full FAO 2013 >3 y pattern table beyond Lys and Leu.
- DIAAS for oats, potatoes (whole), quinoa, peanuts, corn tortillas and beef in human or pig models with the >3 y pattern were not found in fetched sources beyond the table above.

## 3. Can Kirby model indispensable amino acids from USDA FDC SR Legacy?

### Takeaway
Yes, for most foods. SR Legacy carries all nine indispensable amino acids plus cystine and tyrosine. Of SR's 7,793 foods, 5,097 have lysine, and 83 of Kirby's 95 foods have the full set. The 12 gaps include whole-wheat bread, white bread, whole-wheat pasta, fortified cereal, potatoes, Greek yogurt, deli ham and whey protein; these need substitute FDC IDs or imputation. Digestibility is not in FDC, so a per-class factor from the DIAAS literature must be applied. A weekly lysine floor (vegan profile) is the highest-value, lowest-complexity addition.

### Cited Findings
- **FDC nutrient IDs for amino acids in SR Legacy (A, data):** Tryptophan 501, Threonine 502, Isoleucine 503, Leucine 504, Lysine 505, Methionine 506, Cystine 507, Phenylalanine 508, Tyrosine 509, Valine 510, Histidine 512 (nutrient_nbr; FDC nutrient_id 1210-1221 range, for example lysine 1214). Values are g per 100 g food. — [USDA FDC SR Legacy 2018-04 CSV](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip), computed here.
- **Coverage (computed here, B).**
  - Across SR Legacy, 5,097 of 7,793 foods have a lysine value.
  - Of Kirby's 95 curated fdcIds, 83 have all 11 amino acids plus protein.
  - Missing (protein only): ham-deli 173863, greek-yogurt-nonfat 170894, whole-wheat-bread 172688, white-bread-enriched 174924, whole-wheat-pasta 169738, fortified-cereal 173884, potatoes 170027, mushrooms-white-uv 169376, mushrooms-crimini-uv 168557, raisins 168165, canola-oil 172336, whey-protein 173180.
  - Kirby's ingest currently keeps only 32 tracked nutrients (`data/raw/fdc-sr-legacy/2018-04/nutrient.csv`), so amino acids would need adding to the filter in `scripts/ingest.ts` or the adapter.
- **Suspect SR values (computed here, C).**
  - soy-milk-fortified 172456 shows SAA of only 6 mg/g protein and lysine 29 mg/g. Soy is normally about 25 and 60. This is likely an imputed or old entry.
  - ground-beef-90 174030 shows tryptophan 5.1 mg/g, below the 6.6 pattern.
  - yogurt-plain-lowfat shows Trp 5.7.
  - cheddar shows lysine 45 mg/g; other dairy shows 80-100.
  - frozen sweet corn shows lysine 91 mg/g; corn grain is about 28.
  - These would wrongly flag foods as "limiting". Kirby should cap animal foods at a score of 1.0 or sanity-check values against food-class medians.
- **Digestibility corrections available (B):**
  - True ileal digestibility (TID) of pulses in pigs ranged from 73.3% (kidney bean, total IAA) to 87.3% (broad bean). — [Han et al. 2020](https://europepmc.org/article/MED/33333894)
  - TID of seitan 97%, tofu 95%, soy milk 92%, pea emulsion 94% (minipig). — [Reynaud et al. 2021](https://europepmc.org/article/MED/32932087)
  - TID of crude protein was 89.4% for millet and 79.5% for an adzuki-adlay mix; lysine TID ranged from 70% (millet) to 90% (adzuki). — [Han et al. 2021](https://europepmc.org/article/MED/34685808)
  - Human data are sparse. "There is very little evidence at present regarding a marked difference in protein digestibility in humans" between plant and animal proteins. — [Mariotti & Gardner 2019](https://europepmc.org/article/MED/31690027)
  - Lysine from cooked white rice was "highly metabolically available" by indicator amino acid oxidation (IAAO) in young men. — [Prolla et al. 2013, J Nutr](https://europepmc.org/article/MED/23325920) (title only)
- **Precedent for an optimizer with IAA constraints (C).** Linear programming adding foods to vegan diets to meet protein and IAA shortfalls resolved 93.2% of daily diets. Legumes supplied the most lysine at the lowest energy cost; nuts and seeds supplied methionine and leucine at higher energy. — [Soh et al. 2025, medRxiv preprint](https://doi.org/10.1101/2025.11.18.25340525)

### Inferences
- **Proposed model (model, B-grade inputs):** add constraints per week, Σ food_g × AA_g/100g × TID_class ≥ requirement_mg/kg × body weight × 7.
  - Use the WHO 2007 adult mg/kg/day EARs (lysine 30 confirmed; others need sourcing).
  - Suggested TID classes from the literature above: animal 0.95; soy foods 0.92-0.95; pulses 0.80-0.85; grains 0.85; nuts and seeds about 0.85.
  - Reduce lysine further (about 0.6-0.8) for heavily heat-processed cereals (fortified ready-to-eat cereal, toasted bread). [Moughan & Lim 2024](https://europepmc.org/article/MED/39021594) shows 17-58% reactive-lysine loss.
- Simpler alternative (**limit**): for vegan and vegetarian profiles only, add (a) a weekly lysine floor and (b) an SAA floor. For omnivores these constraints never bind, given that meat, dairy and egg AAS is 1.16 or more. Running them for everyone costs nothing but adds complexity.
- An alternative to new constraints (**model**): "utilizable protein" = protein × min(1, food-class DIAAS) counted toward the protein target, as in the Dutch model ([Wanders et al. 2025](https://europepmc.org/article/MED/40125476)). This over-penalizes mixtures, because complementarity is lost when scoring per food. A diet-level score is more correct but non-linear (it is a min over amino acids). The per-amino-acid linear constraints above are the LP-friendly form.
- **Data fixes:** map the 12 missing foods to SR entries that have amino acids (for example a generic whole-wheat bread, baked potato flesh, whey protein from a branded label or a FNDDS entry). Otherwise impute from the food class.

### Gaps
- No complete, verified per-amino-acid adult EAR table (mg/kg/day) was fetched apart from lysine 30. It is needed from WHO TRS 935 (Table 23) or the NASEM DRI macronutrient report (2002/2005), whose PDFs were blocked.
- FDC Foundation Foods amino acid coverage for these staples was not checked.

## 4. Should vegan protein targets be raised for digestibility? Special populations

### Takeaway
No major authority (NASEM, WHO/FAO/UNU, AND) sets a separate, higher protein RDA for vegetarians or vegans. Major reviews call a blanket increase "over-precautious" for varied diets. Raising the vegan target to about 1.0 g/kg is an advocacy and some-expert position (C), defensible as a margin for low digestibility and monotonous diets. Stronger cases for higher targets exist for pregnancy (IAAO data: 1.2 g/kg early and 1.52 g/kg late, versus an RDA of 1.1) and are commonly made for older adults and athletes.

### Cited Findings
- **US RDA (A).** The adult RDA is 0.8 g/kg/day, with extra protein in pregnancy and lactation. The DRIs do not set a separate vegetarian value. One secondary source says the IOM board concluded vegetarians may "consume complementary mixtures of plant proteins" to meet the RDA (not verified against the report). — [Univ. Hawaii Human Nutrition OER, citing the IOM](https://pressbooks.oer.hawaii.edu/humannutrition/chapter/proteins-diet-and-personal-choices/)
- **WHO (A).** The adult safe level is 0.83 g/kg/day; the EAR is 0.66 g/kg/day. — via [Mariotti & Gardner 2019](https://europepmc.org/article/MED/31690027)
- **Against raising (B).** Suggestions that vegetarians need "a higher total protein intake than the RDA" are "simply over-precautious" when diets are at least slightly varied. There is "no evidence of protein deficiency among vegetarians in Western countries". — [Mariotti & Gardner 2019](https://europepmc.org/article/MED/31690027)
- **Evidence of some risk (B/C).**
  - In EPIC-Oxford, 16.5% of vegan men and 8.1% of vegan women had intake below the EAR, against 3% and 1% of meat-eaters. In NutriNet-Santé, 27% of vegans were below 10% of energy from protein. — [Mariotti & Gardner 2019](https://europepmc.org/article/MED/31690027)
  - A review argues that plant proteins have "poorer distribution of IAAs and... poorer digestibility" and that "aging populations who choose to follow a vegan diet" face the greatest challenge. — [Soh et al. 2025, Nutr Rev](https://europepmc.org/article/MED/39661760)
  - NZ vegans took in a mean of 0.98 (men) and 0.80 (women) g/kg/day, and the authors argue that total-protein counting overestimates adequacy (search snippet).
- **Advocacy (C).** veganhealth.org recommends at least 1.0 g/kg for vegans, and 1.0-1.6 g/kg for vegan athletes. — [veganhealth.org protein article](https://veganhealth.org/?p=671). The search found no primary Nordic (NNR 2023) or DGE document setting a vegan-specific 1.0 g/kg target. DGE is reported (secondary) to list protein as "potentially critical" in vegan diets and to recommend 1.0 g/kg for people aged 65+. — [DGE revised protein reference values, PubMed 30904906](https://pubmed.ncbi.nlm.nih.gov/30904906/) (abstract not read)
- **Pregnancy (A for the RDA; B for the IAAO estimates).** The current EAR and RDA are 0.88 and 1.1 g/kg/day for all of pregnancy. IAAO studies found requirements of "1.2 and 1.52 g/kg/day during early (~16 wk) and late (~36 wk)" pregnancy, about 14-18% of energy. — [Elango & Ball 2016, Adv Nutr](https://europepmc.org/article/MED/27422521)
- **Low-energy intakes (B).** At 108 kJ/kg/day or less for an average US woman, a target of 1.2 g/kg or more combined with low DIAAS can push protein above 30% of energy. — [Moughan & Lim 2024](https://europepmc.org/article/MED/39021594)

### Inferences
- **Kirby action:** keep 0.8 g/kg as the floor (DRI, A). For vegan profiles, offer an **opt-in** "digestibility margin" target of 0.9-1.0 g/kg (about +10-25%, matching the pulse and grain TID gap of 75-90% against about 95% for animal protein), labelled grade C. Better still, apply the lysine/SAA constraints in section 3, which target the actual risk.
- Pregnancy: Kirby should use 1.1 g/kg (RDA). It could show the 1.2-1.5 g/kg IAAO finding as **explain only** (B).
- Older adults and athletes: the 1.0-1.2 g/kg (older adults, PROT-AGE) and 1.2-2.0 g/kg (athletes; ACSM/ISSN) figures were not fetched in this session, so they are a gap here. Another note set may cover them.
- **Round-out:** with leftover budget in a vegan basket, the best protein-quality spend is legumes, soy (tofu, tempeh, edamame, soy milk) or pea protein, not nuts or seeds (lysine-poor). Pumpkin and chia seeds are the exceptions with the most lysine.

### Gaps
- No primary authority document (NNR 2023, DGE position, AND 2025 full text, NASEM 2005 text) recommending or rejecting a raised vegan target was reachable.
- PROT-AGE, ESPEN and ACSM numbers were not verified this session.

## 5. Traditional processing with real nutritional effects

### Takeaway
Nixtamalization is the strongest traditional-processing case (historical pellagra evidence plus composition data). In the US it is now mostly a calcium and folate story, because enriched corn products and a niacin-replete diet remove the pellagra risk. Parboiling roughly triples thiamin in unenriched white rice (SR data), but that is irrelevant for US enriched rice. Tempeh fermentation improves digestibility and lowers oligosaccharides, but tempeh is not a reliable B12 source. Sourdough and phytate are already covered in food-pairings.md 5.6.

### Cited Findings
- **Nixtamalization and pellagra (B historical/human; A that niacin prevents pellagra).**
  - Maize became the peasant staple around the Mediterranean in 1750-1850, and pellagra flared "amongst the poorest people living on diets containing much corn and very little animal food". — [Carpenter 1983, Experientia Suppl](https://europepmc.org/article/MED/6357846)
  - A controlled human depletion study compared lime-treated and untreated corn diets in producing experimental pellagra. — [Goldsmith et al. 1956, Am J Clin Nutr 4:151](https://doi.org/10.1093/ajcn/4.2.151) (abstract not available)
  - Pellagra persisted into the mid-20th century in maize-dependent South Africa. — [Brenton & Paine 2007](https://doi.org/10.1080/03670240701486545)
  - The niacin-bioavailability and calcium numbers (Ca +808%, aflatoxin -81%, lysine and tryptophan +50% in maize-bean-squash tortillas) are already in food-pairings.md 3.6.
- **SR composition, per 100 g (computed here, B).**
  - Masa corn flour, unenriched: calcium 138 mg, versus 6 mg in whole-grain cornmeal and 7 mg in corn grain.
  - Masa niacin, unenriched: 1.6 mg, versus 3.6 mg in whole-grain cornmeal.
  - Kirby's corn-tortillas (175036): Ca 81 mg (175 mg in the no-salt version 173241).
  - FDC reports total niacin, not bioavailable niacin. The niacin rise from nixtamalization is a bioavailability effect that FDC does not capture.
  - Processing also loses vitamins: tortilla making lost 28.9% of niacin, 46.3% of folic acid, 36.3% of thiamin and 80% of riboflavin, while calcium went from 7.7 mg (corn) to 114 mg/100 g (tortilla). — [Figueroa Cárdenas et al. 2001, Arch Latinoam Nutr](https://europepmc.org/article/MED/11791483)
- **Folic acid in corn masa (A).**
  - FDA amended its regulations on 15 April 2016 to allow *voluntary* folic acid in corn masa flour at up to 0.7 mg per pound, matching enriched cereal grains, to reduce neural tube defects especially among women of Latin American descent. — [FDA consumer update](https://www.fda.gov/forconsumers/consumerupdates/ucm504412.htm); [Federal Register 2016-08792](https://regulations.justia.com/regulations/fedreg/2016/04/15/2016-08792.html)
  - A 2023 study found NTD rates were not significantly reduced in predominantly Hispanic zip codes after the approval, and the authors suggested making it mandatory. — [PMC10132414](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10132414/) (search snippet)
  - Kirby's corn-tortillas SR entry shows 0 folic acid (computed here). Fortified brands vary.
- **Parboiled rice (B).**
  - SR per 100 g dry: unenriched parboiled long-grain white rice has thiamin 0.224 mg, versus 0.070 mg for regular unenriched (3.2x); cooked, 0.074 versus 0.020 mg. Niacin is 5.0 versus 1.6 mg and calcium 71 versus 28 mg. Enriched regular (Kirby's white-rice-enriched) has 0.576 mg thiamin, about equal to enriched parboiled at 0.603. — computed here from [SR Legacy](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip)
  - The mechanism is inward migration of thiamin into the endosperm during parboiling: "milled parboiled rice still ends up with more thiamin than milled raw rice at the same milling degree". — [Padua & Juliano 1974 (AGRIS)](https://agris.fao.org/search/en/records/6798e689d6a63682f0462710); [Punjab 1990 study (AGRIS)](https://agris.fao.org/search/en/records/65de74b363b8185d9ca8a863) (search summary)
  - Parboiling whole grain instead of rough rice cut inorganic arsenic by 25% and raised calcium by 213% (Bangladesh mills). — [Rahman et al. 2019, Environ Sci Technol](https://europepmc.org/article/MED/30993982). Arsenic cooking methods are covered in food-pairings.md 5.8.
- **Fermentation: tempeh and soy (B/C).**
  - Tempeh-specific protein figures: in SR, tempeh lysine is 45 mg/g protein and SAA 18 mg/g (AAS 0.79, SAA-limited), and tofu's AAS is 0.67 (computed here). In minipigs, soy-milk DIAAS was 117 and tofu 97 (SAA digestibility). — [Reynaud et al. 2021](https://europepmc.org/article/MED/32932087)
  - Tempeh stachyose reduction is already in food-pairings.md 5.6.
  - **B12 myth (B).** SR lists tempeh B12 at 0.08 µg/100 g raw and 0.14 µg cooked, about 3-6% of the 2.4 µg RDA per 100 g (computed here). Microbiology papers report B12-producing bacteria in some Indonesian tempeh (Enterobacteriaceae, Sphingomonads), so the content depends on contamination or strain. — [Wijaya et al. 2026, BMC Microbiol](https://europepmc.org/article/MED/41572158)
- **Processing that lowers protein quality (B).** Extrusion and toasting of cereals destroy reactive lysine: corn-based breakfast cereal DIAAS 0.01 against PDCAAS 0.08 [Burd 2019](https://europepmc.org/article/MED/30671904); reactive lysine 57-58% lower in puffed and grain cereals [Moughan & Lim 2024](https://europepmc.org/article/MED/39021594). Cooking eggs raises digestibility (food-pairings.md 4.9).

### Inferences
- **Nixtamalization.** Model calcium from the SR entry, which already captures it. Treat niacin as **explain only** in the US. If Kirby ever models "available niacin", whole-grain cornmeal niacin should be discounted (food-pairings.md says about one-third available) while masa or tortilla niacin counts fully. That is grade B and low priority.
- **Folic acid masa (round-out / explain).** For users who may become pregnant and rely on corn tortillas instead of enriched wheat, suggest "masa or tortillas labelled with folic acid". Kirby cannot model this without brand data.
- **Parboiled rice (explain only).** In the US, enriched white rice already exceeds unenriched parboiled rice in thiamin. Parboiled rice matters only if a user buys unenriched or imported rice.
- **Tempeh (explain only, myth flag).** "Tempeh/miso/nori supply B12" should be flagged as a myth. Kirby must keep B12 from fortified foods or supplements for vegans.
- **Heat-processed cereals (model).** Apply a lysine-availability discount if amino acids are modeled; otherwise **explain only**. Fortified ready-to-eat cereal protein is low quality.

### Gaps
- No human trial quantifying niacin absorption from nixtamalized versus untreated corn was fetched; the Goldsmith 1956 abstract was not available.
- No fetched source gave a percentage for B-vitamin retention in parboiled rice beyond the SR comparison.
- No measured human DIAAS for tempeh versus unfermented soybeans was found.

## 6. Other traditional pairings with evidence, and popular myths

### Takeaway
The protein-relevant traditional combinations with real support are grain + legume (rice and beans, tortillas and beans, hummus and pita, dal and rice), legume-heavy plates (about a 2:1 legume:grain profile in better vegan meals), and a little dairy or egg with grains (milk on oats, cheese on pasta), which supplies lysine. Myths: nut butter with bread or pasta "completes" protein (both lysine-limited); same-meal combining is required; quinoa is "the only complete plant protein" (soy is better; quinoa is about equal to oats); plant protein is "incomplete" (all plant foods contain all IAAs, in different ratios).

### Cited Findings
- **Grain + legume ratios.** Higher-DIAAS vegan meals had "a ~2:1 legume: grain profile". — [Soh et al. 2026](https://europepmc.org/article/MED/41769645). The best composition ratio, computed here, is about 1:1 dry rice:beans (section 2).
- **Brazilian rice and beans (B, observational).** Higher combined intake was associated with 44.49% fewer nutritional inadequacies, a 17.64% lower carbon footprint and a 38.03% lower diet cost (46,164 people, 2017-2018 survey). — [da Cruz et al. 2026, Public Health Nutr](https://europepmc.org/article/MED/42059186)
- **Dairy or egg with grain.** Milk-protein DIAAR for lysine is high: whey isolate DIAAR is 2.51 for lysine. "The whey protein isolate may be used to complement amino acid supplies from other proteins". — [Moughan & Lim 2024, Table 3](https://europepmc.org/article/MED/39021594). Milk and cottage cheese lysine is 81-84 mg/g protein (computed here, SR), versus 36-40 mg/g in rice.
- **Potato as a complementer (C/B).** Potato protein DIAAS is about 100, and corn/potato 25/75 and wheat/potato 30/70 reach 100 in modeling. — [Herreman et al. 2020](https://europepmc.org/article/MED/33133540). Whole potatoes contain only about 2% protein, and Kirby's potatoes entry (170027) lacks amino acid data.
- **"Complete/incomplete" terminology.** These terms are "misleading". — [Mariotti & Gardner 2019](https://europepmc.org/article/MED/31690027); [Young & Pellett 1994](https://europepmc.org/article/MED/8172124) (myths-and-realities list)
- **Quinoa.** On composition it is limited by leucine at AAS 0.98, much like oats at 1.01 (lysine) (computed here, SR). Measured quinoa flour DIAAS is 50. — [Bassett et al. 2025](https://europepmc.org/article/MED/40388026). Soy DIAAS is 84-117 depending on form. — [Burd et al. 2019](https://europepmc.org/article/MED/30671904); [Reynaud et al. 2021](https://europepmc.org/article/MED/32932087)
- **Nut butter on bread or pasta.** Peanut butter AAS is 0.64 (lysine), enriched pasta 0.48 and the mixture 0.56 (computed here). Roasted peanuts have DIAAS 0.43 and wheat 0.45. — [Burd et al. 2019](https://europepmc.org/article/MED/30671904). Whole-wheat bread lacks amino acids in Kirby's SR entry, but wheat is lysine-limited per [Herreman 2020](https://europepmc.org/article/MED/33133540).
- **Leucine and the muscle "anabolic" argument (B).** Most plant protein sources are "similarly rich in leucine" to animal protein: an average of 8 g/100 g protein (range 6-14) across 18 plant proteins, against 9.5 g (range 8-12) across six animal proteins. — [Mariotti & Gardner 2019](https://europepmc.org/article/MED/31690027). The "leucine trigger" matters most for isolated proteins and is "less applicable towards... whole food sources of protein" in healthy adults. — [Burd et al. 2019](https://europepmc.org/article/MED/30671904)

### Inferences
- Catalogue entries and Kirby actions:
  - "Rice and beans / tortillas and beans / hummus and pita / dal and rice": a genuine complement (B on composition) → **explain only** plus a badge.
  - "Must eat in the same meal": myth for adults with enough total protein (B) → **explain only**.
  - "Peanut butter sandwich completes protein": myth (both lysine-limited; computed C, consistent with B DIAAS data) → **explain only**.
  - "Quinoa is the complete plant protein": overstated (B) → **explain only**.
  - "Vegans need 1.0 g/kg": not an authority position (C) → opt-in **model** (target) or a lysine **limit**.
  - "Cereal + milk": genuine lysine complement (B) → **explain only**.
  - "Tempeh has B12": myth (B) → **explain only**, with a B12 warning.
  - "Corn tortillas (nixtamalized) better than cornmeal": B for calcium (already modeled via FDC) → **explain only** for niacin.
  - "Fortified masa for pregnancy": A for the regulation → **round-out / explain**.
  - "Parboiled rice more nutritious": true only against unenriched rice (B) → **explain only**.
- **Round-out rule for vegan baskets with spare budget:** add legumes or soy before nuts. Among nuts and seeds, prefer pumpkin seeds and chia (lysine AAS 0.85 and 1.22) over almonds and walnuts (0.56-0.58).

### Gaps
- No controlled human study of "cereal + milk" or "potato + legume" complementation outcomes in adults was found.
- The quality of Kirby's whole-wheat bread, potato and whey amino acid data is unknown (missing in SR for those fdcIds).
