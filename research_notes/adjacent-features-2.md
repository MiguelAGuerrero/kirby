# Adjacent-app features for Kirby (scan 2): waste, households, rotation, trips, other costs

*Researched 2026-11-28. Builds on `reports/Nutrition app competitive landscape.md` and `docs/recommendations.md`, and does not repeat what they already plan (household multiplier, kitchen filter, `shelfStableDays`, first-trip mode, swaps, a split by week for perishables, price capture).*

**How sources were checked.** The network allowed only `www.ers.usda.gov` and `raw.githubusercontent.com`, so **read** means I opened it there (ERS pages and files, a FoodKeeper mirror) and **snippet** means search results only. Every app-feature claim is snippet-level. Re-check FoodKeeper, data.gov, FNS and ReFED sources once those hosts are allowed.

## (a) Feature table

| # | Feature | Who has it | How it works | Fit | How Kirby should adapt it |
|---|---|---|---|---|---|
| 1 | **Default shelf life when an item is added** | Fridgely estimates an expiry date from a barcode scan (snippet). NoWaste and Pantry Check use dates typed in by hand (snippet). FoodKeeper app (snippet) | The app pre-fills an expiry date by product type | **High** | Fill `perishability.shelfDays` per location (pantry/fridge/freezer) from FoodKeeper min–max instead of curated guesses; plan on **min**; cite the version. |
| 2 | **"Eat first" ordering and use-up reminders** | Kitche sends "use it up" reminders a few days after produce or dairy is bought, with "To buy / At home / Ditch" lists (snippet). The Mealime guide advises cooking perishables early in the week (snippet) | Items are sorted by days left, and the app nudges the user | **High** | No pantry tracking. An **eat-first order** sorts the blueprint by fridge-min `shelfDays` from the trip date: "Days 1–3: spinach, berries · Days 4–7: carrots, cabbage". UI only. |
| 3 | **Freeze-it prompts** | Kitche reminds users to eat or freeze (snippet). FoodKeeper has freezer ranges (read, mirror) | Suggests freezing before the item spoils | **High** | If fridge life < gap to next trip and FoodKeeper freezing is allowed, show "freeze half on day 1"; otherwise suggest `frozenAltId`. |
| 4 | **Waste-adjusted cost** | Kitche shows "how much cash you threw away last week" (snippet). EPA prices consumer waste at $728 per person per year (snippet) | Counts waste after it happens | **High** | **A cost term, not a log**: effective price = price ÷ (1 − expected waste), where waste rises when package grams exceed weekly use × keep-days ÷ 7. A 1-lb spinach clamshell for one person then costs what it really costs. ERS LAFA consumer-loss shares are a coarse prior only (they include cooking loss). |
| 5 | **Leftover-minimizing ingredient overlap** | Mealime sizes recipe quantities "so little is left over" (snippet). ETM's "groceries" focus reuses foods to shorten the list (snippet) | Reuses a smaller set of ingredients | **High** | Add a **"use the whole package"** soft term to the trip stage: penalize perishable grams left unused at the end of their shelf window. Staples are exempt (`carryover` covers them). |
| 6 | **Near-expiry discount sources** | Flashfood sells items near their best-by date at up to 50% off at partner stores and accepts SNAP EBT (snippet). Too Good To Go | Store surplus is sold cheap | Med | A `clearance` price flag with `validUntil`, usable for the current trip only. |
| 7 | **Date-label education** | Too Good To Go "Look, Smell, Taste" says best-before means quality, not safety, and claims date-label confusion causes 20% of US consumer waste (snippet, company figure) | On-pack and in-app tips | Med | One cited explainer chip. Never extend safety windows for meat, fish, eggs or pregnancy profiles. |
| 8 | **Per-person household profiles** | ETM: meals default to 1 person and scale up, but it "won't automatically handle multiple people's different nutrition targets" (snippet). Cronometer: internal profiles on Pro only, none on Gold (snippet). EatPal: per-kid profiles with safe foods and allergens (snippet) | Most apps multiply servings. Few have true per-person targets | **High** | Beat the multiplier: sum per-person DRI floors (child age bands included), and check **per-person ULs and hard limits** (pregnancy mercury cap, child zinc and vitamin A ULs) against each person's energy-proportional share, since a pooled basket hides who eats what. Allergens and exclusions are a household union. Copy: "shares assume food is split by appetite." |
| 9 | **Economies of scale by household size** | USDA cost-of-food reports: add 20% for 1 person, 10% for 2, 5% for 3; nothing for 4; subtract 5% for 5–6 and 10% for 7+ (snippet, repeated in the June 2026 CNPP report) | Individual costs are summed, then scaled | **High** | Model it rather than apply a percentage: shared whole packages already create the economy. Use the factors only as a **sanity check and copy** ("1-person households pay ~20% more per person, USDA"). |
| 10 | **Shared list** | AnyList: share by email, instant sync (snippet) | Cloud accounts | Low | No server: a read-only shopping view encoded in the URL fragment, plus the planned QR code. |
| 11 | **Recurring, favorite and locked foods** | ETM "recurring foods" set to "often" or "always", "Only use recurring", and a suggested 15–20 foods for variety (snippet) | User-pinned foods | **High** | Add **"often"** as a soft objective bonus, distinct from a lock. |
| 12 | **Regenerate or shuffle one slot** | ETM per-meal shuffle (snippet); MFP Meal Planner swaps (snippet). ETM admits regenerate "may repeat options" because it looks for nutritionally similar foods (snippet) | Re-roll a part of the plan | **High** | **"Change it up"**: re-solve with a penalty (or no-good cut) on last week's top-N foods by grams, cost held within X%, plus the planned diff card. Deterministic and explainable, unlike shuffling. |
| 13 | **Saved plans and plan history** | Paprika "menus" are reusable plans that can be duplicated, but have no date-based history (snippet). No evidence that MFP saves plans (snippet) | Named templates | **High** | Store each solved blueprint on the device with inputs, price snapshot and data version. Offer restore, compare with last week, and **A/B/C rotation** of saved weeks: standing lists that still vary. |
| 14 | **Cross-week variety rotation** | None found that does this with a budget. Fatigue shows up only as complaints and workarounds (snippet) | — | **High** | Optional cross-week term under the Variety priority: a food in the top 5 by grams for 2 straight weeks gets a growing penalty. |
| 15 | **Shopping frequency and split trips** | None found with a "shop twice a week" setting. AnyList and GroceryTime have only per-trip lists (snippet) | — | **High** (gap) | Setting: trips per week (1 / 2 / every 2 weeks). Each perishable gets a trip index: trip 1 = staples + days 1–3 fresh, trip 2 = days 4–7 fresh. Buying where FoodKeeper fridge-min < days-to-use is infeasible; each trip carries a time cost (row 17). Extends the current by-week split to days. |
| 16 | **Equipment filter** | RealPlans: equipment toggles hide recipes needing tools you don't have (snippet). Hungryroot: "Cooking Appliances" filter for stovetop, oven, microwave, air fryer (snippet) | Tags plus a filter | High (planned) | Planned; use an ordered tag set `{none, kettle, microwave, stovetop, oven, pressure-cooker}` rather than booleans. |
| 17 | **Time cost** | Mealime: most recipes ≤ 40 min, filter by cook time (snippet). No app found estimating weekly prep-session time (snippet) | Per-recipe time only | **High** | `prepMinutes` per 100 g plus a per-batch fixed time; a weekly **time budget** row, optionally valued at the user's $/hour; show "≈ 75 min prep this week". Makes canned vs dry beans an honest trade-off. |
| 18 | **SNAP balance and EBT stores** | Propel: EBT balance, history, map of stores that take EBT; no shopping list found (snippet) | Benefits wallet | Med | Don't rebuild the wallet. Show monthly basket cost against a user-entered benefit amount. |
| 19 | **SNAP produce incentives** | Double Up Food Bucks: $1 back for every $1 of fresh produce, with caps of $15–$25 a day by state, and 50% off in some states (snippet) | Price modifier | **High** | User-selected price rule `produceMatch {rate, capPerTrip}`: a capped negative-cost column on fresh produce spend. No state database. |
| 20 | **WIC-eligible flags** | WICShopper scans a UPC against the state list (APL). It can't confirm what a person's own benefits cover, and fresh produce isn't scannable (snippet). The 2024 WIC food package rule changed the fruit and vegetable cash-value benefit (CVB), for example $26 per child in FY2024, and added canned fish (snippet) | Per-state UPC lists | Med | Category tags only (`wicCategory`). The user enters their benefits ("36 oz cereal, $26 CVB") as **prepaid quantities** at zero marginal cost. Never claim approval. |
| 21 | **Unit-price normalization** | Instacart has no native per-oz display (a third-party extension adds one), and Baymard says 86% of e-commerce sites lack unit price (snippet) | $/oz shown next to the package price | **High** | Show **$/100 g edible** and **$ per unit of the binding nutrient** ("$0.31 per 10 g protein") beside the shelf price. |
| 22 | **Watchlist and price history** | Flipp: watchlist alerts on flyers from 2,000+ stores; no history charts found (snippet) | Alerts | Low | A sparkline from the user's own past price entries only. |
| 23 | **Cheapest form (fresh, frozen, canned)** | ERS fruit and vegetable prices (read) | $/cup-equivalent by form | **High** | A `formGroup` per food; the solver picks the form. ERS: corn fresh $1.42/cup-eq vs canned $0.68, frozen $0.69; green beans canned $0.54 vs fresh $0.87; blueberries frozen $1.39 vs fresh $1.73. Pair with the canned-sodium alert. |
| 24 | **Seasonal produce** | SNAP-Ed Seasonal Produce Guide, by item (snippet); AMS weekly retail ad prices (snippet) | Calendar | Med | A month multiplier on default produce prices from AMS ad history, only where the user has no price. |
| 25 | **Environmental footprint** | Giki Badges: 15 badges including low carbon, from a barcode scan (snippet). Open Food Facts Green-Score (Eco-Score until end of 2024) uses Agribalyse LCA (snippet) | Product scores | Med | Optional cap or objective term in kg CO2e/week from Poore & Nemecek category means; off by default; a number, not a grade. |
| 26 | **Store access** | ERS Food Access Research Atlas (read) | Tract-level indicators | Low–Med | No location lookup. A "small or convenience store" option removes `supermarketOnly` foods and raises default prices. |

