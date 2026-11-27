# Healthy diet pattern templates as internal seeds in Kirby's optimizer

Scope (revised by the product owner mid-task): templates are **not user-facing diets**. Each one is an internal starting point: a healthy default basket for each calorie level × eating pattern, which the optimizer adjusts to the user's protein target, allergies, prices and budget. The focus is modelling, warm starts, conflict handling and validation. Ethics and naming are reduced to one short question (Q5).

Method note (2026-11-27): this research used web search plus a local inspection of the `highs` npm package (v1.16.0, downloaded to the scratchpad with `npm pack`). Direct page fetches failed for ajcn.nutrition.org, ftc.gov, pmc.ncbi.nlm.nih.gov and ergo-code.github.io, which are outside this session's network allowlist. So most literature findings come from abstracts and search snippets, not full texts. Items marked **[training knowledge, not re-verified]** come from my background knowledge. They are included because they matter to the design, but they must be opened and checked before becoming Kirby citations (SPEC §7.3: `verified: false` until checked).

Spec context: §5.2 already has soft DGA food-group floors, a "stay close to usual foods" penalty modelled on the TFP, lexicographic priorities (each stage fixed within 1%), anti-collapse limits, 30-plants variety and HiGHS in a Web Worker. §2.2 bans scores in the UI, and §1.3 says "every rule has a source".

---

## Q1. Modelling: template-as-seed (deviation objective, baseline baskets, scaling, soft vs hard)

