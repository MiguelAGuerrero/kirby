# Diet and Cardiometabolic Health and Inflammation: Evidence Base for Kirby

Scope: generally healthy US adults. There are three dimensions: (1) cardiovascular (blood pressure, LDL cholesterol, CVD events); (2) blood sugar, insulin sensitivity and type 2 diabetes (T2D) risk; (3) chronic low-grade inflammation.

Evidence grades:
- **A**: consensus of authoritative bodies (WHO, FDA authorized claim, DGA 2020-2025, AHA statements) or strong meta-analyses/Cochrane reviews.
- **B**: consistent RCTs or large prospective cohorts.
- **C**: emerging, mechanistic or early human evidence.

Verification method: I read every cited abstract through the Europe PMC REST API (`resultType=core`). I read FDA regulation text from the eCFR versioner API (21 CFR 101.74, 101.81, 101.82, 101.83). I read the FDA authorized-claims and qualified-claims index pages with WebFetch, and the full DGA 2020-2025 PDF with pdftotext.

Hosts that failed:
- law.cornell.edu does not resolve in this sandbox.
- The FDA "Summary of Qualified Health Claims" page returned 404 at the URL I tried.
- The eCFR HTML pages returned only redirects.

## 1. Cardiovascular: blood pressure, LDL cholesterol and CVD events (DASH, DASH-Sodium, OmniHeart, PREDIMED, Lyon; FDA claims; contested points)

### Takeaway
Several dietary levers have grade-A evidence for lowering blood pressure and LDL cholesterol:
- **Blood pressure:** a DASH-type pattern lowers systolic BP by about 5.5 mmHg overall and about 11 mmHg in people with hypertension. Sodium reduction adds to this, and so do higher potassium and salt substitutes.
- **LDL cholesterol:** replacing saturated fat with polyunsaturated fat works. Smaller gains come from viscous fiber (oats, barley, psyllium), nuts, soy protein and plant sterols.

Hard-event evidence is strongest for Mediterranean patterns (PREDIMED, republished 2018: about 30% fewer major CVD events) and for cutting saturated fat (Cochrane: 17% fewer CVD events). Fish-oil supplement results are mixed: VITAL and STRENGTH were null, REDUCE-IT was positive but drug-specific. Food sources fit an app better than supplements.

### Cited Findings

**Dietary-pattern trials**

