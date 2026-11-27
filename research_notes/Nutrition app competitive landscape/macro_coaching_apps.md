# Macro Coaching & Nutrition Tracking Apps: Competitor Profiles (as of Nov 2026)

> **Method note:** WebFetch could not reach any page in this session (macrofactor.com, blog.myfitnesspal.com and apps.apple.com all failed DNS resolution, which points to the session's network allowlist). Every finding below comes from search-engine result summaries of the cited pages, not from reading the pages in full. Primary sources (official sites, help centers, press releases) are preferred where available. Many 2026 "review" sites (nutrola.app, nutriscan.app, calorix.ai, bentobunny.app, etc.) are competitor or affiliate SEO content and are flagged as such. Exact prices and quotes should be re-checked on the official pages before publication.

## Q1. Core user flow, onboarding questions, and how targets are computed

### Takeaway
The serious "coach" apps (MacroFactor, Carbon, RP Diet Coach) all follow the same pattern: brief body-stats onboarding, then a goal/phase, a protein level, and a diet-style or carb/fat split, followed by weekly algorithmic adjustment driven by logged intake and weight trend. RP is the only one that also sets per-meal macros by training time. None of them does what Kirby does: solve for a basket of foods.

### Cited Findings
**MacroFactor**
- Its adaptive TDEE ("expenditure") algorithm compares logged calorie/macro intake with the weight trend to estimate true energy expenditure and detect metabolic changes. — [MacroFactor: Expenditure Modifiers](https://macrofactor.com/expenditure-modifiers/)
- Reviews say it starts from a population-based estimate and recalculates weekly from logged calories and actual weight change. One cites convergence in about 2–4 weeks (FAQ snippet, not company-stated). — [CalorieRankings review](https://calorierankings.com/reviews/macrofactor/); [Bento Bunny review](https://www.bentobunny.app/reviews/macrofactor-review)
- Coached programs set the energy target from goal and expenditure, assign protein from the user's preferences and exercise habits, and split the leftover calories between fat and carbs. Collaborative programs let the user set the carb/fat split with a ratio slider. — [MacroFactor Help: High-Carb and Low-Fat Macro Program](https://help.macrofactorapp.com/en/articles/84-high-carb-and-low-fat-macro-program)
- In coached setup the user picks a diet style (balanced, low-fat, low-carb, keto) and one of four protein levels (low, moderate, high, extra high). For manual or collaborative programs a guide suggests about 1.2–2.2 g/kg. — [FeastGood: MacroFactor guide](https://feastgood.com/macrofactor-guide/); [FeastGood: lean bulk setup](https://feastgood.com/macrofactor-lean-bulk-setup/)
- MacroFactor says it raised protein targets for users who report regular resistance training: slightly when bulking or maintaining, and more when cutting with a preference for higher protein. — [MacroFactor: Expenditure Modifiers](https://macrofactor.com/expenditure-modifiers/) (per search summary; the exact page holding this statement was not confirmed)
- Default micronutrient goals are set and updated automatically from age, sex, weight and program. Users can override any nutrient with a floor, target and ceiling. — [MacroFactor Help: Set Custom Nutrient Goals](https://help.macrofactorapp.com/en/articles/136-set-custom-nutrient-goals)

**Carbon Diet Coach (Layne Norton)**
- Weekly check-ins (weight trend, adherence to last week's targets, energy levels) drive the algorithm's target changes, and the app explains what changed and why. — [FeastGood: Carbon review](https://feastgood.com/carbon-diet-coach-review/); [Nutriscan: Carbon review](https://nutriscan.app/blog/posts/is-carbon-diet-coach-worth-it-2026-b08ffeab07) (competitor blog)
- A planner lets users shift calories/macros on a given day and rebalances the rest of the week. Supported phases include fat loss, muscle gain, maintenance and reverse dieting, plus IF windows, refeeds and diet breaks. — [FeastGood: Carbon review](https://feastgood.com/carbon-diet-coach-review/)
- Built by Layne Norton's team; one source names RD Keith Kraker as co-creator. — [Built by Foundry](https://www.builtbyfoundry.io/blog/layne-norton-carbon-diet-coach-subscription-app)

**RP Diet Coach (Renaissance Periodization)**
- Onboarding asks for height, weight, average daily steps, workout days, workout difficulty, preferred meals per day and nightly sleep hours. — [FeastGood: RP Diet App review](https://feastgood.com/rp-diet-app-reviews/)
- The user picks 2–6 meals per day. Help-center topics cover maintenance, muscle gain and fat-loss phases and body fat %. — [Shunketo guide](https://shunketo.com/article/how-to-use-rp-diet-app) (low-quality source); [RP Help: Getting Started](https://help.rpstrength.com/hc/en-us/sections/31150771646999-Getting-Started)
- The app sets meal timing from the sleep/wake and training schedule and the chosen number of meals, then gives grams of protein, carbs and fat for each meal. — [FeastGood: RP Diet App review](https://feastgood.com/rp-diet-app-reviews/)
- Weigh-ins two or three times a week adjust calories for the coming days. — [Sisyphus Strength review (2021)](https://sisyphusstrength.com/blog/2021/6/28/rp-diet-app-a-full-review)
- Diet filters include dairy-free, vegetarian, vegan, paleo, gluten-free, grain-free and low-FODMAP. — [Shunketo guide](https://shunketo.com/article/how-to-use-rp-diet-app) (low-quality; verify)

**MyFitnessPal (MFP)**
- Free users can set macro goals as percentages only. Premium adds gram-based macro goals. — [MarketersMedia press release, Sep 2025](https://markets.financialcontent.com/wral/article/marketersmedia-2025-9-18-myfitnesspal-updates-premium-pricing-adds-macro-tools) (promotional); [MySimplePlan deep dive](https://blog.mysimpleplan.com/post/behind-the-paywall-myfitnesspal-premium-vs-free-2025-deep-dive)
- Meal Planner (Premium+) builds plans from stated allergens, calorie targets, dietary and protein preferences and household size. — [Bloomberg, Feb 12 2025](https://www.bloomberg.com/news/articles/2025-02-12/myfitnesspal-to-offer-personalized-ai-meal-planning-after-quietly-buying-startup); [Athletech News](https://athletechnews.com/myfitnesspal-acquires-intent-adds-personalized-meal-planning/)

**Cal AI (photo-first)**
- The price is shown only after a long onboarding quiz. — [eesel.ai: Cal AI pricing](https://www.eesel.ai/blog/cal-ai-pricing); [ASOitis teardown](https://asoitis.com/case-studies/cal-ai)

### Inferences
- MacroFactor's coached flow (diet style, protein level, carb/fat ratio slider) is the closest UX analog to Kirby's macro-split preset and carb/fat slider. Kirby users will likely expect similar vocabulary (low, moderate, high protein; balanced, low-fat, low-carb, keto).
- RP Diet Coach is the only mainstream app that turns training time into per-meal macro distribution, the concept that inspired Kirby. Its known rigidity (see Q4) suggests Kirby should treat meal timing as optional guidance rather than an enforced schedule.
- Every incumbent's targets depend on ongoing logging and weigh-ins. Kirby, with no logging and no accounts, can only offer static targets from formulas unless it adds manual re-check-ins.

### Gaps
- MacroFactor's exact initial TDEE formula and its g/kg protein value for each preset could not be read from primary docs (fetch blocked).
- No primary source was found for Carbon's onboarding questions or protein formula.
- Lose It! and Cronometer onboarding and target formulas were not researched in depth.

## Q2. Pricing (US, late 2026)

### Takeaway
Paid coaching apps cluster at about $60–$120/year. MFP's meal-planning tier costs $99.99/yr. Cronometer Gold is about $60/yr. MacroFactor has no free tier. Third-party price reports conflict widely, so verify on official stores.

### Cited Findings
- **MacroFactor:** $11.99/mo or $71.99/yr, 7-day free trial, no free tier. A bundle with MacroFactor Workouts is reported at about $89.99/yr. — [Bento Bunny](https://www.bentobunny.app/reviews/macrofactor-review); [Fonzi review](https://fonzi.ai/blog/macrofactor-review); [FeastGood: Nutrition + Workouts bundle](https://feastgood.com/macrofactor-nutrition-workouts-review/). One blog labels $71.99 as the 2021 launch price, so it may be outdated. — [Nutrola](https://nutrola.app/en/blog/how-much-does-macrofactor-cost-now-2026) (competitor)
- **Cronometer Gold:** $10.99/mo or $59.99/yr in the US, checked against the App Store and Gold page Oct 23 2026. — [Calorix](https://calorix.ai/compare/cronometer-price/); [Amy Food Journal (checked Sep 19 2026)](https://www.amyfoodjournal.com/blog/cronometer-review). Conflicting reports: $8.99/mo and $54.99/yr ([Nutrient Metrics](https://nutrient-metrics.com/en/guides/cronometer-price-increase-analysis/)); $49.99/yr ([Nutrola](https://nutrola.app/en/blog/how-much-does-cronometer-cost-now-2026)). The free tier includes micronutrient tracking and the diary. — [Cronometer Gold page](https://cronometer.com/gold/)
- **MyFitnessPal:** Free; Premium $19.99/mo or $79.99/yr; Premium+ (adds Meal Planner and grocery lists) $24.99/mo or $99.99/yr. — [GlobeNewswire: 2026 Winter Release](https://www.globenewswire.com/news-release/2026/02/24/3243668/0/en/myfitnesspal-debuts-its-2026-winter-release.html); [Solin guide](https://www.solin.stream/guides/myfitnesspal-pricing). The barcode scanner moved behind the paywall in Oct 2022. — [MySimplePlan](https://blog.mysimpleplan.com/post/behind-the-paywall-myfitnesspal-premium-vs-free-2025-deep-dive)
- **RP Diet Coach:** sources conflict. Monthly from $14.99 and yearly $99.99–$149.99 with sale variants ([Adapty paywall library](https://adapty.io/paywall-library/rp-diet-coach/)). The App Store lists a $79.99 sale yearly plan and a $14.99 monthly plan ([App Store US](https://apps.apple.com/us/app/rp-diet-coach-planner/id1330041267)). Another source gives $14.99/mo and $119.99/yr ([Nutrola](https://nutrola.app/en/blog/is-rp-diet-worth-it-2026), competitor).
- **Carbon Diet Coach:** commonly $9.99/mo, $49.99 for 6 months or $79.99/yr, but reports range up to $14.99/mo and $99.99/yr. Paid-only. — [Nutriscan pricing](https://nutriscan.app/blog/posts/carbon-diet-coach-pricing-2026-plans-7a3d15e78c); [Nutriscan review](https://nutriscan.app/blog/posts/is-carbon-diet-coach-worth-it-2026-b08ffeab07); [Nutrola](https://nutrola.app/en/blog/how-much-does-carbon-diet-coach-cost-now-2026) (all competitor blogs)
- **Lose It!:** Premium $79.99/yr with a 7-day trial per the help center (checked Oct 23 2026), reportedly up from $39.99 in early 2026. Several 2026 reviews still list $39.99. — [Calorix](https://calorix.ai/compare/lose-it-premium-price/); [Nutrient Metrics](https://nutrient-metrics.com/en/guides/lose-it-price-increase-analysis/)
- **Cal AI:** most guides cite about $9.99/mo or about $29.99/yr. The App Store reportedly lists five prices from $2.99 to $29.99. Photo scanning requires payment. — [eesel.ai](https://www.eesel.ai/blog/cal-ai-pricing); [PlateLens](https://platelens.app/blog/cal-ai-price) (competitor)
- **Eat This Much (meal-plan generator, adjacent):** free tier plans one day at a time; Premium reported at $8.99–$14.99/mo or $59.99/yr. — [The AI Tools Box](https://theaitoolsbox.com/tool/eat-this-much-review/); [App Store](https://apps.apple.com/app/id981637806)
- **Noom:** now sells GLP-1 programs under Noom Med. Its own pages list microdose GLP-1Rx starting at $79, $99 or $129 (pages conflict) and a telehealth program from $39 (medication not included). — [Noom plans](https://www.noom.com/plans); [Noom: What is Noom Med](https://www.noom.com/blog/weight-management/what-is-noom-med-and-how-much-does-it-cost-and-what-do-you-get/); [Noom vs LifeMD](https://www.noom.com/blog/weight-management/noom-vs-lifemd/)

### Inferences
- Users already pay $60–$120/yr for target-setting plus logging, and MFP charges a $20/yr premium (Premium to Premium+) for meal planning. That suggests a willingness-to-pay ceiling for a planning-only tool. A no-account, on-device web app like Kirby is probably positioned as free or a low one-time price.

### Gaps
- Official current prices for RP Diet Coach, Carbon and MacroFactor could not be read directly (App Store fetch blocked).

## Q3. Do they suggest what to eat? Meal timing/templates, micronutrient gaps, cost/budget, citations, alerts

### Takeaway
Only RP (per-meal portions from approved foods), MFP Premium+ (recipe-based meal plans and grocery lists with Instacart), Cronometer Gold (Oracle food suggestions for remaining nutrients) and standalone generators like Eat This Much meaningfully say what to eat. No major macro coach found optimizes protein per dollar against user-entered prices, and none presents a weekly whole-diet "blueprint" covering micronutrients and plant variety. MacroFactor, the market's evidence leader, has no meal planning or food suggestion feature as of Nov 2026.

### Cited Findings
**Food suggestions / "what to eat"**
- **MacroFactor:** no meal-planner or food-suggestion feature appears in 2026 release notes or the 2026 Annual Report. The Year 6 roadmap covers Workouts (600+ exercise videos, customization, WearOS), food-log manipulation (move, copy, reuse), AI logging accuracy and a period-aware weight trend. — [MacroFactor 2026 Annual Report](https://macrofactor.com/annual-report-2026/); [MacroFactor Monthly, May 2026](https://macrofactor.com/mm-may-2026/); [MacroFactor Monthly, April 2026](https://macrofactor.com/mm-april-2026/)
- **Cronometer, Oracle "Food Suggestions" (Gold):** looks at what was logged so far that day and suggests foods that fit the remaining nutrient targets. Users can filter by diet style and thumbs-down foods to exclude them. — [Cronometer forum: New Feature – Nutrient Oracle Food Suggestions](https://forums.cronometer.com/discussion/306/new-feature-nutrient-oracle-food-suggestions)
- **Cronometer, "Ask the Oracle" nutrient search:** a separate tool in the Foods tab that lists the top foods for a chosen nutrient, ignoring the diary. Staff point users there because Food Suggestions cannot target one specific nutrient. — [Cronometer forum: Food suggestions for specific nutrient](https://forums.cronometer.com/discussion/1777/food-suggestions-for-specific-nutrient); [forum thread 2273](https://forums.cronometer.com/discussion/2273/food-suggestions-for-specific-nutrients)
- Cronometer users report that the like/dislike filter fails and that suggestions come back empty for a low nutrient with the vegan filter on. — [Cronometer forum comment](https://forums.cronometer.com/discussion/comment/10772)
- Cronometer users have asked for a meal planner and grocery list since 2018, with staff saying "no timeline", and in 2025 for a full-day planner that hits targets using their own recipes. — [Cronometer forum: feature request all day food planner](https://forums.cronometer.com/discussion/6666/feature-request-all-day-food-planner); [Cronometer forum: Macro Meal Planning](https://forums.cronometer.com/discussion/comment/16645)
- **MFP Meal Planner (Premium+):** personalized plans from allergens, calorie targets, diet and protein preferences and household size, with automated grocery lists and ingredient ordering from major e-retailers. — [Bloomberg](https://www.bloomberg.com/news/articles/2025-02-12/myfitnesspal-to-offer-personalized-ai-meal-planning-after-quietly-buying-startup); [CO/AI](https://getcoai.com/news/myfitnesspal-acquires-intent-to-combine-meal-planning-grocery-list-creation-and-calorie-tracking-in-one-ai-app/)
- MFP's Feb 2026 Winter Release added a Recipes tab (search by ingredient, diet approach or meal type), saved favorites for future plans, a "Blue Check Collection" of RD-reviewed recipes and Instacart perks ($10 off the first three $50+ orders for new Instacart users, through Aug 16 2026). — [GlobeNewswire](https://www.globenewswire.com/news-release/2026/02/24/3243668/0/en/myfitnesspal-debuts-its-2026-winter-release.html); [MFP corporate blog](https://news.myfitnesspal.com/how-myfitnesspals-2026-winter-release-cuts-through-nutrition-noise/)
- **RP Diet Coach:** meals appear as cards. The user picks foods from an approved list and the app says how much of each to eat for that meal's macros. — [Sisyphus Strength (2021)](https://sisyphusstrength.com/blog/2021/6/28/rp-diet-app-a-full-review). The current listing (v1.57.x, Oct 2026) mentions a "Recipe Builder that creates meals to fit your macros" and a rebuilt Shopping List. — [Aptoide listing](https://rp-diet-renaissance-periodization-llc.en.aptoide.com/app); [App Store](https://apps.apple.com/us/app/rp-diet-coach-planner/id1330041267)
- **Lose It!:** Premium includes "Meal & Exercise Planning" with no curated programs. No new AI meal-planning feature was found. — [Calorix](https://calorix.ai/compare/lose-it-premium-price/)
- **Eat This Much:** generates plans from calorie and macro targets with diet filters, a "daily price limit" budget control (the low setting excludes generally expensive ingredients) and grocery lists (Premium). — [Nutriscan: budget meal-planning apps](https://nutriscan.app/blog/posts/best-app-for-budget-meal-planning-2026-7c41ae90b2); [The AI Tools Box](https://theaitoolsbox.com/tool/eat-this-much-review/); [App Store](https://apps.apple.com/app/id981637806)
- Other "tell me what to eat" generators: Prospre (weekly plan and grocery list from goals and favorite foods), MacroPath ("Just tell me what to eat", Instacart sync, $9.99), MacroPlan (lifter batch-prep), Macrostax (per-meal macro plans). — [Prospre](https://www.prospre.io/meal-plan-generator); [MacroPath](https://www.macropath.ai/); [MacroPlan](https://macroplan.app/); [Macrostax App Store](https://apps.apple.com/us/app/macrostax-macro-meal-planner/id1568593622)
- Mealime reportedly shut down Oct 21 2026 (single secondary source, unverified). — [Nutriscan](https://nutriscan.app/blog/posts/best-app-for-budget-meal-planning-2026-7c41ae90b2)

**Meal timing / templates relative to training (RP)**
- The RP app sets macros by workout time "so that you have enough fuel for energy and recovery". — [FeastGood: RP Diet App review](https://feastgood.com/rp-diet-app-reviews/)
- It puts most carbs after the workout and moves fat away from the training window. — [Fuel Chefs: 5 annoying things with the RP diet app](https://fuelchefs.com/lifestyle/annoying-things-with-the-rp-diet-app/)
- RP's static fat-loss templates use six meals per day, including a workout shake. The simplified templates use three meals plus an optional snack and no shake. — [RP: Simplified RP Diet Templates](https://rpstrength.com/blogs/articles/rp-diet-templates-simplified)
- The current App Store copy promises "Meal timing guidance – Learn when to eat to maximize results, reduce hunger, and keep muscle." — [App Store](https://apps.apple.com/US/app/id1330041267)
- The 1.5 overhaul made calories visible, simplified food entry and allowed weekly calorie flexibility between days. — [RP: Diet Coach app update 1.5 top questions](https://rpstrength.com/blogs/articles/rp-diet-coach-app-update-top-questions); [RP podcast: We Changed the RP Diet Coach App](https://rpstrength.com/blogs/podcasts/we-changed-the-rp-diet-coach-app-heres-why)
- No other major app (MacroFactor, Carbon, MFP, Cronometer, Lose It!) was found to distribute macros per meal relative to training. — negative finding across searches above

**Micronutrient targets and gap detection**
- **Cronometer:** tracks up to about 84 micronutrients per food from an NCCDB-anchored database (not user-submitted), with customizable targets. — [CalorieRankings](https://calorierankings.com/reviews/cronometer/); [Independent App Reviews](https://independent-app-reviews.org/reviews/cronometer-review/). The Feb 25 2026 update expanded tracking to 92 nutrients and compounds and added a Calcium Absorption Score for Gold. — [Cronometer blog: updates](https://cronometer.com/blog/cronometer-updates-whats-new-improved)
- Gold "Oracle" nutrient targets adjust recommended micronutrient intakes for a chosen diet approach (keto, vegan, IF, etc.). — [Amy Food Journal](https://www.amyfoodjournal.com/blog/cronometer-review)
- **MacroFactor:** RDA-based micronutrient targets shown with a floor-to-ceiling range. The Nutrient Explorer charts intake over time and lists the foods contributing to each nutrient, and up to eight nutrients can be pinned as dashboard tiles (launched July 2023). — [MacroFactor: Nutrient Explorer](https://macrofactor.com/micronutrients-nutrient-explorer/); [MacroFactor Help: Micronutrient intake over time](https://help.macrofactorapp.com/en/articles/131-how-to-view-micronutrient-intake-over-time)
- MacroFactor's micronutrient data is weak for packaged foods, since labels omit most micros, and an App Store reviewer asked for per-food data-source labels and more NCCDB entries. — [Outlift review 2026](https://outlift.com/macrofactor-review/); [App Store reviews](https://apps.apple.com/us/app/macrofactor-macro-tracker/id1553503471?see-all=reviews&platform=iphone)

**Cost / budget awareness**
- The only budget control found in the category is Eat This Much's coarse "daily price limit". — [Nutriscan](https://nutriscan.app/blog/posts/best-app-for-budget-meal-planning-2026-7c41ae90b2)
- MFP's budget-adjacent features are grocery ordering via Instacart and other e-retailers, with promotional discounts. — [GlobeNewswire](https://www.globenewswire.com/news-release/2026/02/24/3243668/0/en/myfitnesspal-debuts-its-2026-winter-release.html); [CO/AI](https://getcoai.com/news/myfitnesspal-acquires-intent-to-combine-meal-planning-grocery-list-creation-and-calorie-tracking-in-one-ai-app/)
- No source was found showing protein-per-dollar ranking, user-entered store prices or budget-constrained optimization in MacroFactor, Cronometer, MFP, RP, Carbon, Lose It! or Cal AI. — negative finding across searches above

**Citations / evidence in-app**
- MacroFactor publishes long-form evidence articles and monthly research updates (e.g., a Sept 2026 article on protein timing, an Oct 2026 article on expenditure accuracy). — [MacroFactor Monthly, Sept 2026](https://macrofactor.com/mm-sept-2026/); [MacroFactor Monthly, Oct 2026](https://macrofactor.com/mm-oct-2026/)
- Carbon explains each weekly change to targets ("what changed and why"). — [FeastGood: Carbon review](https://feastgood.com/carbon-diet-coach-review/)
- MFP's "Blue Check" recipes are RD-reviewed. — [GlobeNewswire](https://www.globenewswire.com/news-release/2026/02/24/3243668/0/en/myfitnesspal-debuts-its-2026-winter-release.html)

### Inferences
- Kirby's open space: (1) solving a weekly basket of generic foods rather than recipes or per-day reactive suggestions, (2) explicit protein-per-dollar and budget constraints from user-entered prices, (3) plant-variety targets (30/week), and (4) cited alerts and compromise proposals when constraints conflict. No incumbent covers all four, and most cover none.
- Cronometer's Oracle is the closest analog to Kirby's micronutrient gap-filling, but it is reactive (after logging) and per-day. Kirby works proactively and per week.
- RP is the only direct precedent for training-relative meal distribution, and its static templates show a free or low-cost "template" product can coexist with the app.
- MFP's Intent deal makes "plan + grocery + order" a big-incumbent feature, but it is recipe-centric and household-centric, not whole-food, protein-per-dollar optimization.

### Gaps
- Could not confirm whether any app surfaces scientific citations next to targets in-app (vs. on its blog).
- Could not confirm what alert or notification types Cronometer or MacroFactor show for micronutrient shortfalls (e.g., push alerts vs. passive color indicators).
- No evidence either way on whether MFP's Meal Planner balances micronutrients or plant variety.

## Q4. What users praise and complain about; evidence of "tell me what to eat / what to buy" demand vs. logging fatigue

### Takeaway
Users praise MacroFactor for its adaptive algorithm and speed, and Cronometer for data depth. The big complaints are price, paywalls (MFP), rigidity (RP), data gaps (micronutrients in packaged foods) and AI photo-logging inaccuracy. Logging fatigue is a well-documented theme and is driving the shift to photo/voice logging. Demand for "plan my day / tell me what to buy" shows up in long-running feature requests and a crop of new generator apps. Reddit-specific evidence could not be retrieved.

### Cited Findings
**Praise**
- MacroFactor grew to about 600,000 users by Sept 2026, up from about 400,000 a year earlier, with no ads. — [MacroFactor 2026 Annual Report](https://macrofactor.com/annual-report-2026/); [Onbo Hub story](https://onbo-hub.com/apps/macrofactor/story)
- Cronometer's database quality (NCCDB, not user-submitted) is cited as "the reason micronutrient-focused users and clinicians keep recommending it". — [Independent App Reviews](https://independent-app-reviews.org/reviews/cronometer-review/); [CalorieRankings](https://calorierankings.com/reviews/cronometer/)
- A hands-on review found MFP's Meal Planner "pleasantly surprising", with good recipes and useful preference settings, but called the Premium vs. Premium+ split confusing. — [AOL](https://www.aol.com/tried-myfitnesspals-feature-helped-plan-090303382.html)

**Complaints**
- **Cronometer:** slow logging, an intimidating interface for beginners and a dated mobile experience. — [Caleye review](https://caleye.fit/blog/cronometer-app-honest-review/); [Calorietrackerindex](https://www.calorietrackerindex.com/reviews/cronometer/)
- **MacroFactor:** unreliable micronutrients for packaged foods. One App Store reviewer said onboarding returned a fixed protein figure they disputed (single anecdote). — [Outlift](https://outlift.com/macrofactor-review/); [App Store reviews](https://apps.apple.com/us/app/macrofactor-macro-tracker/id1553503471?see-all=reviews&platform=iphone)
- **RP Diet Coach:** rigid schedule ("bizarre" meal timing that can't be edited), refusal to log anything that exceeds a meal's macros, the need to eat every 3–4 hours, and no clean way to add a pre-workout snack beyond the 4–5 meal options. — [AppGrooves negative reviews](https://appgrooves.com/app/rp-diet-by-renaissance-periodization-llc/negative); [Fuel Chefs](https://fuelchefs.com/lifestyle/annoying-things-with-the-rp-diet-app/); [Carpe Friggin Diem review](https://www.carpefriggindiem.com/?p=3617)
- **MFP:** paywalling (barcode scanner since 2022, gram-based macros), upsells shown even to Premium users, and reported iOS crashes and sync failures. — [MySimplePlan](https://blog.mysimpleplan.com/post/behind-the-paywall-myfitnesspal-premium-vs-free-2025-deep-dive); [HealthGreenList](https://healthgreenlist.com/myfitnesspal-reviews/) (low-reliability source). A fitness review says the Meal Planner does not handle custom macro splits as precisely as a coach. — [Fuel Nutrition review](https://fuelnutrition.app/reviews/myfitnesspal-review) (competitor)
- **Cal AI:** billing complaints (TechCrunch reportedly covered reviews calling its subscription flows fraudulent, and some payments allegedly routed through Stripe, bypassing Apple IAP), a paywall triggered by the main Log button, and weaker accuracy on mixed dishes. — [eesel.ai](https://www.eesel.ai/blog/cal-ai-pricing); [Calsy review](https://calzy-app.com/blog/cal-ai-review) (competitor); [Bento Bunny](https://www.bentobunny.app/reviews/is-cal-ai-worth-it)
- **AI photo accuracy:** competitor-run benchmarks put MacroFactor at about ±6–7% MAPE vs. Cal AI at ±14.6%. A preliminary NIH test of four photo apps reportedly found readings about a third low, with Cal AI underestimating by 345 kcal. — [Nutrition Apps Ranked](https://nutrition-apps-ranked.com/en/articles/cal-ai-vs-macrofactor-vs-myfitnesspal-ranked-2026/); [HumanFuelGuide](https://humanfuelguide.com/en/articles/tools/macrofactor-vs-calai-for-accuracy-2026) (both may be competitor content; the NIH test is unverified)

**Logging fatigue / "tell me what to eat" demand**
- Manual logging is estimated at 5–15 min/day and blamed for burnout before results appear (vendor listicle). — [Fitia](https://fitia.app/learn/article/best-food-tracking-apps-weight-loss)
- Healthline notes that tracking requires time and effort and has been linked to food obsession and disordered eating in some people. — [Healthline: best calorie counters](https://healthline.com/nutrition/5-best-calorie-counters)
- A personal account describes quitting after realizing "I was delegating responsibility for my weight/health to an app", and finding life "much less stressful". — [Val Thinks Substack: Measure Mania](https://valthinks.substack.com/measure-mania)
- Long-standing Cronometer forum requests for a meal planner and grocery list (2018), for pre-planning diary groups against target macros (2021) and for a whole-day planner hitting targets (2025). — [Cronometer forum 6666](https://forums.cronometer.com/discussion/6666/feature-request-all-day-food-planner); [Cronometer forum comment 16645](https://forums.cronometer.com/discussion/comment/16645); [Cronometer forum: Pre-planning](https://forums.cronometer.com/discussion/4346/pre-planning-and-completed-feature)
- Market signals: MFP paid to acquire Intent (meal planning) and Cal AI (low-friction logging), and a cluster of 2025–26 apps market themselves on "Just tell me what to eat" (MacroPath) or auto-generated weekly plans and shopping lists (Prospre, MacroPlan). — [Bloomberg](https://www.bloomberg.com/news/articles/2025-02-12/myfitnesspal-to-offer-personalized-ai-meal-planning-after-quietly-buying-startup); [eWeek](https://www.eweek.com/news/myfitnesspal-acquires-cal-ai-teen-founders/); [MacroPath](https://www.macropath.ai/); [Prospre](https://www.prospre.io/meal-plan-generator)
- Cal AI hit 15M+ downloads and more than $30M in annual revenue in under two years (MFP figure); a co-founder claimed $40M+ over 12 months. — [eWeek](https://www.eweek.com/news/myfitnesspal-acquires-cal-ai-teen-founders/); [MLQ](https://mlq.ai/news/myfitnesspal-announces-acquisition-of-teen-founded-cal-ai-app/)

### Inferences
- Cal AI's commercial success shows that cutting logging friction is valuable to the mass market. Kirby removes logging entirely, which is a stronger form of the same value proposition, though Kirby gives up feedback-loop accuracy in exchange.
- RP's rigidity complaints are directly relevant: Kirby's serving caps and compromise proposals should keep plans flexible rather than strict.
- Cronometer's unmet planner requests, open for years, show that serious micronutrient trackers want forward planning against targets, which is exactly Kirby's premise.

### Gaps
- **Reddit:** no r/MacroFactor, r/cronometer, r/loseit, r/fitness or r/bodybuilding threads surfaced through search, and fetching was blocked. Reddit sentiment on meal-planning demand is unverified. Searching reddit.com directly (e.g., "MacroFactor meal plan", "Cronometer what to eat", "cheap protein per dollar") is recommended if network access allows.
- No quantitative data (surveys, retention rates) was found comparing "planning" vs. "logging" demand.
- MFP's claim that most Premium+ users drop the planner after a week came from an unsourced blog and was excluded.

## Q5. Recent product launches and pivots, 2024–2026

### Takeaway
2024–26 was dominated by AI photo/text logging (everyone shipped it), MFP's consolidation via acquisitions (Intent for planning, Cal AI for photo logging), MacroFactor expanding into training (Workouts, Jan 2026) rather than meal planning, Cronometer adding Gold photo logging and deeper nutrient coverage, and Noom pivoting to GLP-1 telehealth.

### Cited Findings
- **MacroFactor:**
  - AI food logging (photo and describe) was first added around late 2024, per a review. — [Nutrition Apps Ranked](https://nutrition-apps-ranked.com/en/articles/cal-ai-vs-macrofactor-vs-myfitnesspal-ranked-2026/)
  - May 2026 AI upgrade: multiple photos, combined text and photo, portion and exclusion instructions, consolidated into "Snap" and "Describe" modes. — [MacroFactor Monthly, May 2026](https://macrofactor.com/mm-may-2026/)
  - April 2026: photograph a cookbook recipe to pre-fill it, multi-format and multilingual label scanning, and a "MacroFactor vs Cal AI" piece. — [MacroFactor Monthly, April 2026](https://macrofactor.com/mm-april-2026/)
  - Jan 2026: MacroFactor Workouts launched, adding more splits, periodization, Live Activity and landscape mode. — [MacroFactor 2026 Annual Report](https://macrofactor.com/annual-report-2026/); [Version 5.5.7 notes](https://macrofactor.com/version-5-5-7/)
  - Roadmap: food-log manipulation, AI accuracy, period-aware weight trend, Workouts videos and customization, WearOS. No meal planning. — [MacroFactor 2026 Annual Report](https://macrofactor.com/annual-report-2026/)
- **MyFitnessPal:**
  - Acquired Intent (closed 2024, announced Feb 2025) and launched Meal Planner in Premium+ ($99.99/yr) in spring 2025. Intent's own app runs until April 2026, and its co-founders Will Sun and Peter Zhang joined MFP. — [Bloomberg](https://www.bloomberg.com/news/articles/2025-02-12/myfitnesspal-to-offer-personalized-ai-meal-planning-after-quietly-buying-startup); [Nutrition Insight](https://www.nutritioninsight.com/news/nutrition-tracker-meal-planner-diet-health-fitness-app-myfitnesspal-intent.html); [Android Authority](https://www.androidauthority.com/myfitnesspal-acquires-intent-3525696/)
  - Premium+ was announced April 9 2025. — [Solin guide](https://www.solin.stream/guides/myfitnesspal-pricing)
  - Feb 2026 Winter Release: Recipes tab, favorites, Blue Check RD recipes, Photo Upload for Meal Scan (US iOS), GLP-1 medication logging, Instacart perks. — [GlobeNewswire](https://www.globenewswire.com/news-release/2026/02/24/3243668/0/en/myfitnesspal-debuts-its-2026-winter-release.html); [MFP blog](https://blog.myfitnesspal.com/winter-release-2026-nutrition-tracking-updates/)
  - Acquired Cal AI (deal reportedly closed Dec 2025, announced Mar 2 2026). Cal AI keeps its 7-person team and runs as an independent app. — [eWeek](https://www.eweek.com/news/myfitnesspal-acquires-cal-ai-teen-founders/); [Wikipedia: MyFitnessPal](https://en.wikipedia.org/wiki/MyFitnessPal)
- **Cronometer:**
  - Feb 25 2026: Photo Logging beta for Gold, using AI to match foods against its lab-analyzed database; tracking expanded to 92 nutrients and compounds; Calcium Absorption Score. — [Cronometer blog](https://cronometer.com/blog/cronometer-updates-whats-new-improved); [Cronometer Support: Photo-Logging](https://support.cronometer.com/hc/en-us/articles/39013533811092-Mobile-Photo-Logging)
  - A press release cites 13M+ users. — [PR Newswire](https://www.prnewswire.com/news-releases/cronometer-launches-premium-photo-logging-fast-verified-nutrition-tracking-for-real-life-302549752.html)
  - Some 2026 third-party reviews wrongly say Cronometer has no photo logging. — e.g., [Bento Bunny](https://www.bentobunny.app/reviews/cronometer-review)
- **RP Diet Coach:**
  - The 1.5 overhaul added visible calories, simpler entry and weekly calorie flexibility. — [RP blog](https://rpstrength.com/blogs/articles/rp-diet-coach-app-update-top-questions)
  - An AI Food Scanner (photo or text, prioritizing RP-verified foods) followed. — [RP blog: AI Food Scanner](https://rpstrength.com/blogs/articles/diet-coach-app-update-our-ai-food-scanner-is-finally-here)
  - v1.57.x rebuilt weigh-ins, meal adjustment, Shopping List and settings; the latest v1.57.7 is dated Oct 31 2026 (third-party APK site). — [App Store](https://apps.apple.com/us/app/rp-diet-coach-planner/id1330041267); [Aptoide](https://rp-diet-renaissance-periodization-llc.en.aptoide.com/app)
  - RP podcast on major Diet and Hypertrophy app updates. — [RP podcast](https://rpstrength.com/blogs/podcasts/major-updates-to-the-rp-diet-hypertrophy-apps-rp-strength)
- **Lose It!:** "Snap It" photo logging (limited free uses, unlimited on Premium) and a reported price rise from $39.99 to $79.99/yr in 2026. — [Calorix](https://calorix.ai/compare/lose-it-premium-price/); [Nutrient Metrics](https://nutrient-metrics.com/en/guides/lose-it-price-increase-analysis/)
- **Noom:** built out Noom Med (microdose and full-dose GLP-1Rx, "Proactive Health Microdose") bundling clinical care, medication and coaching. — [Noom plans](https://www.noom.com/plans); [Noom GLP-1Rx Plus](https://www.noom.com/med/glp-1rx-plus/)
- **Fitbod:** no built-in nutrition or macro feature was found as of 2026; it is listed as "fitness-first (nutrition secondary)" and paired with separate trackers. — [Nutrola](https://nutrola.app/en/blog/what-is-the-best-fitness-app-with-nutrition-tracking-2026) (competitor)

### Inferences
- The industry's investment is going into logging friction (AI capture) and, at MFP, into recipe-based planning and commerce. The evidence-based coaches (MacroFactor, Carbon) have not entered food selection, which leaves a "what should my week of groceries be" niche for evidence-minded lifters, the RP/MacroFactor audience.
- MacroFactor expanding into training rather than meal planning makes a planning tool complementary to it rather than competitive. Kirby could position as a companion ("set targets in MacroFactor or Carbon, get your shopping blueprint in Kirby").
- GLP-1 support (MFP logging, Noom Med) is a new user segment with high protein-per-calorie needs, which is potentially relevant to Kirby's protein-focused optimization.

### Gaps
- Carbon Diet Coach launches in 2024–26 were not found.
- Whether MFP has integrated Cal AI technology into the main MFP app is unconfirmed; none of the release sources mention it.
- Exact release dates for RP's AI Food Scanner and the 1.5 overhaul were not captured.