### Takeaway
The best-established precedent is "minimize deviation from a reference diet, subject to nutrient, practicality and cost constraints". It is used by the USDA TFP 2021, Darmon/Maillot in France and a Spanish Mediterranean multiobjective study. In Kirby, the template becomes that reference diet. Express it as **food-group targets per 1,000 kcal** (scaled to the user's energy target) and add **an L1 deviation penalty with asymmetric weights**, placed *below* the user's priorities in the lexicographic order. A precomputed **baseline basket** per calorie level × eating pattern serves as the food-level seed for warm starts (Q3) and as the build-time validation fixture (Q4). Keep template constraints soft: hard pattern constraints on top of DRIs get expensive fast.

### Cited Findings
**USDA Thrifty Food Plan 2021 (the closest US precedent for "closest to current consumption")**
- The TFP is a constrained optimization model that chooses quantities of food *categories* (as consumed) to build Market Baskets for 15 age-sex groups. Food-group and subgroup amounts from the DGA Healthy U.S.-Style Dietary Pattern are applied as constraints. — [USDA FNS, Thrifty Food Plan 2021](https://fns-prod.azureedge.us/sites/default/files/resource-files/TFP2021.pdf)
- The GAO describes the objective as minimizing a **convex function of deviations from observed consumption, weighted by expenditure share**, subject to dietary, practicality and cost constraints. — [GAO-23-105450](https://www.gao.gov/assets/gao-23-105450.pdf)
- A 2024 *Food Policy* analysis counts 44 food-group constraints (14 binding), 59 nutrient constraints and 32 practicality constraints. It describes TFP as finding a diet as similar as possible to average current consumption of a *healthy-eating* population while meeting cost and quality constraints. — [*Food Policy* 2024, "Variations on the Thrifty Food Plan"](https://www.sciencedirect.com/science/article/pii/S0306919224001921) (snippet; full text not read)
- The reference diets were restricted to people with above-median HEI-2015 scores in each subgroup, so the "starting point" was already a healthier-than-average diet. — [Hispanic TFP, *Nutrients* 2024](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11397355/)
- A replication gives the objective as deviation from observed intakes, weighted by food prices, minimized. This work was funded by the pork checkoff, so flag it as industry-funded. — [*Nutrients* 2023, Fresh Pork in TFP 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC10146423/); [Pork Checkoff final report (Maillot)](https://porkcheckoff.org/wp-content/uploads/2023/08/21-144-HuNut-Final-Report-Maillot.pdf)
- USDA's Alternative Approaches report looked at replacing nutrient constraints with the 13 HEI component scores. This is a precedent for putting score *components* into the model as constraints rather than optimizing a total score. — [USDA FNS, Alternative Approaches for Reevaluating the TFP](https://fns-prod.azureedge.us/sites/default/files/resource-files/TFP-alt-approaches-report.pdf)

**Darmon/Maillot: minimum departure from a reference diet; Mediterranean direction**
- Maillot, Issa, Vieux, Lairon & Darmon (2011), "The shortest way to reach nutritional goals is to adopt Mediterranean food choices: evidence from computer-generated personalized diets," *AJCN* 94:1127–1137. For each of 1,171 adults in the French INCA survey, the authors modelled a diet that met a full set of nutrient goals. — [HAL INRAE record](https://hal.inrae.fr/hal-02644696)
  - **[training knowledge, not re-verified]** The models minimized departure from each person's observed diet, and the nutrient-adequate solutions moved toward Mediterranean-type foods: more fruit, vegetables, legumes/nuts, fish and vegetable oils. The implication for Kirby: a Mediterranean-style seed lies roughly where a DRI optimizer heads anyway, so it should conflict little with nutrient constraints. Read the full text to confirm the food-group shifts.
- Minimum-departure LP under three nutrient-constraint scenarios: imposing all nutrient recommendations raised fruit and vegetable amounts and slightly raised cost. — [van Dooren 2018 review, *Front Nutr*](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6021504/)
- LP models also take cultural/practicality bounds, such as limits on potatoes in Spain and pasta in Sweden. — [van Dooren 2018](https://www.frontiersin.org/journals/nutrition/articles/10.3389/fnut.2018.00048/pdf)

**Mediterranean template + adequacy + cost**
- A Spanish multiobjective model seeks diets that meet nutritional requirements and Mediterranean standards, stay as close as possible to the current population pattern, and keep to a budget limit. It is the most direct precedent for Kirby's combination. — [*Operational Research* 2019, Spain/Mediterranean multiobjective](https://link.springer.com/article/10.1007/s12351-019-00499-9) (abstract only)

**Soft vs hard; goal programming**
- Goal programming minimizes deviations from requirements to give near-feasible diets, and cost is often traded off with the ε-constraint method. — [Frontiers in Nutrition 2022, bi-objective GP](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9798409/) (already cited in SPEC §5.5)
- Nordic food baskets: requiring dietary guidelines *and* nutrient recommendations doubled cost, and adding cultural acceptability tripled it. Stacking hard pattern constraints is costly. — [PLOS ONE 2016](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0163411)
- Brazil: the optimized healthy diet got cheaper as allowed departure from current intakes grew, so the closeness weight trades directly against cost. — [PMC7065914](https://pmc.ncbi.nlm.nih.gov/articles/PMC7065914) (snippet)
- Optifood sets food-pattern bounds as serving/gram limits by food group (Module I), adds energy and maximum cost (Module II), and reports "problem nutrients" that no feasible set of recommendations can meet (Module IV). — [Ferguson, Optifood slides](https://www.slideshare.net/slideshow/optifood-improving-nutrition-programmes-for-the-future/29719180); [Sight and Life 2008 (HAL)](https://hal.inrae.fr/hal-02656323/document); [Ferguson et al. 2004, LSHTM](https://researchonline.lshtm.ac.uk/id/eprint/7758)

**Template content and calorie scaling**
- The DGA patterns come at 12 calorie levels, 1,000–3,200 kcal/day, in 200 kcal steps. — [DGA 2015 Appendix E-3.7](https://health.Gov/sites/default/files/2019-09/Appendix-E-3.7.pdf); [2015–2020 DGA](https://health.gov/sites/default/files/2019-09/2015-2020_Dietary_Guidelines.pdf)
- The Healthy Mediterranean-Style pattern is a variation of the Healthy U.S.-Style pattern, with more fruit and seafood and less dairy. At 2,500 kcal, fruit is 363 g (U.S.), 454 g (Mediterranean) and 363 g (Vegetarian). The Vegetarian pattern removes poultry and seafood and keeps dairy and eggs. — [IFIC](https://ific.org/?p=2449); [PMC7053404 table 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC7053404/table/tbl2); [DGAC 2020 Part D Ch14](https://www.DietaryGuidelines.gov/sites/default/files/2020-07/PartD_Ch14_Patterns2%2B_first-print.pdf)
- **[training knowledge, not re-verified]** At 2,000 kcal: Mediterranean-style fruit is about 2½ cup-eq (vs 2), seafood about 15 oz-eq/week (vs 8) and dairy 2 cup-eq (vs 3). Check this against the DGA 2020–2025 Appendix 3 tables before encoding it.
- The 2024 DGAC proposed consolidating the patterns into one inclusive Healthy U.S.-Style pattern. — [FoodNavigator-USA](https://www.foodnavigator-usa.com/Article/2024/10/22/DGAC-calls-for-unified-US-diet-to-boost-health-equity)
- DGA 2025–2030 was released Jan 7, 2026, emphasizing protein and whole foods. Secondary sources report 1.2–1.6 g/kg/day protein (RDA still 0.8), with protein set by body weight rather than servings. Saturated fat stays at no more than about 10% of kcal. — [AAFP 2026](https://aafp.org/afp/2026/0700/practice-guidelines-dietary-guidelines); [ASN/J Nutr perspective](https://nutrition.org/new-perspective-in-the-journal-of-nutrition-reviews-protein-recommendations-in-the-2025-2030-dietary-guidelines/); [MoFo](https://www.mofo.com/resources/insights/260108-new-u-s-dietary-guidelines-released); [Harvard Nutrition Source](https://nutritionsource.hsph.harvard.edu/2026/01/09/dietary-guidelines-for-americans-2025-2030/)

### Inferences (recommended formulation)
1. **Two layers of template.**
   - (a) **Group targets** `T_g(kcal, pattern)` in grams per day, used in the objective.
   - (b) A **baseline basket** `B(kcal, pattern)` of specific Kirby foods and grams, used only as a solver seed and test fixture.
   - Deviation is penalized at the **group** level, not the food level. A food-level penalty would fight the price-driven swaps that are Kirby's whole point. TFP also works on ~100 food *categories*, not items.
2. **Building baselines at build time:** for each kcal level × eating pattern (omnivore, pescatarian, vegetarian, vegan), solve Kirby's own MIP with default prices, a generic reference adult's DRIs for that energy level, no budget, and template deviation as the *primary* objective. Store about 12–17 levels × 4 patterns, i.e. roughly 50–70 small baskets, in `data/templates/*.yaml`, each with its pattern-score report (Q4). That is TFP's method in reverse: TFP uses observed diets as the reference, while Kirby uses the DGA pattern as the reference and its own food set as the variables.
3. **Scaling rule:** store `T_g` per 1,000 kcal and multiply by the user's energy target. This works because DGA levels are near-linear in most groups **[training knowledge, not re-verified: oils and the "limit on calories for other uses" are not linear]**. For the seed basket, take the nearest level and scale grams by `E_user / E_level`. Above 3,200 kcal, extrapolate linearly and label it as an extrapolation in the rule's `claim`; the DGA does not go higher. Multiply by days for the planning period, as §5.1 already does.
4. **Deviation term (L1, so the model stays a MILP):** `Σ_f∈g x_f/days − T_g = d_g⁺ − d_g⁻`, and penalize `w_g⁺·d_g⁺ + w_g⁻·d_g⁻`. Weights are **asymmetric**:
   - shortfall in vegetables, fruit, legumes, whole grains, nuts/seeds, seafood and oils costs more, and surplus in these is cheap;
   - for red/processed meat and refined grains, the reverse.
   TFP's "convex function" is approximated here with a 2–3 segment piecewise-linear penalty. **[training knowledge, not re-verified]** HiGHS does convex QP only for continuous models, not MIQP. The local `highs` 1.16.0 README lists the QP solver as "primal active-set" for "Convex QP", with no mixed-integer QP.
5. **Lexicographic placement:** hard constraints → user priorities (protein, micros, variety, budget), solved in order and fixed within 1% → **template deviation** → preference/usual-foods penalty. The template then only *breaks ties* among near-optimal baskets, which is exactly "a reasonable starting point the optimizer adjusts". `usualFoodIds` is a second reference diet. If both are used, give usual foods the later stage, or blend them in one stage with a single weight. I found no study that blends a guideline pattern with a personal reference.
6. **Soft vs hard:** make all template groups soft. The only hard pattern-like constraints stay the existing practicality ones: serving caps, `min_distinct_foods`, at least 2 foods per included group, at least 4 groups. The cost evidence (Nordic, Brazil) and Kirby's budget-first use case both argue against hard group bounds.
7. **Score-as-objective is not recommended.** Total MEDAS/HEI scores are capped, stepwise and partly ratio-based, so they are nonlinear and easy to game. Use component constraints (the USDA precedent) or score after the solve (Q4).

### Gaps
- The exact TFP 2021 deviation formula (functional form and weights) was not confirmed from the TFP report itself.
- Maillot 2011 *AJCN* full text was not read (host blocked).
- **Whether DGA 2025–2030 still publishes Mediterranean-style/Vegetarian patterns with food-group amounts by calorie level.** Not found. Prior Kirby notes say the MyPlate Plan calculator was removed in Jan 2026. If the patterns were dropped, Kirby's citation for template amounts would be DGA 2020–2025 (superseded), which matters under §7.3's "most current US authority" rule.
- Exact cup/oz-equivalent amounts per calorie level were not retrieved.
- The spec's "2025 replication of TFP selected 29 of 97 food categories" could not be matched to a source; the closest is the 2024 *Food Policy* paper.

---

## Q2. Conflicts: high protein (1.6–2.2 g/kg) and vegan or other restricted patterns

### Takeaway
Protein scales with body weight, but template groups scale with kcal, so high-protein users will push the protein-foods group above template. Don't fight that. Drop the upper-side penalty on protein foods (and on dairy and legumes/soy) when the protein target exceeds the template's implied protein, and keep the pattern's *character* through within-group preferences (seafood, legumes, poultry, eggs and yogurt before red meat). For restricted eating patterns, use pattern-specific templates (DGA Vegetarian as the base) and **remove** components with no allowed foods from the objective. Don't leave them as unreachable soft goals.

### Cited Findings
- DGA 2025–2030 sets protein by body weight, not servings, which is structurally different from the per-kcal food-group amounts. — [Oklahoma State Extension](https://extension.okstate.edu/fact-sheets/the-new-dietary-guidelines-for-americans-2025-2030); [ASN](https://nutrition.org/new-perspective-in-the-journal-of-nutrition-reviews-protein-recommendations-in-the-2025-2030-dietary-guidelines/)
- Experts question whether a universal higher-protein recommendation is supported. FactCheck.org calls official claims that Americans broadly need "dramatically" more protein misleading. — [ASN/J Nutr perspective](https://nutrition.org/new-perspective-in-the-journal-of-nutrition-reviews-protein-recommendations-in-the-2025-2030-dietary-guidelines/); [FactCheck.org](https://www.factcheck.org/?p=279928)
- The DGA Vegetarian pattern is derived from U.S.-Style by removing poultry and seafood and keeping dairy and eggs. This is a precedent for building restricted templates by removing groups and re-balancing. — [IFIC](https://ific.org/?p=2449); [DGAC 2020 Part D Ch14](https://www.DietaryGuidelines.gov/sites/default/files/2020-07/PartD_Ch14_Patterns2%2B_first-print.pdf)
- **[training knowledge, not re-verified]** DGA 2020–2025 notes how to adapt the vegetarian pattern for vegans (replace dairy with fortified soy alternatives, more legumes/soy and nuts/seeds).
- Optifood's "problem nutrients" concept: when the food pattern cannot meet a nutrient, report it rather than distort the pattern. — [Ferguson, Optifood slides](https://www.slideshare.net/slideshow/optifood-improving-nutrition-programmes-for-the-future/29719180)
- Kirby already exempts nutrients with fewer than 3 meaningful sources from the 40% diversity rule, and names excluded top sources in §5.6. — SPEC §5.2, §5.6 (/home/user/kirby/docs/SPEC.md)

### Inferences
- **High protein:** compute `P_template` = protein in the seed basket at the user's kcal. If the user's target exceeds it:
  - (i) set `w⁺ = 0` for protein foods, dairy, legumes/soy, and add the protein gap as a "permitted surplus";
  - (ii) add a small within-group preference so the surplus goes to template-consistent sources;
  - (iii) let carbs/fat give way under the existing macro split.
  At 2.2 g/kg and low kcal, e.g. a 90 kg user cutting at 2,000 kcal (198 g protein, about 40% of kcal), the template will be far off on grains and fruit. That is expected, and the report already explains it as a priority trade-off.
- **Vegan:** build the vegan template from the Vegetarian template:
  - dairy goes to 0 or is replaced by fortified soy milk where Kirby's food set has it;
  - eggs go to 0;
  - legumes/soy and nuts/seeds go up.
  Nutrients lost with removed groups (B12, EPA/DHA, iodine, calcium) are handled by DRIs and the D-category alerts, not by the template. For **pescatarian**, use the Mediterranean template minus meat/poultry, with seafood raised.
- **Allergens and exclusions:** delete the excluded foods from the seed basket and re-normalize within the group. If a whole group disappears (e.g. tree nuts and peanuts for a nut-allergic user), drop that group's deviation term or move its grams to the nearest substitute group (seeds). Never leave an impossible soft target, because it adds a constant penalty that can distort tie-breaking.
- **Budget-short users:** the template is the lowest priority, so it gives way first, which is correct. The §5.5 "Stretch" card could show "+$X/wk returns fish to the starting-point amount".

### Gaps
- No study was found that tests Mediterranean-template optimization at ≥1.6 g/kg protein, or reports how far such baskets drift from the pattern.
- No published vegan Mediterranean food-group amounts from a US authority were found.

---

## Q3. MIP warm starts in HiGHS: can a template basket speed up solves and re-solves?

### Takeaway
Yes, the API supports it. The `highs` npm package (v1.16.0, which embeds HiGHS 1.16) has persistent models with `setSolution`, which takes dense or **sparse/partial** starts, plus `setBasis` and native lexicographic multi-objective. HiGHS *checks* a supplied start rather than assuming it is feasible, and uses a feasible one as the initial incumbent (primal bound). I found no benchmark showing speedups on diet-sized MIPs. The most reliable wins are likely (a) the previous solution as the start for slider-driven re-solves, and (b) stage k's solution as the start for stage k+1 of the lexicographic solve, which is feasible by construction. A raw template basket is often infeasible for a given user (allergens, budget, protein) and needs repair before it helps.

### Cited Findings
- **Local inspection of `highs` npm 1.16.0** (repo lovasoa/highs-js, npm "modified 2026-11-20"; extracted at /tmp/claude-0/-home-user-kirby/0385a1e3-b89c-55c7-87da-0f55987f5f30/scratchpad/pkg/package/):
  - README: "`highs.solve()` is the original compatibility API. It accepts CPLEX LP text". For repeated solves and model changes, use `highs.createModel(...)`, which supports "structured sparse input, repeated solves, model changes, callbacks, bases". The API table lists `changeColBounds`, `changeRowBounds`, `changeColCost`, `setSolution` and `setBasis`. Package major/minor versions match the embedded HiGHS version. — [highs on npm](https://www.npmjs.com/package/highs); [lovasoa/highs-js](https://github.com/lovasoa/highs-js)
  - `types.d.ts`: `setSolution(solution: SolutionInput | SparseSolutionInput)` "Supplies copied dense or sparse values as a solver start; it does not set a basis". "Supplying a start does not assert feasibility or optimality". HiGHS "checks rather than assumes feasibility". "For entry-wise partial primal column values, use `SparseSolutionInput`."
  - A `mipUserSolution` callback lets user code inject heuristic MIP candidates during branch-and-bound (`event.setSolution`, `event.repairSolution`).
  - Multi-objective: `passLinearObjectives`/`addLinearObjective`. "With the default lexicographic mode, larger `priority` values are optimized first". Each objective has `absoluteTolerance`/`relativeTolerance` "used for lower-priority objectives"; `blend_multi_objectives` instead combines them by weight. This maps directly onto §5.2's "fix it within 1%" scheme.
  - Options include `time_limit`, `mip_rel_gap`, `mip_max_nodes` and `mip_heuristic_effort`.
  - (The old `highs.solve(lpText)` API, which SPEC §5.2 implies, does not expose warm starts. Kirby would need the persistent `createModel` API.)
- HiGHS docs: if integer variables are set to integer values, HiGHS solves the LP with them fixed, or a MIP if the assignment is incomplete. A feasible result gives the MIP solver an initial primal bound. Partial (feasible) integer assignments can be passed via `setSolution`. — [HiGHS docs, Further features (stable)](https://ergo-code.github.io/HiGHS/stable/guide/further); [dev](https://ergo-code.github.io/HiGHS/dev/guide/further) (search snippet; page fetch blocked)
- Conflicting older user reports say `Highs_setSolution` expected a complete solution, and that an infeasible start was discarded with no repair. These probably predate current versions. — [HiGHS GitHub discussion #979](https://www.github.com/ERGO-Code/HiGHS/discussions/979); [JuMP Discourse, infeasible warmstart](https://discourse.julialang.org/t/infeasible-warmstart-with-jump-highs/106869); [HiGHS discussion #1401](https://www.github.com/ERGO-Code/HiGHS/discussions/1401)
- General solver guidance (Gurobi, not HiGHS): completing a partial MIP start means solving sub-MIPs and "can be computationally expensive". — [Gurobi warm start docs](https://docs.gurobi.com/projects/optimizer/en/13.0/features/warmstart.html)
- The R `highs` package documents warm-starting and sensitivity analysis with the same HiGHS core. — [CRAN highs warm-start vignette](https://ftp.fau.de/cran/web/packages/highs/vignettes/warm-start.html)

### Inferences
- **Where a start helps:** a MIP start mainly speeds things up by giving an early incumbent for pruning. It doesn't shorten LP solves. In Kirby's model, the integer `y_f` (about 250 binaries) with linking constraints are the hard part, so a good incumbent can matter. That is an inference, not measured.
- **Start sources, in priority order:**
  1. **The previous solution** (same user, small change: slider, price, lock/ban). It is usually feasible, or nearly so (a ban breaks it at one variable). This is the best fit for the <500 ms live re-solve target in §2.2.
  2. **Stage k → stage k+1** in the lexicographic sequence. The stage-k optimum satisfies stage k+1's added "within 1%" constraint by construction, so it is always a feasible start. Alternatively, use HiGHS native lexicographic multi-objective with `relativeTolerance = 0.01` and let HiGHS handle it internally. Benchmark both.
  3. **The repaired template seed** for a first solve or "Edit my answers". Take `B(kcal, pattern)`, remove excluded foods, scale to energy, then pass **only the `y_f` assignment (sparse)** so HiGHS solves for the continuous `x_f`. Partial integer starts are what the docs say are supported. A full `x` vector will usually break budget/protein/UL rows and be rejected.
- **Keep the model alive:** build one persistent `Model` per worker, and on slider moves call `changeRowBounds`/`changeColCost` instead of rebuilding LP text. The persistent API exists for exactly this, and it also keeps the basis for LP re-solves (the §5.5 shadow-price relaxation).
- **Safety nets:** set `time_limit` (e.g. 400 ms for live updates) and a `mip_rel_gap` (e.g. 1%) for interactive solves. Run a full solve when the user stops interacting. Because a warm start gives an incumbent early, a time-limited solve still returns something good. This is the strongest practical argument for seeding.
- **Measure it:** add a benchmark to the golden tests (§11) comparing cold, previous-solution, stage-chained and template-seed starts on each golden profile, using wall time and `mip_node_count`. Decide from the data. No published speedup numbers apply to this model size.

### Gaps
- No benchmark was found for warm-start speedups on diet MIPs of roughly 250 binaries in HiGHS or in Wasm.
- Whether HiGHS 1.16's native lexicographic multi-objective supports MIP (not just LP), and how its tolerances interact with integer variables, was not confirmed from HiGHS docs (host blocked). The `types.d.ts` comments do not restrict it to LP.
- The current HiGHS behaviour on a partial/infeasible start (repair vs discard) should be checked in the solver log for the shipped version.

---

## Q4. Validation: do optimized baskets still "count" as the pattern?

### Takeaway
Score every **baseline basket at build time** and every **golden-profile output in CI** against absolute-threshold indices: MEDAS items (minus alcohol) and HEI-2020 (density standards). aMED and the Fung DASH score use population medians/quintiles and can't score a single basket. Keep scores out of the UI (§2.2). Track **drift**: how far the user's optimized basket moved from the seed, per group, and why.

### Cited Findings
- TFP 2021 used HEI-2015 as a quality gate on its reference diets. — [Hispanic TFP, *Nutrients* 2024](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11397355/)
- USDA considered HEI components as model constraints. — [USDA TFP Alternative Approaches](https://fns-prod.azureedge.us/sites/default/files/resource-files/TFP-alt-approaches-report.pdf)
- Darmon/Maillot validation: the median NDS:LIM of LP-selected foods rose as nutritional constraints tightened, which is a template for "check the output's quality metric against constraint stringency". — [Maillot et al., nutrient profiling validated with LP](https://www.researchgate.net/publication/5357236_Nutrient_Profiling_Can_Help_Identify_Foods_of_Good_Nutritional_Quality_for_Their_Price_a_Validation_Study_with_Linear_Programming)
- Optifood phase III re-tests recommendations under worst-case nutrient values, which parallels Kirby's p10/p90 conservative mode. — [Ferguson et al. 2004, LSHTM](https://researchonline.lshtm.ac.uk/id/eprint/7758)
- LP could not build optimal diets from unprocessed-only or ultra-processed-only food sets, so the food-set composition limits which pattern scores are reachable. — [PMC8619544](https://pmc.ncbi.nlm.nih.gov/articles/PMC8619544) (snippet)
- TFP-type models have many binding food-group constraints (14 of 44), and binding rows show where the pattern is being forced. — [*Food Policy* 2024](https://www.sciencedirect.com/science/article/pii/S0306919224001921)
- **[training knowledge, not re-verified; verify each before citing]**
  - **MEDAS:** 14-item PREDIMED screener (Schröder et al. 2011, *J Nutr*). Absolute frequency items: olive oil as main fat, ≥4 tbsp/day olive oil, ≥2 servings/day vegetables, ≥3/day fruit, <1/day red/processed meat, <1/day butter/cream, <1/day sugary drinks, ≥3/week legumes, ≥3/week fish/seafood, <3/week commercial sweets, ≥3/week nuts, white over red meat, ≥2/week sofrito, and ≥7 glasses/week wine.
  - **aMED:** Fung et al. 2005, scored against cohort *medians*, with an alcohol component.
  - **DASH:** Fung et al. 2008 uses *quintiles*; Mellen et al. 2008 uses absolute nutrient targets.
  - **HEI-2020:** 13 components, 100 points, mostly per-1,000 kcal density standards; the fatty-acid component is a ratio.

### Inferences
- **Build-time checks (each baseline basket):**
  - HEI-2020 ≥ threshold (e.g. ≥ 80);
  - "Kirby-MEDAS": at least 10 of 12 applicable items, excluding wine and sofrito, or scoring them not applicable;
  - all DRIs met for the reference adult;
  - per-group amounts within ±10% of `T_g`.
  The build fails otherwise, mirroring §7.3's fail-on-unverified rule.
- **CI checks (golden profiles, §11):** report per-profile HEI-2020, Kirby-MEDAS, and **drift per group** (`d_g⁺, d_g⁻` from the solve). Assert that drift has a reason. Every group off by more than X% should trace to a binding higher-priority constraint (budget, protein, exclusion, UL), found the way §5.6 finds causes. Unexplained drift points to a weighting bug.
- **Pitfalls:**
  1. **Alcohol items.** MEDAS and aMED reward wine or alcohol, so Kirby's version is non-standard. Never label it "MEDAS score" externally.
  2. **Absolute vs density.** MEDAS serving counts get easier at high kcal. Use HEI (density) to compare across calorie levels and Kirby-MEDAS only within a level.
  3. **Olive-oil ≥4 tbsp/day** is about 480 kcal. It will fail for low-fat splits and low-energy targets; let it fail and log the reason.
  4. **Ratio and capped components** (HEI fatty acids, moderation components) are nonlinear, so validate them after the solve rather than in the MILP.
  5. **Food-group mapping.** Scoring needs each Kirby food mapped to FPED-style cup/oz-equivalents. Legumes can count as protein foods or vegetables in DGA patterns, so pick one rule and apply it the same way in templates and scoring. This is new curation work in `foods.curated.yaml`.
  6. **Score after rounding** (§5.3): rounding to purchase units can move a group across a threshold.
  7. **Teaching to the test.** If thresholds enter the objective, solutions land exactly on cutoffs. Keep scoring separate from the objective.

### Gaps
- None of the score definitions (MEDAS thresholds, aMED, Mellen DASH, HEI-2020 standards) were opened this session.
- No study was found that reports MEDAS or aMED of LP-optimized diets, so the pitfall list is inferred.
- Whether a new HEI version (for DGA 2025–2030) has been released was not checked.

---

## Q5. Should the "why" panel name the template as a rule source? (short)

### Takeaway
Yes. Templates are internal, but they shape the basket, and §1.3 requires every rule to have a source. List the template as a cited rule ("Starting point: USDA healthy eating pattern, Mediterranean-style, adjusted to your targets") in the §5.6 explanations wherever it decided an inclusion or tie-break. It does not need to be a choosable "diet". Research suggests that disclosing a default does not weaken it.

### Cited Findings
- Disclosing defaults did not reduce their effect across seven experiments (Steffel, Williams & Pogacar 2016, *JMR*). — [WUSTL record](https://profiles.wustl.edu/en/publications/ethically-deployed-defaults-transparency-and-consumer-protection-/)
- Telling people a default's influence or purpose did not significantly change its effect (Bruns et al. 2018, *J Econ Psychol*). — [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=2816227)
- Proactive transparency about a default's purpose *increased* compliance (Paunov, Wänke & Vogel 2019, *BPP*). — [IDEAS/RePEc](https://ideas.repec.org/a/cup/bpubpo/v3y2019i02p187-208_00.html)
- The FTC's 2022 dark-patterns report includes "design elements that induce false beliefs" among its categories. — [Hunton summary of FTC report](https://www.hunton.com/privacy-and-cybersecurity-law-blog/ftc-releases-report-on-dark-patterns); [FTC PDF](https://www.ftc.gov/system/files/ftc_gov/pdf/P214800%20Dark%20Patterns%20Report%209.14.2022%20-%20FINAL.pdf) (PDF not opened)

### Inferences
- In "Why it's here", show the template's share alongside nutrient contributions ("part of your healthy starting point: seafood 2×/week"), with a citation pip to the DGA pattern. In "what changed", note big departures ("less fish than the starting point: budget").
- Use the DGA's term "Mediterranean-style", or just "USDA healthy eating pattern", with claimType `dietary-guidance`. Avoid "Mediterranean diet", which invites disease-claim wording that the §7.5 lint bans.
- No settings screen is needed. A single "Starting point" row in Food library/About is enough to meet "nothing hidden".

### Gaps
- No study was found on disclosing *internal optimizer templates* specifically. The transparency evidence above comes from choice defaults in other domains.