- **[A] DASH, 1997 (feeding RCT).** 459 adults with SBP <160 and DBP 80-95 mmHg; 8 weeks; sodium and weight held constant. Compared with control, the "combination" diet (rich in fruit, vegetables and low-fat dairy, with less saturated and total fat) lowered SBP by 5.5 and DBP by 3.0 mmHg. The fruits-and-vegetables-only diet lowered SBP by 2.8 mmHg. In people with hypertension (n=133), the combination diet lowered SBP/DBP by 11.4/5.5 mmHg; in people without hypertension, by 3.5/2.1 mmHg. — [Appel et al., NEJM 1997, PMID 9099655, RCT](https://europepmc.org/article/MED/9099655)
- **[A] DASH-Sodium, 2001 (feeding RCT).** n=412; 30 days at each of three sodium levels.
  - High to intermediate sodium lowered SBP by 2.1 mmHg on the control diet and 1.3 mmHg on DASH.
  - Intermediate to low sodium lowered SBP by a further 4.6 mmHg (control) and 1.7 mmHg (DASH).
  - DASH plus low sodium, compared with control plus high sodium, gave SBP 7.1 mmHg lower in people without hypertension and 11.5 mmHg lower in people with hypertension.
  - Effects held across sexes, races and BP status.
  - The authors conclude that cutting sodium below 100 mmol/day (about 2,300 mg) and the DASH diet both lower BP substantially.
  - [Sacks et al., NEJM 2001, PMID 11136953, RCT](https://europepmc.org/article/MED/11136953)
- **[B] OmniHeart, 2005 (crossover feeding RCT).** n=164 with prehypertension or stage 1 hypertension; three reduced-saturated-fat diets for 6 weeks each.
  - All three diets lowered BP and LDL from baseline.
  - The protein-rich diet (about half plant protein), compared with the carbohydrate diet, lowered SBP by a further 1.4 mmHg (3.5 mmHg in hypertension), LDL by 3.3 mg/dL and triglycerides by 15.7 mg/dL.
  - The unsaturated-fat (mainly MUFA) diet lowered SBP by 1.3 mmHg (2.9 mmHg in hypertension) and raised HDL by 1.1 mg/dL. It had no significant effect on LDL compared with the carbohydrate diet.
  - [Appel et al., JAMA 2005, PMID 16287956, RCT](https://europepmc.org/article/MED/16287956)
- **[A/B] PREDIMED, republished 2018 (primary prevention, high-risk Spanish adults).**
  - Primary endpoint events: 3.8% in the Mediterranean diet + extra-virgin olive oil arm, 3.4% in the Mediterranean diet + nuts arm, 4.4% in the reduced-fat control arm.
  - Adjusted intention-to-treat HR: 0.69 (95% CI 0.53-0.91) for the olive oil arm and 0.72 (0.54-0.95) for the nuts arm.
  - Results were similar after excluding 1,588 participants whose group assignments "were known or suspected to have departed from the protocol."
  - [Estruch et al., NEJM 2018, PMID 29897866, RCT (republished)](https://europepmc.org/article/MED/29897866)
  - The 2018 version is a republication after the 2013 paper was retracted over randomization irregularities. The exclusion of the 1,588 participants is the verified sign of this. I did not fetch the retraction notice itself (see Gaps). A 2018 NEJM correspondence on the republished trial also exists. — [Correia, NEJM 2018, PMID 30285331](https://europepmc.org/article/MED/30285331)
- **[B] Lyon Diet Heart Study, final report 1999 (secondary prevention after first heart attack; mean 46 months follow-up).** Mediterranean diet compared with a "prudent Western-type" diet:
  - Cardiac death plus non-fatal MI: 14 vs 44 events.
  - Composite including major secondary endpoints: 27 vs 90 events.
  - Adjusted risk ratios ranged from 0.28 to 0.53.
  - This was a small trial (see Gaps on sample size) with an unusually large effect. Treat the magnitude cautiously.
  - [de Lorgeril et al., Circulation 1999, PMID 9989963, RCT](https://europepmc.org/article/MED/9989963)

**Fats**

- **[A] Cochrane review of saturated fat reduction (2020).** 15 RCTs, about 56,675 participants, at least 24 months each.
  - Reducing saturated fat cut combined CVD events by 17% (RR 0.83, 0.70-0.98; GRADE moderate).
  - Number needed to treat: 56 in primary prevention (over about 4 years) and 53 in secondary prevention.
  - Bigger cholesterol reductions gave bigger benefits.
  - There was little or no effect on all-cause mortality (RR 0.96, 0.90-1.03) or CVD mortality (RR 0.95, 0.80-1.12).
  - [Hooper et al., Cochrane 2020, PMID 32827219, meta-analysis](https://europepmc.org/article/MED/32827219)
- **[A] AHA Presidential Advisory on dietary fats (2017).**
  - RCTs that replaced saturated fat with polyunsaturated vegetable oil cut CVD by about 30%, "similar to the reduction achieved by statin treatment."
  - Replacing saturated fat with refined carbohydrates and sugars did not reduce CVD.
  - [Sacks et al., Circulation 2017, PMID 28620111, guideline/statement](https://europepmc.org/article/MED/28620111)
- **[A] DGA 2020-2025 limits.**
  - "Saturated fat—Less than 10 percent of calories per day starting at age 2."
  - "Sodium—Less than 2,300 milligrams per day—and even less for children younger than age 14."
  - "Added sugars—Less than 10 percent of calories per day starting at age 2."
  - Alcohol: "2 drinks or less in a day for men and 1 drink or less in a day for women, when alcohol is consumed."
  - [DGA 2020-2025, USDA/HHS 2020, guideline](https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf)
- **[A] Coconut oil (meta-analysis of 16 trials).** Compared with non-tropical vegetable oils, coconut oil raised LDL by 10.47 mg/dL (3.01-17.94) and HDL by 4.00 mg/dL. It had no significant effect on glycemia, inflammation (CRP) or adiposity. — [Neelakantan, Seah, van Dam, Circulation 2020, PMID 31928080, meta-analysis](https://europepmc.org/article/MED/31928080)
- **[A, contested nuance] Dietary cholesterol and eggs: AHA Science Advisory.**
  - Observational studies "generally do not indicate a significant association with cardiovascular disease risk."
  - Intervention meta-analyses differ, but most link intakes above current averages with higher total or LDL cholesterol.
  - The AHA recommends focusing on healthy patterns (Mediterranean, DASH) rather than a numeric cholesterol target.
  - [Carson et al., Circulation 2020, PMID 31838890, scientific statement](https://europepmc.org/article/MED/31838890)

**Sodium and potassium**

- **[A] WHO sodium guidance.**
  - Adults: "less than 2000 mg/day of sodium (equivalent to less than 5 g/day salt)." Note that 1 g salt is about 400 mg sodium.
  - WHO "suggests replacing regular table salt with lower-sodium salt substitutes that contain potassium."
  - [WHO, Salt reduction fact sheet, agency](https://www.who.int/news-room/fact-sheets/detail/salt-reduction)
- **[A/B] SSaSS, salt substitute trial in rural China (RCT).** n=20,995; mean age 65; 72.6% had prior stroke; 4.74 years.
  - Stroke: rate ratio 0.86 (0.77-0.96). Major CVD events: 0.87 (0.80-0.94). Death: 0.88 (0.82-0.95).
  - Serious hyperkalemia events were not increased (RR 1.04).
  - The population was high-risk and Chinese, not generally healthy US adults (see Inferences).
  - [Neal et al., NEJM 2021, PMID 34459569, RCT](https://europepmc.org/article/MED/34459569)
- **[B] Sodium and potassium measured by repeated 24-hour urine collections (pooled 6 cohorts).** n=10,709; median sodium 3,270 mg/day.
  - Each extra 1,000 mg/day sodium raised CVD risk by 18% (HR 1.18, 1.08-1.29).
  - Each extra 1,000 mg/day potassium lowered CVD risk by 18% (HR 0.82, 0.72-0.94).
  - Top vs bottom quartile of the sodium-to-potassium ratio: HR 1.62.
  - The relationship was dose-response; the abstract reports no J-curve.
  - [Ma et al., NEJM 2022, PMID 34767706, cohort](https://europepmc.org/article/MED/34767706)
- **[Contested] PURE, the "sodium J-curve" side (community-level cohort, 95,767 participants).**
  - Systolic BP rose 2.86 mmHg per 1 g/day of sodium, but only in the highest-intake communities.
  - CVD events had an inverse association in the lowest tertile (mean 4.04 g/day sodium), no association in the middle tertile, and a positive but non-significant association above 5.08 g/day.
  - Stroke was strongly associated with sodium in China (mean 5.58 g/day).
  - PURE estimated sodium from single spot urine samples. Ma 2022 used multiple 24-hour urines and found a linear harm.
  - [Mente et al., Lancet 2018, PMID 30129465, cohort](https://europepmc.org/article/MED/30129465); contradicted by [Ma et al., NEJM 2022](https://europepmc.org/article/MED/34767706)
- **[A] Potassium Adequate Intakes (DGA Appendix 1 nutrient tables, from NASEM).**
  - Men 19+: 3,400 mg/day. Women 19+: 2,600 mg/day. Pregnancy: 2,900 mg/day (2,600 mg for ages 14-18).
  - Sodium Chronic Disease Risk Reduction Intake (CDRR): 2,300 mg/day for adults.
  - DGA lists potassium, dietary fiber, calcium and vitamin D as "dietary components of public health concern for the general U.S. population."
  - [DGA 2020-2025, guideline](https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf)

**FDA authorized health claims (21 CFR, "significant scientific agreement" standard): all grade A**

- FDA lists these authorized claims:
  - 101.74 sodium and hypertension
  - 101.75 saturated fat and cholesterol and CHD
  - 101.77 fruits, vegetables and fiber-containing grain products (particularly soluble fiber) and CHD
  - 101.81 soluble fiber from certain foods and CHD
  - 101.82 soy protein and CHD
  - 101.83 plant sterol/stanol esters and CHD
  - [FDA, Authorized Health Claims page, agency](https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/authorized-health-claims-meet-significant-scientific-agreement-ssa-standard)
- **Soy protein:** the same FDA page lists "Proposed Revoke of Final Rule: Food Labeling: Health Claims; Soy Protein and Coronary Heart Disease," October 2017, docket FDA-2017-N-0763. Status: still proposed, not finalized, as far as that page shows. — [FDA Authorized Health Claims page](https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/authorized-health-claims-meet-significant-scientific-agreement-ssa-standard)
- **21 CFR 101.81 (soluble fiber).** "3 g or more per day of β-glucan soluble fiber from either whole oats or barley, or a combination of whole oats and barley" and "7 g or more per day of soluble fiber from psyllium seed husk," as part of diets low in saturated fat and cholesterol. The regulation also restates "Recommended daily cholesterol intakes are 300 milligrams (mg) or less per day." — [eCFR 21 CFR 101.81 via versioner API, regulation](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101/subpart-E/section-101.81)
- **21 CFR 101.82 (soy protein).** "25 grams (g) or more per day of soy protein." — [eCFR 21 CFR 101.82, regulation](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101/subpart-E/section-101.82)
- **21 CFR 101.83 (plant sterol/stanol esters).**
  - My text extraction cut off at the decimal point. It returned "…3 g or more per day of plant sterol esters" and "…4 g or more per day of plant stanol esters." These excerpts are consistent with the well-known 1.3 g/day sterol esters and 3.4 g/day stanol esters, but I could not see the leading digit.
  - The regulation requires that intake be "consumed in two servings eaten at different times of the day with other foods."
  - The user's prompt mentions "2 g/day plant sterols." That figure is free-sterol equivalent, comes from a proposed rule or AHA/EAS advice, and is **UNVERIFIED** here.
  - [eCFR 21 CFR 101.83, regulation](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101/subpart-E/section-101.83)
- **21 CFR 101.74 (sodium).** The regulation text still states an upper level of "2,400 mg sodium per day, the FDA Daily Value." The current label Daily Value under the 2016 rule is 2,300 mg; that update is not re-verified here. The 2,300 mg figure matches the DGA CDRR. — [eCFR 21 CFR 101.74](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101/subpart-E/section-101.74)

**FDA qualified health claims (lower evidence standard; graded B/C by nature)**

- The FDA qualified-claims index lists these related to heart health and BP:
  - nuts and CHD (2003)
  - walnuts (2004)
  - macadamia nuts (2017)
  - omega-3 fatty acids and CHD (2004, Martek and Wellness petitions)
  - olive oil MUFA (2004), canola oil (2006), corn oil (2007), soybean oil (2017)
  - oleic acid from high-oleic oils (2018; qualifying level updated 2020)
  - cocoa flavanols in high-flavanol cocoa powder (2023)
  - EPA and DHA and blood pressure (2019)
  - magnesium and high blood pressure (2022)
  - calcium and hypertension/preeclampsia (2005)
  - The index page gives no intake amounts.
  - [FDA, Qualified Health Claims: Letters of Enforcement Discretion, agency](https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/qualified-health-claims-letters-enforcement-discretion)
- **1.5 oz of nuts per day (2003 nut claim wording): UNVERIFIED.** I did not fetch the individual letter.

**Food-level LDL effects (meta-analyses)**

- **[A] Oat beta-glucan (58 RCTs, n=3,974).** A median 3.5 g/day of oat beta-glucan lowered LDL by 0.19 mmol/L (about 7 mg/dL). The abstract was truncated after that figure, so the CI and the non-HDL/apoB results are not captured. — [Ho et al., Br J Nutr 2016, PMID 27724985, meta-analysis](https://europepmc.org/article/MED/27724985)
- **[A] Tree nuts (61 trials, n=2,582).** Each daily serving lowered LDL by 4.8 mg/dL (-5.5 to -4.2), apoB by 3.7 mg/dL and triglycerides by 2.2 mg/dL. The dose-response was nonlinear, with stronger effects at 60 g/day or more. Nut type made no difference. — [Del Gobbo et al., AJCN 2015, PMID 26561616, meta-analysis](https://europepmc.org/article/MED/26561616)
- **[A] Soy protein (43 of the 46 trials FDA identified).** A median 25 g/day for a median 6 weeks lowered LDL by 4.76 mg/dL (about 3-4%), with no dose-response. This is evidence against FDA's rationale for revoking the soy claim. Note that several authors have industry ties (not detailed in the abstract). — [Blanco Mejia et al., J Nutr 2019, PMID 31006811, meta-analysis](https://europepmc.org/article/MED/31006811)
- **[A] Dietary fiber.** Trials show "significantly lower bodyweight, systolic blood pressure, and total cholesterol" with higher fiber intake (see section 2 for full detail). — [Reynolds et al., Lancet 2019, PMID 30638909](https://europepmc.org/article/MED/30638909)
- **[A] Whole grains (dose-response meta-analysis of prospective studies).** Per 90 g/day (about 3 servings): CHD RR 0.81 (0.75-0.87), CVD RR 0.78 (0.73-0.85), all-cause mortality RR 0.83. Benefits continued up to 210-225 g/day. — [Aune et al., BMJ 2016, PMID 27301975, meta-analysis](https://europepmc.org/article/MED/27301975)

**Omega-3 (contested)**

- **[B] VITAL, primary prevention.** 25,871 participants; 1 g/day marine n-3; 5.3 years. Major CVD events: HR 0.92 (0.80-1.06), not significant. Total MI (secondary endpoint): HR 0.72 (0.59-0.90). No effect on cancer or all-cause mortality. — [Manson et al., NEJM 2019, PMID 30415637, RCT](https://europepmc.org/article/MED/30415637)
- **[B] REDUCE-IT.** 8,179 statin-treated patients with high triglycerides; 2 g icosapent ethyl (purified EPA) twice daily.
  - Primary endpoint: 17.2% vs 22.0% (HR 0.75, 0.68-0.83). CVD death: HR 0.80.
  - More atrial fibrillation hospitalizations (3.1% vs 2.1%).
  - The comparator was a mineral-oil placebo (not stated in the abstract; see Gaps).
  - [Bhatt et al., NEJM 2019, PMID 30415628, RCT](https://europepmc.org/article/MED/30415628)
- **[B] STRENGTH.** 13,078 high-risk statin-treated patients; omega-3 carboxylic acid (EPA+DHA) compared with corn oil. Primary endpoint 12.0% vs 12.2% (HR 0.99, 0.90-1.09). Stopped early for futility. — [Nicholls et al., JAMA 2020, PMID 33190147, RCT](https://europepmc.org/article/MED/33190147)
- **[B] Omega-3 meta-analysis (38 RCTs, 149,051 participants).**
  - CVD mortality RR 0.93; non-fatal MI RR 0.87.
  - EPA alone showed larger benefit than EPA+DHA (non-fatal MI 0.72 vs 0.92).
  - Atrial fibrillation rose (RR 1.26), and EPA alone raised bleeding (RR 1.49).
  - [Khan et al., EClinicalMedicine 2021, PMID 34505026, meta-analysis](https://europepmc.org/article/MED/34505026)

### Inferences

**Blood pressure is Kirby's best-evidenced and most budget-friendly cardiovascular lever.** The DASH food pattern, lower sodium and higher potassium all work, and cheap foods deliver them:
- bananas, potatoes, dry beans, frozen spinach and low-fat milk or yogurt (potassium)
- cooking from scratch rather than buying processed foods (sodium)

A potassium salt substitute is cheap and grade A/B for high-risk older adults. Add a flag for people with kidney disease or on potassium-sparing drugs or ACE inhibitors and ARBs. SSaSS excluded people at hyperkalemia risk; the abstract does not detail the exclusion criteria.

**For LDL, stacking cheap foods can approach a "portfolio" effect (inference, not verified as additive):**
- oats or barley: 3 g beta-glucan, which is about 1.5 cups cooked oatmeal or about 80-90 g dry rolled oats; this conversion assumes about 4% beta-glucan in oats and is **UNVERIFIED**
- peanuts or peanut butter (peanuts are legumes, but the nut meta-analysis covered tree nuts; peanut evidence is not verified here)
- soy foods
- swapping butter and coconut oil for soybean or canola oil

**Sodium J-curve.** For US adults eating about 3,300 mg/day, the better-measured 24-hour-urine data support a linear benefit from reducing sodium. Kirby can recommend <2,300 mg/day at grade A and add a short note that the low-end J-curve debate exists.

**Fish oil.** Kirby should not recommend fish-oil supplements for CVD prevention in healthy adults (VITAL was null). Fatty fish as food (canned sardines, canned salmon, canned light tuna) fits the DGA seafood guidance. REDUCE-IT applies only to the prescription drug (icosapent ethyl) in high-triglyceride, statin-treated patients.

**Food examples (FDC-style names).**

| Purpose | Foods |
|---|---|
| BP / potassium | bananas, raw; potatoes, russet, flesh and skin, baked; sweet potato, raw; beans, black, canned; beans, kidney, canned; lentils, dry; spinach, frozen; tomatoes, canned, no salt added; orange juice, 100% (juice: see SSB caveats in section 2); milk, nonfat; yogurt, plain, low fat; cantaloupe, raw; carrots, raw |
| LDL / soluble fiber | oats, rolled, dry; oat bran; barley, pearled, dry; psyllium husk (supplement); apples, raw; pears, raw |
| LDL / soy protein | tofu, firm; soy milk, unsweetened; edamame, frozen; soybeans, dry |
| LDL / nuts | peanuts, dry roasted; peanut butter, smooth; walnuts; almonds; sunflower seed kernels |
| Unsaturated fats | oil, soybean (often sold as "vegetable oil"); oil, canola; olive oil |
| Fatty fish | sardines, canned in oil; salmon, pink, canned; tuna, light, canned in water; mackerel, canned |
| Whole grains | bread, whole-wheat; brown rice; popcorn, air-popped; whole-wheat pasta |

### Gaps
- **PREDIMED retraction.** The exact details are not verified from a fetched retraction notice: the 2013 NEJM retraction and republication in June 2018, with re-analysis excluding sites and households that were not individually randomized. Only the 2018 abstract's mention of 1,588 protocol-departure participants was verified.
- **Lyon Diet Heart.** The sample size (about 605 patients) and the alpha-linolenic-acid-enriched margarine in the intervention are not stated in the fetched abstract: UNVERIFIED.
- **REDUCE-IT.** The mineral-oil placebo controversy is not in the fetched abstract: UNVERIFIED.
- **FDA qualified claims.** The exact text and amounts (nuts 1.5 oz/day; EPA+DHA claims; magnesium; whole grains/T2D) were not fetched: UNVERIFIED. The summary page URL I tried returned 404.
- **Plant sterol/stanol amounts.** The 21 CFR 101.83 numbers were only partly legible (decimal cut). The 2 g/day free-sterol figure is UNVERIFIED.
- **AHA 2021 Dietary Guidance and the AHA omega-3 advisory** (1-2 fish meals/week) were not fetched.
- **Psyllium.** No meta-analysis was fetched for the size of its LDL effect.
- **EFSA claims** (beta-glucan 3 g/day, plant sterols 1.5-3 g/day for 7-10% LDL lowering) were not fetched: UNVERIFIED.
- **NHLBI DASH servings table** was not fetched.

## 2. Blood sugar, insulin sensitivity and T2D risk (fiber, whole grains, legumes, SSBs, red/processed meat, DPP, glycemic index)

### Takeaway
The strongest dietary evidence for preventing T2D is:
- the Diabetes Prevention Program lifestyle program (7% weight loss plus 150 min/week of activity): 58% lower incidence, grade A
- high fiber intake (25-29 g/day or more) and whole grains: 15-30% lower risk in cohorts, grade A by GRADE-moderate meta-analysis
- avoiding sugar-sweetened beverages: 13-18% higher risk per daily serving, grade A/B
- limiting red and especially processed meat: grade B

Glycemic index and glycemic load are weak predictors (GRADE low to very low, grade C). Kirby should rank foods by fiber and whole-food status rather than by GI.

### Cited Findings
- **[A] Diabetes Prevention Program (RCT).** n=3,234 adults with elevated fasting and post-load glucose; mean BMI 34; 2.8 years.
  - The lifestyle goals were at least 7% weight loss and at least 150 min/week of physical activity.
  - Diabetes incidence per 100 person-years: 11.0 placebo, 7.8 metformin, 4.8 lifestyle.
  - Lifestyle cut incidence by 58% (95% CI 48-66) and metformin by 31%. Number needed to treat over 3 years: 6.9 for lifestyle.
  - Diet alone was not tested separately: weight loss plus activity was the intervention.
  - [Knowler et al., NEJM 2002, PMID 11832527, RCT](https://europepmc.org/article/MED/11832527)
- **[A] Fiber and carbohydrate quality (Reynolds, Lancet 2019).** 185 prospective studies (about 135 million person-years) and 58 clinical trials.
  - Highest vs lowest fiber intake: 15-30% lower all-cause and CVD mortality, CHD, stroke, T2D and colorectal cancer.
  - Risk reduction was greatest at 25-29 g/day of fiber, and higher intakes may give more benefit.
  - "Similar findings for whole grain intake were observed."
  - Low-GI or low-GL diets showed "smaller or no risk reductions."
  - Certainty: moderate for fiber, low to moderate for whole grains, "low to very low for dietary glycaemic index and glycaemic load."
  - [Reynolds et al., Lancet 2019, PMID 30638909, meta-analysis](https://europepmc.org/article/MED/30638909)
- **[A] DGA fiber goal.** "Fiber (g) 14g/1,000 kcal." Example adult targets in the nutrient tables: 25, 28, 31 and 34 g/day, depending on sex and age. Dietary fiber "is a dietary component of public health concern." — [DGA 2020-2025, Appendix 1](https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf)
- **[A] DGA whole grains.** "At least half of total grains should be whole grains." — [DGA 2020-2025](https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf)
- **[A/B] Sugar-sweetened beverages (17 cohorts, 38,253 cases).**
  - Each daily serving raised T2D incidence by 18% before adjustment for adiposity and by 13% (6-21%) after.
  - Artificially sweetened beverages: 8% after adjustment, but with publication bias and residual confounding.
  - Fruit juice: 7% (1-14%), not significant in studies with objectively confirmed T2D.
  - In the US, an estimated 1.8 million of 20.9 million T2D cases over 10 years would be attributable to SSBs (population attributable fraction 8.7%).
  - [Imamura et al., BMJ 2015 (indexed as Br J Sports Med 2016), PMID 27044603, meta-analysis](https://europepmc.org/article/MED/27044603)
- **[B] Red meat (NHS, NHS II and HPFS cohorts; 22,761 T2D cases).**
  - Highest vs lowest quintile: total red meat HR 1.62, processed 1.51, unprocessed 1.40.
  - Replacing 1 serving/day of red meat with nuts and legumes was associated with 30% lower risk (41% for processed red meat). Replacing it with dairy also lowered risk.
  - [Gu et al., AJCN 2023, PMID 38044023, cohort](https://europepmc.org/article/MED/38044023)
- **[B] Whole grains and diabetes mortality.** Per 90 g/day of whole grains, the RR for diabetes mortality was 0.49 (0.23-1.05), not significant and based on few studies. — [Aune et al., BMJ 2016, PMID 27301975](https://europepmc.org/article/MED/27301975)
- **[B/C] Qualified T2D claims.** The FDA has issued qualified claims (enforcement discretion) for:
  - whole grains and T2D (2013)
  - psyllium husk and T2D (2014)
  - high-amylose maize starch (2016)
  - yogurt and T2D (2024)
  - chromium picolinate and insulin resistance (2005)
  - These are by definition limited evidence.
  - [FDA Qualified Health Claims index](https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/qualified-health-claims-letters-enforcement-discretion)
- **ADA consensus on nutrition therapy.** An ADA 2019 consensus report exists: "Nutrition Therapy for Adults With Diabetes or Prediabetes" (Evert et al., Diabetes Care, PMID 31000505). Europe PMC returned no abstract text, so its content is not verified here. — [Europe PMC record](https://europepmc.org/article/MED/31000505)

### Inferences
- Kirby's T2D scoring should weight these drivers, in this order:
  1. Fiber per 1,000 kcal and per dollar. Dry beans, lentils, split peas, oats, popcorn, barley, frozen vegetables and whole-wheat bread are among the cheapest fiber sources.
  2. Replacing SSBs with water, unsweetened tea or coffee, or milk.
  3. Replacing processed and red meat with beans, lentils, peanuts or peanut butter, or plain yogurt.
- The 25-29 g/day fiber target matches DGA's 14 g/1,000 kcal: about 28 g at 2,000 kcal.
- Weight control mediates much of the T2D benefit, as the DPP shows. Calorie-appropriate, filling, high-fiber foods help.
- GI should be at most a minor tiebreaker. Potatoes are high-GI but high in potassium and cheap. Leave this as a judgment call for the synthesis; there is no verified evidence that potatoes per se raise T2D risk in this research.
- **Food examples (FDC-style names):** beans, pinto, dry; beans, black, canned; lentils, dry; chickpeas (garbanzo), canned; split peas, dry; oats, rolled, dry; barley, pearled; popcorn, air-popped; bread, whole-wheat; brown rice; yogurt, plain, low fat; peanuts; peanut butter; broccoli, frozen; mixed vegetables, frozen; apples, raw; water, tap; coffee, brewed; tea, brewed, unsweetened.

### Gaps
- No legume-specific meta-analysis for T2D or glycemia was fetched (for example Viguiliouk 2019). The legume benefit here rests on substitution analyses only.
- The Aune 2013 whole-grain and T2D dose-response meta-analysis did not return in my search: UNVERIFIED.
- No processed-meat meta-analysis beyond the Gu 2023 cohort was fetched.
- The ADA Standards of Care 2025/2026 nutrition section was not fetched.
- No magnesium and T2D meta-analysis was fetched.
- The DPP diet details (fat-gram goals, calorie targets) and long-term DPPOS follow-up were not verified.
- No RCT evidence on GI/GL and HbA1c (for example the OmniCarb trial) was fetched.

## 3. Chronic low-grade inflammation (Mediterranean diet RCTs, omega-3 and CRP, Dietary Inflammatory Index)

### Takeaway
Diet does modestly lower inflammatory markers. In RCTs of 12 weeks or more, a Mediterranean diet lowered hs-CRP by about 1 mg/L and IL-6 by about 0.4 pg/mL, but with very high heterogeneity (I² 81-91%). Omega-3 lowers CRP mainly in people with existing cardiometabolic disease.

Cohorts linking a pro-inflammatory Dietary Inflammatory Index (DII) score to about 23-29% higher CVD risk are observational. The DII is a composite of the same healthy and unhealthy foods already scored elsewhere.

So "anti-inflammatory diet" claims beyond "eat a Mediterranean/DASH-type pattern" are overhyped:
- Grade B for the pattern lowering CRP and IL-6.
- Grade C for any claim that lowering inflammation through diet itself prevents disease, or for single "anti-inflammatory superfoods."

### Cited Findings
- **[B] Mediterranean diet and inflammation (meta-analysis of 17 RCTs of at least 12 weeks; n=2,300).**
  - Mediterranean diet vs control: hs-CRP -0.98 mg/L (95% CI -1.48 to -0.49; I²=91%) and IL-6 -0.42 pg/mL (-0.73 to -0.11; I²=81%).
  - ICAM-1 fell by 23.73 ng/mL; adiponectin rose by 1.69 μg/mL; flow-mediated dilation improved by 1.86%.
  - [Schwingshackl & Hoffmann, Nutr Metab Cardiovasc Dis 2014, PMID 24787907, meta-analysis](https://europepmc.org/article/MED/24787907)
- **[B/C] Omega-3 and CRP (dose-response meta-analysis of 40 RCTs in cardiometabolic disorders).**
  - CRP fell with doses up to 1,200 mg/day EPA+DHA in CVD, metabolic syndrome and hypertension, and fell linearly in dyslipidemia.
  - There was no significant reduction in people with overweight or obesity.
  - In T2D the pooled effect was significant, but no dose-response was found.
  - These are patient populations, not healthy adults, and the journal is low-tier.
  - [Amlashi et al., Inflammopharmacology 2025, PMID 40263171, meta-analysis](https://europepmc.org/article/MED/40263171)
- **[B, observational] Dietary Inflammatory Index and CVD (30 cohorts, 669,205 participants).**
  - Highest vs lowest DII: CVD incidence HR 1.23 (1.14-1.33) and CVD mortality HR 1.29 (1.24-1.35).
  - The authors call for "anti-inflammatory dietary strategies." That is a causal leap from observational data.
  - [Ni et al., Front Cardiovasc Med 2025, PMID 41357093, meta-analysis of cohorts](https://europepmc.org/article/MED/41357093)
- **[A, null finding] Coconut oil.** Compared with non-tropical vegetable oils, coconut oil had no significant effect on CRP in 5 trials. This contradicts popular "anti-inflammatory coconut oil" claims. — [Neelakantan et al., Circulation 2020, PMID 31928080](https://europepmc.org/article/MED/31928080)
- **[C] Gut microbiome mechanism.** A review proposes that the Mediterranean diet may reduce metabolic endotoxemia-driven inflammation through fiber, unsaturated fat and gut-microbiota effects. It states that "human studies are lacking." — [Bailey & Holscher, Adv Nutr 2018, PMID 29767701, review](https://europepmc.org/article/MED/29767701)
- **[B] Inflammation in Lyon.** In the Lyon trial, leukocyte count above 9×10⁹/L independently predicted recurrence (adjusted RR 1.64-2.86). This is a prognostic association, not evidence that diet worked through inflammation. — [de Lorgeril et al., Circulation 1999](https://europepmc.org/article/MED/9989963)
- **VITAL and inflammation.** VITAL tested omega-3 in healthy adults and found no reduction in major CVD events. That limits any claim that supplementing omega-3 to "fight inflammation" protects the heart in healthy people. — [Manson et al., NEJM 2019](https://europepmc.org/article/MED/30415637)

### Inferences
- **How Kirby should frame inflammation:** as a side benefit of the same pattern it already promotes for the heart and blood sugar (high fiber, legumes, vegetables and fruit, nuts, olive or canola oil, fish; low processed meat, SSBs and refined grains). It should not be an independent goal with special foods.
- **Grade C claims to avoid or label as emerging:** turmeric/curcumin, ginger, "superfood" berries, coconut oil, alkaline diets and "inflammation-fighting" supplements.
- **Context for the CRP effect:** a drop of about 1 mg/L is meaningful relative to hs-CRP risk bands (<1, 1-3, >3 mg/L). Those bands are not verified here. The very high heterogeneity means individual results vary widely.
- **Affordable food examples:** canned sardines, canned pink salmon, walnuts, peanuts, oil (canola/olive), dry beans and lentils, rolled oats, frozen berries, frozen spinach, cabbage, carrots, onions, canned no-salt-added tomatoes.

### Gaps
- PREDIMED inflammatory-biomarker sub-studies (for example Casas 2014, Urpi-Sarda) were not fetched.
- No large, high-quality omega-3 and CRP meta-analysis in healthy adults was found. The 2025 meta-analysis is in patients and a lower-tier journal.
- No RCT shows that diet-induced CRP lowering reduces events. The CANTOS-type inflammation hypothesis is a drug trial and was not fetched.
- The validity and composition of the DII (45 parameters) and dose of individual DII components were not fetched.
- Whether weight loss explains much of the CRP reduction was not resolved.

## Contested points (summary)
- **Saturated fat:**
  - Cochrane finds 17% fewer CVD events with no mortality effect (moderate quality).
  - The AHA says replacing it with PUFA cuts CVD by about 30%, and replacing it with refined carbohydrates gives no benefit.
  - Consensus (grade A): the <10% energy limit, with replacement by unsaturated fats and whole foods, not sugar.
  - Some researchers dispute the size of the benefit. Not fetched: the "saturated fat skeptic" reviews such as Astrup 2020 JACC: UNVERIFIED.
- **Dietary cholesterol and eggs:** observational studies are mostly null, while intervention studies raise LDL. AHA advice is pattern-based, with no numeric target. FDA claim regulations still restate "300 mg or less per day."
- **Coconut oil:** raises LDL by about 10 mg/dL compared with vegetable oils. Grade A against "heart-healthy" marketing.
- **Omega-3 supplements:** VITAL was null for MACE (possibly lower MI). REDUCE-IT was positive (EPA drug, 4 g/day, placebo debate). STRENGTH was null (EPA+DHA vs corn oil). Meta-analyses suggest EPA monotherapy performs better, with more AF and bleeding. Recommend fish as food rather than supplements.
- **Sodium J-curve:** PURE (spot urine) found an inverse association at low intake. Ma 2022 (multiple 24-hour urines) found linear harm. DASH-Sodium and SSaSS trials support reduction.
- **Soy protein claim:** FDA proposed revoking it in 2017. A 2019 meta-analysis of FDA's own trial set still shows about 3-4% LDL lowering.
- **Glycemic index:** GRADE low to very low. Weak basis for food recommendations.

## Life-stage flags
- **Pregnancy (verified, DGA):**
  - "Women who are pregnant or lactating should consume at least 8 and up to 12 ounces of a variety of seafood per week, from choices lower in methylmercury."
  - Lower-mercury examples include anchovy, catfish, cod, herring, pollock, salmon, sardine, shrimp, tilapia and freshwater trout.
  - Potassium AI in pregnancy: 2,900 mg/day (ages 19+).
  - Source: [DGA 2020-2025](https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf)
- **Older adults:**
  - DGA: females 60+ need about 1,600-2,200 kcal/day and males about 2,000-2,600; "20% of older adults have reduced muscle strength." [DGA](https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf)
  - SSaSS (mean age 65) supports potassium salt substitutes but needs a kidney and medication caveat.
  - B12 absorption in older adults: UNVERIFIED (DGA text not captured).
- **Vegetarians and vegans:** DGA includes a "Healthy Vegetarian Dietary Pattern" built on plant protein foods (lacto-ovo version described). This fits the legume, soy and nut recommendations. Omega-3 (EPA/DHA), B12 and iron needs differ: UNVERIFIED here.
- **Kidney disease and potassium-sparing drugs:** potassium-rich salt substitutes and high-potassium advice need a flag. This is inferred from the hyperkalemia monitoring in SSaSS; a guideline was not fetched.
- **Athletes:** higher energy, carbohydrate and sodium needs (sweat losses) can make the <2,300 mg sodium cap and low-GI advice less applicable. **UNVERIFIED**: no source fetched.

## Source list
| Title | Org/Authors | Year | URL | Type |
|---|---|---|---|---|
| A clinical trial of the effects of dietary patterns on blood pressure (DASH) | Appel et al., NEJM | 1997 | https://europepmc.org/article/MED/9099655 | RCT |
| Effects on BP of reduced dietary sodium and the DASH diet | Sacks et al., NEJM | 2001 | https://europepmc.org/article/MED/11136953 | RCT |
| OmniHeart randomized trial | Appel et al., JAMA | 2005 | https://europepmc.org/article/MED/16287956 | RCT |
| Primary Prevention of CVD with a Mediterranean Diet Supplemented with EVOO or Nuts (republished) | Estruch et al., NEJM | 2018 | https://europepmc.org/article/MED/29897866 | RCT |
| Lyon Diet Heart Study final report | de Lorgeril et al., Circulation | 1999 | https://europepmc.org/article/MED/9989963 | RCT |
| Reduction in saturated fat intake for CVD | Hooper et al., Cochrane | 2020 | https://europepmc.org/article/MED/32827219 | meta-analysis |
| Dietary Fats and CVD: AHA Presidential Advisory | Sacks et al., AHA | 2017 | https://europepmc.org/article/MED/28620111 | guideline |
| Dietary Cholesterol and Cardiovascular Risk: AHA Science Advisory | Carson et al., AHA | 2020 | https://europepmc.org/article/MED/31838890 | guideline |
| Effect of Coconut Oil Consumption on CV Risk Factors | Neelakantan et al., Circulation | 2020 | https://europepmc.org/article/MED/31928080 | meta-analysis |
| Effect of Salt Substitution on CV Events and Death (SSaSS) | Neal et al., NEJM | 2021 | https://europepmc.org/article/MED/34459569 | RCT |
| 24-Hour Urinary Sodium and Potassium Excretion and CV Risk | Ma et al., NEJM | 2022 | https://europepmc.org/article/MED/34767706 | cohort |
| Urinary sodium excretion, BP, CVD, and mortality (PURE) | Mente et al., Lancet | 2018 | https://europepmc.org/article/MED/30129465 | cohort |
| Marine n-3 Fatty Acids and Prevention of CVD and Cancer (VITAL) | Manson et al., NEJM | 2019 | https://europepmc.org/article/MED/30415637 | RCT |
| CV Risk Reduction with Icosapent Ethyl (REDUCE-IT) | Bhatt et al., NEJM | 2019 | https://europepmc.org/article/MED/30415628 | RCT |
| High-Dose Omega-3 vs Corn Oil (STRENGTH) | Nicholls et al., JAMA | 2020 | https://europepmc.org/article/MED/33190147 | RCT |
| Effect of omega-3 fatty acids on CV outcomes | Khan et al., EClinicalMedicine | 2021 | https://europepmc.org/article/MED/34505026 | meta-analysis |
| Effect of oat β-glucan on LDL-C, non-HDL-C and apoB | Ho et al., Br J Nutr | 2016 | https://europepmc.org/article/MED/27724985 | meta-analysis |
| Effects of tree nuts on blood lipids, apolipoproteins, and BP | Del Gobbo et al., AJCN | 2015 | https://europepmc.org/article/MED/26561616 | meta-analysis |
| Meta-analysis of 46 studies identified by FDA: soy protein decreases LDL | Blanco Mejia et al., J Nutr | 2019 | https://europepmc.org/article/MED/31006811 | meta-analysis |
| Carbohydrate quality and human health | Reynolds et al., Lancet | 2019 | https://europepmc.org/article/MED/30638909 | meta-analysis |
| Whole grain consumption and risk of CVD, cancer, mortality | Aune et al., BMJ | 2016 | https://europepmc.org/article/MED/27301975 | meta-analysis |
| Reduction in incidence of T2D with lifestyle intervention or metformin (DPP) | Knowler et al., NEJM | 2002 | https://europepmc.org/article/MED/11832527 | RCT |
| SSBs, artificially sweetened beverages, fruit juice and T2D incidence | Imamura et al., BMJ | 2015/2016 | https://europepmc.org/article/MED/27044603 | meta-analysis |
| Red meat intake and risk of T2D in US females and males | Gu et al., AJCN | 2023 | https://europepmc.org/article/MED/38044023 | cohort |
| Mediterranean dietary pattern, inflammation and endothelial function | Schwingshackl & Hoffmann, NMCD | 2014 | https://europepmc.org/article/MED/24787907 | meta-analysis |
| Dose-dependent effects of omega-3 on CRP in cardiometabolic disorders | Amlashi et al., Inflammopharmacology | 2025 | https://europepmc.org/article/MED/40263171 | meta-analysis |
| Dietary inflammatory index and CV risk and mortality | Ni et al., Front Cardiovasc Med | 2025 | https://europepmc.org/article/MED/41357093 | meta-analysis |
| Microbiome-Mediated Effects of the Mediterranean Diet on Inflammation | Bailey & Holscher, Adv Nutr | 2018 | https://europepmc.org/article/MED/29767701 | review |
| Nutrition Therapy for Adults With Diabetes or Prediabetes (content not verified) | Evert et al., ADA | 2019 | https://europepmc.org/article/MED/31000505 | guideline |
| Dietary Guidelines for Americans 2020-2025 | USDA/HHS | 2020 | https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf | guideline |
| Authorized Health Claims That Meet SSA Standard | FDA | accessed 2026 | https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/authorized-health-claims-meet-significant-scientific-agreement-ssa-standard | agency |
| Qualified Health Claims: Letters of Enforcement Discretion | FDA | accessed 2026 | https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/qualified-health-claims-letters-enforcement-discretion | agency |
| 21 CFR 101.74 / 101.81 / 101.82 / 101.83 | FDA (eCFR) | current (2025 text) | https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101/subpart-E | agency (regulation) |
| Salt reduction fact sheet | WHO | accessed 2026 | https://www.who.int/news-room/fact-sheets/detail/salt-reduction | agency |

UNVERIFIED (not confirmed against a fetched source):
- the 1.5 oz/day nut qualified-claim wording
- the qualified-claim amounts for EPA+DHA, magnesium, whole grains, psyllium and yogurt
- the 2 g/day free plant sterol figure
- EFSA claim conditions
- PREDIMED retraction mechanics and Lyon sample size
- the REDUCE-IT mineral-oil comparator
- ADA Standards of Care content
- the oat gram conversion for 3 g beta-glucan
- B12 needs of older adults and vegans
- athlete sodium needs
- the Aune 2013 whole grain and T2D meta-analysis
- psyllium LDL magnitude
- NHLBI DASH serving targets