## (b) Data sources

| Area | Source and URL | Format | License | Offline adapter? |
|---|---|---|---|---|
| Shelf life | **USDA FSIS FoodKeeper.** Catalog: catalog.data.gov/dataset/fsis-foodkeeper-data. File: fsis.usda.gov/shared/data/EN/foodkeeper.json (also .xls; ES and PT versions) | JSON + XLS. Mirror: 25 categories, 661 products; `Pantry`/`Refrigerate`/`Freeze` (+ `DOP_` variants) `_Min/_Max/_Metric`; metrics include Days–Years, "When Ripe", "Not Recommended", "Package use-by date". Coverage: pantry 329, fridge 389, freezer 395. E.g. carrots fridge 2–3 wk, frozen 10–12 mo | CC0 per data.gov (snippet); US government work | **Yes**: snapshot to `data/raw/fsis.foodkeeper/<version>/`; hand-map `Keywords` to food ids. Official URL gave 403; I read a mirror (`raw.githubusercontent.com/lakshita-07/FoodGuard/HEAD/backend/data/foodkeeper.json`, v128, 2018) while data.gov shows a Jan 2025 update (snippet), so diff them. The mirror drops the dictionary's tips fields. **Read** (mirror) |
| Consumer waste rates | **ERS Loss-Adjusted Food Availability (LAFA)**, ers.usda.gov/data-products/food-availability-per-capita-data-system | CSV (long format: Commodity, Year, Attribute, Value), data to 2022. Consumer-level "Other (cooking loss and uneaten food)" %, for example fresh spinach 9, fresh carrots 34, fresh kale 38, fresh onions 43, dry beans 10 | Public domain | Yes; **preliminary** and includes cooking loss, so a prior for row 4 only. **Read** |
| Cost of waste | ERS Amber Waves 2014: 290 lb and $371 per person per year at the consumer level (2010), 31% of supply lost at retail and consumer levels. EPA, April 2025: $728 per person, $2,913 for a household of four ($56 a week), built on LAFA. ReFED: about $800 per person ($762 in 2026 coverage, includes eating out) | HTML/PDF | Public domain (ERS, EPA) | For citations only. ERS **read**; EPA and ReFED **snippet** |
| Cheapest form | **ERS Fruit and Vegetable Prices** (updated 12/9/2025): all-fruits CSV (62 rows) and all-vegetables CSV (93 rows) | CSV: item, form (Fresh / Canned / Frozen / Dried / Juice), price per lb or pint, preparation yield, cup-equivalent size, $/cup-eq | Public domain | **Yes**, and it fills the missing ERS `prices` adapter (`sources.yaml`). Host reachable. **Read** |
| Generic prices | **ERS Purchase to Plate National Average Prices (PP-NAP)**: prices for WWEIA/NHANES food codes, 2011–18; the 2021–23 release is expected no earlier than spring 2027 | CSV ZIP (330 KB) + XLSX | Public domain | Yes, as a fallback price for foods outside the ERS fruit and vegetable list. **Read** |
| Household scaling | USDA CNPP *Cost of Food* reports (fns-prod.azureedge.us, …cnpp-costfood-june2026.pdf): costs by age and sex, plus the household-size factors in row 9 | PDF | Public domain | Hand-curate the factors into YAML with a citation. **Snippet** (host blocked) |
| Seasonal prices | **AMS Market News National Retail Report – Specialty Crops** (FVWRETAIL, report 3324): 270+ retailers, about 29,000 stores; weighted average advertised price | PDF weekly; MARS API JSON at marsapi.ams.usda.gov/services/v1.2/reports/3324 (API key requirements not confirmed) | Public domain | Yes, build-time monthly index; ad prices are sale prices, so use ratios only. **Snippet** |
| Seasonality calendar | SNAP-Ed Seasonal Produce Guide (snaped.fns.usda.gov) | HTML, one page per item | Public domain | Manual curation only. **Snippet** |
| Footprint | **Poore & Nemecek 2018 via OWID** (`ghg-per-kg-poore`): about 38–40 categories, kg CO2e per kg, reference year 2010 | CSV + JSON metadata (ourworldindata.org/grapher/ghg-per-kg-poore.csv); metadata says `nonRedistributable: false` | OWID's processed data is normally CC BY 4.0, but **not confirmed** for this dataset | Yes. Map curated foods to categories. Metadata **snippet** (from a GitHub copy) |
| Footprint (finer) | **SU-EATABLE LIFE** (Scientific Data 2021; figshare 13271111): 3,349 carbon and 937 water footprint values | XLSX on figshare | Open access; license not confirmed | Yes. **Snippet** |
| Footprint (EU products) | Agribalyse 3.1 (ADEME/INRAE), behind the Open Food Facts Green-Score | CSV/XLSX | Open (Etalab per OFF, not confirmed) | Possible, but it is French-market data. **Snippet** |
| Store access | **ERS Food Access Research Atlas** (updated 7/27/2026): SNAP-retailer map for 2025 (STARS, Census 2020, ACS 2020–24) and large-retailer map for 2019 | XLSX + CSV + geospatial API | Public domain | No (location-based); research and copy only. **Read** |

