# Cheap whole foods drive most diet-health gains

Diet does real, measurable work on a short list of health outcomes, and the foods doing that work are mostly cheap. The strongest evidence (grade A) is for blood pressure: a DASH-type pattern lowered systolic pressure by 5.5 mmHg overall and 11.4 mmHg in people with hypertension, and cutting sodium adds to that [30, 31]. Grade-A evidence also covers LDL cholesterol (swapping saturated fat for unsaturated oils, plus soluble fiber, soy and nuts) [36, 37, 43, 44, 45], type 2 diabetes prevention (a lifestyle program with about 7% weight loss cut incidence by 58%, and high fiber intake is tied to 15-30% lower risk) [52, 46], colorectal cancer risk (processed meat is a Group 1 carcinogen, and fiber and whole grains are protective) [5, 73], and correcting deficiencies such as iron-related fatigue and low B12 [149, 150, 1]. Moderate evidence (grade B) covers depressive symptoms (a small pooled effect, g of about 0.16) [180], inflammatory markers [56], liver fat through weight loss [113], and protein needs in older adults and people who lift weights [90, 93]. Claims about sleep foods, stress, skin, the microbiome and specific "brain diets" rest on weak or null evidence (grade C). The same affordable foods keep coming up in every section: dry beans and lentils, oats and other whole grains, frozen vegetables, canned fish, peanuts, milk and yogurt, soy foods and eggs. That is good news for Kirby, because nutrients per dollar and the evidence point the same way. Two warnings matter as much as the benefits. First, most supplements do nothing in people who already get enough, and some cause harm. Second, a cost optimizer left unchecked will drift toward liver, seaweed, Brazil nuts and salt substitutes, and each of these needs a hard cap or a user flag.

**Companion research:** [Food pairings and preparation](food-pairings.md) covers how to get more out of these foods. It explains which foods to pair or keep apart, how to cook and store them, which forms are cheapest, food-safety rules, and myths. Its data is in `data/food-pairings.json`, and its tips reference this report's nutrient, food-category and dimension IDs.

## Methodology: only claims checked against fetched sources made the cut

**Grading scale.** Every claim carries one of three grades. **A** means a consensus of authoritative bodies (WHO, EFSA, FDA authorized or qualified health claims, NIH bodies such as ODS, NEI, NIDDK and NCCIH, the Dietary Guidelines for Americans 2020-2025, AHA statements, USPSTF) or strong meta-analyses and Cochrane reviews. **B** means consistent randomized controlled trials (RCTs) or large prospective cohorts. **C** means emerging, mechanistic or early human evidence, including small, heterogeneous or high-risk-of-bias studies. Mixed grades such as [A/B] keep the grade the underlying notes gave. Note that FDA *qualified* claims are, by definition, based on limited evidence, so they are graded B/C even though FDA issues them.

**Target population.** The target is generally healthy US adults. Flags cover pregnancy, lactation, older adults, vegans and vegetarians, and athletes, plus medical conditions (chronic kidney disease, kidney stones, hemochromatosis, smoking) and common medications where the sources support a flag.

**How claims were verified.** The research team checked each claim against a source it actually fetched during the session:

- Europe PMC REST API abstracts, with full text where noted
- FDA web pages and eCFR regulation text from the versioner API (21 CFR 101.74, 101.81, 101.82, 101.83)
- the full Dietary Guidelines for Americans (DGA) 2020-2025 PDF, parsed locally
- WHO and WHO Europe pages
- NEI, NIDDK and NCCIH consumer and agency pages
- the EFSA Overview on Tolerable Upper Intake Levels (Version 11, August 2025)
- World Cancer Research Fund (WCRF) web pages

This report includes only claims the notes mark as verified. Anything the notes mark UNVERIFIED appears only in the "Unverified claims" section, with one exception: an item may appear in the body when a different notes file verified it against a fetched source, and the citation then points to that source. For example, one file marks the B12 RDA as unverified, while another file read it directly from the DGA tables. No facts were added from memory.

**Hosts that could not be reached.** These hosts failed during the session:

- PubMed web pages
- NCBI eutils and PMC (pmc.ncbi.nlm.nih.gov), and the NCBI Bookshelf (reCAPTCHA)
- ods.od.nih.gov (403)
- aicr.org
- the National Academies sites (nationalacademies.org, nap.nationalacademies.org, books.nap.edu)
- thelancet.com (403)
- iarc.who.int
- the EFSA journal (efsa.onlinelibrary.wiley.com) and eur-lex.europa.eu (the EU health-claim register)
- law.cornell.edu

Also unreachable or broken: lpi.oregonstate.edu, cdc.gov Listeria pages (403), jandonline.org, journals.lww.com, bjsm.bmj.com, acog.org, jissn.biomedcentral.com, ucl.ac.uk, bonehealthandosteoporosis.org and ecancer.org. The eCFR HTML pages returned only redirects or a captcha (so 21 CFR 101.72 could not be read), and the FDA "Summary of Qualified Health Claims" page returned 404.

The main consequence is that **US (National Academies) Tolerable Upper Intake Levels could not be confirmed from the primary source.** A few were confirmed through secondary authoritative sources: calcium and vitamin D through the IOM committee's published summary [81], and iron and folic acid through the DGA [1]. The rest are marked unverified. The DGA 2020-2025 edition was used throughout. Whether a 2025-2030 edition had superseded it by November 2026 was not checked.

**Companion data file.** A companion machine-readable file lives at `data/health-dimensions.json`. It encodes the same dimensions, claims, grades, nutrients, food categories, cautions, sources and unverified items, so that Kirby's optimizer can consume them directly. Source IDs in that file use the form `S<n>` and match the numbered source list at the end of this report (so citation [12] is `S12`).

### JSON schema

`data/health-dimensions.json` (schema_version 1.0) has these top-level keys: `schema_version`, `generated`, `population`, `grading`, `dimensions[]` (17), `nutrients[]` (41), `food_categories[]` (50), `cautions[]` (58), `sources[]` (206), `unverified[]` (111) and `app_integration`. The excerpt below is generated from the real file, with one entry per array.

Conventions:

- **IDs.** Dimension, nutrient, food-category and caution IDs are lowercase snake_case. Claim IDs are `<dimension prefix>-<nn>` (for example `cv-01`) and are unique across the file. Source IDs are `S<n>` and match the numbered source list at the end of this report, so citation [12] is `S12`. Every `source_id`, `nutrient_id` and `category_id` resolves to an entry in its top-level array.
- **Grades.** `grade` is always a single letter: `A`, `B` or `C`. Where the report gives a mixed grade such as [A/B], the file stores the lower letter and records the mixed grade in `note`.
- **Enums.** `dimensions[].group` is one of `physical`, `mental`, `aging`, `performance` or `disease-risk`. `cautions[].type` is one of `drug-interaction`, `contaminant`, `upper-limit`, `condition` or `overhyped`; the "Overhyped" section below appears as `overhyped` cautions. `sources[].type` is one of `guideline`, `meta-analysis`, `RCT`, `cohort`, `review` or `agency`. Some sources fit none of these exactly: lab studies and analytical surveys map to `review`, case-control and cross-sectional studies to `cohort`, regulations to `agency`, and protocols to `RCT`. The source list shows the precise label in parentheses, and the file keeps it in `type_detail`.
- **Intakes.** `effective_intake` is `{amount, unit, per, bound}` or null. `per` is usually `day`, but it can be `week`, `meal`, `occasion`, `1000_kcal`, `kg_body_weight_per_day` or `kg_body_weight` (a per-dose amount scaled to body weight). `bound` is `min`, `max`, `range` or `target`; a range also has `amount_max`. Food-category references can carry their own `effective_intake`, for example whole grains at 90 g/day.
- **Nutrient reference values.** `rda_ai` holds a `basis` (RDA, AI, CDRR, AMDR or DGA goal) and keys by sex and age band: `women_19_30`, `men_31_50`, `women_51_plus`, `men_71_plus`, `pregnancy`, `lactation` and so on. `ul` is the US Tolerable Upper Intake Level where one exists, otherwise the EFSA value, with `ul_basis` saying which. `ul_scope` says what it covers (total intake, supplements only or preformed only), and `ul_verified` says whether it was confirmed against a fetched source. The EFSA value is stored separately in `efsa_ul` and `efsa_ul_verified`. US ULs were checked against the National Academies DRI tables on 2026-11-28 [205]. **Treat any remaining `ul_verified: false` value as provisional.** Nutrients with no US UL (for example potassium, vitamin K and B12) carry `ul: null` with `ul_basis: "US (none set)"`. `direction` is `floor` for nutrients to meet and `ceiling` for nutrients to limit.
- **Cautions.** Each caution carries `affects {nutrients, foods, food_categories, populations}`, plus an `action` field that says what the optimizer should do (cap, flag or block).
- **Unverified items.** `unverified[]` rows are `{statement, reason, related_dimension, related_dimension_ids, status, source_ids}`. `status` copies the Status column of the "Unverified claims" section, including whether the item was verified elsewhere.
- **App integration.** Each nutrient has `app_field`, the Kirby app's per-100 g nutrient column (for example `calcium_mg` or `vit_b12_ug`), or null if the app doesn't track it yet. Each food category has `app_template_groups`, the matching USDA Food Pattern template groups (for example `legumes` or `veg_dark_green`), or an empty list when it needs a food tag instead. The top-level `app_integration.untracked_nutrients` lists the nutrients the app can't act on yet: iodine, ALA, linoleic acid, lutein/zeaxanthin, beta-carotene, caffeine, alcohol, water and others.
- **Extra fields.** Several objects carry optional fields such as `note`, `source_ids` and `contested`.

```json
{
  "schema_version": "1.0",
  "generated": "2026-11-27",
  "population": "generally healthy US adults",
  "grading": {
    "A": "...",
    "B": "...",
    "C": "..."
  },
  "dimensions": [
    {
      "id": "cardiovascular",
      "name": "Cardiovascular",
      "group": "disease-risk",
      "summary": "...",
      "claims": [
        {
          "id": "cv-01",
          "statement": "In the DASH feeding trial (459 adults, 8 weeks, sodium and weight held constant), a diet rich in fruit, vegetables and low-fat dairy and lower in saturated and total fat lowered systolic/diastolic BP by 5.5/3.0 mmHg, and by 11.4/5.5 mmHg in people with hypertension.",
          "grade": "A",
          "source_ids": [
            "S30"
          ],
          "contested": false,
          "note": null
        }
      ],
      "nutrients": [
        {
          "nutrient_id": "sodium",
          "role": "Ceiling; lowers BP and CVD risk",
          "effective_intake": {
            "amount": 2300,
            "unit": "mg",
            "per": "day",
            "bound": "max"
          },
          "grade": "A",
          "source_ids": [
            "S1",
            "S3"
          ],
          "note": "WHO: below 2,000 mg/day [3]."
        }
      ],
      "food_categories": [
        {
          "category_id": "potassium_rich_foods",
          "grade": "A",
          "source_ids": [
            "S1",
            "S30"
          ],
          "note": null
        }
      ],
      "population_flags": [
        {
          "population": "pregnancy",
          "note": "Eat 8-12 oz/week of lower-mercury seafood.",
          "source_ids": [
            "S1",
            "S12"
          ]
        }
      ]
    }
  ],
  "nutrients": [
    {
      "id": "calcium",
      "name": "Calcium",
      "unit": "mg",
      "direction": "floor",
      "rda_ai": {
        "basis": "RDA",
        "women_19_30": 1000,
        "women_31_50": 1000,
        "women_51_plus": 1200,
        "men_19_30": 1000,
        "men_31_50": 1000,
        "men_51_plus": 1000,
        "pregnancy": 1000,
        "lactation": 1000,
        "men_51_70": 1000,
        "men_71_plus": 1200,
        "women_71_plus": 1200
      },
      "ul": 2500,
      "ul_basis": "US",
      "ul_scope": "total intake",
      "ul_verified": true,
      "efsa_ul": 2500,
      "efsa_ul_scope": null,
      "efsa_ul_verified": true,
      "source_ids": [
        "S1",
        "S2",
        "S81"
      ],
      "note": "US UL 2,500 mg ages 19-50 and 2,000 mg ages 51+ (verified via IOM summary [81]). Pregnancy/lactation 1,000 mg at ages 19-50 (1,300 mg at ages 14-18). Do not reward intake above the RDA [84].",
      "ul_51_plus": 2000
    }
  ],
  "food_categories": [
    {
      "id": "legumes",
      "name": "Dry and canned legumes",
      "nutrient_ids": [
        "fiber",
        "protein",
        "potassium",
        "folate",
        "iron",
        "zinc",
        "magnesium"
      ],
      "example_foods": [
        "Beans, black, dry",
        "Beans, black, canned",
        "Beans, pinto, dry",
        "Beans, pinto, canned",
        "Beans, kidney, canned",
        "Lentils, dry",
        "Lentils, cooked",
        "Chickpeas (garbanzo), canned",
        "Split peas, dry",
        "Split peas, cooked",
        "Black-eyed peas"
      ]
    }
  ],
  "cautions": [
    {
      "id": "grapefruit_cyp3a4",
      "type": "drug-interaction",
      "statement": "Grapefruit juice blocks intestinal CYP3A4, raising blood levels of simvastatin, atorvastatin, nifedipine, cyclosporine, buspirone, budesonide and amiodarone, and reduces the effect of fexofenadine. Seville oranges, pomelos and tangelos may act similarly, and juice blends can contain grapefruit.",
      "affects": {
        "nutrients": [],
        "foods": [
          "grapefruit",
          "grapefruit juice",
          "Seville oranges",
          "pomelos",
          "tangelos",
          "juice blends containing grapefruit"
        ],
        "populations": [
          "simvastatin users",
          "atorvastatin users",
          "nifedipine users",
          "cyclosporine users",
          "buspirone users",
          "budesonide users",
          "amiodarone users",
          "fexofenadine users"
        ],
        "food_categories": []
      },
      "grade": "A",
      "source_ids": [
        "S13"
      ],
      "contested": false,
      "action": "Flag grapefruit, Seville orange, pomelo and tangelo for users on these drugs, and advise asking a pharmacist.",
      "note": null
    }
  ],
  "sources": [
    {
      "id": "S1",
      "title": "Dietary Guidelines for Americans, 2020-2025 (incl. Appendix 1 nutrient goals, Ch. 5 pregnancy/lactation, Ch. 6 older adults)",
      "org_authors": "USDA/HHS",
      "year": 2020,
      "url": "https://www.dietaryguidelines.gov/sites/default/files/2021-03/Dietary_Guidelines_for_Americans-2020-2025.pdf",
      "type": "guideline",
      "alt_urls": [
        "https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf"
      ]
    }
  ],
  "unverified": [
    {
      "statement": "FDA qualified nut claim wording \"1.5 oz of nuts per day\"",
      "reason": "Individual FDA letter not fetched",
      "related_dimension": "cardiovascular",
      "related_dimension_ids": [
        "cardiovascular"
      ],
      "status": "Unverified",
      "source_ids": []
    }
  ]
}
```

---

## Chronic inflammation: the heart-healthy pattern trims CRP about 1 mg/L, and "anti-inflammatory superfoods" add nothing proven

**What the research suggests.** Diet modestly lowers markers of inflammation, but the evidence supports eating a whole pattern, not "fighting inflammation" with special foods. In a meta-analysis of 17 RCTs lasting at least 12 weeks (n=2,300), a Mediterranean diet lowered hs-CRP by 0.98 mg/L and IL-6 by 0.42 pg/mL compared with control diets. It also lowered ICAM-1, raised adiponectin and improved flow-mediated dilation. However, heterogeneity was very high (I² 81-91%), so individual results vary widely [B] [56]. Marine omega-3 lowered CRP at doses up to 1,200 mg/day EPA+DHA in people with cardiovascular disease, metabolic syndrome or hypertension, but not in people with overweight or obesity. Those studies were in patients, not healthy adults, and appeared in a lower-tier journal [B/C] [57].

Across 30 cohorts (669,205 people), the most pro-inflammatory diets by Dietary Inflammatory Index (DII) score were associated with 23% higher CVD incidence and 29% higher CVD mortality [B, observational] [58]. That association is real, but the DII is built from the same healthy and unhealthy foods that Kirby already scores, and the authors' call for "anti-inflammatory dietary strategies" goes beyond what observational data can show. Coconut oil, often sold as anti-inflammatory, had no effect on CRP compared with non-tropical vegetable oils in five trials [A, null] [38]. A proposed gut-microbiome route, in which fiber and unsaturated fat reduce endotoxin-driven inflammation, comes from a review that itself says "human studies are lacking" [C] [59]. A small 17-week trial found that a high-fermented-food diet lowered inflammatory markers [C] [60]. In athletes, tart cherry juice lowered CRP for up to 48 hours after exercise, but the certainty was very low to moderate [C] [165]. Finally, VITAL gave 1 g/day of omega-3 to healthy adults and found no reduction in major CVD events [B] [48]. That limits any claim that taking omega-3 supplements "for inflammation" protects the heart in healthy people.

**Key nutrients and effective amounts.** The drivers are those of the cardiometabolic pattern:

| Nutrient | Effective amount | Grade |
|---|---|---|
| Dietary fiber | 25-29 g/day or more | A [46] |
| Saturated fat | Below 10% of calories, replaced with unsaturated oils | A [1, 37] |
| EPA+DHA | From fish, in line with the at least 8 oz/week seafood pattern [12]. The up-to-1,200 mg/day CRP signal applies to patient groups only | B/C [57] |

**Food categories (FDC-mappable).**

| Category | Example affordable US foods | Grade |
|---|---|---|
| Fatty fish | sardines, canned in oil; salmon, pink, canned; mackerel, canned | B |
| Unsaturated oils | oil, canola; oil, soybean ("vegetable oil"); olive oil | A (as saturated-fat replacement) |
| Legumes and whole grains | beans, black, dry; lentils, dry; oats, rolled, dry | A (fiber) |
| Nuts | walnuts; peanuts, dry roasted | B |
| Vegetables and fruit | spinach, frozen; cabbage, raw; carrots, raw; onions, raw; tomatoes, canned, no salt added; berries, frozen | B (pattern) |
| Fermented foods | yogurt, plain, low fat; kefir, lowfat, plain | C |

**Life-stage flags.** For pregnancy, fish choices must follow FDA/EPA low-mercury advice [12]. For athletes, tart cherry is a low-certainty, higher-cost option, not a recommendation [165]. People with existing cardiometabolic disease are where the omega-3 and CRP signal applies [57].

**Contested points.** It is unresolved how much of the CRP drop comes from weight loss rather than diet composition. No RCT shows that lowering CRP through diet reduces disease events. The DII is observational and partly duplicates other scores. The usual hs-CRP risk bands (below 1, 1-3, above 3 mg/L) were not verified. Turmeric, ginger, "superfood" berries and alkaline diets were not evaluated against any fetched source, so Kirby should not give them an anti-inflammatory premium.

## Gut health and microbiome: fiber is the one lever with hard outcomes; probiotics win only in narrow uses

**What the research suggests.** Fiber is the best-evidenced gut lever. A meta-analysis of 5 prospective cohorts (865,829 people, 19,282 cases) found 26% lower diverticular disease risk per 10 g/day of fiber (RR 0.74, I²=0%), with no sign of a plateau. Compared with an intake of 7.5 g/day, risk was 23% lower at 20 g, 41% lower at 30 g and 58% lower at 40 g. Cereal fiber (RR 0.74) and fruit fiber (RR 0.56) were protective; vegetable fiber was not significant [B] [67]. A WHO-commissioned Lancet analysis (185 cohorts, 58 trials, about 135 million person-years) tied the highest fiber intakes to 15-30% lower all-cause mortality, CVD, type 2 diabetes and colorectal cancer, with the greatest benefit at 25-29 g/day and possibly more above that [A] [46]. WCRF sets a target of 30 g/day [A] [29]. The DGA goal is 14 g per 1,000 kcal [A] [1].

For constipation, a small 28-day RCT (n=54) of a blend of fibers (resistant dextrin, citrus pectin, citrus insoluble fiber and oat fiber) improved bowel movements and bloating without adverse events [C] [76]. A meta-analysis of 23 RCTs found resistant starch effects "inconclusive". So claims that cooked-and-cooled potatoes or rice, or green bananas, benefit the microbiome remain grade C [C] [77].

Microbiome evidence beyond fiber is thin. In Wastyk 2021, a 17-week trial with 18 healthy adults per arm, a high-fermented-food diet steadily raised microbiota diversity and lowered inflammatory markers. The high-fiber diet left diversity unchanged, and the primary outcome (a cytokine response score) did not change. The authors say only that fermented foods "may be valuable" [C] [60]. The ISAPP consensus statements are definitional [A, definitional]:

- **Fermented foods** are "foods made through desired microbial growth and enzymatic conversions" [61].
- **Probiotics** are "live microorganisms which when administered in adequate amounts confer a health benefit on the host" [62].
- **Prebiotics** are substrates "selectively utilized by host microorganisms conferring a health benefit," with that benefit documented [63].
- **Postbiotics** are inanimate microbial preparations that confer a health benefit [64].

These definitions mean a fermented food is not automatically a probiotic.

Probiotic supplements have Cochrane-level support only in narrow settings:

- In people on systemic antibiotics who are not immunocompromised, they halved C. difficile-associated diarrhea (1.6% vs 3.2%, RR 0.50, number needed to treat 65). The evidence was low certainty, and 28 of the trials had industry ties [A] [65].
- In children, they cut antibiotic-associated diarrhea from 19% to 8% (RR 0.45, number needed to treat 9, moderate certainty) [A] [66].

Soaking, germination, fermentation and cooking reduce phytate's mineral-binding effect [C] [134].

**Key nutrients and effective amounts.**

| Nutrient | Effective amount | Grade |
|---|---|---|
| Total fiber | 14 g/1,000 kcal: 22-28 g for women, 28-34 g for men, by age [1]. 25-29 g/day or more for disease risk [46]; WCRF target 30 g [29] | A |
| Cereal fiber | The most consistent type | B [67] |

**Food categories (FDC-mappable).**

| Category | Example affordable US foods | Grade |
|---|---|---|
| Whole grains and bran | oats, rolled; cereals, ready-to-eat, bran flakes; wheat bran, crude; bread, whole-wheat; popcorn, air-popped; rice, brown, cooked; barley, pearled | A/B |
| Legumes | beans, pinto, canned; beans, black, canned; lentils, cooked; chickpeas, canned; split peas, cooked | A |
| Fruit | bananas, raw; apples, raw, with skin; pears, raw; prunes, dried | B |
| Vegetables | cabbage, raw; carrots, raw; broccoli, frozen; peas, green, frozen | B |
| Fermented foods | yogurt, plain, low-fat; yogurt, Greek, plain, nonfat; kefir, lowfat, plain; kimchi; miso; tempeh; cottage cheese; cheese, cheddar; sauerkraut, canned (canned and pasteurized versions typically lack live cultures and are high in sodium) | C |
| Resistant-starch sources | potatoes, boiled, cooled; bananas, green; rice, white, cooked and cooled | C |
| Inulin/FOS-rich foods | onions, raw; garlic, raw; leeks; asparagus; Jerusalem artichokes | C |

**Life-stage flags.** Immunocompromised people were outside the population that benefited in the C. difficile review [65]. Probiotic safety in pregnancy was not verified. Older adults are at risk of low-intake dehydration [92], which matters when fiber intake rises.

**Contested points.** Microbiome diversity is a surrogate marker, not a clinical outcome. "Heals the gut", "balances the microbiome" and similar claims for healthy adults are grade C at best. The EU-authorized bowel-function claims (wheat bran, oat and barley fiber, chicory inulin) and the live-yogurt lactose claim could not be read. Advice to raise fiber gradually and with fluids is standard but was not verified.

## Cardiovascular: blood pressure and LDL respond to cheap, grade-A levers

**What the research suggests: blood pressure.** In the DASH feeding trial (459 adults, 8 weeks, sodium and weight held constant), a diet rich in fruit, vegetables and low-fat dairy and lower in saturated and total fat lowered systolic/diastolic BP by 5.5/3.0 mmHg. In people with hypertension the drop was 11.4/5.5 mmHg [A] [30]. DASH-Sodium showed that sodium reduction adds to this. DASH plus low sodium, compared with a control diet plus high sodium, gave systolic BP 7.1 mmHg lower in people without hypertension and 11.5 mmHg lower in people with hypertension, consistently across sexes and races [A] [31]. OmniHeart found that partly replacing carbohydrate with protein (about half plant protein) or with mainly monounsaturated fat lowered BP a little further, by 1.3-1.4 mmHg [B] [32].

Sodium limits:

- DGA: less than 2,300 mg/day for adults [A] [1].
- WHO: less than 2,000 mg/day (5 g salt). WHO also suggests replacing table salt with potassium-containing salt substitutes [A] [3].
- In SSaSS (20,995 high-risk rural Chinese adults, mean age 65), a potassium salt substitute lowered stroke (rate ratio 0.86), major CVD events (0.87) and death (0.88), without more serious hyperkalemia [A/B] [40].

Pooled cohorts using repeated 24-hour urine samples found an 18% higher CVD risk per extra 1,000 mg/day of sodium and an 18% lower risk per extra 1,000 mg/day of potassium. The relationship was dose-response with no J-curve [B] [41]. Potassium is a nutrient of public-health concern: the Adequate Intake is 3,400 mg/day for men and 2,600 mg/day for women [A] [1]. FDA authorizes a sodium and hypertension health claim [A] [6, 11]. FDA qualified claims (limited evidence) also exist for magnesium and blood pressure (2022), EPA+DHA and blood pressure (2019), and calcium and hypertension (2005) [B/C] [7].

**What the research suggests: LDL cholesterol and events.**

- **Saturated fat.** Cutting saturated fat reduced combined CVD events by 17% (Cochrane: 15 RCTs, about 56,675 people, RR 0.83). The number needed to treat was about 56 in primary prevention over roughly 4 years. There was little or no effect on all-cause or CVD mortality [A] [36]. The AHA concludes that replacing saturated fat with polyunsaturated vegetable oil cuts CVD by about 30%, "similar to the reduction achieved by statin treatment", while replacing it with refined carbohydrate does not help [A] [37].
- **Coconut oil** raised LDL by 10.47 mg/dL compared with non-tropical vegetable oils across 16 trials [A] [38].
- **Dietary cholesterol and eggs.** The AHA notes that observational studies mostly show no link with CVD, while intervention studies tend to show LDL rises at above-average intakes. It recommends healthy patterns rather than a numeric cholesterol target [A, contested nuance] [39].
- **Food-level LDL effects** [A]:
  - Oat beta-glucan (median 3.5 g/day) lowered LDL by about 7 mg/dL (0.19 mmol/L) [43].
  - Each daily serving of tree nuts lowered LDL by 4.8 mg/dL, apoB by 3.7 mg/dL and triglycerides by 2.2 mg/dL, with stronger effects at 60 g/day or more [44].
  - Soy protein (median 25 g/day) lowered LDL by 4.76 mg/dL, about 3-4% [45].
  - Each 90 g/day of whole grains (about 3 servings) was associated with 19% lower coronary heart disease risk and 22% lower CVD risk [47].
- **FDA authorized claims** cover saturated fat and cholesterol; fruits, vegetables and fiber-containing grain products; soluble fiber; soy protein; and plant sterol/stanol esters [A] [6]. The regulation text sets these qualifying amounts:
  - at least 3 g/day of beta-glucan soluble fiber from whole oats or barley, or at least 7 g/day of soluble fiber from psyllium husk [8]
  - at least 25 g/day of soy protein [9]
  - plant sterol and stanol esters "consumed in two servings eaten at different times of the day with other foods". The leading digits of the amounts were not legible [10].
- **Soy claim status.** FDA proposed revoking the soy claim in October 2017. As far as FDA's page shows, the proposal had not been finalized [6].
- **FDA qualified claims** (limited evidence) cover nuts, walnuts, macadamias, omega-3, olive, canola, corn and soybean oils, high-oleic oils, and cocoa flavanols (2023) [B/C] [7].

**Mediterranean patterns and hard events.** In PREDIMED (republished in 2018 after a retraction; the reanalysis held after excluding 1,588 participants whose assignments departed from protocol), a Mediterranean diet with extra-virgin olive oil or nuts reduced major CVD events by about 30% in high-risk Spanish adults (HR 0.69 and 0.72) [A/B] [33, 34]. The Lyon Diet Heart Study, after a first heart attack, reported 14 vs 44 cardiac deaths plus non-fatal heart attacks. It was a small trial with an unusually large effect, so the size of the effect should be treated cautiously [B] [35].

**Omega-3 supplements are mixed.**

- VITAL (1 g/day, healthy adults): major CVD events not reduced (HR 0.92). Total heart attacks, a secondary endpoint, were lower (HR 0.72) [B] [48].
- REDUCE-IT (4 g/day prescription EPA in statin-treated patients with high triglycerides): 25% fewer events, but more atrial fibrillation [B] [49].
- STRENGTH (EPA+DHA vs corn oil): null, stopped for futility [B] [50].
- A meta-analysis of 38 RCTs found modest benefits, larger for EPA alone, along with 26% more atrial fibrillation and more bleeding with EPA [B] [51].

**Other BP harms.** Licorice providing at least 100 mg/day of glycyrrhizic acid raised systolic BP by 5.45 mmHg and lowered potassium [B] [128]. Calcium supplements carry a contested heart-attack signal (see the Bone section) [B] [85, 143].

**Key nutrients and effective amounts.**

| Nutrient or food | Effective amount | Grade |
|---|---|---|
| Sodium | Below 2,300 mg/day (DGA) [1]; below 2,000 mg/day (WHO) [3] | A |
| Potassium | AI 3,400 mg (men), 2,600 mg (women), 2,900 mg (pregnancy) | A [1] |
| Saturated fat | Below 10% of calories, replaced with polyunsaturated or monounsaturated oils | A [1, 37] |
| Beta-glucan (oats, barley) | At least 3 g/day | A [8] |
| Psyllium soluble fiber | At least 7 g/day | A [8] |
| Soy protein | At least 25 g/day | A [9, 45] |
| Tree nuts | 1 serving/day lowers LDL about 4.8 mg/dL | A [44] |
| Whole grains | About 90 g/day (3 servings) | A [47] |
| Fiber | 25-29 g/day or more | A [46] |
| Seafood | At least 8 oz/week | A [12] |

**Food categories (FDC-mappable).**

| Category | Example affordable US foods | Grade |
|---|---|---|
| BP and potassium | bananas, raw; potatoes, russet, flesh and skin, baked; sweet potato, raw; beans, black, canned; beans, kidney, canned; lentils, dry; spinach, frozen; tomatoes, canned, no salt added; milk, nonfat; yogurt, plain, low fat; cantaloupe, raw; carrots, raw | A |
| Soluble fiber for LDL | oats, rolled, dry; oat bran; barley, pearled, dry; psyllium husk; apples, raw; pears, raw | A |
| Soy protein | tofu, firm; soy milk, unsweetened; edamame, frozen; soybeans, dry | A |
| Nuts and seeds | peanuts, dry roasted; peanut butter, smooth; walnuts; almonds; sunflower seed kernels (the nut meta-analysis covered tree nuts only, so evidence for peanuts specifically was not verified) | A (tree nuts) |
| Unsaturated oils | oil, soybean; oil, canola; olive oil | A |
| Fatty fish | sardines, canned in oil; salmon, pink, canned; tuna, light, canned in water; mackerel, canned | A (pattern) |
| Whole grains | bread, whole-wheat; brown rice; popcorn, air-popped; whole-wheat pasta | A |

**Life-stage flags.** Pregnant and lactating women should eat 8-12 oz/week of lower-mercury seafood [1, 12]. Older adults benefited from salt substitutes in SSaSS (mean age 65) [40], but potassium salt substitutes must be blocked for people with CKD, which NIDDK advises against [22], and for people on potassium-sparing drugs. The DGA offers a Healthy Vegetarian Dietary Pattern built on legumes, soy and nuts [1]. Athletes' sodium needs were not verified.

**Contested points.**

- **Saturated fat:** the Cochrane review finds no mortality effect, while the AHA estimates about 30% CVD reduction when saturated fat is replaced with polyunsaturated fat.
- **The sodium J-curve:** PURE, which estimated sodium from single spot urine samples, found an inverse association at lower intakes [42]. Ma 2022, using repeated 24-hour urines, found linear harm [41]. For US adults eating about 3,300 mg/day, the better-measured data support reduction.
- **Omega-3:** recommend fish as food, not supplements, for prevention.
- **The soy claim:** a 2019 meta-analysis of FDA's own trial set still shows LDL lowering [45].
- **PREDIMED:** the 2013 publication was retracted and republished in 2018.

## Blood sugar and type 2 diabetes: fiber, sugary-drink swaps and weight loss outrank glycemic index

**What the research suggests.** In the Diabetes Prevention Program (3,234 adults with elevated glucose, mean BMI 34), the lifestyle goal of at least 7% weight loss plus at least 150 minutes a week of activity cut diabetes incidence by 58% over 2.8 years. Metformin cut it by 31%. The number needed to treat with lifestyle over 3 years was 6.9. Diet alone was not tested [A] [52]. The Lancet carbohydrate-quality analysis found 15-30% lower type 2 diabetes risk at the highest fiber intakes, with similar findings for whole grains. Low-glycemic-index and low-glycemic-load diets showed "smaller or no risk reductions," and the certainty for glycemic index and load was low to very low [A for fiber, C for glycemic index] [46]. The DGA asks that at least half of grains be whole grains, with fiber at 14 g/1,000 kcal [A] [1].

Each daily serving of a sugar-sweetened beverage was tied to 13% higher type 2 diabetes incidence after adjustment for body fat (18% before). Artificially sweetened drinks (8%) and fruit juice (7%) showed weaker associations, with bias concerns. An estimated 8.7% of US type 2 diabetes cases over 10 years would be attributable to sugar-sweetened beverages [A/B] [53]. In three large US cohorts, the highest red meat intake carried 62% higher risk. Swapping one daily serving of red meat for nuts and legumes was tied to 30% lower risk, or 41% lower when swapping processed red meat [B] [54].

FDA qualified (limited-evidence) claims exist for whole grains (2013), psyllium (2014), high-amylose maize starch (2016), yogurt (2024) and chromium picolinate (2005) in relation to type 2 diabetes or insulin resistance [B/C] [7]. Across 9 small trials, apple cider vinegar lowered fasting glucose by 7.97 mg/dL and HbA1c by 0.50, but heterogeneity was extreme (I² 91%) [C] [146]. On the harm side, pharmacologic niacin (2 g/day) raised new-onset diabetes by 32% in HPS2-THRIVE [A] [142].

**Key nutrients and effective amounts.**

| Lever | Effective amount | Grade |
|---|---|---|
| Fiber | 14 g/1,000 kcal (about 28 g at 2,000 kcal), or 25-29 g/day or more | A [1, 46] |
| Whole grains | At least half of all grains | A [1] |
| Sugar-sweetened beverages | Replace each daily serving with water, unsweetened coffee or tea, or milk | A/B [53] |
| Red and processed meat | Replace servings with nuts and legumes | B [54] |
| Weight and activity | About 7% weight loss plus 150 minutes/week of activity in people at risk | A [52] |
| Added sugars | Below 10% of calories | A [1] |

**Food categories (FDC-mappable).**

| Category | Example affordable US foods | Grade |
|---|---|---|
| Legumes | beans, pinto, dry; beans, black, canned; lentils, dry; chickpeas (garbanzo), canned; split peas, dry | A (fiber) / B (substitution) |
| Whole grains | oats, rolled, dry; barley, pearled; popcorn, air-popped; bread, whole-wheat; brown rice | A |
| Unsweetened drinks | water, tap; coffee, brewed; tea, brewed, unsweetened | A/B |
| Nuts and dairy | peanuts; peanut butter; yogurt, plain, low fat | B |
| Vegetables and fruit | broccoli, frozen; mixed vegetables, frozen; apples, raw | A (fiber) |

**Life-stage flags.** People on metformin long term had more biochemical B12 deficiency (4.3% vs 2.3% at 5 years) [B] [156], so Kirby should flag them for B12. Athletes needing fast glycogen refilling legitimately use high-glycemic carbohydrate [A] [161], so glycemic penalties should not apply to their recovery meals.

**Contested points.** Glycemic index is a weak basis for ranking foods. Potatoes are high-glycemic but cheap and rich in potassium, and no verified evidence shows that potatoes as such raise diabetes risk. The ADA's nutrition consensus [55] could not be read. Much of the benefit seen in the DPP comes from weight loss itself.

## Immune function: food prevents deficiency, but supplements do not "boost" replete adults

**What the research suggests.** For healthy adults who already get enough, supplement trials are small or null.

- **Vitamin C.** Regular vitamin C (at least 0.2 g/day) did not prevent colds in the general community (RR 0.97). It shortened colds by 8% in adults and 14% in children. In people under heavy physical stress (marathon runners, skiers, soldiers), it halved cold incidence (RR 0.48). Taking it only once a cold starts had no consistent effect. The Cochrane authors concluded that "routine vitamin C supplementation is not justified" [A] [68].
- **Vitamin D.** A 2017 meta-analysis of individual patient data found 12% lower odds of acute respiratory infection, with the most benefit in people who were very deficient [B, superseded] [69]. The 2025 update (40 trials, 61,589 people) found a smaller effect that was no longer significant (OR 0.94, p=0.057). It did not find a larger effect in people who started out deficient [A] [70]. The IOM committee found evidence for vitamin D's effects beyond bone, including on autoimmunity, "inconsistent, inconclusive as to causality" [A] [81].
- **Zinc.** Zinc did not clearly prevent colds (RR 0.93, low certainty). It may shorten a cold by about 2.4 days, but certainty was low and heterogeneity extreme (I² 97%). Bad taste and nausea were more common. Lozenge doses ran 45-276 mg/day [A] [71]. That is well above the EFSA adult upper limit of 25 mg/day [2], so these are short-term drug-like doses, not food targets.
- **Megadose antioxidants.** Across 78 trials, they did not lower mortality, and beta-carotene and vitamin E slightly raised it [A] [139].
- **Fermented foods.** A high-fermented-food diet lowered inflammatory markers in a small trial [C] [60].
- **Probiotics** help only in the narrow antibiotic settings described in the Gut section [A] [65, 66].

**Key nutrients and effective amounts.** Kirby's goal here is to meet the RDA, not exceed it.

| Nutrient | Target | Upper limit (EFSA unless noted) | Source |
|---|---|---|---|
| Vitamin C | 75 mg (women), 90 mg (men) | No EFSA UL | [1, 2] |
| Vitamin D | 600 IU; 800 IU at age 71+ | 4,000 IU (100 µg) | [1, 2, 81] |
| Zinc | 8 mg (women), 11 mg (men) | 25 mg | [1, 2] |
| Vitamin A | 700 µg RAE (women), 900 µg RAE (men) | 3,000 µg, preformed retinol only | [1, 2] |
| Vitamin E | 15 mg | 300 mg | [1, 2] |
| Selenium | RDA not verified | 255 µg | [2] |
| Protein | 46 g (women), 56 g (men) | — | [1] |

**Food categories (FDC-mappable).**

| Nutrient focus | Example affordable US foods | Grade |
|---|---|---|
| Vitamin C | oranges, raw; peppers, sweet, green, raw; broccoli, frozen; cabbage, raw; potatoes, baked; tomatoes, canned; kiwifruit | A (adequacy) |
| Vitamin D | milk, reduced fat, 2%, vitamin D fortified; fish, salmon, pink, canned; fish, sardines, canned in oil; eggs, whole; fortified cereals | A (adequacy) |
| Zinc | beef, ground, 85% lean, cooked; chickpeas, canned; oats, rolled; pumpkin seeds; cereals, ready-to-eat, fortified | A (adequacy) |
| Selenium | fish, tuna, light, canned in water; eggs, whole; bread, whole-wheat; nuts, brazilnuts (cap tightly; see Cautions) | A (adequacy) |
| Vitamins A and E | carrots, raw; sweet potato, baked; spinach, frozen; sunflower seeds; peanut butter | A (adequacy) |
| Protein | beans, pinto, canned; eggs; chicken thighs; milk | A (adequacy) |

**Life-stage flags.** Athletes and others under heavy exertion are the one group where vitamin C showed a preventive effect [68]. People who smoke must avoid beta-carotene supplements [2, 136, 137]. Zinc is a concern for vegans in pregnancy and for plant-based athletes [1, 171]. A higher vitamin D deficiency risk in older adults and people with darker skin is commonly cited but was not verified.

**Contested points.** The 2017 finding that people with vitamin D deficiency benefit most was not reproduced in 2025, and the 2025 analysis shows funnel-plot asymmetry [70]. The EU's list of nutrients authorized for "normal function of the immune system" could not be read. Kirby's copy should say "helps you avoid deficiency", not "boosts immunity" [20].

## Mental health and mood: a Mediterranean-style pattern helps depressive symptoms a little, not anxiety

**What the research suggests.** The two headline trials were small and used diet alongside existing treatment:

- **SMILES** (67 adults with moderate-to-severe major depression; 12 weeks of dietitian-led Mediterranean-style eating vs social support) produced a large improvement (Cohen's d = −1.16). Remission was 32.3% vs 8.0% (number needed to treat 4.1, 95% CI 2.3-27.8). Limits: dropout was unequal, participants knew their arm, and most were already in treatment [B/C] [175, 176].
- **HELFIMED** (152 adults with self-reported depression; food hampers and cooking workshops for 3 months, plus fish oil for 6 months) also reduced depression. Only 95 people completed the 3-month assessment, and the fish oil confounds the diet effect [B/C] [177]. The program cost AUD 2,775 per quality-adjusted life year gained [178].
- **PREDI-DEP** is testing whether a Mediterranean diet prevents depression from coming back. Only its protocol was verified [179].

The pooled evidence is the safer anchor. Firth 2019 (16 RCTs, n=45,826, mostly people without clinical depression) found that improving diet reduced depressive symptoms by a small amount (g=0.16). The effect held in high-quality trials and was larger in samples of women. It had no effect on anxiety (g=0.085, not significant) [B] [180]. An umbrella review of ultra-processed food (45 pooled analyses, about 9.9 million people) linked higher intake with 22% higher incidence of depression. It also linked it with higher odds of prevalent anxiety (OR 1.48) and of common mental disorders. All of these were rated GRADE "low", and reverse causation is plausible [B/C, observational] [181].

**Omega-3 and vitamin D.**

- **As treatment, omega-3 helps.** Across 26 placebo-controlled trials in depression, omega-3 helped (SMD −0.28). The benefit came from EPA-dominant formulas (at least 60% EPA, up to 1 g/day of EPA), not from DHA-dominant ones [B] [182, 183]. The ISNPR expert guideline recommends 1-2 g/day of net EPA, with an EPA:DHA ratio above 2, as an adjunct under clinical care [B] [184].
- **As prevention, neither works.** VITAL-DEP (18,353 adults aged 50 and older, 5.3 years) found vitamin D3 at 2,000 IU/day did not prevent depression (HR 0.97). The authors said the findings "do not support the use of vitamin D3 in adults to prevent depression" [A/B] [185]. In a higher-risk VITAL sub-cohort (720 people), neither vitamin D3 nor 1 g/day of omega-3 prevented major depression [B] [186].
- **Iron.** In non-anemic women with low ferritin, iron reduced fatigue but did not improve depression or anxiety scores [B] [148].

**Key nutrients and effective amounts.**

| Lever | Effective amount | Grade |
|---|---|---|
| Overall pattern | Mediterranean-style: vegetables, legumes, whole grains, nuts, fish, olive oil, with fewer ultra-processed foods | B [180] |
| EPA (adjunct for diagnosed depression only) | 1-2 g/day net EPA, under clinical care. Supplement-level; reaching it from fish would need large daily portions of oily fish | B [184] |
| Seafood for general health | 8-12 oz/week | A [1, 12] |

**Food categories (FDC-mappable).**

| Category | Example affordable US foods | Grade |
|---|---|---|
| Oily fish (EPA+DHA) | sardines, canned in water/oil; salmon, pink, canned; mackerel, canned; herring, kippered/canned; trout, rainbow, farmed; tuna, light, canned in water (lower in omega-3) | B (pattern) |
| Legumes and whole grains | lentils, dry; beans, black, canned; chickpeas, canned; oats, rolled; brown rice | B (pattern) |
| Nuts and vegetables | walnuts; peanuts; spinach, frozen; mixed vegetables, frozen | B (pattern) |
| Oils | olive oil, extra virgin; oil, canola | B (pattern) |

**Life-stage flags.** ISNPR experts agreed omega-3 can be used for major depression in pregnant women and older adults [184]. Pregnant women's fish choices must follow low-mercury advice [12]. VITAL's null results came from adults aged 50 and older [185, 186]. In athletes, the IOC links low energy availability to effects on mental health [A] [172].

**Contested points.** The SMILES effect is about seven times the pooled effect. Critiques of SMILES were not fetched. The ultra-processed food link is observational. Diet must never be presented as a replacement for clinical care.

## Cognition and brain aging: overall lifestyle beats any branded "brain diet"

**What the research suggests.** In a cohort of 960 older adults, high MIND diet scores were associated with slower cognitive decline, equal to being 7.5 years younger. The authors themselves said a trial was needed [C] [187]. That trial, in 604 older adults who were overweight and had suboptimal diets, was **null** after 3 years (difference 0.035, P=0.23). Both arms improved, likely because both were given mild calorie restriction and counseling [B, null] [188].

Other trials:

- **FINGER** (1,260 at-risk Finns aged 60-77) combined diet, exercise, cognitive training and vascular monitoring. It gave a small but significant cognitive benefit, though diet's share cannot be isolated [B] [189].
- **PREDIMED-NAVARRA** found better MMSE scores (+0.57 to +0.62) after 6.5 years on a Mediterranean diet with olive oil or nuts. Cognition was measured only at the end, and the parent trial was retracted and republished [B/C] [190, 33].
- **Cocoa flavanols** (500 mg/day extract) did not improve global cognition in COSMOS-Mind or COSMOS-Clinic [B, null] [191, 193]. A benefit appeared only in people with poor habitual diets, in a secondary analysis [C] [194].
- **A daily multivitamin** modestly improved global cognition and memory in two COSMOS sub-studies, estimated as equal to 3.1 years of age-related memory change [B] [191, 192]. These are sub-studies of one trial, not independent replications.
- **B vitamins.** Across 11 trials (about 22,000 people), B vitamins lowered homocysteine by 26-28% but had no effect on cognitive aging [A, null] [147]. In VITACOG (271 people over 70 with mild cognitive impairment), high-dose folic acid, B12 and B6 slowed brain atrophy (0.76% vs 1.08% per year), and by 53% in people with high homocysteine. Atrophy is a surrogate marker, and the doses were far above dietary levels [B/C] [195].
- **Blood levels.** Observationally, higher B12 and folate were linked to less cognitive impairment (OR 0.77 and 0.68) [B/C] [196].
- **Hydration and caffeine.** Dehydration impairs cognition a little (effect size −0.21, worse above 2% body-mass loss) [A/B] [168]. Caffeine improves attention and vigilance [A] [162].
- **The Lancet Commission 2024** on dementia is confirmed as a citation [197], but its content could not be read.

**Key nutrients and effective amounts.**

| Nutrient | Target | Grade |
|---|---|---|
| B12 | RDA 2.4 µg; older adults should include fortified foods | A [1] |
| Folate | 400 µg DFE | A [1] |
| Fluids | Avoid losing more than 2% of body mass | A/B [168] |

No dietary flavanol target is supported.

**Food categories (FDC-mappable).**

| Category | Example affordable US foods | Grade |
|---|---|---|
| Leafy greens | spinach, frozen; kale, frozen; collards, frozen | B (pattern) / C (MIND) |
| Berries | blueberries, frozen; strawberries, frozen | C |
| Legumes, nuts, fish | lentils, dry; beans, black, canned; walnuts; peanut butter, smooth; sardines, canned; salmon, pink, canned | B (pattern) |
| B12 and folate | eggs, whole; milk, reduced fat; clams, canned; breakfast cereal, fortified; tuna, light, canned; lentils, dry; black-eyed peas; enriched bread | A (adequacy) |
| Flavanols | cocoa powder, unsweetened; tea, black/green, brewed; apples | C |

**Life-stage flags.** For older adults, the DGA notes that B12 absorption falls with age and with some medications, and it advises fortified foods and sometimes supplements [A] [1]. Long-term PPI use (OR 1.65) and metformin are linked to B12 deficiency [B] [157, 156]. Vegans need reliable B12 from fortified foods or supplements [A] [158].

**Contested points.** The MIND RCT was null. The multivitamin benefit comes from one parent trial. Kirby should not say any diet "prevents dementia."

## Sleep: caffeine and alcohol timing are the only solid levers

**What the research suggests.**

- **Caffeine.** FDA cites 400 mg/day as an amount "not generally associated with negative effects," and lists insomnia as a sign of too much [A] [19]. In an RCT, 400 mg of caffeine disrupted sleep even when taken 6 hours before bed. The authors support avoiding substantial caffeine for at least 6 hours before bedtime [B] [198].
- **Alcohol.** About 2 standard drinks (≤0.50 g/kg) delays and reduces REM sleep, and the effect grows with dose [B] [199].
- **Ultra-processed food** is associated with poor sleep (OR 1.41, GRADE low) [B/C] [181].
- **Iron in iron-deficient donors.** Iron improved sleep and restless legs, with no difference between oral and IV routes. There was no placebo arm [B/C] [152].

The "sleep foods" are weak:

- Magnesium shortened time to fall asleep by 17 minutes in 3 small trials of older adults. Evidence was low to very low quality [C] [200].
- Three of seven tart cherry studies reported better sleep [C] [201].
- Carbohydrate- and tryptophan-rich foods are "linked to" better sleep only in narrative reviews [C] [202].
- The only kiwifruit study retrieved was in children and is not applicable [204].

**Key nutrients and effective amounts.**

| Lever | Amount | Grade |
|---|---|---|
| Caffeine | 400 mg/day or less; none within about 6 hours of bed | A/B [19, 198] |
| Evening alcohol | About 2 drinks or more measurably impairs REM | B [199] |
| Magnesium | RDA 310-320 mg (women), 400-420 mg (men), for adequacy rather than as a sleep aid | A [1] |

**Food categories (FDC-mappable).**

| Category | Example affordable US foods | Grade |
|---|---|---|
| Lower-caffeine swaps | coffee, decaffeinated (2-15 mg per 8 fl oz) [19]; tea, herbal | B |
| "Emerging" sleep foods (label as such) | cherries, tart, frozen; tart cherry juice; kiwifruit; milk, reduced fat | C |
| Magnesium-rich staples | pumpkin seeds; almonds; spinach, frozen; beans, black, canned; oats | C (sleep) / A (adequacy) |

**Life-stage flags.** People who are pregnant, trying to conceive or breastfeeding should ask a provider about caffeine [19]. The commonly cited 200 mg/day pregnancy figure was not verified. During lactation, about 300 mg/day or less usually does not affect the infant [1]. Athletes using caffeine before exercise (3-6 mg/kg) should know that sleep disruption is a recognized side effect [162]. Menstruating women and frequent blood donors with iron deficiency may sleep better once iron is corrected [152].

**Contested points.** Studies of tart cherry and magnesium are small and heterogeneous. Effects of heavy or late meals on sleep were not verified.

## Stress: no food or nutrient has validated anti-stress evidence

**What the research suggests.** No authoritative body endorses a food or nutrient for stress. A systematic review of magnesium found some benefit for subjective anxiety only in anxiety-prone groups (mild anxiety, PMS). No study used a validated measure of stress, and the authors rated the evidence "poor" [C] [203]. Diet improvement had no effect on anxiety in pooled RCTs [B, null] [180]. Ultra-processed food is associated with prevalent anxiety (OR 1.48), but this is cross-sectional and GRADE low [C] [181]. Too much caffeine can cause palpitations and anxiety [A] [19, 162]. An ashwagandha meta-analysis was found by title only, so its effect sizes and safety are unverified.

**Key nutrients and effective amounts.** Magnesium to the RDA (310-420 mg, by sex and age) for adequacy, not for stress [1]. Caffeine at 400 mg/day or less [19].

**Food categories (FDC-mappable).**

| Category | Example affordable US foods | Grade |
|---|---|---|
| Magnesium staples (for adequacy) | pumpkin seeds; beans, black, canned; oats, rolled; spinach, frozen; peanuts | A (adequacy) / C (stress) |
| Whole-food pattern instead of ultra-processed snacks | popcorn, air-popped; bananas; peanut butter; yogurt, plain | C |

**Life-stage flags.** The magnesium evidence came from anxiety-prone groups such as PMS and hypertension [203]. Adaptogens are supplements, not grocery foods.

**Contested points.** Kirby should not market any food as "stress-relieving". Structure/function language must avoid disease claims [20].

## Bone: meet calcium and vitamin D targets with food; supplements add no fracture benefit for healthy adults

**What the research suggests.** The IOM concluded that calcium and vitamin D play a causal role in skeletal health. It set these targets [A] [81]:

- **Calcium:** 1,000 mg/day for adults 19-50 and for men 51-70; 1,200 mg/day for women 51 and older and everyone 71 and older.
- **Vitamin D:** 600 IU/day up to age 70 and 800 IU/day from 71, corresponding to serum 25(OH)D of at least 20 ng/mL.

FDA authorizes the "calcium (and vitamin D) and osteoporosis" claim at 21 CFR 101.72 [A] [6]. The claim wording could not be read.

Supplements do not prevent fractures in healthy, non-deficient adults:

- USPSTF 2018 found adequate evidence that 400 IU or less of vitamin D and 1,000 mg or less of calcium has **no benefit** for preventing fractures in postmenopausal women living in the community. It also found adequate evidence that these supplements **increase kidney stones** [A] [82].
- VITAL found 2,000 IU/day of vitamin D3 for 5.3 years had no effect on total, nonvertebral or hip fractures (HR 0.98) [B] [83].
- In adults over 50, most cohorts showed no link between dietary calcium or milk and fracture. The lowest-bias calcium supplement trials showed no effect at any site [A/B] [84].
- A 2026 review lists balanced diet, healthy weight, activity, not smoking and moderate alcohol as lifestyle measures. It notes that "severe vitamin D deficiency accelerates bone loss" and that falls cause most fractures [A] [124].

Other nutrients:

- **Protein** modestly benefits lumbar spine bone density (+0.52%) with "no adverse effects of higher protein intakes" [B] [87].
- **Vitamin K from food** showed only non-significant trends toward fewer fractures (RR 0.83), with the benefit leveling off at about 120 µg/day [C] [88]. Supplement trials in women with osteoporosis showed fewer fractures, but that does not apply to healthy adults eating food [C] [89].

**Calcium supplements and the heart (contested).** Supplements of 500 mg/day or more were tied to 31% more heart attacks [B] [85]. A reanalysis of the WHI trial found a similar signal (MI RR 1.24) [B] [86], and a 2021 meta-analysis of 13 trials found 15% more CVD [B] [143]. These analyses come largely from one research group and are debated.

**Bioavailability.** Spinach's oxalate binds most of its calcium: 76.7% was unavailable in frozen spinach [C] [132]. Magnesium was also absorbed less well from spinach than from kale [C] [133].

**Key nutrients and effective amounts.**

| Nutrient | Target | Upper limit | Grade |
|---|---|---|---|
| Calcium | 1,000-1,200 mg/day, from food | UL 2,500 mg (19-50) / 2,000 mg (51+) [81]; EFSA 2,500 mg [2] | A |
| Vitamin D | 600-800 IU/day | UL 4,000 IU [81, 2] | A |
| Vitamin K | AI 90 µg (women), 120 µg (men) | — | A (AI) / C (fracture) [1, 88] |
| Protein | At least the RDA | — | B [87] |

Kirby should not reward calcium above the RDA, since there is no fracture benefit [84].

**Food categories (FDC-mappable).**

| Category | Example affordable US foods | Grade |
|---|---|---|
| Dairy | milk, 1%; milk, nonfat; yogurt, plain, low fat; cheese, cheddar; dry milk powder (nonfat dry milk) | A (calcium) |
| Calcium-set soy | tofu, firm, prepared with calcium sulfate; soymilk, fortified | A (calcium) |
| Canned fish with bones | sardines, canned in oil with bones; salmon, pink, canned with bones | A (calcium, vitamin D) |
| Low-oxalate greens | kale, frozen; collard greens, frozen; bok choy; broccoli, frozen | A (calcium) / C (vitamin K) |
| Fortified foods | orange juice, calcium-fortified; ready-to-eat cereal, fortified; milk, vitamin D fortified | A |
| Other vitamin D sources | eggs; canned tuna, light; mushrooms, UV-exposed | A (adequacy) |

**Life-stage flags.** Women 51 and older and everyone 71 and older need 1,200 mg calcium. Adults 71 and older need 800 IU vitamin D. Pregnancy and lactation at ages 19-50 keep 1,000 mg calcium and 600 IU vitamin D (1,300 mg calcium at ages 14-18) [81]. Vegans depend on calcium-set tofu, fortified soymilk and low-oxalate greens. People with kidney stones should get calcium from food, not supplements [21, 131].

**Contested points.** The signal linking calcium supplements to heart attacks is contested. Counter-analyses were not fetched.

## Muscle, sarcopenia and protein: older adults need about 1.0-1.2 g/kg; gains plateau near 1.6 g/kg

**What the research suggests.** The RDA of 0.8 g/kg/day is a population minimum. There is "general agreement" that moderately increasing protein above it may enhance muscle building, and older adults should have their kidney function checked before adopting higher-protein diets [B] [96]. In adult RDA terms, that is 46 g/day for women and 56 g/day for men [A] [1].

Guidance for older adults:

- **PROT-AGE** recommends at least 1.0-1.2 g/kg/day for people over 65, at least 1.2 g/kg if they are active, and 1.2-1.5 g/kg for most people with acute or chronic illness. People with severe kidney disease (eGFR below 30, not on dialysis) are the exception [A] [90]. The group found the evidence on protein quality and timing "not yet sufficient" for specific recommendations [90].
- **ESPEN** agrees on at least 1.0-1.2 g/kg for healthy older people, with daily resistance and aerobic activity [A] [91]. Its 2019 geriatrics guideline adds three points: avoid restrictive diets in older people, consider weight-loss diets only with exercise, and treat all older adults as at risk of low-intake dehydration [A] [92].
- **The DGA** notes that 20% of older adults have reduced muscle strength, and that about 50% of women and 30% of men aged 71 and older fall short on protein foods [A] [1].
- **Sarcopenia** is now defined first by low muscle strength, with low muscle quantity confirming it (EWGSOP2). It can occur earlier in life [A] [97].

For people who train:

- Across 49 RCTs, protein supplementation enhanced resistance-training gains, but "beyond total protein intakes of 1.62 g/kg/day" there were no further gains in fat-free mass. The effect shrank with age [A] [93].
- ISSN advises 1.4-2.0 g/kg/day for most exercisers. It suggests 0.25 g/kg or 20-40 g per serving, providing 700-3,000 mg leucine, every 3-4 hours, and 2.3-3.1 g/kg to keep lean mass during calorie deficits [A] [160].
- In sarcopenia, combining exercise with protein (at least 1.2 g/kg/day) built more muscle than either alone [B] [99].
- Plant protein (soy, pea) and whey gave similar lean-mass gains in untrained adults, from a small evidence base [B/C] [100].
- Creatine is safe and effective for high-intensity training [A] [163].

Evidence on how protein is spread across meals is mechanistic. In an 8-person crossover, eating about 30 g at each of three meals gave 25% higher 24-hour muscle protein synthesis than a skewed pattern [C] [94]. Older men need a larger protein dose per meal than younger men to get the same response [C] [95]. Anabolic resistance in older adults is modest (SMD −0.17 to −0.35) and disappears after exercise [B] [98]. In healthy adults, high-protein diets did not affect kidney function [A/B] [121].

**Key nutrients and effective amounts.**

| Group | Protein target | Grade |
|---|---|---|
| Adults under 65 | 0.8 g/kg/day (RDA 46 g women, 56 g men) | A [1, 96] |
| Adults over 65 | 1.0-1.2 g/kg/day; at least 1.2 if active; 1.2-1.5 if ill | A [90, 91] |
| Resistance trainers | Up to about 1.6 g/kg/day; ISSN range 1.4-2.0 g/kg | A [93, 160] |
| Per meal | 20-40 g (about 0.25 g/kg), spread across the day | A (ISSN) [160] / C (distribution) [94] |
| Pregnancy and lactation | 71 g/day | A [1] |

**Food categories (FDC-mappable).**

| Category | Example affordable US foods | Grade |
|---|---|---|
| Animal protein | eggs; chicken thighs; chicken drumsticks; canned tuna, light; ground turkey; beef, ground, 85% lean | A (adequacy) |
| Dairy protein | milk, 1%; dry milk powder; yogurt, plain; yogurt, Greek, plain, nonfat; cottage cheese, low fat | A (adequacy) |
| Plant protein | lentils, dry; beans, pinto/black, dry or canned; split peas; tofu, firm; soymilk; peanut butter | A (adequacy) / B/C (equivalence) |

**Life-stage flags.** For older adults, raise the protein target and pair it with activity [90, 91]. Never raise protein for people with eGFR below 30 [90]. Athletes can go up to about 1.6 g/kg [93]. Vegans can use soy or pea protein [100]. Pregnancy needs 71 g/day [1].

**Contested points.** The benefit of even protein distribution comes from small mechanistic studies. Per-meal leucine thresholds attributed to PROT-AGE or ESPEN were not verified (only ISSN's 700-3,000 mg per serving was). Long-term RCTs showing that protein alone, without exercise, prevents functional decline are lacking [90].

## Eye: AREDS2 is a treatment for diagnosed AMD, not a diet; leafy greens link to fewer nuclear cataracts

**What the research suggests.**

- **AREDS (2001).** The AREDS formula (vitamin C 500 mg, vitamin E 400 IU, beta-carotene 15 mg, zinc 80 mg, copper 2 mg) cut the odds of advanced age-related macular degeneration (AMD) by 28% in higher-risk people. People with only early signs had just a 1.3% five-year progression risk [A] [101].
- **AREDS2 (2013).** Adding lutein/zeaxanthin or DHA+EPA did not improve the primary result. Beta-carotene was linked to more lung cancers (2.0% vs 0.9%), mostly in former smokers [A] [102].
- **NEI guidance.** NEI says the AREDS2 formula is for intermediate AMD, or late AMD in one eye. It "can't prevent early AMD from developing into intermediate AMD", and "you can't get the right mix of these vitamins and minerals from food or from regular multivitamins." People who smoke or used to smoke should use AREDS2, which has no beta-carotene [A] [27].
- **Dietary lutein and zeaxanthin.** In 6 cohorts (41,999 people), the highest intake was linked to 25% lower nuclear cataract risk. Each extra 300 µg/day was linked to about 3% lower risk [B, observational] [103]. Blood-level studies agree but are mostly cross-sectional [C] [104].
- **Dry eye.** In the DREAM trial, 3,000 mg/day of fish EPA+DHA did no better than olive oil placebo for dry eye [A, null] [105]. A 2026 umbrella review agrees that the evidence "does not support routine omega-3/PUFA treatment" [106].

**Key nutrients and effective amounts.** Kirby should simply favor lutein- and zeaxanthin-rich foods; there is no numeric target. Each extra 300 µg/day was associated with about 3% lower nuclear cataract risk [103]. AREDS2 doses are not dietary targets. Its 80 mg of zinc is more than three times the EFSA zinc upper limit of 25 mg/day [2].

**Food categories (FDC-mappable).**

| Category | Example affordable US foods | Grade |
|---|---|---|
| Lutein/zeaxanthin greens | kale, frozen; spinach, frozen; collard greens, frozen; turnip greens; broccoli | B/C |
| Other sources | peas, frozen; corn, frozen/canned; eggs (yolk) | B/C |

**Life-stage flags.** Older adults with diagnosed intermediate AMD should follow their eye doctor's advice on AREDS2 [27]. People who smoke or used to smoke must avoid beta-carotene supplements [27, 102].

**Contested points.** Kirby should not claim that fish or omega-3 fixes dry eye. Whether lutein/zeaxanthin helps people with the lowest intakes (an AREDS2 secondary finding) was not verified.

## Skin: diet prevents deficiency; collagen supplement benefits fall apart under scrutiny

**What the research suggests.** Skin holds high concentrations of vitamin C, which drives collagen synthesis and helps protect against UV damage. However, whether eating more vitamin C improves skin aging in well-nourished people "is poorly understood" [C beyond adequacy] [107].

The collagen evidence has been contested:

- An early meta-analysis (19 RCTs) reported better skin hydration, elasticity and wrinkles after about 90 days of hydrolyzed collagen [B] [108].
- A 2026 update (35 RCTs) found statistically significant gains, but sensitivity analyses showed these were partly driven by outliers [C] [109].
- A 2026 methodological re-analysis found "inaccurate reporting of data" and "inappropriate combinations of measures" in the major meta-analyses. A dose-adjusted meta-regression "found no evidence of benefit" [C] [110].
- A 2025 meta-analysis found that trials not funded by industry, and high-quality trials, showed no effect. Its conclusion: there is "no clinical evidence to support the use of collagen supplements to prevent or treat skin aging" [B] [145].

**Key nutrients and effective amounts.** Vitamin C to the RDA: 75 mg (women) and 90 mg (men) [1]. Protein to the RDA [1].

**Food categories (FDC-mappable).**

| Category | Example affordable US foods | Grade |
|---|---|---|
| Vitamin C | oranges; cabbage, green; bell peppers, green; broccoli, frozen; potatoes, baked with skin; tomatoes, canned; strawberries, frozen; kiwifruit | A (adequacy) / C (aging) |
| Protein | eggs; beans, canned; milk | A (adequacy) |

**Life-stage flags.** None verified. A higher vitamin C requirement for smokers was not verified.

**Contested points.** Collagen supplements should get no reward in the cost optimizer. The notes' claim that sun protection matters more than diet for photoaging had no fetched source and is listed under Unverified claims.

## Liver (MASLD): weight loss of 10% or more is the strongest dietary lever

**What the research suggests.**

- **Guidelines.** The EASL-EASD-EASO 2024 guideline advises "lifestyle modification - including weight loss, dietary changes, physical exercise and discouraging alcohol consumption" for MASLD (fatty liver plus at least one cardiometabolic risk factor) [A] [112]. The AASLD 2023 guidance exists [111], but its content could not be read.
- **NIDDK advice** [A, agency] [24]:
  - lose weight gradually if overweight
  - replace saturated and trans fats with unsaturated fats, "especially omega-3 fatty acids"
  - favor fruits, vegetables and whole grains over white bread, white rice and potatoes
  - avoid simple sugars, "especially fructose" (soft drinks, sports drinks, sweetened tea, juices)
  - minimize alcohol
- **Weight loss.** In 293 people with biopsy-proven NASH, the amount of weight lost tracked improvement in every feature of the disease. "The highest rates of NAS reduction, NASH resolution, and fibrosis regression occurred in patients with weight losses ≥10%". Only 30% of participants lost at least 5% [B] [113].
- **Mediterranean diet.** It reduced the fatty liver index (SMD −1.06) and insulin resistance (HOMA-IR) in a 6-RCT meta-analysis [B] [114]. A 10-RCT meta-analysis found no significant effect on liver stiffness or liver enzymes [B] [115].
- **Coffee.** Coffee drinkers had 29% lower risk of fatty liver disease, and coffee drinkers who had the disease had 30% lower fibrosis risk [B, observational] [116]. More than 3 cups a day was linked to lower risk [B/C] [117]. Short RCTs found no change in the liver enzymes ALT or AST [null] [118].
- **Iron overload.** In hemochromatosis, iron builds up and damages the liver, heart and pancreas [A] [23].

**Key nutrients and effective amounts.**

| Lever | Amount | Grade |
|---|---|---|
| Weight loss | At least 10% for the best liver results, in people with overweight | B [113] |
| Saturated fat | Below 10% of calories, replaced with unsaturated fats | A [1, 24] |
| Added sugars and fructose | Below 10% of calories; avoid sugary drinks | A [1, 24] |
| Alcohol | Minimize or avoid | A [24, 112] |

**Food categories (FDC-mappable).**

| Category | Example affordable US foods | Grade |
|---|---|---|
| Mediterranean-style staples | olive oil; canola oil; lentils; chickpeas, canned; oats, rolled; brown rice; frozen mixed vegetables; peanuts; bananas; apples | B |
| Omega-3 fish | sardines, canned; salmon, canned | A (NIDDK) |
| Unsweetened drinks | water, tap; coffee, brewed, black; tea, unsweetened | A (sugar-drink swap) / B (coffee) |

**Life-stage flags.** People with hemochromatosis should not be given iron-forward recommendations [23]. For older adults with obesity, weight-loss diets should be considered only together with exercise [92].

**Contested points.** Coffee's benefit is observational, and short RCTs are null, so Kirby should label it "associated with". The specific AASLD weight-loss targets (5%, 7-10%, 10%) are unverified.

## Kidney: high protein is safe for healthy kidneys; stone prevention favors food calcium, less sodium and more fluid

**What the research suggests.**

- **Protein and healthy kidneys.** In 28 RCTs of adults without kidney disease, high protein intake (at least 1.5 g/kg, 20% of energy, or 100 g/day) did not change kidney filtration (GFR) [A/B] [121]. A 2026 review notes that high protein "may accelerate the progression of CKD", and that the evidence for plant protein protecting the kidneys is insufficient [C] [123]. Protein limits apply only to CKD: eGFR below 30 [90], and the KDOQI 2020 guideline for CKD stages 1-5 [122], whose specific numbers were not read.
- **CKD guidance (NIDDK)** [A] [22]:
  - limit sodium, potassium and phosphorus
  - use herbs and spices instead of potassium salt substitutes
  - avoid protein restriction that goes too far, since "too little protein may lead to malnutrition"
  - drain canned produce, and boil or leach some vegetables to lower their potassium
- **Kidney stone guidance (NIDDK)** [A] [21]:
  - drink "six to eight, 8-ounce glasses a day" unless you have kidney failure
  - get enough calcium from food, but not too much
  - keep sodium below 2,300 mg; one teaspoon of salt holds 2,325 mg of sodium
  - replace some animal protein with beans, lentils and dried peas
  - for calcium oxalate stones, limit nuts, peanuts, rhubarb, spinach and wheat bran
- **Stone trials and cohorts.**
  - In men with recurrent calcium oxalate stones, a normal-calcium diet (about 1,200 mg) that was also low in animal protein (52 g) and low in salt halved relapse compared with a low-calcium diet (12/60 vs 23/60, RR 0.49). Urinary oxalate actually rose on the low-calcium diet [B] [119].
  - In 91,731 women, high dietary calcium was linked to 35% fewer stones, while calcium supplements were linked to 20% more [B] [131].
  - Calcium plus vitamin D supplements increase kidney stones [A] [82].
  - The AUA guideline covers diet for stone formers [120], but its specific statements were not read.

**Key nutrients and effective amounts.**

| Lever | Amount | Grade |
|---|---|---|
| Fluid (stone prevention) | 6-8 cups (8 oz each) per day | A [21] |
| Sodium | Below 2,300 mg/day | A [1, 21] |
| Calcium | From food, near the RDA (Borghi's diet provided about 1,200 mg) | A/B [21, 119] |
| Potassium and phosphorus in CKD | Clinician-set caps, not targets | A [22] |

**Food categories (FDC-mappable).**

| Category | Example affordable US foods | Grade |
|---|---|---|
| Plant protein swaps | beans, dry; lentils, dry; split peas | A (NIDDK) |
| Low-oxalate calcium | milk, 1%; yogurt, plain; kale, frozen; collards, frozen; tofu, calcium-set | A/B |
| Fluids | water, tap | A |
| Items to penalize for sodium | soup, canned, regular; ramen noodles, instant; deli meat; frozen dinners. Prefer dry or rinsed no-salt-added canned beans | A |

**Life-stage flags.** Older adults should have kidney function checked before increasing protein [96]. Athletes on high protein have no kidney concern if their kidneys are healthy [121]. People with CKD or a history of kidney stones need the dedicated flags above.

**Contested points.** None in healthy adults. KDOQI protein numbers, AUA urine-volume targets and the "take calcium with meals" advice are unverified.

## Energy and performance: fix iron and B12 shortfalls, fuel training, drink to thirst

### Iron and fatigue

**What the research suggests.** Iron RDAs are 18 mg/day for women 19-50, 8 mg for men and for women 51 and older, 27 mg in pregnancy and 9 mg in lactation. The DGA cites a UL of 45 mg and warns that prenatal supplements taken during lactation may exceed iron needs [A] [1]. Heme iron from meat, poultry and seafood is "more readily absorbed" than non-heme iron from beans, peas, lentils and greens, and eating vitamin C-rich foods alongside non-heme iron improves absorption [A] [1].

Who is at risk:

- **Pregnancy.** Iron deficiency affects about 1 in 10 pregnant women and 1 in 4 in the third trimester [A] [1].
- **Screening gaps.** A CDC-authored review notes that screening with hemoglobin alone misses more than 70% of iron deficiency in pregnant women and children [A] [154].
- **Athletes.** About 15-35% of female and 5-11% of male athletes are iron deficient [B/C] [151].
- **Blood donors.** Iron deficiency is highly prevalent among donors [155], and iron supplements reduced donor deferrals [B] [153].
- **Vegetarians** may need 1.8 times the RDA. This is an IOM figure, confirmed only through a secondary citation [B] [171].

Fatigue trials:

- In 198 non-anemic women with ferritin below 50 µg/L, 80 mg/day of iron cut fatigue by 47.7% vs 28.8% on placebo [B] [148].
- A Cochrane review of 67 trials in menstruating women found that daily iron reduced anemia (RR 0.39), "improves exercise performance and reduces symptomatic fatigue", and doubled GI side effects [A] [149].
- In non-anemic iron-deficient adults, iron lowered self-reported fatigue (SMD −0.38) but did not raise VO2max [A/B] [150].
- A small industry-linked trial in athletes reported less exhaustion [C] [174].

### B12

**What the research suggests.** The B12 RDA is 2.4 µg, rising to 2.6 µg in pregnancy and 2.8 µg in lactation. Natural B12 "is present only in animal source foods". Older adults absorb less B12, and the DGA advises fortified foods such as breakfast cereals and sometimes supplements [A] [1]. "Vegans need reliable sources of vitamin B-12, such as fortified foods or supplements" [A] [158]. Infants of vegan or B12-deficient breastfeeding mothers may need supplements [A] [1]. Long-term metformin use [B] [156] and 2 or more years of PPI use (OR 1.65) [B] [157] are linked to deficiency. Folate RDAs are 400 µg DFE for adults, 600 in pregnancy and 500 in lactation [A] [1].

### Recovery and fueling

**What the research suggests.** ACSM states that performance and recovery "are enhanced by well-chosen nutrition strategies" [A] [159]. ISSN gives the specifics [A] [160, 161]:

- protein of 1.4-2.0 g/kg/day, taken as 20-40 g every 3-4 hours
- pre-sleep casein of 30-40 g raises overnight muscle protein synthesis
- carbohydrate of 8-12 g/kg/day to maximize glycogen
- for refueling in less than 4 hours: 1.2 g/kg/hour of carbohydrate (high-GI preferred), or 0.8 g/kg/hour of carbohydrate plus 0.2-0.4 g/kg/hour of protein
- during more than 60 minutes of hard exercise: 30-60 g/hour of carbohydrate as a 6-8% drink

Other findings:

- High-dose vitamin C (1,000 mg) plus vitamin E (235 mg) blocked mitochondrial training adaptations, although performance gains were equal [B] [164].
- Tart cherry improved strength recovery but not soreness, with very low to moderate certainty [C] [165].
- Caffeine at 3-6 mg/kg about 60 minutes before exercise is consistently ergogenic. Around 9 mg/kg adds side effects without added benefit [A] [162].
- Creatine is safe up to 30 g/day for 5 years in healthy people [A] [163].
- Dietary nitrate showed no pooled benefit in trained athletes [C, contested] [166].
- Low energy availability (REDs) harms health and performance in women and men [A] [172].

### Hydration

**What the research suggests.** The National Academies' total water AI (all drinks plus water in food) is 3.7 L/day for men and 2.7 L/day for women aged 19-30. These figures reflect median intakes, not minimums. This was verified through a verbatim secondary quotation [A] [170]. A review found "no scientific studies… in support of 8 x 8", and caffeinated drinks count toward fluid [B] [169]. During exercise, the aim is to avoid losing more than 2% of body weight and to customize drinking to sweat rate [A] [167]. Above 2% loss, cognition is impaired more (effect size −0.28 vs −0.14) [A/B] [168]. Adults aged 60 and older drink about 2 fewer cups a day as thirst declines, and water in food counts [A] [1].

**Key nutrients and effective amounts.**

| Nutrient | Target | Grade |
|---|---|---|
| Iron | 18 mg (women 19-50); 8 mg (men, women 51+); 27 mg (pregnancy); 9 mg (lactation); UL 45 mg | A [1] |
| B12 | 2.4 / 2.6 / 2.8 µg (adults / pregnancy / lactation) | A [1] |
| Protein (athletes) | 1.4-2.0 g/kg | A [160] |
| Carbohydrate (heavy training) | 8-12 g/kg | A [161] |
| Caffeine (ergogenic) | 3-6 mg/kg, within an FDA ceiling of 400 mg/day | A [162, 19] |
| Water | AI 3.7 L (men), 2.7 L (women) | A [170] |

**Food categories (FDC-mappable).**

| Category | Example affordable US foods | Grade |
|---|---|---|
| Heme iron | chicken liver; beef liver (cap for vitamin A); beef, ground, 85% lean; chicken, dark meat, thigh; sardines, canned in oil; clams, canned; tuna, light, canned in water | A |
| Fortified non-heme iron | fortified breakfast cereal (ready-to-eat); oatmeal, instant, fortified; bread, whole-wheat (enriched) | A |
| Legume iron | lentils, dry; beans, kidney, canned; chickpeas, canned; beans, black, dry; tofu, firm (calcium-set); spinach, frozen | A |
| Vitamin C pairings | oranges; orange juice; bell peppers, red; broccoli, frozen; tomatoes, canned | A |
| B12 (animal) | clams, canned; sardines, canned; salmon, canned; eggs; milk, 1% low-fat; yogurt, plain, low-fat; cheese, cheddar | A |
| B12 (fortified, for vegans and adults 50+) | fortified breakfast cereal; nutritional yeast, fortified; soy milk, fortified; almond milk, fortified | A |
| Recovery protein and carbohydrate | milk, chocolate, low-fat; yogurt, Greek, plain, nonfat; cottage cheese, low-fat; eggs; peanut butter; rice, white; bread, white; potatoes, russet; bananas; oats, rolled; pasta, dry, enriched; raisins | A |
| Caffeine | coffee, brewed; coffee, instant; tea, black, brewed | A |
| Hydrating foods and drinks | water, tap; milk, low-fat; watermelon; oranges; cucumber; soup, broth-based; lettuce, iceberg | A/B |
| Low-certainty extras | cherries, tart, frozen; tart cherry juice; beets, canned (do not market as a performance booster) | C |

**Life-stage flags.**

- Menstruating women, pregnant women, vegetarians, endurance and female athletes, and frequent blood donors should get iron-forward suggestions.
- Men, postmenopausal women and anyone with hemochromatosis should not [23].
- Vegans, adults over 50, and people on metformin or long-term PPIs should get fortified B12 suggestions.
- Older adults need fluid reminders.
- Athletes need protection against aggressive calorie deficits [172].

**Contested points.** Iron improves self-reported fatigue but not objective capacity in non-anemic people [149, 150]. Nitrate does not help trained athletes [166]. Most ACSM 2016 numbers and sodium-replacement guidance are unverified.

## Cancer risk: processed meat, alcohol and low fiber are the clearest dietary signals

**What the research suggests.**

**Classifications.** WHO/IARC classifies processed meat as Group 1 (carcinogenic) and red meat as Group 2A (probably carcinogenic), mainly for colorectal cancer. Red meat means all mammalian muscle meat, and processed meat means meat that has been salted, cured, fermented or smoked. These groups describe the strength of the evidence, not the size of the risk. Risk rises with intake, and the data did not allow a conclusion on whether any level is safe [A] [5, 72].

**WCRF recommendations** [A] [28, 29]:

- If you eat red meat, eat no more than about three portions a week (about 350-500 g cooked).
- Eat "very little, if any" processed meat. Colorectal cancer risk rises 16% per 50 g of processed meat eaten daily.
- Avoid alcohol.
- Aim for 30 g of fiber a day.
- Suggested meat substitutes are poultry, fish, eggs, dairy, beans and pulses.

**The WCRF/AICR colorectal meta-analysis** (111 cohorts) gave these dose-response results [A] [73]:

| Exposure | Increment | Effect on colorectal cancer risk |
|---|---|---|
| Red and processed meat | +100 g/day | 12% higher |
| Alcohol (ethanol) | +10 g/day | 7% higher |
| Whole grains | +90 g/day | 17% lower |
| Dairy | +400 g/day | 13% lower |
| Vegetables | +100 g/day | Weakly lower |
| Fruit, coffee, tea, cheese, poultry, legumes | — | Not associated |

**Fiber and whole grains.** Each extra 10 g/day of fiber was associated with 10% lower colorectal cancer risk, as was cereal fiber specifically. Three daily servings of whole grains were associated with 17% lower risk [A/B] [74]. The highest fiber intakes were tied to 15-30% lower colorectal cancer incidence [A] [46].

**Alcohol.** WHO Europe says "there is no safe amount that does not affect health". Alcohol is a Group 1 carcinogen that causes at least 7 cancer types [A] [4]. The DGA caps drinking at 2 drinks or fewer a day for men and 1 or fewer for women, on days when alcohol is consumed [A] [1].

**Supplements that caused harm or had no effect.**

- In smokers, beta-carotene raised lung cancer risk by 18% (ATBC) [A] [136] and by 28% (CARET) [A] [137].
- In healthy men, 400 IU/day of vitamin E raised prostate cancer risk by 17% (SELECT) [A] [138].
- In VITAL, omega-3 had no effect on cancer [B] [48].
- The IOM found the evidence that vitamin D affects cancer inconclusive [A] [81].

**Key nutrients and effective amounts.**

| Lever | Amount | Grade |
|---|---|---|
| Red meat | At most about 350-500 g cooked per week | A [28] |
| Processed meat | As little as possible | A [5, 28] |
| Fiber | 30 g/day | A [29] |
| Whole grains | About 90 g/day | A [73] |
| Dairy | Moderate (not very high intakes in men) | B [73, 78] |
| Alcohol | None is best for cancer risk; DGA maximum ≤2 drinks (men) / ≤1 (women) per day | A [1, 4] |

**Food categories (FDC-mappable).**

| Category | Example affordable US foods | Grade |
|---|---|---|
| Whole grains | oats, rolled; bread, whole-wheat; rice, brown; popcorn; pasta, whole-wheat | A |
| Protein swaps for red and processed meat | beans, pinto, canned; lentils, dry; eggs; chicken, whole/thighs; fish, tuna, light, canned; fish, salmon, pink, canned | A |
| Dairy and calcium | milk, 1% or 2%; yogurt, plain, low-fat; cheese, cheddar; tofu, firm, prepared with calcium sulfate; fish, sardines, canned with bones; kale/collards, frozen | A/B |
| Processed meats to minimize | bacon; ham, sliced; hot dogs; sausage, pork; bologna; salami | A (limit) |

**Life-stage flags.** People who smoke or used to smoke must never be given beta-carotene supplements [2, 136, 137]. Pregnant women should not drink alcohol at all [1]. Men should avoid very high dairy intakes, because one review links high dairy to prostate cancer risk [78].

**Contested points.** In 2019, the NutriRECS panel suggested that adults continue their current red and processed meat intake. It was a weak recommendation based on low-certainty evidence, it carries a correction notice, and it conflicts with IARC and WCRF [75]. The full WCRF 2018 grading matrix was seen only in secondary form [80]. Body fatness is a convincing risk factor, so weight management matters indirectly.

## Life-stage summary: pregnancy, older age and plant-based diets reshape the targets most

| Population | Higher or special targets (verified) | Priority affordable foods | Key cautions |
|---|---|---|---|
| **Pregnancy** | Iron 27 mg; folate 600 µg DFE, plus a 400-800 µg folic acid supplement for anyone who could become pregnant, from at least 1 month before conception (USPSTF, as cited by DGA); iodine 220 µg; choline 450 mg; B12 2.6 µg; protein 71 g; zinc 11 mg; potassium 2,900 mg; calcium 1,000 mg (1,300 mg at ages 14-18); seafood 8-12 oz/week from low-mercury choices [1, 12, 81] | eggs (choline); beef, ground, 85% lean; lentils, dry; fortified breakfast cereal; salmon, canned; sardines, canned; tuna, light, canned; milk, low-fat; yogurt; salt, table, iodized | No alcohol [1]. Avoid king mackerel, marlin, orange roughy, shark, swordfish, bigeye tuna and Gulf tilefish; limit albacore to 1 serving/week [12]. Preformed vitamin A above 15,000 IU/day is linked to birth defects [135]: cap liver. Avoid unpasteurized milk and juice, raw sprouts and unpasteurized soft cheeses, and reheat deli meats and hot dogs to 165°F [1, 17]. Ask a provider about caffeine [19]. Many prenatal supplements lack iodine and choline [1] |
| **Lactation** | Iron 9 mg; folate 500 µg DFE; iodine 290 µg; choline 550 mg; B12 2.8 µg; protein 71 g; zinc 12 mg; seafood 8-12 oz/week [1] | Same as pregnancy; iodized salt (without adding more salt); fortified foods | Not drinking is safest; if drinking, at most 1 drink and wait at least 2 hours before nursing [1]. Caffeine about 300 mg/day or less [1]. Prenatal supplements may exceed iron needs [1]. Infants of vegan mothers may need B12 [1] |
| **Older adults (51+, 65+, 71+)** | Calcium 1,200 mg (women 51+, everyone 71+); vitamin D 800 IU at 71+ [81]; protein 1.0-1.2 g/kg (65+), at least 1.2 if active [90, 91]; B12 from fortified foods [1]; vitamin B6 1.5 mg (women 51+) and 1.7 mg (men 51+); iron falls to 8 mg for women 51+ [1]; fluids, since thirst declines [1, 92] | fortified breakfast cereal; milk, low-fat; soy milk, fortified; cottage cheese; eggs; salmon, canned with bones; beans, canned; water | Check kidney function before raising protein [96]. No restrictive diets; weight loss only with exercise [92]. Potassium salt substitutes need a kidney and medication check [22, 40]. Metformin and PPIs lower B12 [156, 157]. Supplements do not prevent fractures in healthy adults [82, 83] |
| **Vegans and vegetarians** | B12 from fortified foods or supplements [158]; iron possibly 1.8 times the RDA (about 32 mg for premenopausal women) [171]; attention to zinc, iodine, calcium, vitamin D and omega-3 [171, 1]; in pregnancy, ask a provider about iron, B12, choline, zinc, iodine and EPA/DHA [1]. Well-planned vegetarian and vegan diets are adequate at all life stages [158] | nutritional yeast, fortified; soy milk, fortified; tofu, firm, calcium-set; lentils, dry; chickpeas, canned; pumpkin seeds (zinc); walnuts; flaxseed, ground (ALA); salt, table, iodized; orange or red bell pepper with meals (vitamin C for iron) | Phytates lower iron and zinc absorption, and soaking, sprouting and fermenting reduce this [134]. Spinach calcium is poorly absorbed [132]. Soy and pea protein match whey for muscle gains [100] |
| **Athletes** | Protein 1.4-2.0 g/kg (benefit plateaus near 1.6) [160, 93]; carbohydrate 8-12 g/kg for heavy training; 1.2 g/kg/hour for fast refueling [161]; keep fluid loss below 2% of body mass [167]; caffeine 3-6 mg/kg before exercise [162]; vitamin C may prevent colds under heavy exertion [68] | milk, chocolate, low-fat; yogurt, Greek; eggs; peanut butter; rice, white; bananas; oats; potatoes; coffee, brewed; water, plus a homemade sports drink | Female and endurance athletes are at risk of iron deficiency [151]. Low energy availability (REDs) harms health and performance [172]. High-dose vitamin C plus E blunts training adaptations [164]. Nitrate and tart cherry are low-certainty [165, 166]. The 2,300 mg sodium cap may not fit heavy sweaters (unverified) |

## Cautions and trade-offs: the optimizer's guardrails

### Drug-nutrient interactions

| Interaction | What to do in Kirby | Grade | Sources |
|---|---|---|---|
| Grapefruit juice blocks intestinal CYP3A4, which raises blood levels of simvastatin, atorvastatin, nifedipine, cyclosporine, buspirone, budesonide and amiodarone. It reduces the effect of fexofenadine. Seville oranges, pomelos and tangelos may act similarly, and juice blends can contain grapefruit | Flag grapefruit, Seville orange, pomelo and tangelo for users on these drugs, and advise asking a pharmacist | A | [13] |
| Warfarin and vitamin K. Unstable INR was linked to low, variable vitamin K intake, and 150 µg/day of vitamin K improved INR stability | Do not tell users to avoid greens. Advise "keep vitamin K intake steady; tell your clinician before big changes" | B/C | [125] |
| Classic MAOIs (phenelzine, tranylcypromine, isocarboxazid, high-dose selegiline) and tyramine, which causes dose-related BP rises. Tyramine in modern foods is much lower, but levels vary | Use tyramine-food warnings only for users on these drugs | B | [126] |
| Calcium carbonate (1,200 mg) taken with levothyroxine lowered thyroid hormone levels | Show a timing note to separate calcium-rich foods and supplements from the dose | B | [127] |
| Licorice (at least 100 mg/day glycyrrhizic acid) raises BP by about 5.5 mmHg and lowers potassium. Case reports include deaths | Flag for people with hypertension and diuretic users | B | [128] |
| Potassium salt substitutes. They lowered stroke and CVD in a high-risk trial, but NIDDK tells people with CKD to avoid them | Block KCl substitutes and make potassium a clinician-set cap for users with CKD, or on ACE inhibitors, ARBs or potassium-sparing diuretics | A | [40, 22] |
| Metformin and PPIs/H2 blockers are linked to B12 deficiency | Suggest fortified B12 foods and discussing testing with a clinician | B | [156, 157] |
| Colloidal silver can impair absorption of some antibiotics and thyroxine, and causes argyria | Never suggest it | A | [26] |

### Contaminants

**Mercury** [A] [12]. FDA/EPA list seven species to avoid: king mackerel, marlin, orange roughy, shark, swordfish, Gulf of Mexico tilefish and bigeye tuna. Canned light tuna (including skipjack), salmon, sardines, pollock, cod, catfish, tilapia, shrimp and clams are "Best Choices". Albacore is a "Good Choice". In pregnancy or breastfeeding, the advice is 2-3 servings a week (4 oz each) from Best Choices, or 1 serving from Good Choices.

**Arsenic in rice** [A/B]. FDA set an action level of 100 ppb of inorganic arsenic for infant rice cereal (final guidance August 2020), and notes that fetuses, infants and children are especially vulnerable [14, 15]. Cooking rice in excess water cuts inorganic arsenic by about 40% (polished long-grain), 50% (brown) and 60% (parboiled). But it also strips 50-70% of the iron, folate, niacin and thiamin from enriched rice. Rinsing barely affects arsenic but washes out enrichment [B] [129]. A 12:1 water-to-rice ratio removed 57%, and percolating methods removed up to 85% [B] [130]. So Kirby should suggest excess-water cooking for brown or unenriched rice, deduct the lost nutrients for enriched white rice, and vary grains.

**Lead and cadmium** [A]. FDA's Closer to Zero program is reducing these in baby foods and announced draft cadmium action levels in October 2026 [16].

**Raw milk and unpasteurized juice** [A]. Raw milk can carry E. coli O157:H7, Salmonella, Listeria and other pathogens, and its health-benefit claims "do not withstand scrutiny". Pregnant women, older adults and immunocompromised people are most at risk [17]. Unpasteurized juices "can cause serious illness" [25].

### Upper-limit risks when stacking foods

A cost optimizer will favor cheap, nutrient-dense foods. Some of them reach upper limits fast:

- **Liver (preformed vitamin A).** Preformed vitamin A above 15,000 IU/day from food plus supplements was linked to 3.5 times the rate of cranial-neural-crest birth defects [B] [135]. The EFSA UL of 3,000 µg/day applies to preformed retinol only [2]. Cap liver for everyone, and tightly in pregnancy. The vitamin A content of liver per serving was not verified, so take it from FDC.
- **Seaweed and kelp (iodine).** One portion of whole macroalgae contained 128-62,400 µg of iodine, against an EFSA UL of 600 µg [B] [141, 2]. Hard-cap or exclude seaweed.
- **Brazil nuts (selenium).** Two nuts provided 20-84 µg of selenium, about a 4-fold range [B/C] [140]. With an EFSA UL of 255 µg [2], cap Brazil nuts at 1-2 a day.
- **Antioxidant supplements.** High doses raise mortality in low-bias trials (RR 1.04) [A] [139]. Beta-carotene raises lung cancer in smokers [A] [136, 137], and vitamin E raises prostate cancer [A] [138]. Never add them.
- **Niacin.** 2 g/day gave no cardiovascular benefit and caused diabetes, bleeding and infection [A] [142]. The EFSA nicotinic acid UL is 10 mg [2].
- **Calcium supplements.** They carry a contested heart-attack signal [B] [85, 86, 143] and raise kidney stone risk [131, 82]. Prefer food calcium.
- **Iron.** Hemochromatosis causes iron overload [A] [23]. EFSA sets a safe level of 40 mg/day [2], and the US UL is 45 mg/day [1].
- **Caffeine.** 400 mg/day or less for most adults; ask a provider in pregnancy; energy drinks are not advised for children and teens [A] [19].
- **Alcohol.** Never add alcohol to optimize nutrients. Show both the DGA cap and WHO's "no safe amount" position [A] [1, 4].

### Nutrient reference table (adults)

RDA/AI values come from DGA 2020-2025 Appendix 1, Table A1-2, which reproduces the National Academies DRIs [1]. Pregnancy and lactation values come from DGA Tables A1-3 and A1-4 [1], and calcium and vitamin D values from the IOM summary [81]. **EFSA ULs are all verified [2].** **US ULs were verified on 2026-11-28** against the National Academies DRI summary tables and the underlying report chapters [205], once those hosts became reachable. Every US value previously listed was correct. That check added the phosphorus and manganese ULs, the US copper and molybdenum ULs (the table previously showed only EFSA values for these), the selenium and adult iodine RDAs, and a corrected vitamin E scope. Protein, fiber, water and fatty acids still have no confirmed "no UL" statement, because the macronutrient report pages are images only.

| Nutrient (unit) | Basis | F 19-30 / 31-50 / 51+ | M 19-30 / 31-50 / 51+ | Pregnancy / Lactation | EFSA UL (verified) | US UL and status |
|---|---|---|---|---|---|---|
| Protein (g) | RDA | 46 / 46 / 46 | 56 / 56 / 56 | 71 / 71 | No UL | None set; not verified |
| Fiber (g) | 14 g/1,000 kcal | 28 / 25 / 22 | 34 / 31 / 28 | — | No UL | — |
| Calcium (mg) | RDA | 1,000 / 1,000 / 1,200 | 1,000 / 1,000 / 1,000 (1,200 at 71+) | 1,000 / 1,000 (ages 19-50) | 2,500 | 2,500 (19-50, incl. pregnancy/lactation), 2,000 (51+): **verified** [81, 205] |
| Iron (mg) | RDA | 18 / 18 / 8 | 8 / 8 / 8 | 27 / 9 | No UL; safe level 40 | 45: **verified** [1, 205] |
| Magnesium (mg) | RDA | 310 / 320 / 320 | 400 / 420 / 420 | — | 250 (supplements, water and added Mg only) | 350 (supplements/drugs only, not food or water): **verified** [205] |
| Phosphorus (mg) | RDA | 700 | 700 | — | Not listed | 4,000 (19-70), 3,000 (71+), 3,500 pregnancy, 4,000 lactation: **verified** [205] |
| Potassium (mg) | AI | 2,600 | 3,400 | 2,900 / 2,800 | No UL (insufficient data) | No UL can be established: **verified** [205] |
| Sodium (mg) | CDRR | 2,300 (ceiling) | 2,300 (ceiling) | — | No UL (insufficient data) | CDRR 2,300: **verified** [1]; WHO <2,000 [3] |
| Zinc (mg) | RDA | 8 | 11 | 11 / 12 | 25 | 40: **verified** [205] |
| Selenium (µg) | RDA | 55 [205] | 55 [205] | 60 / 70 [205] | 255 | 400: **verified** [205] |
| Iodine (µg) | RDA | 150 [205] | 150 [205] | 220 / 290 [1] | 600 | 1,100: **verified** [205] |
| Copper (mg) | — | Not verified | Not verified | — | 5 | 10: **verified** [205] |
| Vitamin A (µg RAE) | RDA | 700 | 900 | — | 3,000 (preformed retinol only) | 3,000 (preformed only): **verified** [205] |
| Vitamin D (IU) | RDA | 600 / 600 / 600 (800 at 71+) | 600 / 600 / 600 (800 at 71+) | 600 / 600 | 4,000 IU (100 µg) | 4,000 IU: **verified** [81] |
| Vitamin E (mg α-tocopherol) | RDA | 15 | 15 | — | 300 | 1,000 (synthetic/supplemental forms, from supplements or fortified foods): **verified** [205] |
| Vitamin C (mg) | RDA | 75 (+35 smokers) | 90 (+35 smokers) | — | No UL | 2,000: **verified** [205] |
| Niacin (mg) | RDA | 14 | 16 | — | Nicotinic acid 10; nicotinamide 900 | 35 (supplements and fortified foods): **verified** [205] |
| Vitamin B6 (mg) | RDA | 1.3 / 1.3 / 1.5 | 1.3 / 1.3 / 1.7 | — | 12 | 100: **verified** [205] (**conflicts with EFSA**) |
| Vitamin B12 (µg) | RDA | 2.4 | 2.4 | 2.6 / 2.8 | No UL | None established: **verified** [205] |
| Folate (µg DFE) | RDA | 400 | 400 | 600 / 500 | 1,000 (folic acid and 5-MTHF only) | 1,000 folic acid: **verified** [1] |
| Choline (mg) | AI | 425 | 550 | 450 / 550 | Not listed | 3,500: **verified** [205] |
| Vitamin K (µg) | AI | 90 | 120 | — | No UL | None established: **verified** [205] |
| Linoleic acid (g) | AI | 12 / 12 / 11 | 17 / 17 / 14 | — | — | — |
| ALA (g) | AI | 1.1 | 1.6 | — | — | — |
| Saturated fat and added sugars (% kcal) | DGA | <10 each | <10 each | — | No UL | DGA limits: **verified** [1] |
| Molybdenum / manganese (mg) | — | — | — | — | 0.6 (UL) / 8 (safe level) | Molybdenum 2, manganese 11: **verified** [205] |
| Water (L/day, total) | AI | 2.7 (ages 19-30) | 3.7 (ages 19-30) | — | — | No UL; secondary quotation [170] |

Three implementation rules follow from how the ULs are scoped. First, apply the magnesium, folate and niacin ULs to supplements and fortificants only, and the vitamin A UL to preformed retinol only, never to beta-carotene from plants [2]. Otherwise Kirby would wrongly penalize spinach and carrots. Second, treat sodium as a ceiling, and treat potassium as a floor except for users with CKD or on relevant medications, where it becomes a clinician-set cap [22]. Third, the B6 choice (EFSA 12 mg vs the US 100 mg) matters only for supplements and heavily fortified foods. Note also that the DGA's ALA row is mislabeled "Linoleic acid" in the source table.

### Condition-specific cautions

- **Allergens** [A]. Allergen exclusions should be hard constraints keyed to the nine major US allergens: milk, eggs, fish, crustacean shellfish, tree nuts, peanuts, wheat, soybeans and sesame [18].
- **CKD** [A]. A CKD flag turns potassium, phosphorus and sodium into caps, blocks high-protein defaults and blocks salt substitutes [22, 90].
- **Kidney stones** [A/B]. A stone flag should limit high-oxalate foods (nuts, peanuts, rhubarb, spinach, wheat bran), cap sodium, moderate animal protein, prefer food calcium over supplements and add fluid reminders [21, 119, 131]. High-oxalate juices such as leafy greens and beets pose a stone risk [25]. Oxalate should not be capped for general users.
- **Hemochromatosis** [A]. No iron-forward suggestions [23].
- **Smoking** [A]. No beta-carotene supplements [2, 27].
- **Energy drinks** [A]. Not for children and teens. Too much caffeine raises heart rate and BP and causes anxiety [19].
- **Phytates** [C]. They chelate minerals, and soaking, germination and fermentation reduce the effect. This matters most for vegans [134].
- **Gluten, lactose and FODMAPs.** Guidance on celiac disease, lactose intolerance and FODMAPs was not verified. Without a diagnosis, Kirby should not penalize wheat.

## Overhyped or not supported: claims Kirby should not make

| Claim | What the evidence shows | Grade | Sources |
|---|---|---|---|
| Detox diets and cleanses remove toxins or aid weight loss | No convincing evidence. Weight is regained. Harms include unpasteurized and high-oxalate juices, laxative dehydration and electrolyte imbalance. FDA and FTC have acted against such products | A | [25] |
| Colloidal silver treats disease | Not safe or effective for any condition; causes permanent argyria | A | [26] |
| Megadose antioxidants (beta-carotene, vitamin E, vitamin C) prevent disease | No mortality benefit; small harm in low-bias trials; cancer increases in ATBC, CARET and SELECT | A | [139, 136, 137, 138] |
| Coconut oil is heart-healthy or anti-inflammatory | Raises LDL about 10 mg/dL vs vegetable oils (less than butter does); no CRP benefit | A | [38, 144] |
| Collagen supplements reverse skin aging | Industry-independent and high-quality trials are null; the major meta-analyses contain reporting errors | B/C | [145, 110, 108, 109] |
| Apple cider vinegar controls blood sugar | Small, extremely heterogeneous effects across 9 small trials; no effect on LDL, HDL or insulin | C | [146] |
| B vitamins prevent cognitive decline | Homocysteine falls but cognitive aging does not change | A | [147] |
| The MIND diet prevents dementia | Observational link only; the 3-year RCT was null | B (null) | [187, 188] |
| Cocoa flavanols sharpen cognition | Null in two COSMOS trials; possible benefit only in poor-diet subgroups | B (null) / C | [191, 193, 194] |
| Fish-oil supplements prevent heart disease in healthy adults | VITAL and STRENGTH were null; REDUCE-IT applies only to a prescription EPA drug in a specific patient group | B | [48, 50, 49] |
| Fish oil or vitamin D prevents depression | VITAL-DEP and its sub-cohort were null | A/B | [185, 186] |
| Omega-3 cures dry eye | DREAM was null; umbrella review does not support it | A | [105, 106] |
| AREDS vitamins prevent AMD in healthy people | They treat intermediate AMD only; food cannot match the doses | A | [27] |
| Vitamin C prevents colds | Not in the general population (RR 0.97); shortens colds slightly | A | [68] |
| Vitamin D prevents respiratory infections | No longer significant in the 2025 meta-analysis | A | [70] |
| Zinc prevents colds | Not significant; high-dose lozenges may shorten colds, with side effects | A | [71] |
| Fermented foods or probiotics "boost immunity" or "balance the microbiome" | Hypothesis-generating only; probiotics proven only for antibiotic-associated diarrhea and C. difficile | C | [60, 61, 65, 66] |
| "Anti-inflammatory superfoods" | Only the overall pattern lowers CRP modestly; DII evidence is observational | B (pattern) / C (foods) | [56, 58] |
| Foods relieve stress (adaptogens, magnesium) | Poor-quality evidence in anxiety-prone groups only | C | [203] |
| Tart cherry, kiwi or magnesium fix sleep | Small, heterogeneous studies | C | [200, 201, 204] |
| Resistant starch transforms gut health | Meta-analysis "inconclusive" | C | [77] |
| Rank foods by glycemic index | Low to very low certainty; fiber is the better metric | C | [46] |
| Beet juice and nitrate boost athletic performance | No pooled effect in trained athletes | C | [166] |
| High-dose vitamin C and E aid training | They blunt mitochondrial adaptation | B | [164] |
| Calcium and vitamin D supplements prevent fractures in healthy adults | No benefit at ≤400 IU / ≤1,000 mg in postmenopausal women (USPSTF); VITAL null at 2,000 IU; more kidney stones | A/B | [82, 83] |
| Everyone needs "8 glasses of water a day" | No scientific support; all beverages and food water count | B | [169] |
| Raw milk has special health benefits | Not supported; real infection risk | A | [17] |

Kirby should not add any premium for "superfoods" in its cost function. Under the Dietary Supplement Health and Education Act (DSHEA), supplement structure/function claims must carry FDA's disclaimer, and only a drug may claim to "diagnose, treat, cure or prevent any disease" [A] [20]. Kirby's copy should describe foods by the nutrients they supply, not by cures. Alkaline diets, celery juice, raw water and "immune-boosting" claims were not evaluated against any fetched source (see Unverified claims).

## Conclusion: the evidence and the budget point the same way

The most useful finding for Kirby is that the evidence and cost line up. The best-evidenced levers for blood pressure, LDL, diabetes, colorectal cancer, diverticular disease and bone are dry legumes, oats and other whole grains, frozen vegetables, potatoes, bananas, peanuts, canned fish, milk and yogurt, soy foods and plain water. These are also among the cheapest sources of fiber, potassium, protein and calcium per dollar. This means Kirby can score on a small set of nutrient targets (fiber per 1,000 kcal, potassium, sodium ceiling, saturated-fat share, protein per kilogram, calcium, vitamin D, iron, B12) plus a few food-level rules (processed-meat minimization, seafood per week, sugary-drink swaps). It does not need a sprawling catalog of single-food "superpowers," and the mental-health, sleep and skin claims add little that the core pattern does not already deliver.

The harder design problem is defensive. The cheapest nutrient-dense items (liver, seaweed, Brazil nuts, enriched rice, potassium salt substitutes) are exactly the ones with upper-limit, contaminant or medication risks. And the supplement evidence repeatedly shows null or harmful effects in people who already get enough. Kirby's competitive edge is therefore its guardrails as much as its gains: hard caps scoped to the right sources, life-stage and condition flags that flip targets into ceilings, and copy that says "helps you meet your needs" rather than "boosts" or "cures." The most valuable next step is to verify the US Upper Limits against the National Academies tables before any of them is coded as a hard constraint.

## Unverified claims: everything the notes flagged, so nothing is dropped silently

The table lists every item that any notes file marked UNVERIFIED or listed as an unconfirmed gap. "Status" shows whether another notes file later confirmed the item from a fetched source, in which case the body of this report uses the verified version. All other items are excluded from the body and must be checked before Kirby relies on them.

| Statement | Reason not verified | Related dimension | Status |
|---|---|---|---|
| FDA qualified nut claim wording "1.5 oz of nuts per day" | Individual FDA letter not fetched | cardiovascular | Unverified |
| Qualifying amounts in FDA qualified claims for EPA+DHA, magnesium, whole grains, psyllium, yogurt | Letters not fetched; summary page returned 404 | cardiovascular; blood sugar | Unverified |
| Plant sterol esters 1.3 g/day and stanol esters 3.4 g/day (21 CFR 101.83) | Regulation text extraction cut off the leading digit | cardiovascular | Unverified (only "two servings at different times" verified) |
| 2 g/day free plant sterols for LDL lowering | Proposed rule / AHA-EAS figure not fetched | cardiovascular | Unverified |
| EFSA claim conditions: beta-glucan 3 g/day; plant sterols 1.5-3 g/day for 7-10% LDL lowering | EFSA journal and EU register unreachable | cardiovascular | Unverified |
| Details of the 2013 PREDIMED retraction (sites and households not individually randomized) | Retraction notice not fetched | cardiovascular; cognition | Partly verified: only the 2018 exclusion of 1,588 participants [33] |
| Lyon Diet Heart sample size (about 605) and ALA-enriched margarine | Not in fetched abstract | cardiovascular | Unverified |
| REDUCE-IT mineral-oil placebo controversy | Not in fetched abstract | cardiovascular | Unverified |
| ADA 2019 consensus and ADA Standards of Care 2025/2026 nutrition content | No abstract returned; not fetched | blood sugar | Unverified |
| 3 g beta-glucan is about 1.5 cups cooked oatmeal or 80-90 g dry oats (assumes about 4% beta-glucan) | Conversion is an inference | cardiovascular | Unverified |
| B12 needs of older adults and vegans | Not captured in one notes file | energy; cognition | **Verified elsewhere** [1, 158] |
| Athletes' higher sodium needs; sweat sodium replacement of 300-600 mg/hour | No source fetched | energy; cardiovascular | Unverified |
| Aune 2013 whole-grain and T2D dose-response meta-analysis | Did not return in search | blood sugar | Unverified |
| Size of psyllium's LDL-lowering effect | No meta-analysis fetched | cardiovascular | Unverified |
| NHLBI DASH serving targets | Not fetched | cardiovascular | Unverified |
| AHA 2021 Dietary Guidance; AHA omega-3 advisory (1-2 fish meals/week) | Not fetched | cardiovascular | Unverified |
| hs-CRP risk bands (<1, 1-3, >3 mg/L) | Not fetched | inflammation | Unverified |
| Saturated-fat-skeptic reviews (e.g., Astrup 2020 JACC) | Not fetched | cardiovascular | Unverified |
| Current FDA sodium Daily Value of 2,300 mg under the 2016 label rule | Not re-verified (regulation text still states 2,400 mg) | cardiovascular | Unverified (the DGA CDRR of 2,300 mg is verified [1]) |
| Peanut-specific LDL evidence | Nut meta-analysis covered tree nuts only | cardiovascular | Unverified |
| Legume-specific T2D meta-analysis; processed-meat T2D meta-analysis; magnesium and T2D meta-analysis; DPP diet details and DPPOS follow-up; GI/GL and HbA1c RCTs | Not fetched | blood sugar | Unverified |
| PREDIMED inflammatory-biomarker sub-studies; CANTOS-type inflammation trials; DII composition | Not fetched | inflammation | Unverified |
| Turmeric/curcumin, ginger, "superfood" berries, alkaline diets as anti-inflammatory | No source fetched | inflammation; overhyped | Unverified (no grade assignable) |
| Kidney-disease guideline on potassium-rich salt substitutes (inferred from SSaSS) | Guideline not fetched in that notes file | cardiovascular; kidney | **Verified elsewhere** (NIDDK CKD page) [22] |
| Vegetarian omega-3 and iron needs | Not fetched in that notes file | cardiovascular | Iron **verified elsewhere** [1, 171]; EPA/DHA for vegans (algal oil) unverified |
| US National Academies ULs: calcium 2,500/2,000; iron 45; magnesium 350 (supplements); zinc 40; selenium 400; iodine 1,100; preformed vitamin A 3,000; vitamin D 4,000 IU; vitamin E 1,000 (supplements); vitamin C 2,000; niacin 35 (supplements); B6 100; folate 1,000 (supplements); choline 3,500 | National Academies, ODS and NCBI unreachable | cautions | **Verified 2026-11-28** against NASEM DRI tables [205]; all values correct. Phosphorus (4,000 mg), manganese (11 mg), US copper (10 mg) and molybdenum (2 mg) ULs added. |
| Selenium RDA 55 µg; iodine RDA 150 µg | Not in DGA table; ODS unreachable | immune; cautions | Verified 2026-11-28 [205]: selenium 55 µg (60 pregnancy, 70 lactation); iodine 150 µg. |
| Agency guidance that warfarin users should keep vitamin K intake consistent | ODS 403 | cautions | Unverified (RCT evidence [125] verified) |
| Tetracycline/fluoroquinolone chelation timing with calcium, iron, dairy | No source fetched | cautions | Unverified |
| ACE inhibitor/ARB/spironolactone hyperkalemia agency guidance; SSaSS exclusion criteria | Not fetched | cautions; kidney | Unverified |
| Felodipine and the OATP mechanism with grapefruit; FDA licorice consumer page | Not on FDA page; licorice URLs 404 | cautions | Unverified |
| Iron and levothyroxine interaction | No source fetched | cautions | Unverified |
| CDC Listeria high-risk food list (deli meats, soft cheese, sprouts, smoked seafood) | CDC pages 403; FDA page 404 | cautions; pregnancy | Partly **verified elsewhere**: DGA pregnancy food-safety advice [1] |
| FDA lead action levels for baby food (10/20 ppb, January 2025) | Not confirmed from a fetched page | cautions | Unverified |
| Brown vs white rice inorganic arsenic content; variety differences | FDA page does not compare | cautions | Unverified |
| Pregnancy caffeine limit of 200 mg/day (ACOG/EFSA) | Not in any fetched source | sleep; cautions | Unverified (FDA/DGA say consult a provider) |
| Vitamin A content of beef liver per 3 oz | FDC not fetched | cautions | Unverified |
| Celiac, non-celiac gluten sensitivity, lactose intolerance and low-FODMAP guidance; gluten-free substitutes cost more and are less fortified | Not fetched | cautions; gut | Unverified |
| FASTER Act sesame labeling date (January 1, 2023) | Not confirmed | cautions | Unverified (sesame as the ninth allergen verified [18]) |
| Alkaline diet, celery juice, raw water, "superfoods", "immune boosting" | No fetched evidence | overhyped | Unverified |
| Whether DGA 2025-2030 supersedes the 2020-2025 values | Not checked | all | Unverified |
| Oxalate values of beets, Swiss chard, almonds | Not on fetched NIDDK list | kidney | Unverified |
| Vitamin C supplements and kidney stone risk | Not on fetched NIDDK page | kidney | Unverified |
| Vegetarian iron multiplier of 1.8 (primary IOM report) | Primary not fetched | energy | Verified 2026-11-28 from the primary IOM report [205]. |
| Documented selenosis cases from Brazil nuts | Not found | cautions | Unverified |
| FTC Health Products Compliance Guidance (2022) | Connection failed | overhyped | Unverified |
| Weyand 2023: 38.6% iron deficiency and 6.3% iron-deficiency anemia in US females 12-21 | Abstract not retrievable [173] | energy | Unverified |
| Heme vs non-heme absorption percentages (about 15-35% vs 2-20%) | Not fetched | energy | Unverified |
| Quantified inhibition of iron absorption by tea, coffee and calcium; ACSM 2016 iron guidance | Not fetched | energy | Unverified |
| B12 deficiency symptoms; IOM advice that adults over 50 use synthetic B12; 10-30% of older adults have atrophic gastritis; US B12 deficiency prevalence | Not fetched | energy; cognition | Unverified (DGA older-adult fortified-food advice verified [1]) |
| ACSM 2016 carbohydrate bands (3-5, 5-7, 6-10, 8-12 g/kg); protein 1.2-2.0 g/kg; 0.3 g/kg post-exercise; refueling 1.0-1.2 g/kg/h | ACSM full text unreachable | energy | Unverified (ISSN equivalents verified [160, 161]) |
| Sodium amounts for a homemade sports drink | Not fetched | energy | Unverified |
| Post-exercise rehydration of 125-150% of fluid lost; exercise-associated hyponatremia risk; EFSA water AI 2.5 L (men) / 2.0 L (women) | Not fetched | energy | Unverified |
| Low energy availability threshold of about 30 kcal/kg fat-free mass/day | Not in fetched abstract | energy | Unverified |
| Nitrate dose (about 6-8 mmol, 2-3 hours pre-exercise); creatine loading protocols; creatine content of foods | Not fetched | energy | Unverified |
| Blood sugar swings and fatigue in non-diabetic adults | Not searched | energy | Unverified |
| ACOG pregnancy guidance; DHA 200-300 mg/day in pregnancy; WHO/EFSA DRVs | ACOG unreachable; others not fetched | pregnancy | Unverified |
| Vitamin A UL of 3,000 µg and the liver caution in pregnancy | Not in that notes file | pregnancy | **Verified elsewhere** [2, 135] |
| ALA AI (1.1 g women, 1.6 g men) | Not extracted in that notes file | life stage | **Verified elsewhere** [1] |
| EU-authorized fiber claims: wheat bran fiber (at least 10 g/day, transit and fecal bulk); oat, barley and rye fiber; chicory inulin (12 g/day) | eur-lex and EFSA journal unreachable | gut | Unverified |
| DGA fiber goal of 14 g/1,000 kcal | Not fetched in that notes file | gut | **Verified elsewhere** [1] |
| van der Schoot 2022 fiber and constipation meta-analysis | Search failed | gut | Unverified |
| Ramp up fiber gradually with fluid | Standard advice, not fetched | gut | Unverified |
| Wastyk trial participants reached about 6 servings/day of fermented food | Only abstract read | gut | Unverified |
| EU claim that live yogurt cultures improve lactose digestion (at least 10^8 CFU/g) | Register unreachable | gut | Unverified |
| EU list of nutrients for "normal function of the immune system"; vitamin C 200 mg/day claim during intense exercise | Register unreachable | immune | Unverified |
| ODS values for vitamin C, D, zinc and selenium RDAs and ULs | ODS not accessed | immune | **Verified 2026-11-28** via NASEM tables [205] (ODS still unreachable). |
| Higher vitamin D deficiency risk in older adults and people with darker skin | Not fetched | immune | Unverified |
| IARC Monograph 114 figures: 18% higher CRC risk per 50 g/day processed meat; 17% per 100 g/day red meat; 22 experts from 10 countries; more than 800 studies; about 34,000 cancer deaths/year | iarc.who.int unreachable; Bouvard abstract empty | cancer | Partly verified 2026-11-28: "more than 800 studies" confirmed from the Monograph 114 abstract; 18%/17% figures, 22 experts and deaths estimate still unverified (one paper attributes the 18% figure to WCRF/AICR). |
| WCRF alcohol threshold (>30 g/day for colorectal); alcohol convincing for mouth, pharynx, larynx, esophagus, breast, liver and stomach cancers | Not fetched | cancer | Unverified |
| WCRF "limited-suggestive" conclusions for non-starchy vegetables, fruit, fish, vitamin C, vitamin D, multivitamins | Not fetched | cancer | Unverified |
| FDA claims on fiber-containing grain products and cancer (21 CFR 101.76); calcium and colorectal cancer qualified claim | Not fetched | cancer | Unverified |
| WCRF: sugar-sweetened drinks convincingly cause weight gain | Not fetched | cancer | Unverified |
| Probiotic supplement safety in pregnancy; avoiding unpasteurized fermented dairy | Not fetched | gut; pregnancy | Unverified |
| Exact wording of the WCRF 2018 grading matrix | Matrix PDF returned 404; seen via secondary summary only [80] | cancer | Unverified first-hand |
| Model claim wording and food eligibility in 21 CFR 101.72 (calcium, vitamin D, osteoporosis) | eCFR captcha | bone | Unverified (the claim's existence is verified [6]) |
| Vitamin K AI of 90 µg (women) / 120 µg (men) | ODS blocked in that notes file | bone | **Verified elsewhere** [1] |
| Bone Health & Osteoporosis Foundation recommendations | Site did not resolve | bone | Unverified |
| Calcium content per serving of foods | ODS blocked; use FDC | bone | Unverified |
| Counter-evidence on calcium supplements and CV risk (e.g., NOF/ASPC 2016) | Not fetched | bone | Unverified |
| Leucine threshold of about 2.5-3 g/meal and 25-30 g protein/meal as PROT-AGE/ESPEN statements | PROT-AGE says timing evidence insufficient | muscle | Unverified (ISSN's 700-3,000 mg leucine per serving verified [160]) |
| Moore 2015 per-meal breakpoints (0.40 vs 0.24 g/kg) | Abstract truncated | muscle | Unverified |
| EFSA protein reference intake of 0.83 g/kg | Not fetched | muscle | Unverified |
| Combining legumes and grains improves amino-acid profile | General knowledge | muscle | Unverified |
| AREDS2 secondary finding: lutein/zeaxanthin benefit in the lowest-intake quintile, and as a beta-carotene replacement | Abstract truncated | eye | Unverified |
| Cohort evidence on dietary lutein/zeaxanthin and AMD incidence; AREDS supplements' lack of effect on cataract | Not returned | eye | Unverified |
| Adult zinc UL of 40 mg (AREDS 80 mg = 2× UL) | ODS blocked | eye | Verified 2026-11-28: US zinc UL 40 mg [205]; AREDS 80 mg is twice the UL. |
| Prevalence of industry funding in collagen RCTs | Not in Grimes abstract | skin | Partly verified: industry-independent trials null [145] |
| Vitamin C RDA 75/90 mg and +35 mg for smokers | ODS blocked in that notes file | skin; immune | **Verified 2026-11-28**: smokers need 35 mg/day more [205]. |
| Sun protection dominates photoaging over diet | Stated in notes' takeaway without a fetched source | skin | Unverified |
| NHANES-type cohorts on vitamin C and skin wrinkling | Not fetched | skin | Unverified |
| AASLD 2023 targets: at least 5% weight loss for steatosis, 7-10% for steatohepatitis, at least 10% for fibrosis; AASLD statements on coffee, fructose, ultra-processed food, alcohol | Full text not retrievable | liver | Unverified |
| RCTs with hard liver outcomes for fructose restriction | Not fetched | liver | Unverified |
| KDOQI 2020 protein targets (0.55-0.6 g/kg/day; 0.28-0.43 with keto-analogs; 0.6-0.8 for diabetic CKD) | Abstract lacked numbers | kidney | Unverified |
| AUA targets: at least 2.5 L/day urine; calcium 1,000-1,200 mg/day for stone formers | Abstract lacked them | kidney | Unverified |
| "Take calcium with meals" to bind oxalate | Not on NIDDK page | kidney | Unverified |
| KDIGO guidance | Not fetched | kidney | Unverified |
| DGA statements on nutrients of public-health concern and older-adult protein shortfalls | DGA PDF too large in that notes session | bone; muscle | **Verified elsewhere** [1] |
| Pregnancy protein of +25 g/day or 1.1 g/kg | IOM not fetched | muscle; pregnancy | **Verified elsewhere** as 71 g/day [1] |
| Lancet Commission 2024 content: 14 modifiable risk factors (new: untreated vision loss, high LDL); about 45% of dementia preventable; alcohol above 21 UK units/week; 2020 report's 12 factors and 40% | thelancet.com 403; no abstract | cognition | Unverified |
| EFSA: DHA contributes to normal brain function at 250 mg/day; maternal DHA 200 mg/day on top of 250 mg EPA+DHA | EFSA opinion conclusions not read | cognition; pregnancy | Unverified |
| B12 malabsorption in adults 50+ (atrophic gastritis, PPIs, metformin) and NIA/NIH advice | Not fetched | cognition | Partly **verified elsewhere**: DGA [1]; PPI and metformin associations [156, 157] |
| Standard RDAs for B12, folate, B6, magnesium, vitamin D | Not fetched in that notes file | cognition; sleep | **Verified elsewhere** [1] |
| Heavy or late meals and sleep; Lin 2011 adult kiwifruit trial; milk/tryptophan RCTs; AASM or NIH sleep-diet guidance | Not retrieved | sleep | Unverified |
| Ashwagandha effect sizes and liver-injury reports (Bachour 2025) | Title only | stress | Unverified |
| PREDI-DEP results | Not found | mental health | Unverified |
| Published critiques of SMILES (e.g., Molendijk) | Not fetched | mental health | Unverified |
| EPA/DHA mg per serving of canned fish | Use FDC | mental health | Unverified |
| Cochrane review of omega-3 for depression (Appleton) | Not fetched | mental health | Unverified |
| DGA alcohol limits (≤2 drinks men, ≤1 women) | Not fetched in that notes file | cancer; sleep | **Verified elsewhere** [1] |
| Vegans' DHA/EPA from algal oil | Not fetched | mental health | Unverified |

## Sources

The sources below are deduplicated across all six notes files. The "Type" column uses the schema's six values, with a more precise label in parentheses where it applies.

### Guidelines and agency sources

| # | Title | Org / Authors | Year | URL | Type |
|---|---|---|---|---|---|
| 1 | Dietary Guidelines for Americans, 2020-2025 (incl. Appendix 1 nutrient goals, Ch. 5 pregnancy/lactation, Ch. 6 older adults) | USDA/HHS | 2020 | https://www.dietaryguidelines.gov/sites/default/files/2021-03/Dietary_Guidelines_for_Americans-2020-2025.pdf (also cited at https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf) | guideline |
| 2 | Overview on Tolerable Upper Intake Levels, Version 11 | EFSA NDA Panel / SCF | 2025 | https://www.efsa.europa.eu/sites/default/files/2024-05/ul-summary-report.pdf | agency |
| 3 | Salt reduction fact sheet | WHO | accessed 2026 | https://www.who.int/news-room/fact-sheets/detail/salt-reduction | agency |
| 4 | No level of alcohol consumption is safe for our health | WHO Europe | 2023 (amended 2026) | https://www.who.int/europe/news/item/04-01-2023-no-level-of-alcohol-consumption-is-safe-for-our-health | agency |
| 5 | Q&A: Carcinogenicity of the consumption of red meat and processed meat | WHO | 2015 (page current) | https://www.who.int/news-room/questions-and-answers/item/cancer-carcinogenicity-of-the-consumption-of-red-meat-and-processed-meat | agency |
| 6 | Authorized Health Claims That Meet the Significant Scientific Agreement Standard | US FDA | accessed 2026 | https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/authorized-health-claims-meet-significant-scientific-agreement-ssa-standard | agency |
| 7 | Qualified Health Claims: Letters of Enforcement Discretion | US FDA | accessed 2026 | https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/qualified-health-claims-letters-enforcement-discretion | agency |
| 8 | 21 CFR 101.81: Soluble fiber from certain foods and risk of CHD | US FDA (eCFR) | current text | https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101/subpart-E/section-101.81 | agency (regulation) |
| 9 | 21 CFR 101.82: Soy protein and risk of CHD | US FDA (eCFR) | current text | https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101/subpart-E/section-101.82 | agency (regulation) |
| 10 | 21 CFR 101.83: Plant sterol/stanol esters and risk of CHD | US FDA (eCFR) | current text | https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101/subpart-E/section-101.83 | agency (regulation) |
| 11 | 21 CFR 101.74: Sodium and hypertension | US FDA (eCFR) | current text | https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101/subpart-E/section-101.74 | agency (regulation) |
| 12 | Advice about Eating Fish | US FDA/EPA | 2021 (page 2024) | https://www.fda.gov/food/consumers/advice-about-eating-fish | guideline |
| 13 | Grapefruit Juice and Some Drugs Don't Mix | US FDA | 2021 | https://www.fda.gov/consumers/consumer-updates/grapefruit-juice-and-some-drugs-dont-mix | agency |
| 14 | FDA issues final guidance: action level for inorganic arsenic in infant rice cereals | US FDA | 2020 | https://www.fda.gov/food/cfsan-constituent-updates/fda-issues-final-guidance-industry-action-level-inorganic-arsenic-infant-rice-cereals | agency |
| 15 | Arsenic in Food | US FDA | current | https://www.fda.gov/food/environmental-contaminants-food/arsenic-food | agency |
| 16 | Closer to Zero: Reducing Childhood Exposure to Contaminants from Foods | US FDA | 2026 update | https://www.fda.gov/food/environmental-contaminants-food/closer-zero-reducing-childhood-exposure-contaminants-foods | agency |
| 17 | Raw Milk Misconceptions and the Danger of Raw Milk Consumption | US FDA | 2024 | https://www.fda.gov/food/buy-store-serve-safe-food/raw-milk-misconceptions-and-danger-raw-milk-consumption | agency |
| 18 | Food Allergies | US FDA | current | https://www.fda.gov/food/food-labeling-nutrition/food-allergies | agency |
| 19 | Spilling the Beans: How Much Caffeine Is Too Much? | US FDA | 2024 | https://www.fda.gov/consumers/consumer-updates/spilling-beans-how-much-caffeine-too-much | agency |
| 20 | Structure/Function Claims | US FDA | current | https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/structurefunction-claims | agency |
| 21 | Eating, Diet, & Nutrition for Kidney Stones | NIDDK | 2017 (accessed 2026) | https://www.niddk.nih.gov/health-information/urologic-diseases/kidney-stones/eating-diet-nutrition | agency |
| 22 | Eating Right for Chronic Kidney Disease | NIDDK | current | https://www.niddk.nih.gov/health-information/kidney-disease/chronic-kidney-disease-ckd/eating-nutrition | agency |
| 23 | Hemochromatosis | NIDDK | current | https://www.niddk.nih.gov/health-information/liver-disease/hemochromatosis | agency |
| 24 | Eating, Diet, & Nutrition for NAFLD & NASH | NIDDK | 2021 | https://www.niddk.nih.gov/health-information/liver-disease/nafld-nash/eating-diet-nutrition | agency |
| 25 | Detoxes and Cleanses: What You Need To Know | NCCIH | 2025 | https://www.nccih.nih.gov/health/detoxes-and-cleanses-what-you-need-to-know | agency |
| 26 | Colloidal Silver | NCCIH | current | https://www.nccih.nih.gov/health/colloidal-silver | agency |
| 27 | AREDS/AREDS2 Supplements for Age-Related Macular Degeneration | National Eye Institute | 2021 | https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/age-related-macular-degeneration/nutritional-supplements-age-related-macular-degeneration | agency |
| 28 | Limit red and processed meat (evidence for our recommendations) | World Cancer Research Fund | current | https://www.wcrf.org/research-policy/evidence-for-our-recommendations/limit-red-processed-meat/ | guideline |
| 29 | Bowel cancer: causes | World Cancer Research Fund | current (c. 2026) | https://www.wcrf.org/preventing-cancer/cancer-types/bowel-cancer/causes/ | guideline |

### Cardiometabolic and inflammation

| # | Title | Org / Authors | Year | URL | Type |
|---|---|---|---|---|---|
| 30 | A clinical trial of the effects of dietary patterns on blood pressure (DASH) | Appel et al., NEJM | 1997 | https://europepmc.org/article/MED/9099655 | RCT |
| 31 | Effects on blood pressure of reduced dietary sodium and the DASH diet | Sacks et al., NEJM | 2001 | https://europepmc.org/article/MED/11136953 | RCT |
| 32 | OmniHeart randomized trial | Appel et al., JAMA | 2005 | https://europepmc.org/article/MED/16287956 | RCT |
| 33 | Primary prevention of CVD with a Mediterranean diet supplemented with EVOO or nuts (republished) | Estruch et al., NEJM | 2018 | https://europepmc.org/article/MED/29897866 | RCT |
| 34 | Correspondence on the republished PREDIMED trial | Correia, NEJM | 2018 | https://europepmc.org/article/MED/30285331 | review (correspondence) |
| 35 | Lyon Diet Heart Study final report | de Lorgeril et al., Circulation | 1999 | https://europepmc.org/article/MED/9989963 | RCT |
| 36 | Reduction in saturated fat intake for cardiovascular disease | Hooper et al., Cochrane | 2020 | https://europepmc.org/article/MED/32827219 | meta-analysis |
| 37 | Dietary fats and cardiovascular disease: AHA Presidential Advisory | Sacks et al., AHA / Circulation | 2017 | https://europepmc.org/article/MED/28620111 | guideline |
| 38 | Effect of coconut oil consumption on cardiovascular risk factors | Neelakantan, Seah, van Dam, Circulation | 2020 | https://europepmc.org/article/MED/31928080 | meta-analysis |
| 39 | Dietary cholesterol and cardiovascular risk: AHA Science Advisory | Carson et al., AHA / Circulation | 2020 | https://europepmc.org/article/MED/31838890 | guideline |
| 40 | Effect of salt substitution on cardiovascular events and death (SSaSS) | Neal et al., NEJM | 2021 | https://europepmc.org/article/MED/34459569 | RCT (cluster) |
| 41 | 24-hour urinary sodium and potassium excretion and cardiovascular risk | Ma et al., NEJM | 2022 | https://europepmc.org/article/MED/34767706 | cohort |
| 42 | Urinary sodium excretion, BP, CVD and mortality (PURE) | Mente et al., Lancet | 2018 | https://europepmc.org/article/MED/30129465 | cohort |
| 43 | Effect of oat beta-glucan on LDL-C, non-HDL-C and apoB | Ho et al., Br J Nutr | 2016 | https://europepmc.org/article/MED/27724985 | meta-analysis |
| 44 | Effects of tree nuts on blood lipids, apolipoproteins, and BP | Del Gobbo et al., AJCN | 2015 | https://europepmc.org/article/MED/26561616 | meta-analysis |
| 45 | Meta-analysis of 46 studies identified by the FDA: soy protein decreases LDL | Blanco Mejia et al., J Nutr | 2019 | https://europepmc.org/article/MED/31006811 | meta-analysis |
| 46 | Carbohydrate quality and human health: systematic reviews and meta-analyses | Reynolds A, Mann J, Cummings J et al., Lancet (WHO-commissioned) | 2019 | https://europepmc.org/article/MED/30638909 | meta-analysis |
| 47 | Whole grain consumption and risk of CVD, cancer, and mortality | Aune et al., BMJ | 2016 | https://europepmc.org/article/MED/27301975 | meta-analysis |
| 48 | Marine n-3 fatty acids and prevention of CVD and cancer (VITAL) | Manson et al., NEJM | 2019 | https://europepmc.org/article/MED/30415637 | RCT |
| 49 | Cardiovascular risk reduction with icosapent ethyl (REDUCE-IT) | Bhatt et al., NEJM | 2019 | https://europepmc.org/article/MED/30415628 | RCT |
| 50 | Effect of high-dose omega-3 vs corn oil on major CV events (STRENGTH) | Nicholls et al., JAMA | 2020 | https://europepmc.org/article/MED/33190147 | RCT |
| 51 | Effect of omega-3 fatty acids on cardiovascular outcomes | Khan et al., EClinicalMedicine | 2021 | https://europepmc.org/article/MED/34505026 | meta-analysis |
| 52 | Reduction in the incidence of T2D with lifestyle intervention or metformin (DPP) | Knowler et al., NEJM | 2002 | https://europepmc.org/article/MED/11832527 | RCT |
| 53 | Consumption of SSBs, artificially sweetened beverages, and fruit juice and incidence of T2D | Imamura et al., BMJ (indexed Br J Sports Med 2016) | 2015 | https://europepmc.org/article/MED/27044603 | meta-analysis |
| 54 | Red meat intake and risk of T2D in US females and males | Gu et al., AJCN | 2023 | https://europepmc.org/article/MED/38044023 | cohort |
| 55 | Nutrition therapy for adults with diabetes or prediabetes (content not verified) | Evert et al., ADA / Diabetes Care | 2019 | https://europepmc.org/article/MED/31000505 | guideline |
| 56 | Mediterranean dietary pattern, inflammation and endothelial function | Schwingshackl & Hoffmann, Nutr Metab Cardiovasc Dis | 2014 | https://europepmc.org/article/MED/24787907 | meta-analysis |
| 57 | Dose-dependent effects of omega-3 on CRP in cardiometabolic disorders | Amlashi et al., Inflammopharmacology | 2025 | https://europepmc.org/article/MED/40263171 | meta-analysis |
| 58 | Dietary inflammatory index and cardiovascular risk and mortality | Ni et al., Front Cardiovasc Med | 2025 | https://europepmc.org/article/MED/41357093 | meta-analysis (cohorts) |
| 59 | Microbiome-mediated effects of the Mediterranean diet on inflammation | Bailey & Holscher, Adv Nutr | 2018 | https://europepmc.org/article/MED/29767701 | review |

### Gut, immune and cancer

| # | Title | Org / Authors | Year | URL | Type |
|---|---|---|---|---|---|
| 60 | Gut-microbiota-targeted diets modulate human immune status | Wastyk HC ... Sonnenburg JL, Cell | 2021 | https://europepmc.org/article/MED/34256014 | RCT |
| 61 | ISAPP consensus statement on fermented foods | Marco ML et al., Nat Rev Gastroenterol Hepatol | 2021 | https://europepmc.org/article/MED/33398112 | review (consensus) |
| 62 | ISAPP consensus statement on the term probiotic | Hill C et al., Nat Rev Gastroenterol Hepatol | 2014 | https://europepmc.org/article/MED/24912386 | review (consensus) |
| 63 | ISAPP consensus statement on prebiotics | Gibson GR et al., Nat Rev Gastroenterol Hepatol | 2017 | https://europepmc.org/article/MED/28611480 | review (consensus) |
| 64 | ISAPP consensus statement on postbiotics | Salminen S et al. | 2021 | https://europepmc.org/article/MED/33948025 | review (consensus) |
| 65 | Probiotics for the prevention of C. difficile-associated diarrhea in adults and children | Esmaeilinezhad Z ... Johnston BC, Cochrane | 2025 | https://europepmc.org/article/MED/40931979 | meta-analysis |
| 66 | Probiotics for the prevention of pediatric antibiotic-associated diarrhea | Guo Q, Goldenberg JZ et al., Cochrane | 2019 | https://europepmc.org/article/MED/31039287 | meta-analysis |
| 67 | Dietary fibre intake and the risk of diverticular disease | Aune D, Sen A, Norat T, Riboli E, Eur J Nutr | 2020 | https://europepmc.org/article/MED/31037341 | meta-analysis (cohorts) |
| 68 | Vitamin C for preventing and treating the common cold | Hemilä H, Chalker E, Cochrane | 2013 | https://europepmc.org/article/MED/23440782 | meta-analysis |
| 69 | Vitamin D supplementation to prevent acute respiratory tract infections: IPD meta-analysis | Martineau AR et al., BMJ | 2017 | https://europepmc.org/article/MED/28202713 | meta-analysis |
| 70 | Vitamin D supplementation to prevent acute respiratory infections: updated meta-analysis | Jolliffe DA et al., Lancet Diabetes Endocrinol | 2025 | https://europepmc.org/article/MED/39993397 | meta-analysis |
| 71 | Zinc for prevention and treatment of the common cold | Nault D et al., Cochrane | 2024 | https://europepmc.org/article/MED/38719213 | meta-analysis |
| 72 | Carcinogenicity of consumption of red and processed meat (IARC Monograph 114 summary) | Bouvard V et al., Lancet Oncol | 2015 | https://europepmc.org/article/MED/26514947 | agency (metadata only) |
| 73 | Foods and beverages and colorectal cancer risk: WCRF/AICR Continuous Update Project | Vieira AR et al., Ann Oncol | 2017 | https://europepmc.org/article/MED/28407090 | meta-analysis (cohorts) |
| 74 | Dietary fibre, whole grains, and risk of colorectal cancer | Aune D et al., BMJ | 2011 | https://europepmc.org/article/MED/22074852 | meta-analysis (cohorts) |
| 75 | NutriRECS red and processed meat guideline | Johnston BC et al., Ann Intern Med | 2019 | https://europepmc.org/article/MED/31569235 | guideline |
| 76 | Combination of dietary fibers in functional constipation (MNS-36) | Di Minno A et al., Food Sci Nutr | 2026 | https://europepmc.org/article/MED/42369644 | RCT (small) |
| 77 | Effects of resistant starch in adults with metabolic syndrome risk factors | Lin X et al., Front Nutr | 2025 | https://europepmc.org/article/MED/41080169 | meta-analysis |
| 78 | Review of dairy dose-response evidence incl. prostate cancer (descriptive title) | Mateus et al. | 2025 | https://europepmc.org/article/MED/40282821 | review |
| 79 | Commentary on vitamin C (states US RDA 90/75 mg) | Hemilä H | 2026 | https://europepmc.org/article/MED/41424103 | review (commentary) |
| 80 | WCRF/AICR 2018 Third Expert Report grading matrix (secondary table) | via PMC table link | 2018 (secondary) | https://pmc.ncbi.nlm.nih.gov/articles/PMC7317613/table/tbl3 | review (secondary summary; not fetched first-hand) |

### Healthy aging and body systems

| # | Title | Org / Authors | Year | URL | Type |
|---|---|---|---|---|---|
| 81 | The 2011 report on dietary reference intakes for calcium and vitamin D from the IOM: what clinicians need to know | Ross AC, Manson JE et al. (IOM committee) | 2011 | https://europepmc.org/article/MED/21118827 | guideline |
| 82 | Vitamin D, calcium, or combined supplementation for primary prevention of fractures (USPSTF) | USPSTF (Grossman DC et al.), JAMA | 2018 | https://europepmc.org/article/MED/29677309 | guideline |
| 83 | Supplemental vitamin D and incident fractures in midlife and older adults (VITAL) | LeBoff MS et al., NEJM | 2022 | https://europepmc.org/article/MED/35939577 | RCT |
| 84 | Calcium intake and risk of fracture: systematic review | Bolland MJ et al., BMJ | 2015 | https://europepmc.org/article/MED/26420387 | meta-analysis |
| 85 | Effect of calcium supplements on risk of MI and CV events | Bolland MJ et al., BMJ | 2010 | https://europepmc.org/article/MED/20671013 | meta-analysis |
| 86 | Calcium supplements with or without vitamin D and CV events: WHI reanalysis and meta-analysis | Bolland MJ et al., BMJ | 2011 | https://europepmc.org/article/MED/21505219 | meta-analysis |
| 87 | Dietary protein and bone health: SR/MA from the National Osteoporosis Foundation | Shams-White MM et al., AJCN | 2017 | https://europepmc.org/article/MED/28404575 | meta-analysis |
| 88 | Dietary vitamin K intake and fracture risk: dose-response meta-analysis | Haghighat MML et al., Curr Rheumatol Rev | 2026 | https://europepmc.org/article/MED/40947710 | meta-analysis |
| 89 | Effect of vitamin K on BMD and fracture risk in adults | Salma et al., Biomedicines | 2022 | https://europepmc.org/article/MED/35625785 | meta-analysis |
| 90 | Evidence-based recommendations for optimal dietary protein intake in older people (PROT-AGE) | Bauer J et al., JAMDA | 2013 | https://europepmc.org/article/MED/23867520 | guideline (expert position) |
| 91 | Protein intake and exercise for optimal muscle function with aging: ESPEN Expert Group | Deutz NE et al., Clin Nutr | 2014 | https://europepmc.org/article/MED/24814383 | guideline |
| 92 | ESPEN guideline on clinical nutrition and hydration in geriatrics | Volkert D et al., Clin Nutr | 2019 | https://europepmc.org/article/MED/30005900 | guideline |
| 93 | Protein supplementation and resistance-training-induced gains: SR, MA and meta-regression | Morton RW et al., BJSM | 2018 | https://europepmc.org/article/MED/28698222 | meta-analysis |
| 94 | Dietary protein distribution positively influences 24-h muscle protein synthesis | Mamerow MM et al., J Nutr | 2014 | https://europepmc.org/article/MED/24477298 | RCT (crossover, n=8) |
| 95 | Protein ingestion to stimulate MPS requires greater relative intakes in older vs younger men | Moore DR et al., J Gerontol A | 2015 | https://europepmc.org/article/MED/25056502 | review (pooled analysis) |
| 96 | Role of dietary protein in the sarcopenia of aging | Paddon-Jones D et al., AJCN | 2008 | https://europepmc.org/article/MED/18469288 | review |
| 97 | Sarcopenia: revised European consensus on definition and diagnosis (EWGSOP2) | Cruz-Jentoft AJ et al., Age Ageing | 2019 | https://europepmc.org/article/MED/30312372 | guideline |
| 98 | Age-related anabolic resistance and post-absorptive MPS | Kristiansen JB et al., Front Physiol | 2026 | https://europepmc.org/article/MED/42326998 | meta-analysis |
| 99 | Exercise and nutritional interventions for sarcopenia-related fall prevention: umbrella review | Dharmansyah D et al., J Nutr Health Aging | 2026 | https://europepmc.org/article/MED/42208412 | meta-analysis (umbrella review) |
| 100 | Plant-based vs whey protein supplementation in untrained adults doing resistance training | Callegari IOM et al., JISSN | 2026 | https://europepmc.org/article/MED/42954267 | meta-analysis |
| 101 | AREDS Report No. 8: high-dose vitamins C, E, beta-carotene and zinc for AMD | AREDS Research Group, Arch Ophthalmol | 2001 | https://europepmc.org/article/MED/11594942 | RCT |
| 102 | Lutein + zeaxanthin and omega-3 fatty acids for AMD (AREDS2) | AREDS2 Research Group, JAMA | 2013 | https://europepmc.org/article/MED/23644932 | RCT |
| 103 | Dose-response meta-analysis of dietary lutein and zeaxanthin intake and age-related cataract | Ma L et al., Graefes Arch | 2014 | https://europepmc.org/article/MED/24150707 | meta-analysis (cohorts) |
| 104 | Lutein and zeaxanthin status and risk of age-related cataract | Liu XH et al., Nutrients | 2014 | https://europepmc.org/article/MED/24451312 | meta-analysis |
| 105 | n-3 fatty acid supplementation for the treatment of dry eye disease (DREAM) | DREAM Research Group (Asbell PA et al.), NEJM | 2018 | https://europepmc.org/article/MED/29652551 | RCT |
| 106 | Omega-3 and PUFA interventions for dry eye: umbrella review | Joshi D, Merchant N, Medicina | 2026 | https://europepmc.org/article/MED/43091673 | meta-analysis (umbrella review) |
| 107 | The roles of vitamin C in skin health | Pullar JM, Carr AC, Vissers MCM, Nutrients | 2017 | https://europepmc.org/article/MED/28805671 | review |
| 108 | Effects of hydrolyzed collagen supplementation on skin aging | de Miranda RB et al., Int J Dermatol | 2021 | https://europepmc.org/article/MED/33742704 | meta-analysis |
| 109 | Oral collagen peptides and skin rejuvenation: updated SR/MA of RCTs | Batool A et al., J Cosmet Dermatol | 2026 | https://europepmc.org/article/MED/43047141 | meta-analysis |
| 110 | Hydrolyzed collagen for skin aging meta-analyses are unreliable | Grimes DR, Mahto A, J Cosmet Dermatol | 2026 | https://europepmc.org/article/MED/43047302 | review (methodological re-analysis) |
| 111 | AASLD Practice Guidance on the clinical assessment and management of NAFLD (content not retrievable) | Rinella ME et al., Hepatology | 2023 | https://europepmc.org/article/MED/36727674 | guideline |
| 112 | EASL-EASD-EASO Clinical Practice Guidelines on the management of MASLD | EASL/EASD/EASO, J Hepatol | 2024 | https://europepmc.org/article/MED/38851997 | guideline |
| 113 | Weight loss through lifestyle modification significantly reduces features of NASH | Vilar-Gomez E et al., Gastroenterology | 2015 | https://europepmc.org/article/MED/25865049 | cohort (paired biopsies) |
| 114 | Effects of Mediterranean diet in NAFLD: SR/MA of RCTs | Kawaguchi T et al., Semin Liver Dis | 2021 | https://europepmc.org/article/MED/34147036 | meta-analysis |
| 115 | Does the Mediterranean diet affect lipid profile, central obesity and liver enzymes in NAFLD? | Del Bo' C et al., Nutrients | 2023 | https://europepmc.org/article/MED/37242133 | meta-analysis |
| 116 | Coffee consumption and risk of NAFLD | Wijarnpreecha K et al., Eur J Gastroenterol Hepatol | 2017 | https://europepmc.org/article/MED/27824642 | meta-analysis (observational) |
| 117 | Systematic review and dose-response meta-analysis of coffee dose and NAFLD | Chen YP et al., Clin Nutr | 2019 | https://europepmc.org/article/MED/30573353 | meta-analysis (observational) |
| 118 | Effect of coffee and coffee extract on liver function tests in NAFLD: SR/MA of RCTs | Sayedi M et al., Gastroenterol Hepatol Bed Bench | 2025 | https://europepmc.org/article/MED/41777919 | meta-analysis |
| 119 | Comparison of two diets for the prevention of recurrent stones in idiopathic hypercalciuria | Borghi L et al., NEJM | 2002 | https://europepmc.org/article/MED/11784873 | RCT |
| 120 | Medical management of kidney stones: AUA guideline | Pearle MS et al., J Urol | 2014 | https://europepmc.org/article/MED/24857648 | guideline |
| 121 | Kidney function does not differ between healthy adults on higher- vs lower-protein diets: SR/MA | Devries MC et al., J Nutr | 2018 | https://europepmc.org/article/MED/30383278 | meta-analysis |
| 122 | KDOQI Clinical Practice Guideline for Nutrition in CKD: 2020 Update | Ikizler TA et al. (NKF / Academy of Nutrition and Dietetics), AJKD | 2020 | https://europepmc.org/article/MED/32829751 | guideline |
| 123 | High-protein intake impact on kidney function across the lifespan | Jacuńska J et al., Nutrients | 2026 | https://europepmc.org/article/MED/42884660 | review |
| 124 | Management of postmenopausal osteoporosis | Reid IR, Bolland MJ, Endocr Rev | 2026 | https://europepmc.org/article/MED/41742825 | review |

### Cautions, limits and overhyped claims

| # | Title | Org / Authors | Year | URL | Type |
|---|---|---|---|---|---|
| 125 | Vitamin K supplementation and warfarin stability | Sconce et al., Blood | 2007 | https://europepmc.org/article/MED/17110451 | RCT |
| 126 | The Prescriber's Guide to the MAOI Diet | Van den Eynde, Gillman, Blackwell | 2022 | https://europepmc.org/article/MED/35721816 | review |
| 127 | Calcium carbonate and levothyroxine | Singh, Singh, Hershman, JAMA | 2000 | https://europepmc.org/article/MED/10838651 | cohort (prospective + in vitro) |
| 128 | Licorice, hypertension, hypokalaemia | Penninkilampi et al., J Hum Hypertens | 2017 | https://europepmc.org/article/MED/28660884 | meta-analysis |
| 129 | Cooking rice in excess water | Gray et al. (FDA), Food Addit Contam | 2016 | https://europepmc.org/article/MED/26515534 | review (lab study) |
| 130 | Percolating cooking water for arsenic | Carey et al., PLoS One | 2015 | https://europepmc.org/article/MED/26200355 | review (lab study) |
| 131 | Dietary vs supplemental calcium and stones (Nurses' Health Study) | Curhan et al., Ann Intern Med | 1997 | https://europepmc.org/article/MED/9092314 | cohort |
| 132 | Spinach oxalate bioavailability | Brogren & Savage | 2003 | https://europepmc.org/article/MED/12810415 | review (small lab/trial) |
| 133 | Mg absorption spinach vs kale | Bohn et al., Br J Nutr | 2004 | https://europepmc.org/article/MED/15035687 | RCT (small crossover) |
| 134 | Phytic acid in legumes | Urbano et al., J Physiol Biochem | 2000 | https://europepmc.org/article/MED/11198165 | review |
| 135 | Teratogenicity of high vitamin A intake | Rothman et al., NEJM | 1995 | https://europepmc.org/article/MED/7477116 | cohort |
| 136 | Vitamin E/beta-carotene and lung cancer in smokers (ATBC) | ATBC Study Group, NEJM | 1994 | https://europepmc.org/article/MED/8127329 | RCT |
| 137 | Beta-carotene + vitamin A (CARET) | Omenn et al., NEJM | 1996 | https://europepmc.org/article/MED/8602180 | RCT |
| 138 | Vitamin E and prostate cancer (SELECT) | Klein et al., JAMA | 2011 | https://europepmc.org/article/MED/21990298 | RCT |
| 139 | Antioxidant supplements for prevention of mortality | Bjelakovic et al., Cochrane | 2012 | https://europepmc.org/article/MED/22419320 | meta-analysis |
| 140 | Brazil nuts and selenium status | Thomson et al., AJCN | 2008 | https://europepmc.org/article/MED/18258628 | RCT |
| 141 | Kelp/seaweed iodine content | Aakre et al., Food Nutr Res | 2021 | https://europepmc.org/article/MED/33889064 | review (analytical survey) |
| 142 | Niacin/laropiprant adverse effects (HPS2-THRIVE) | Haynes et al., Clin Ther | 2019 | https://europepmc.org/article/MED/31447131 | RCT |
| 143 | Calcium supplements and CVD | Myung et al., Nutrients | 2021 | https://europepmc.org/article/MED/33530332 | meta-analysis |
| 144 | Coconut oil consumption review | Eyres et al., Nutr Rev | 2016 | https://europepmc.org/article/MED/26946252 | review |
| 145 | Collagen supplements and skin aging | Myung & Park, Am J Med | 2025 | https://europepmc.org/article/MED/40324552 | meta-analysis |
| 146 | Apple cider vinegar, lipids and glycemia | Hadi et al., BMC Complement Med Ther | 2021 | https://europepmc.org/article/MED/34187442 | meta-analysis |
| 147 | B vitamins and cognitive aging | Clarke et al., AJCN | 2014 | https://europepmc.org/article/MED/24965307 | meta-analysis |

### Energy, performance and life stages

| # | Title | Org / Authors | Year | URL | Type |
|---|---|---|---|---|---|
| 148 | Effect of iron supplementation on fatigue in nonanemic menstruating women with low ferritin | Vaucher P, Druais PL, Waldvogel S, Favrat B, CMAJ | 2012 | https://europepmc.org/article/MED/22777991 | RCT |
| 149 | Daily iron supplementation for improving anaemia, iron status and health in menstruating women | Low MS et al., Cochrane | 2016 | https://europepmc.org/article/MED/27087396 | meta-analysis |
| 150 | Efficacy of iron supplementation on fatigue and physical capacity in non-anaemic iron-deficient adults | Houston BL et al., BMJ Open | 2018 | https://europepmc.org/article/MED/29626044 | meta-analysis |
| 151 | Iron considerations for the athlete: a narrative review | Sim M et al., Eur J Appl Physiol | 2019 | https://europepmc.org/article/MED/31055680 | review |
| 152 | Parenteral or oral iron on fatigue, sleep, QoL and RLS in iron-deficient blood donors (IronWoMan) | Macher S et al., Nutrients | 2020 | https://europepmc.org/article/MED/32380660 | RCT (secondary analysis) |
| 153 | Operational implications of donor behaviors following enrollment in STRIDE | Cable RG et al., Transfusion | 2017 | https://europepmc.org/article/MED/28703859 | RCT |
| 154 | Iron deficiency in the United States: limitations in guidelines, data, and monitoring of disparities | Jefferds MED et al. (CDC authors), Am J Public Health | 2022 | https://europepmc.org/article/MED/36288529 | review (agency authors) |
| 155 | Pedrazzini 2014 on iron deficiency in blood donors (descriptive title) | Pedrazzini et al., Vox Sang | 2014 | https://europepmc.org/article/MED/24329401 | review (type not recorded) |
| 156 | Long-term metformin use and vitamin B12 deficiency in the DPP Outcomes Study | Aroda VR et al., JCEM | 2016 | https://europepmc.org/article/MED/26900641 | RCT (with cohort follow-up) |
| 157 | Proton pump inhibitor and H2 receptor antagonist use and vitamin B12 deficiency | Lam JR et al., JAMA | 2013 | https://europepmc.org/article/MED/24327038 | cohort (case-control) |
| 158 | Position of the Academy of Nutrition and Dietetics: Vegetarian Diets | Melina V, Craig W, Levin S, JAND | 2016 | https://europepmc.org/article/MED/27886704 | guideline |
| 159 | Nutrition and Athletic Performance (ACSM/AND/DC joint position) | Thomas DT, Erdman KA, Burke LM | 2016 | https://europepmc.org/article/MED/26891166 | guideline (abstract only) |
| 160 | ISSN Position Stand: protein and exercise | Jäger R et al., JISSN | 2017 | https://europepmc.org/article/MED/28642676 | guideline (position stand) |
| 161 | ISSN position stand: nutrient timing | Kerksick CM et al., JISSN | 2017 | https://europepmc.org/article/PMC/PMC5596471 | guideline (position stand) |
| 162 | ISSN position stand: caffeine and exercise performance | Guest NS et al., JISSN | 2021 | https://europepmc.org/article/MED/33388079 | guideline (position stand) |
| 163 | ISSN position stand: safety and efficacy of creatine supplementation | Kreider RB et al., JISSN | 2017 | https://europepmc.org/article/MED/28615996 | guideline (position stand) |
| 164 | Vitamin C and E supplementation hampers cellular adaptation to endurance training | Paulsen G et al., J Physiol | 2014 | https://europepmc.org/article/MED/24492839 | RCT |
| 165 | Tart cherry juice and recovery from exercise-induced muscle damage in athletes | Daab W et al., Sports Med Open | 2026 | https://europepmc.org/article/MED/41945263 | meta-analysis |
| 166 | Dietary nitrate supplementation and exercise performance in athletes | Xie Y et al., Sports | 2026 | https://europepmc.org/article/MED/42931603 | meta-analysis |
| 167 | ACSM position stand: exercise and fluid replacement | Sawka MN et al. | 2007 | https://europepmc.org/article/MED/17277604 | guideline |
| 168 | Dehydration impairs cognitive performance: a meta-analysis | Wittbrodt MT, Millard-Stafford M, MSSE | 2018 | https://europepmc.org/article/MED/29933347 | meta-analysis |
| 169 | "Drink at least eight glasses of water a day." Really? | Valtin H, Am J Physiol | 2002 | https://europepmc.org/article/MED/12376390 | review |
| 170 | Water researchers do not have a strategic plan (quotes the National Academies 2004 water DRI verbatim) | Stookey JD et al., Nutrients | 2020 | https://europepmc.org/article/PMC/PMC7692653 | review |
| 171 | Green strength: micronutrients in plant-based diets for athletic performance | Heliyon | 2024 | https://europepmc.org/article/PMC/PMC11225853 | review |
| 172 | 2023 IOC consensus statement on Relative Energy Deficiency in Sport (REDs) | Mountjoy M et al., BJSM | 2023 | https://europepmc.org/article/MED/37752011 | guideline (consensus) |
| 173 | Prevalence of iron deficiency and iron-deficiency anemia in US females aged 12-21 (abstract not retrievable) | Weyand AC et al., JAMA | 2023 | https://europepmc.org/article/MED/37367984 | cohort (cross-sectional) |
| 174 | Influence of iron supplementation on fatigue in non-anemic athletes | Kapoor MP et al. | 2023 | https://europepmc.org/article/MED/36817736 | RCT (industry-linked) |

### Mental health, cognition, sleep and stress

| # | Title | Org / Authors | Year | URL | Type |
|---|---|---|---|---|---|
| 175 | A randomised controlled trial of dietary improvement for adults with major depression (SMILES) | Jacka FN et al., BMC Med | 2017 | https://europepmc.org/article/MED/28137247 | RCT |
| 176 | Correction to the SMILES trial | Jacka FN et al. | 2018 | https://europepmc.org/article/MED/30591046 | RCT (correction) |
| 177 | A Mediterranean-style dietary intervention supplemented with fish oil… (HELFIMED) | Parletta N et al., Nutr Neurosci | 2019 | https://europepmc.org/article/MED/29215971 | RCT |
| 178 | Cost effectiveness… HELFIMED | Segal L et al., Nutr Neurosci | 2020 | https://europepmc.org/article/MED/30570386 | RCT (economic evaluation) |
| 179 | PREDI-DEP trial: study protocol | Sánchez-Villegas A et al., BMC Psychiatry | 2019 | https://europepmc.org/article/MED/30744589 | RCT (protocol) |
| 180 | The effects of dietary improvement on symptoms of depression and anxiety: meta-analysis of RCTs | Firth J et al., Psychosom Med | 2019 | https://europepmc.org/article/MED/30720698 | meta-analysis |
| 181 | Ultra-processed food exposure and adverse health outcomes: umbrella review | Lane MM et al., BMJ | 2024 | https://europepmc.org/article/MED/38418082 | meta-analysis (umbrella) |
| 182 | Efficacy of omega-3 PUFAs in depression: a meta-analysis | Liao Y et al., Transl Psychiatry | 2019 | https://europepmc.org/article/MED/31383846 | meta-analysis |
| 183 | Correction to Liao et al. 2019 | Liao Y et al., Transl Psychiatry | 2021 | https://europepmc.org/article/MED/34493705 | meta-analysis (correction) |
| 184 | ISNPR practice guidelines for omega-3 fatty acids in major depressive disorder | Guu TW et al., Psychother Psychosom | 2019 | https://europepmc.org/article/MED/31480057 | guideline (expert consensus) |
| 185 | Effect of long-term vitamin D3 supplementation vs placebo on risk of depression (VITAL-DEP) | Okereke OI et al., JAMA | 2020 | No direct URL recorded (retrieved via Europe PMC title search; trial NCT01169259/NCT01696435) | RCT |
| 186 | Vitamin D3 and omega-3 for indicated/selective prevention of depression (VITAL sub-cohort) | Vyas CM et al., J Clin Psychiatry | 2023 | https://europepmc.org/article/MED/37378490 | RCT |
| 187 | MIND diet slows cognitive decline with aging | Morris MC et al., Alzheimers Dement | 2015 | https://europepmc.org/article/MED/26086182 | cohort |
| 188 | Trial of the MIND Diet for Prevention of Cognitive Decline | Barnes LL et al., NEJM | 2023 | https://europepmc.org/article/MED/37466280 | RCT |
| 189 | FINGER multidomain intervention | Ngandu T et al., Lancet | 2015 | https://europepmc.org/article/MED/25771249 | RCT |
| 190 | Mediterranean diet improves cognition: PREDIMED-NAVARRA | Martínez-Lapiscina EH et al., JNNP | 2013 | https://europepmc.org/article/MED/23670794 | RCT (sub-study) |
| 191 | Effects of cocoa extract and a multivitamin on cognitive function (COSMOS-Mind) | Baker LD et al., Alzheimers Dement | 2023 | https://europepmc.org/article/MED/36102337 | RCT |
| 192 | Multivitamin supplementation improves memory in older adults (COSMOS-Web) | Yeung LK et al., AJCN | 2023 | https://europepmc.org/article/MED/37244291 | RCT |
| 193 | Effect of cocoa extract on cognition: clinic subcohort of COSMOS | Vyas CM et al., AJCN | 2024 | https://europepmc.org/article/MED/38070683 | RCT |
| 194 | Dietary flavanols restore hippocampal-dependent memory… | Brickman AM et al., PNAS | 2023 | https://europepmc.org/article/MED/37252983 | RCT (secondary analysis) |
| 195 | Homocysteine-lowering by B vitamins slows brain atrophy in MCI (VITACOG) | Smith AD et al., PLoS One | 2010 | https://europepmc.org/article/MED/20838622 | RCT |
| 196 | Vitamin B12, B6, or folate and cognitive function in older adults | Zhang C et al., J Alzheimers Dis | 2020 | https://europepmc.org/article/MED/32773392 | meta-analysis (observational) |
| 197 | Dementia prevention, intervention, and care: 2024 report of the Lancet standing Commission (content not fetched) | Livingston G et al., Lancet | 2024 | https://europepmc.org/article/MED/39096926 | guideline (commission) |
| 198 | Caffeine effects on sleep taken 0, 3, or 6 hours before going to bed | Drake C et al., J Clin Sleep Med | 2013 | https://europepmc.org/article/MED/24235903 | RCT |
| 199 | The effect of alcohol on subsequent sleep in healthy adults | Gardiner C et al., Sleep Med Rev | 2025 | https://europepmc.org/article/MED/39631226 | meta-analysis |
| 200 | Oral magnesium supplementation for insomnia in older adults | Mah J, Pitre T, BMC Complement Med Ther | 2021 | https://europepmc.org/article/MED/33865376 | meta-analysis |
| 201 | The effect of tart cherry on sleep quality and sleep disorders | Barforoush F et al., Food Sci Nutr | 2025 | https://europepmc.org/article/MED/40964149 | review (systematic) |
| 202 | Effects of diet on sleep: a narrative review | Binks H et al., Nutrients | 2020 | https://europepmc.org/article/MED/32230944 | review |
| 203 | Effects of magnesium supplementation on subjective anxiety and stress | Boyle NB et al., Nutrients | 2017 | https://europepmc.org/article/MED/28445426 | review (systematic) |
| 204 | Kiwifruit plus soccer trial in 36 children with obesity (descriptive title) | Kerkeni et al. | 2025 | https://europepmc.org/article/MED/39801291 | RCT (small, pediatric) |
| 205 | Appendix J: Dietary Reference Intakes Summary Tables, in Dietary Reference Intakes for Sodium and Potassium (with underlying DRI report chapters for each UL) | National Academies of Sciences, Engineering, and Medicine, Food and Nutrition Board | 2019 | https://nap.nationalacademies.org/read/25353/chapter/28 | agency |
| 206 | Micronutrient Information Center: Selenium | Linus Pauling Institute, Oregon State University | accessed 2026-11-28 | https://lpi.oregonstate.edu/mic/minerals/selenium | review |