## (c) Anti-features: what not to copy

1. **Pantry inventory and expiry logging** (NoWaste, Pantry Check, Kitche). It needs scanning and logging, reviewers complain about wrong dates, and it brings back the logging fatigue Kirby avoids. Predict the eat-first order from the trip date instead.
2. **Recipes from leftovers** (Kitche, AI pantry chefs). Recipes are out of scope; "use up the cabbage" stays a food-level hint.
3. **Waste-shame dashboards** ("you threw away $X"). They need logging. Show the waste the plan *avoids* instead.
4. **A serving multiplier presented as household nutrition.** ETM admits its multiplier ignores individual targets. Kirby should check per-person limits or say plainly that it doesn't.
5. **"Look, smell, taste" past dates** for high-risk foods or for pregnancy profiles.
6. **Product-level WIC or SNAP approval, or state UPC databases.** These are brand-level and vary by state, which is wrong for generic foods.
7. **Flyer feeds and crowdsourced prices.** Basket shows crowdsourcing needs local density, and flyer feeds need a server.
8. **Footprint letter grades on generic foods.** Category means hide big differences between producers.
9. **Random shuffle as the variety tool.** ETM's regenerate repeats itself. Penalize recent history so each change can be explained.
10. **Location lookup for food access.** It conflicts with on-device privacy.

## (d) Citations

- FoodKeeper on data.gov: https://catalog.data.gov/dataset/fsis-foodkeeper-data (snippet)
- FoodKeeper JSON: https://www.fsis.usda.gov/shared/data/EN/foodkeeper.json (returned 403 to curl)
- FoodKeeper data documentation: https://www.fsis.usda.gov/sites/default/files/media_file/2020-06/Data-Documentation-FoodKeeper-Application.pdf (snippet)
- FoodKeeper mirror (read): https://raw.githubusercontent.com/lakshita-07/FoodGuard/HEAD/backend/data/foodkeeper.json
- ERS, "Food Loss: Questions About the Amount and Causes Still Remain" (2014, read): https://www.ers.usda.gov/amber-waves/2014/june/food-loss-questions-about-the-amount-and-causes-still-remain
- ERS LAFA documentation (read): https://www.ers.usda.gov/data-products/food-availability-per-capita-data-system/loss-adjusted-food-availability-documentation
- ERS LAFA vegetables CSV (read): https://www.ers.usda.gov/media/5397/vegetables.csv
- EPA, Estimating the Cost of Food Waste to American Consumers (2025, snippet): https://epa.gov/land-research/estimating-cost-food-waste-american-consumers
- BioCycle on EPA (snippet): https://www.biocycle.net/epa-updates-data-on-cost-of-household-food-waste/
- ReFED consumer food waste report 2025 (snippet): https://refed.org/uploads/consumer-food-waste-report-2025-final.pdf
- NRDC Wasted 2017 (snippet): https://www.nrdc.org/sites/default/files/wasted-2017-report.pdf
- Rockefeller/NRDC Food Matters (snippet): https://www.rockefellerfoundation.org/wp-content/uploads/Food-Matters.pdf
- ERS Fruit and Vegetable Prices (read): https://www.ers.usda.gov/data-products/fruit-and-vegetable-prices ; CSVs /media/6210/… and /media/6240/…
- ERS Purchase to Plate (read): https://www.ers.usda.gov/data-products/purchase-to-plate
- ERS Food Access Research Atlas (read): https://www.ers.usda.gov/data-products/food-access-research-atlas/documentation
- USDA Cost of Food, June 2026 (snippet): https://fns-prod.azureedge.us/sites/default/files/resource-files/cnpp-costfood-june2026.pdf
- AMS FVWRETAIL (snippet): https://mymarketnews.ams.usda.gov/viewReport/3324
- SNAP-Ed Seasonal Produce Guide (snippet): https://snaped.fns.usda.gov/resources/nutrition-education-materials/seasonal-produce-guide
- OWID GHG per kg (snippet): https://ourworldindata.org/grapher/ghg-per-kg-poore
- SU-EATABLE LIFE (snippet): https://figshare.com/articles/dataset/SU-EATABLE_LIFE_a_comprehensive_database_of_carbon_and_water_footprints_of_food_commodities/13271111
- Open Food Facts Green-Score (snippet): https://world.openfoodfacts.org/green-score-methodology
- Giki Badges (snippet): https://apps.apple.com/gb/app/giki-badges/id1377597780
- NoWaste (snippet): https://apps.apple.com/us/app/nowaste-food-inventory-list/id926211004
- Fridgely (snippet): https://apps.apple.com/us/app/fridgely/id988016972
- Pantry Check (snippet): https://apps.apple.com/us/app/id966702368
- CozZo (snippet): https://apps.apple.com/bg/app/id1162606257
- Kitche review (snippet): https://www.tapsmart.com/apps/food-drinks/review-kitche/
- Too Good To Go Look-Smell-Taste (snippet): https://toogoodtogo.com/en-us/look-smell-taste
- Flashfood (snippet): https://www.moneycrashers.com/flashfood-review/
- Mealime food waste page (snippet): https://work.mealime.com/food-waste ; guide: https://www.mealime.com/guides/guide-to-meal-planning
- Eat This Much family planning (snippet): https://help.eatthismuch.com/help/how-does-the-family-meal-planning-work
- Eat This Much recurring foods (snippet): https://help.eatthismuch.com/help/setting-up-recurring-foods
- Eat This Much variety (snippet): https://help.eatthismuch.com/help/my-meals-arent-getting-much-variety-whats-up-with-that
- Plan to Eat serving sizes (snippet): https://learn.plantoeat.com/doc/serving-sizes
- Paprika help (snippet): https://www.paprikaapp.com/help/mac/
- AnyList (snippet): https://help.anylist.com/articles/getting-started
- Cronometer multiple profiles (snippet): https://forums.cronometer.com/discussion/935/multiple-profiles
- Ollie (snippet): https://apps.apple.com/us/app/-/id6480014476 ; EatPal: https://apps.apple.com/app/id6762243166
- eMeals plan sizes (snippet): https://www.emeals.com/meal-plans/budget-friendly/
- MyFitnessPal Meal Planner (snippet): https://support.myfitnesspal.com/hc/en-us/articles/34603055097869-How-do-I-use-the-Meal-Planner
- RealPlans equipment (snippet): https://support.realplans.com/hc/en-us/articles/7259484907149-How-to-Change-Your-Equipment-Settings-Mobile
- Hungryroot appliances (snippet): https://blog.hungryroot.com/post/filter-by-cooking-appliances-to-find-the-perfect-recipe
- Propel (snippet): https://www.propel.app/snap/what-is-the-propel-app-how-does-it-work/
- WICShopper, Washington (snippet): https://www.doh.wa.gov/sites/default/files/2022-07/961-1270-UnlockingPowerWICShopperApp.pdf
- WIC food package final rule (snippet): https://www.fns.usda.gov/wic/implementing-provisions-food-packages-final-rule
- Double Up Food Bucks (snippet): https://www.oregonfoodbank.org/posts/enjoy-more-fresh-produce-with-snap-double-up-food-bucks
- Baymard on price per unit (snippet): https://baymard.com/blog/price-per-unit
- Flipp (snippet): https://apps.apple.com/ca/app/flipp-flyers-shopping-deals/id725097967
- Basket (snippet): https://www.foodnavigator-usa.com/Article/2019/01/04/Waze-for-groceries-Basket-app-deploys-crowdsourcing-for-real-time-pricing-info
