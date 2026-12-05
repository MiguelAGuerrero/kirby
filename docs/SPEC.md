# Kirby — v1 Product & Technical Spec

> **Kirby is a grocery optimizer: the grocery list that does the nutrition math.**
> Tell it your goals, budget and store prices, and it builds the cheapest week of real food
> that meets your targets, with every rule cited. What it produces is your *nutrition blueprint*:
> a weekly list of generic foods and amounts. Take it to the store, or to any recipe app.
> Kirby gives general nutrition information, not medical advice.

Status: draft v0.7.1 · Audience: the coding agents and humans building v1 · Platform: mobile-friendly web app (installable, works offline), US only, English
Release plan: a personal tool first, then released free to the public once it's good enough. No accounts, no ads, no supplement sales.

**What changed in v0.4** (`reports/Adjacent features round 2.md`):
- **Storage and trips (§5.9):** shopping trips per week (1 or 2) and whether you have a freezer. Perishables are capped by how long they keep, spoilage from whole packages counts as cost, and the list gets an eat-first order and a trip split. Shelf life comes from USDA FoodKeeper.
- **Households (§5.10):** per-person profiles (adults, and children aged 4–18). Minimums are summed, each person's upper limits and safety caps are checked on their energy share, and exclusions apply to everyone.
- **"Change it up" (§5.11):** a fresh variation that avoids last week's foods with the same targets and within the budget, plus a diff.
- **Unit prices:** $ per 100 g and $ per 10 g of protein on the food detail screen.
- **v0.4.1:** food-form preferences (§5.12). Households are hidden for now (§5.10).
- **v0.4.2:** supplement doses (§5.13); reproducible work-limited solves for builds and tests, and a cached plan for unchanged inputs (§5.2 notes); zod 4.

**What changed in v0.3:**
- Starting templates and a precomputed candidate matrix that caches food sets, recomputes amounts on the device, and uses budget bands as a filter (§5.7–5.8; from `reports/Healthy diet pattern templates.md`).
- Swappable ingest adapters that all produce the same data shape (§3.4).
- Safety, honesty and accuracy fixes from the persona review (`docs/design/persona-review.md`): §1.5, §2, §5, §6.

**What changed in v0.8: food know-how** (steps 1–3 built, 4 proposed; `reports/Conventional food wisdom catalogue.md`). Each item is marked **[v0.8, proposed]** in its section.
- **Food know-how (§5.15):** Kirby accounts, while building the list, for considerations people usually learn from tradition or research. There are four kinds of rule:
  - **target correctness** (absorbable calcium, an iron target tied to meat and fish, zinc for phytate, fortified B12 at 51+, folic acid);
  - **risk limits** (rice arsenic, cadmium, light tuna, deli ham off);
  - **round-outs** paid for with Balanced headroom (whole grains, vegetables, fruit, nuts), after the cuisine lean;
  - **explain-only** tips.

  The first two kinds apply in both budget modes. Measured cost: +$0.36 to +$1.65 a week outside pregnancy.
- **Progressive disclosure (§5.15):** each rule is silent, on tap ("Why it's here", "About your list") or shown, and raised only when it changes what the person should do.
- **Usual foods and amounts (§5.17):** every list starts from the foods US adults commonly eat (NHANES 2017–2018), in the amounts they usually eat them; for foods the survey barely sees, traditional dishes decide. Meat stand-ins (tofu, lentils, beans, fish) count as familiar for vegetarian, vegan and pescatarian people. Kirby widens to less common foods when the familiar week costs clearly more, and to rare foods only when a target or the budget needs them, so even the cheapest week stays sensible. Step 4 and Settings preview the foods a list starts from.
- **Every day, not just on average (§5.18):** protein targets are reached by foods eaten every day; "Do you eat the same things every day, or like variety?" in Step 4; an "Each day" guide with the day's protein, calories, carbs and fat; and a note, with a choice, when a food group is far above what people usually eat (5 cups of beans a day).
- **Herbs, spices and aromatics (§5.16):** the pantry kit (§5.14) is the seasoning layer. Know-how adds to it rather than duplicating it: why the kit is there, a cinnamon note for children, and, in the opt-in plant count, ¼ plant per spice, at most 2 a week.

**What changed in v0.7: dishes, cuisines and pantry kits** (2026-12, `docs/research/cuisine-preferences.md`). Foundation built: cuisine, dish and pantry data with a build check (`public/data/dishes.v1.json`), four profile fields, and a pure engine module that names the dishes a basket makes, finds near misses, builds the one-time pantry kit and estimates its sodium (§5.14). Cuisine is a culinary preference, never nationality. Dish patterns are allowed; scheduling is not (§1.2). Onboarding, UI and the optimizer lean build on it. **v0.7.1, real-world portions** (§5.14 "Portions"): every dish role carries a sourced grams-per-serving figure (USDA FNDDS recipes first, then FDA/USDA RACC, then marked estimates); a role is filled at 2 of those servings a week; a last optimizer stage shapes every basket food toward whole servings (for everyone, Anything included, by measurement); Food detail and Kitchen say "About 4 servings this week · a serving is about 70 g, as used in …". The food is described, never split between dishes.

**What changed in v0.6: mobile first** (2026-12). Each item is marked **[v0.6]** in its section.
- **Built:**
  - **Four tabs that follow the week** (§2.4): Week · List · Kitchen · Foods, in a bar at the bottom. The report's Groceries and Nutrients tabs are gone: the groceries are the List tab, and nutrients, notes ("Heads up"), trade-offs and Adjust open as sheets from the Week dashboard.
  - **Shopping list with a cart** and **Kitchen** (eat-first timeline, once-opened times, freezing), driven by a device-only trip state (§2.4).
  - **Package icons** on every food line: one of six kinds (bag, can, container, frozen, whole, by weight) with the size and a count.
  - **Barcode scanning** (§2.5): the camera or a typed number, a lookup on Open Food Facts, the real package size as a custom entry, and a typed, optional price.
  - **Installable PWA** (§2.6): PNG and maskable icons, shortcuts, an install card in Settings, and the whole app (solver and barcode reader included) cached for offline use.
  - **Prices moved into Settings**; banned and locked foods are filters in Foods.

**What changed in v0.5: consolidation around nutrition per dollar** (2026-11-28 review). Each item is marked **[v0.5]** in its section.
- **Built:**
  - The report headline is "Meets N targets for $X/week". The budget is a ceiling and a bar, the first trip has equal weight, and a "Biggest cost driver" line links to the Nutrients tab (§2.2).
  - **What your targets cost:** the weekly cost of each target, from least-cost LPs over the allowed foods (§2.2, §5.5).
  - **Real default prices, refreshed monthly:** BLS average prices for 16 foods, USDA weekly advertised prices for 6 and USDA ERS 2023 prices in current dollars (BLS CPI) for 33, through `data/price-map.yaml` and `npm run prices:refresh` (§3.2).
  - **One budget choice:** "Balanced basket" (default, spends at most 25% above the cheapest week) or "Cheapest week" (within 2% of it) replaces the 4-item ranking. Nutrition always comes before cost (§2.1, §5.2). "More usual basket" (up to 1.6× the minimum, ≤ 75% of the budget) was tried and replaced; saved profiles migrate to "Balanced basket".
  - **Weekly plans only.** Saved 2-week and monthly budgets convert to weekly (§2.1).
  - **The 30-plants target is opt-in** (off by default). The ring shows the plant count with no goal (§5.1).
  - **Conservative mode is hidden.** No food has range bands yet (§3.1).
- **Parked** (code kept, off the roadmap): households (§5.10), outcome packs (§7.4), the meal-by-meal view, "More filling" and sensitive mode (§1.4).
- **Not done:**
  - **Published prices for the 40 foods still on estimates** (seafood, nuts, soy foods, oils, some grains): no current government series (§3.2).
  - Range bands (§3.1).
- **Competitive context:** retailer AI cart builders (Kroger, Jul 2026; Instacart "Clementine", Sep 2026; Walmart Sparky) turn a budget prompt into one store's cart. None enforces nutrient targets, and reports link them to bigger baskets. Closest indie peers are Optimised Eats, CostBite and MealZo (Kroger API prices). Snippet-level evidence only.

Related docs:
- `docs/design/ui-audit.md`: the visual vocabulary.
- `docs/design/persona-review.md`: who Kirby serves.
- `reports/`: the research behind both.

---

## 1. Product summary

### 1.1 The problem
Eating for several goals at once is a lot to keep in your head: high protein, a budget, variety, micronutrients, plus all the "don't eat too much X" and "if you're vegan, watch Y" rules. Most people either research all of it themselves or ignore it.

### 1.2 The core promise
**"Tell us what you want → here's how you get that, and here's what to watch out for."**

**Positioning:** Kirby organizes everything around the **weekly grocery basket**, which no other product does. Meal planners organize around recipes, trackers around food logs, test-based apps around biology, and price tools around stores. Kirby works *alongside* macro coaches and trackers ("set your targets there, buy your week here"). It is not a recipe app or a meal planner, so app copy never uses the phrase "meal plan" and never assigns food to days or meals. **[v0.7]** Naming the everyday *dishes* a week's groceries can make ("These groceries make: tacos, chili, dal") is allowed: a dish is a name plus ingredient roles, with no recipe text and no schedule (§5.14).

1. A short **stepper** collects goals, preferences, restrictions and budget.
2. A cost-aware **optimizer** builds a weekly **blueprint**: foods, amounts and cost. It starts from a precomputed healthy basket (§5.7–5.8) and adjusts it to the user.
3. A **report** shows the blueprint, nutrient coverage, trade-offs and **alerts**, and every recommendation cites its source.
4. The user **adjusts** the plan with sliders, swaps, locks and bans, and their own price sources. The report updates live.

### 1.3 Design principles
- **The report is the app.** The stepper is just the way in. It should take under 2 minutes, and every answer can be changed later from the report. Returning users go straight to the report.
- **Common sense is built in, not left to the user.** Realistic serving caps, minimum useful amounts, variety and food-safety limits are part of the optimizer, so its output is always something a person could actually eat.
- **Healthy by default.** The optimizer starts from evidence-based eating patterns (§5.7). Users don't pick a "diet". Their basket simply starts from a healthy one, and the "why" panel names the pattern as a source like any other rule.
- **Trade-offs are shown openly.** If the budget can't meet every goal, the app says so, explains why, and offers compromise options.
- **Every rule has a source.** No target, cap, template or alert ships without a citation, and no citation ships until a person or agent has checked it against the real source (§7.3).
- **Foods are generic, not brands.** Nutrient values have ranges that the user can adjust. The app never says "buy brand X". When a label attribute matters (fortified, pasteurized, light tuna), it is part of the generic name (§8).
- **Your data stays on your device.** No accounts and no server for user data. Export/import is a v1 feature, not something added later.

### 1.4 Scope

| | v1 (this spec) | v1.5 | v2 |
|---|---|---|---|
| Onboarding | 5-step stepper | | |
| Output | Weekly blueprint (planning period: weekly / bi-weekly / monthly) | Meal-by-meal view and daily portions (e.g. pre-workout template) | |
| Foods | Hand-picked set of ~250 common US grocery foods | Kitchen filter (no oven / microwave only / minimal cooking), one prep line per food | |
| Prices | National average defaults + the user's own price sources | | |
| Supplements | "I already take…" checkboxes (§2.1) that suppress repeat alerts | Supplement database: the user enters products, with label facts pre-filled from the **NIH ODS Dietary Supplement Label Database** (a curated subset bundled at build time, or a lookup the user triggers). Doses count toward targets and ULs. Links to ConsumerLab/Labdoor, but none of their data is copied in | |
| Alerts | Categories A–E (§6) | Category F (practical, including medication interactions) | Alerts from health-outcome packs |
| Household | One adult | Household multiplier for adults only, with honest copy | |
| Other | | "More filling ↔ More compact" control; sensitive mode (no rings or scores) | |
| Health outcomes | — | | Rule packs: recovery, sleep, skin, gut, digestion, brain, metabolism, bone, immunity |

**[v0.5]** Parked, with no date: the meal-by-meal view, the household multiplier, "More filling", sensitive mode and health-outcome packs. Each one widens the product away from nutrition per dollar and brings new claims or safety surface. The v1.5 supplement database and kitchen filter stay, because both change what the cheapest adequate basket is.

**Not in v1:** accounts or sync, recipes or day-by-day meal plans, food logging beyond the pantry log of §5.19 (proposed), photo AI, adaptive TDEE, brand recommendations, **retailer price APIs** (Kroger's API needs a client secret that only a server can keep, and Kirby has no server), tests or biomarkers, AI chat, **guidance for managing medical conditions or medications** (Kirby gives a scope notice instead, §2.1), keto (it conflicts with the fiber and 30-plants targets), users under 18, planning for children, languages other than English.

### 1.5 Audience (from the persona review)
- **Best fit for v1:** budget-minded single adults who cook. That covers lifters, vegans and vegetarians, and pregnant or nursing users, whose cited safety guidance is the strongest differentiator. Older adults fit once the plain path is polished.
- **Served partially, by design:** people cutting weight, endurance athletes, people who mostly order delivery, and students with limited kitchens (until the v1.5 kitchen filter).
- **Not targeted in v1:** families feeding children; anyone managing a condition or medication through diet (type 2 diabetes, kidney disease, GLP-1 therapy, warfarin), who gets the scope notice and general information only; people in eating-disorder recovery; delivery-first shoppers as a primary audience.

---

## 2. User flow

### 2.1 Stepper: "What do you want?"
Every step has defaults, so the user can skip ahead. Each step should fit on one phone screen.
- The stepper starts on a **welcome screen with a sample blueprint**: the 2,000 kcal omnivore Balanced cell from the matrix (§5.8). The user sees what they'll get, a basket of foods rather than recipes, before answering any questions.
- **Defaults are neutral, not gym-first.** Activity has no preselected value; it's a required tap. Training defaults to "None". The protein level default follows from training and goal, whichever suggests more (§5.1).

| # | Step | Inputs | Notes |
|---|---|---|---|
| 1 | **About you** | Age, sex (for reference values), height, weight, activity level, pregnant / breastfeeding / neither (+ trimester); "Could you become pregnant?" (asked only for females 18–50, optional); **"Do you manage a health condition with diet or medication?"**; **"Who are you shopping for?"** Just me / Me and others → add people (§5.10) | Under 18 → **stop screen**: "Kirby is built for adults. For younger people, a pediatrician or registered dietitian is the right guide." No plan is made. Condition = yes → **scope mode** (below). Life stage changes targets and turns on safety alerts |
| 2 | **Your goal** | Lose / maintain / gain; training type (none, endurance, strength, mixed); endurance or mixed → weekly training hours | **"Lose fat" is hidden when pregnant or breastfeeding.** Shows calculated calories and protein (§5.1); "Edit targets" lets users paste kcal and protein from a coach app |
| 3 | **How you eat** | Protein level (Standard / Active / High / Very high, each mapped to g/kg and shown in g/kg and g/lb), **or a fixed grams-per-day target**; macro preset (Higher carb / Balanced / Lower carb / Low carb) with a carb/fat slider (live chart in the style of Renaissance Periodization); **eating pattern**: omnivore / pescatarian / vegetarian / vegan | The remaining calories are split between carbs and fat. The field is called "eating pattern" because MacroFactor uses "diet style" for the macro split |
| 4 | **Your foods** | **[v0.7]** First, **"What do you like to cook and eat?"**: multi-select two-line chips (label + example dishes) for the 11 cuisines in chip order, plus **Anything** (default, exclusive: a cuisine unpresses it, Anything or unpressing the last cuisine clears the picks), saved as `cuisines` (§5.14). A culinary preference, never nationality or heritage; no limit on picks; Skip keeps Anything. Then the 9 major US allergens; foods or food groups to exclude; **foods you like**, each with a lock (lock = always include, unlocked = gently preferred); **"I already take…"**: B12, vitamin D, prenatal, calcium, fish oil, multivitamin, iron | Typeahead search over the food set |
| 5 | **Budget** | A weekly budget band (chips: under $40 · $40–60 · $60–80 · $80–110 · $110+) or an exact amount. **[v0.5]** There is no period choice: plans are weekly. **"How to spend": "Balanced basket" (default) or "Cheapest week"**. This replaces the priority ranking, and nutrition always comes before cost. **"Aim for 30 different plants a week"** is an opt-in checkbox; **"How often do you shop?"** Once a week / Twice a week (mid-week top-up for fresh food); **"Do you have a freezer?"** Yes / No (§5.9) | Uses national average prices; the user is told they can add their own later |

**Scope mode** (the Step 1 condition question = yes):
- Kirby shows the approved scope statement (§7.5): "Kirby can't account for health conditions or medications, such as diabetes, kidney disease or blood thinners. It will build a general healthy basket using standard reference values. Please check it with your clinician or a registered dietitian."
- **Targets:** DRI defaults only. High-protein levels and potassium "short" nudges are off unless the user enters clinician-set targets through overrides.
- **Alerts:** category D and E notes still show; anything that suggests eating *more* of a nutrient is phrased as information, not an action.

**Price entry is left out of the stepper on purpose.** Adding your own prices happens from the report, where its effect on the plan is visible right away.

### 2.2 Report: "Here's how you get that"
> **[v0.6]** The layout below is superseded by §2.4: the same information is now the Week dashboard and its sheets, plus the List tab. The content rules here still apply.

The report shows information as visuals first, with text second. It uses the visual vocabulary in `docs/design/ui-audit.md` §2: meter rings, range bars, limit markers, severity markers, evidence pips, price-source dots and food-group icons. Every chart has a text equivalent and opens its rule and source when tapped. The layout has a fixed top area and two tabs:

1. **At a glance (top)**
   - **[v0.5] Headline: "Meets all 25 targets for $25.67/week"** ("Meets 22 of 25…" when short).
     - Under it: the budget bar, "$X under your $60 budget", and the price-source label (for example "est. · BLS + USDA + Kirby US averages").
     - **"First trip ≈ $X at checkout"** comes next with the amount in bold, because it is the receipt total.
     - **"Biggest cost driver: {target} (≈ +$X/week)"** opens the Nutrients tab.
     - Under "Balanced basket", when the plan spends at least $2 more than the minimum: **"The cheapest week with the same targets is about $Y. Switch to Cheapest week"**. The figure is the cost stage's optimum, an estimate: on slow machines the cheapest plan's own time-limited solve has landed up to about 7% above it.
     - A plan spending well under its budget is the product working, so "left" became "under your budget".
   - **[v0.5] Plants ring:** shows the plant count with no goal and no incomplete arc. It shows "of 30" only when the user opted in (§5.1).
   - **A budget bar:** "$59.94 of $60", with the budget marked as a tick and the price-source label when national averages are in use. Underneath, **"≈ $X at checkout · $Y carries over to next week"**: whole packages bought this week versus this week's share (oil, peanut butter and spices last longer than a week).
   - **Three rings:** **targets met** (segmented, e.g. 21/24), **protein** (with g per $ underneath) and **plants** (e.g. 17/30; tap opens the plant list). The center of each ring shows only the number; units go below.
   - **A macro bar.**
   - **A one-line "what changed" strip** with Undo after each user-initiated re-solve. The first result after the stepper is the fixed-set LP from the matrix's cached food set, which arrives in milliseconds. The full solve that refines it a moment later is *not* reported as a change (§5.8).
2. **Heads up**
   - One 56px row per alert: severity marker, title, chevron. Tapping a row expands its message, action, source and evidence. The first warning starts expanded.
   - The **trade-off options** (§5.5) live in a Heads up row when the budget is short. Each is a radio row with a 24-tick strip showing targets met and the cost.
   - **Each fact appears once.** Plant variety is shown by its ring, not repeated as an alert.
   - **Severity follows the rules in §6.1:** caps Kirby already enforces show as info; all notes for one eating pattern share one row.
3. **Tabs: Groceries | Nutrients**
   - **Groceries:**
     - Foods are grouped under a food-group icon, with the group's subtotal.
     - Each row shows name · quantity · price-source dot · cost. Tapping a row opens Food detail (§2.3), which also holds the daily average.
     - A share icon exports the plain-text list. When the user has allergies, the list and the export both carry **"Check labels for 'may contain' warnings"**.
     - *No checklist view:* it drifted toward food logging.
   - **Nutrients:**
     - "Needs attention" comes first: short nutrients as range bars with a target tick, and limits (sodium, added sugar) as limit markers with a hatched zone above the upper limit.
     - **A nutrient whose target is an Adequate Intake (AI) reads "below the AI", not "short".** An AI is a softer reference than an RDA.
     - Nutrients covered by a supplement the user takes read "covered by your supplement (not counted)".
     - Met targets are collapsed behind one row ("21 targets met").
     - **[v0.5] "What your targets cost · per week":** up to 6 rows, largest first, each with a bar. This is the per-nutrient cost view no competitor we found shows, and it answers "is this target worth it?".
       - **Method** (`targetCosts` in `src/engine/explain.ts`): the cheapest diet from all allowed foods as a continuous LP meeting every target, minus the same LP without that one target.
       - **Protein:** priced at the user's level against the RDA (0.8 g/kg), with carb and fat bands recomputed. Its share of calories is also fixed by those bands, so dropping its minimum alone changes nothing.
       - **Food names:** the relaxed LP's foods aren't the plan's foods, so no foods are named.
       - **Threshold:** targets under $0.10/week are left out.
       - **Delivery:** results arrive with the worker's last message and are cached with the plan.
4. **Adjust** is a bottom sheet opened from the header. It holds:
   - the budget (band chips plus a slider whose range scales with the period: up to about $300/week or the monthly equivalent);
   - the planning period;
   - **calories and protein** (editable directly, in g or g/kg; g/lb shown alongside);
   - **"Calories from outside this list"** (meals out, shakes, training fuel; per day);
   - the carb/fat slider with preset stops;
   - the priority reorder;
   - ~~conservative mode~~ **[v0.5] removed from Adjust** until range bands ship (§3.1). Adjust instead holds "How to spend" and the plants opt-in;
   - "Edit my answers".

   The at-a-glance numbers stay visible above the sheet and update live (target: under 500 ms, debounced).

**Imagery:** food-group icons drawn in-house (inline SVG) only. No per-food icons or food photos, for reasons of maintenance, offline size and brand implication. No pie or radar charts, scores, red "danger" styling or trend lines.

**Fallback:** if the full solve fails or times out, the report keeps the fixed-set LP result (§5.8 step 2) with the notice "Approximate: we couldn't fully tailor this plan." Excluded and allergen foods are removed before that LP runs, so the fallback never lists one. If even the LP can't run (e.g. no WebAssembly), the report shows an error and a retry, never an untailored list.

### 2.3 Other screens
- **My prices:** list and add price sources per food: store or label, price, unit, **package size**, whether it's available, and an optional **sale/temporary** flag. The screen includes:
  - A **"Price these first"** list at the top: the foods that make up most of the plan's cost, so a few entries improve accuracy the most.
  - A **stale badge** on prices older than 90 days.
  - **Nutrient-per-dollar** rankings (protein per dollar by default, any nutrient available), filtered by the user's eating pattern. When the filter leaves nothing (e.g. B12 for a vegan), it falls back to fortified foods or a supplement.
  - A **protein-quality note** (DIAAS/PDCAAS) shown next to protein per dollar.
- **Food detail:**
  - an icon, the generic name with its label attribute, and the amount;
  - "why it's here" bars (each nutrient's share in the week that comes from this food);
  - one-line safety notes with an expandable source;
  - Lock / Ban;
  - ranked swaps showing the change in cost.
- **Food library:** browse the food set; see each food's nutrient profile, ranges and caps; set it to prefer, exclude or always include.
  - **"Why isn't this in my week?"** names the binding reason, e.g. "Kept under 25% of your cost for variety", "Not allowed by your eating pattern", or "Cheaper foods cover the same nutrients". It offers an action where one exists ("Allow more · +$0.00").
- **Settings:** your prices (price-these-first, price a whole store, my prices, scan a package), your answers (redo the setup, **[v0.7]** "What you like to cook": the Step 4 cuisine chips in a sheet, each tap saved and re-solved; locked and banned foods), install, export/import (JSON file), units (imperial by default, metric optional), reset, about and disclaimer.

### 2.4 Navigation and the week's lifecycle **[v0.6]**
The app is a shell with four tabs in the order a week happens. The tabs stay mounted, so each keeps its scroll position and search text. Everything else (food detail, prices, Settings, scanning) opens as a page over the tabs, and Back returns to the tab it came from.

| Tab | Route | What it's for |
|---|---|---|
| **Week** | `#/report` | A dashboard that fits one screen: the next thing to do, cost against budget, targets met, plants and notes. Details open as sheets. |
| **List** | `#/list` | The shopping list by aisle group, with a checkbox per line, cart progress pinned at the top, and Scan / Done shopping at the bottom. |
| **Kitchen** | `#/kitchen` | After the trip: what to eat first (a 7-day timeline counted from the shopping day), canned foods once opened, and what freezes. |
| **Foods** | `#/foods` | The food library, with filters for In my week, Locked, Banned, Scanned, Best value (protein per dollar) and Excluded. |

**Trip state** (`src/store/trip.ts`) lives on the device only: it isn't an input to the plan and isn't in backups. Checking items off starts a trip. **Done shopping** records the day and what was bought, applies any prices typed during the trip (one re-solve, not one per scan), and hands over to Kitchen. **Start a new list** clears the cart and keeps scans and remembered barcodes.

Kitchen shows keeping times from the food data (USDA FoodKeeper, shortest time) and nothing it can't source: there are no preservation tips beyond freezing.

**Dish screens [v0.7]** (`src/app/Dishes.tsx`, view helpers in `src/app/dishes.ts`; all hidden when `dishes.v1.json` didn't load):
- **Week:** a "Dishes" card ("5 dish ideas from your list" and the first three names) opens the **Dish ideas** sheet: up to `MAX_DISHES_SHOWN` complete dishes, each with its cuisine, its roles mapped to the basket's foods, and the pantry items it needs (owned ones ticked); **Hide** writes `hiddenDishIds` and re-solves. Dishes are ideas named after the solve: the sheet never suggests foods to add (the "One food away" nudge was removed in v0.8). Sides and snacks are listed on one line and never counted. Anything users see every cuisine. Copy: "Ideas these groceries fit. Not a plan: your list is sized for the week's nutrition, not for any one dish." No recipe text, no days, no servings per dish.
- **Food detail:** "Goes into: …" (up to 5), the week's complete dishes first.
- **Kitchen:** under each eat-first row, "Use in: …" (up to 2 dishes). No day is given to a dish.
- **List:** a **Pantry kit · one-time** section after the groceries, collapsed by default: each item with package, price range marked "est.", a "High sodium" marker, optional and label-check notes, and an "I have this" checkbox writing `pantryOwned` (no re-solve, no undo step). It shows the one-time cost of what isn't owned and is never in the weekly total or cart progress. The shared list carries the unowned items under "PANTRY KIT (ONE-TIME, NOT IN THE WEEKLY TOTAL)".
- **Nutrients sheet:** with the sodium row, "≈ X mg/day from your pantry kit (estimated)" when a reserve applies: only when cuisines are picked, over the picked cuisines' eligible dishes, capped at half the limit (`pantryReserveFor`, mirroring the optimizer).

### 2.5 Scanning a package **[v0.6]**
Scanning records a real package for reference; it doesn't add foods to the solver's set.
1. **Read the barcode** with the browser's `BarcodeDetector` where it exists, otherwise a self-hosted ZXing build loaded on demand (`src/scan/`). Typing the number is always offered, and is the fallback when there's no camera or permission.
2. **Look it up** on Open Food Facts. **Only the barcode number leaves the device:** a plain GET with no cookies, no referrer and no custom headers. Settings says so. If the lookup fails or the product isn't listed, the user says what it is.
3. **Match it** to a Kirby food (suggested from the product's name and categories, remembered per barcode), or keep it as a new item that is reference-only.
4. **Confirm the details:** the package size as printed (a custom entry: number plus oz, lb, g or count), how many, and the shelf price, which is typed and optional. Kirby doesn't fetch prices.

A scan with a matched food, a weight and a price becomes one of the user's prices with its own package weight (`UserPriceSource.grams`), so "28 oz for $3.98" is priced per gram correctly even though the food's preset unit is a 16-oz jar. Scanned items appear under Foods → Scanned.

### 2.6 Installable and offline **[v0.6]**
Kirby is a PWA (`vite-plugin-pwa`, Workbox `generateSW`, auto-update). The manifest has 192 and 512 px PNG icons, a maskable icon, an Apple touch icon, portrait orientation and shortcuts to the list and the scanner. The service worker precaches the app shell, the food data, the solver and the barcode reader, so after one visit everything except the barcode lookup works with no network. Settings has an install card: a button where the browser offers one, and the Share → Add to Home Screen steps on iOS.

---

## 3. Data sources

| Data | Source | Use |
|---|---|---|
| Core nutrient values | USDA FoodData Central: **Foundation Foods**, falling back to **SR Legacy** | One reference value per 100 g edible portion for each curated food |
| Range bands | USDA FDC **Branded Foods** (many label entries per generic food) + Foundation Foods sample-level data where it exists | Statistical spread (p10 / p50 / p90) per nutrient |
| Portion weights and refuse | FDC food portions; SR Legacy refuse % | Converts purchase units ("1 medium banana", "1 lb bone-in") to grams of edible food |
| Food-group equivalents | USDA Food Pattern Equivalents Database (FPED) | Cup- and ounce-equivalents per 100 g, used to match foods to template groups |
| Default prices | USDA ERS *Fruit and Vegetable Prices* (includes yield factors); BLS *Average Price Data*; curated manual estimates for the rest | National average baseline, stamped with its date |
| Reference intakes | National Academies DRIs (RDA/AI/UL, AMDR, CDRR) via NIH ODS tables | Nutrient targets and upper limits |
| Starting templates | **USDA Food Patterns, Dietary Guidelines 2020–2025, Appendix 3** (Healthy U.S.-Style, Healthy Mediterranean-Style, Healthy Vegetarian) | Food-group targets by calorie level (§5.7). Used under a **documented exception**: the 2025–2030 *Daily Servings by Calorie Level* table lacks verified subgroup detail and pattern variants. Every template rule names its edition. Migrate by swapping the adapter (§3.4) once the 2025–2030 table is verified |
| Guidance | **Dietary Guidelines for Americans, 2025–2030** (released Jan 7 2026; RealFood.gov), FDA/EPA fish advice, NIH ODS fact sheets, position stands (ISSN, Academy of Nutrition and Dietetics 2025 vegetarian position), peer-reviewed meta-analyses | Rules and alerts. **Never cite MyPlate or MyPlate Plan** (retired). Every Dietary Guidelines citation names its edition. Check every number against the cited edition before marking it verified |

### 3.1 Range bands
> **[v0.5] Parked, not built.** No food in `foods.v1.json` has bands (0 of 95), so conservative mode would change nothing (`nutrientPerGram` falls back to the core value). The toggle is hidden and `sanitizeProfile` keeps `conservativeMode` false. Bands help accuracy at the margins; real prices (§3.2) matter far more to the cost/nutrition trade-off.

The user wants nutrient values that vary like real products do, without naming brands. Method:

1. For each curated food, define a **match query** against Branded Foods: search terms, FDC category, exclude-terms (e.g. "Greek yogurt, plain, nonfat" excludes "flavored", "vanilla", "honey"). Matches are reviewed by hand and saved as a fixed list.
2. Normalize each match to per 100 g and compute **p10, p50, p90 and n** for each nutrient.
3. Use the band only if **n ≥ 10**. Otherwise fall back to a default ±% band for each nutrient class, flagged as `estimated`.
4. Branded label data only covers the nutrients on the label (energy, protein, fat, carbs, fiber, sugars, sodium, calcium, iron, potassium, vitamin D, and sometimes others). Other nutrients use Foundation sample data if available, otherwise the default band.
5. The **core value** always comes from the curated Foundation/SR Legacy entry, not from the branded median. The band is shown around it.
6. In the UI, the user's slider moves a food's value within its band (or a custom value). The optimizer uses whatever the user set.

### 3.2 Default prices
> **[v0.5] Real default prices: 55 of 95 foods, refreshed monthly.**
> - **BLS average prices (built):** the `bls.average-prices` adapter reads BLS *Average Price Data* (US city average, monthly; snapshot in `data/raw/bls-average-prices/latest/`). `data/price-map.yaml` maps 16 foods (chicken breast, lean ground beef, pork chops, eggs, milk, cheddar, butter, white rice, pasta, both breads, bananas, oranges, potatoes, tomatoes, dried chickpeas) to an item. The price is used as published, for its latest month, and labelled "BLS US average (Oct 2026)". An item with nothing published in 6 months is not used: the food takes its mapped ERS fallback or its curated estimate, and the build says so.
> - **USDA advertised prices (built):** the `usda.ams.retail-features` adapter reads USDA Market News weekly grocery feature reports (dairy, chicken, turkey, beef) through its API. 6 foods (boneless skinless chicken thighs, 93% ground turkey, beef liver, 32-oz yogurt and Greek yogurt, 16-oz cottage cheese) take the national store-weighted mean of the last 8 weeks, labelled "USDA average advertised US price (Nov 2026)". These are sale prices, so they run a little under shelf prices. An item advertised in fewer than 4 of the 8 weeks is not used.
> - **ERS in current dollars (built):** the `usda.ers.fv-prices.2023` adapter reads the ERS *Fruit and Vegetable Prices* CSVs (2023 Circana scanner data; snapshot in `data/raw/ers-fv-prices/2023/`). The map names a BLS CPI-U category series for each of 33 foods; the 2023 price per pound is multiplied by (index in the latest month ÷ 2023 annual average), from the `bls.cpi.food` adapter. Labelled "USDA ERS 2023 US average, in Oct 2026 dollars". This applies the category's inflation, not the product's own.
> - `match: same` gives provenance `derived`; `match: similar` gives `estimate`. Every curated food must appear in the map: mapped, or `unmapped` with a reason.
> - **Refresh:** `npm run prices:refresh` re-downloads the BLS and USDA AMS snapshots and rebuilds. `.github/workflows/prices.yml` runs it on the 20th of each month, rebuilds the matrix and opens a pull request listing each price that moved (moves over 25% are marked). `data/canonical/price-history.json` keeps every default price by food and month.
> - **Estimates, indexed (40):** seafood, nuts and seeds, soy foods, oils, oats, brown rice, whole-wheat pasta, cereal, mozzarella, deli ham. No government series prices them currently (USDA Purchase to Plate does, for 2017-18 only). Each curated estimate (made November 2026) is multiplied by its BLS CPI-U category index: latest month ÷ October 2026, the newest index when the estimates were made. Until November's index is published the factor is 1. Foods with no clear CPI category (nuts, seeds, soy foods, whey) use the food-at-home index. The level is still a guess; only its movement is measured. An indexed estimate is labelled "Kirby Nov 2026 estimate of US average, in Jan 2027 dollars". The same index is the fallback for a BLS or USDA weekly price that stops being published. A retailer API (Kroger) is the realistic source; it needs a client secret, which a scheduled workflow can hold.
> - **Store sheet (built):** "Price a whole store at once" on My prices (`#/prices/sheet`). The user names a store once and types prices down one list: foods in the current week first, then foods with no published price, then the rest. A row left empty is skipped; clearing a saved row removes that store's price; sale prices and other stores are untouched. Retailer sites and APIs cannot be collected automatically (Kroger, Aldi, Wegmans and Walmart terms prohibit it), so the user's own entries are the route to real shelf prices.
> - **Worth a spike:** Open Food Facts' Open Prices (ODbL, receipt and price-tag extraction) as a user-triggered import. Check its US coverage and CORS first.

- Every default price has `{ amount, unit, source, observedDate, region: "US national" }`, plus `adjustedFrom` (the data year) when it was restated with a CPI index.
- The UI always labels them as "national average ({observation year})" so nobody mistakes them for local prices. ERS calls its own figures "very broad averages".
- Kirby connects to **no retailer APIs in v1**. Prices come from defaults or from the user.
- Foods without an official price get a curated estimate marked `source: "estimate"`.

### 3.3 Build-time pipeline
Scripts in `scripts/` produce versioned static JSON in `public/data/`, which is bundled with the app. The app makes no API calls at runtime. **Every source goes through an ingest adapter (§3.4)**, so the build steps below only ever see canonical shapes.

```
data/raw/<source>/<edition>/*  ─► scripts/ingest.ts (adapters, §3.4) ─► data/canonical/<kind>.json (+ provenance)
data/canonical/nutrients + data/foods.curated.yaml + data/branded-matches/*.json
                               ─► scripts/build-foods.ts     ─► public/data/foods.v{N}.json
data/canonical/prices          ─► scripts/build-prices.ts    ─► public/data/prices.v{N}.json
data/rules/*.yaml + data/citations.yaml
                               ─► scripts/build-rules.ts     ─► public/data/rules.v{N}.json
data/canonical/pattern-tables + data/templates/*.yaml
                               ─► scripts/build-templates.ts ─► public/data/templates.v{N}.json (+ QA report)
templates + foods + prices + rules
                               ─► scripts/build-matrix.ts    ─► public/data/matrix.v{N}.json (+ manifest)
```

- Use the FDC **bulk downloads**, not the rate-limited API.
- **Bundle budget:** the matrix file must be ≤ 50 KB compressed (the active-set design is expected to land under 20 KB). The build fails above that.
- **Network:** the build environment must allow these hosts:
  - `fdc.nal.usda.gov`, `ers.usda.gov`, `bls.gov`
  - `www.dietaryguidelines.gov`, `www.realfood.gov`, `cdn.realfood.gov`
  - `www.fns.usda.gov`, `fns-prod.azureedge.us`, `www.nhlbi.nih.gov`, `epi.grants.cancer.gov`, `ods.od.nih.gov`
  - `pubmed.ncbi.nlm.nih.gov`, `pmc.ncbi.nlm.nih.gov`, `www.nejm.org`, `www.thelancet.com`, `www.sciencedirect.com`
  - `pub.norden.org`, `www.fda.gov`

  Verifying citations needs the same list. The priority documents to open are in `reports/Healthy diet pattern templates.md`.

### 3.4 Ingest adapters: any source, one data shape
Every external dataset (nutrients, portions, food-group equivalents, prices, DRIs, pattern tables) is read by a **source adapter**. An adapter turns one edition of one source into a **canonical record type**. Swapping a source, such as Dietary Guidelines 2020–2025 → 2025–2030, or BLS → another price source, means writing a new adapter. Nothing downstream changes.

```ts
type SourceKind = "nutrients" | "portions" | "food-equivalents" | "prices" | "dri" | "pattern-table";

interface Provenance {
  sourceId: string;            // "usda.dga"
  edition: string;             // "2020-2025"
  locator: string;             // where in the source: "Appendix 3, Table A3-2, 2,000 kcal, Vegetables"
  retrievedAt: string;         // ISO date the raw file was captured
  rawChecksum: string;         // sha256 of the raw file in data/raw/
  status: "verified" | "recalled" | "derived";  // derived = computed from verified records
}

interface Canonical<T> { record: T; provenance: Provenance }

interface SourceAdapter<Raw, T> {
  id: string;                  // "usda.dga.2020-2025.food-patterns"
  kind: SourceKind;
  edition: string;
  rawFiles: string[];          // snapshots under data/raw/<source>/<edition>/, committed with checksums
  parse(files: Buffer[]): Raw[];            // format-specific (PDF table extract, CSV, XLSX)
  normalize(raw: Raw): Canonical<T>[];      // to canonical units and ids (e.g. "servings" → cup-eq/oz-eq)
}
```

- **Canonical schemas** are Zod schemas, one per `SourceKind`. Example: `PatternTableRow { patternId, kcalLevel, group: TemplateGroupId, amount, unit: "cup_eq" | "oz_eq" | "g", period }`. Every adapter's output is validated against its kind's schema. A mismatch fails the build.
- **Unit conversion lives in the adapter.** For example, the 2025–2030 tables count "servings", so their adapter converts servings to cup- and ounce-equivalents with documented factors, each carrying its own provenance.
- **Which adapter is active** for each kind is chosen in `data/sources.yaml`. When two adapters feed the same entity, **reconciliation** applies the precedence listed there and writes a diff report of changed values.
- **Reproducibility:** raw snapshots are committed under `data/raw/` with checksums, so builds don't depend on the network. `scripts/ingest.ts --refresh <adapter>` re-downloads a snapshot on purpose and shows the diff.
- **Provenance drives the citation rule:** a production build fails if any value that reaches a rule, template or matrix cell has `status: "recalled"` (§7.3).

---

## 4. Data model (TypeScript; validated with Zod at build time and at load)

```ts
type NutrientId = string;            // e.g. "protein_g", "vit_b12_ug", "epa_dha_mg", "sodium_mg"

interface Food {
  id: string;                        // stable slug: "chicken-breast-raw"
  name: string;                      // generic name + the label attribute that matters (§8): "Soy milk, fortified"
  group: FoodGroup;                  // protein | dairy | grain | vegetable | fruit | legume | nut-seed | fat-oil | other
  fdcId: number;                     // core reference entry
  per100g: Record<NutrientId, number>;          // core values, edible portion
  bands?: Record<NutrientId, { p10: number; p50: number; p90: number; n: number; estimated?: boolean }>;
  equiv: Partial<Record<TemplateGroupId, number>>;   // FPED-style cup-eq/oz-eq per 100 g (fortified soy beverage → dairy)
  purchaseUnits: PurchaseUnit[];     // how it's sold
  refusePct: number;                 // bone/peel/etc., 0–100
  caps: {
    minServingG: number;             // smallest useful amount if the food is included
    maxGPerDay: number;              // common-sense ceiling (e.g. garlic ≈ 6 g)
    maxGPerWeek?: number;            // e.g. albacore tuna (see alerts)
    maxGPerServing?: number;         // for nutrients that are toxic in a single sitting (e.g. liver / vitamin A)
  };
  perishability: { shelfDays: number; frozenAltId?: string; cannedAltId?: string };
  tags: {
    allergens: Allergen[];           // the 9 major US allergens
    crossContactCommon?: Allergen[]; // allergens often on "may contain" labels for this food (e.g. oats → wheat)
    patternOk: EatingPattern[];      // which eating patterns allow it
    plantKey?: string;               // for counting distinct plants ("bell-pepper" covers all colors)
    pregnancyCaution?: boolean;      // excluded from the plan during pregnancy (§5.2)
    fortified?: NutrientId[];        // e.g. fortified soy milk → ["vit_b12_ug","vit_d_ug","calcium_mg"]
  };
  defaultPrice?: PriceQuote;
}

interface PurchaseUnit { label: string; grams: number; kind: "weight" | "item" | "package" | "volume" }
// e.g. { label: "lb", grams: 453.6, kind: "weight" }, { label: "medium banana", grams: 118, kind: "item" }

interface PriceQuote { amount: number; unitLabel: string; packageGrams?: number; source: string; observedDate: string; region?: string }

interface UserPriceSource extends PriceQuote {
  id: string; foodId: string; storeLabel: string; available: boolean;
  temporary?: boolean;               // sale or one-off price (e.g. clearance); flagged in the UI
}

type SupplementKind = "b12" | "vit_d" | "prenatal" | "calcium" | "fish_oil" | "multivitamin" | "iron";

interface Profile {                  // what the stepper collects
  ageYears: number;                  // ≥ 18, enforced by the stop screen
  sex: "female" | "male"; heightCm: number; weightKg: number;
  activity: "sedentary" | "light" | "moderate" | "very" | "extra";
  trainingHoursPerWeek?: number;     // endurance / mixed (§5.1)
  lifeStage: "none" | "pregnant" | "breastfeeding"; trimester?: 1 | 2 | 3;
  couldBecomePregnant?: boolean;     // applies FDA/EPA fish limits (§6)
  managesCondition: boolean;         // true → scope mode (§2.1)
  goal: "lose" | "maintain" | "gain"; // "lose" not offered when pregnant or breastfeeding
  training: "none" | "endurance" | "strength" | "mixed";
  overrides?: {
    kcal?: number; proteinGPerKg?: number; proteinGPerDay?: number; carbG?: number; fatG?: number;
    nutrients?: Record<NutrientId, { min?: number; goal?: number; max?: number }>;  // max may only tighten (e.g. sodium 1,500); min/goal never above the UL
  };
  kcalOutsideBasket?: number;        // per day: meals out, shakes, training fuel (§5.1)
  supplements: SupplementKind[];     // "I already take…" (§2.1)
  proteinLevel: "standard" | "active" | "high" | "very_high";  // maps to a g/kg value (§5.1)
  macro: { presetId: "higher_carb" | "balanced" | "lower_carb" | "low_carb"; carbShareOfRemainder: number };   // 0–1, the slider
  eatingPattern: EatingPattern; allergens: Allergen[];          // EatingPattern = omnivore | pescatarian | vegetarian | vegan
  excludeFoodIds: string[]; excludeGroups: FoodGroup[];
  likedFoods: Array<{ foodId: string; locked: boolean }>;      // locked = always include; unlocked = soft preference (§5.2)
  budget: { amount: number; period: "weekly" | "biweekly" | "monthly"; band?: BudgetBandId };
  priorities: Array<"protein" | "micros" | "variety" | "budget">;  // ranked
  conservativeMode: boolean;
}

interface Target {                   // computed per nutrient from the profile + rules
  nutrient: NutrientId; min?: number; goal?: number; max?: number; unit: string;
  basis: "RDA" | "AI" | "UL" | "CDRR" | "AMDR" | "guideline" | "override";  // an AI shortfall is labelled "below the AI"
  hardMax: boolean;                  // UL / CDRR / safety caps are hard limits
  coveredBySupplement?: boolean;     // suppresses the shortfall and its alert (§2.2)
  ruleIds: string[];                 // where this target came from
}

interface Rule {
  id: string;                        // "protein.training.min"
  kind: "target" | "cap" | "exclusion" | "alert" | "template";
  when: Condition;                   // when the rule applies, based on the profile and/or the plan (JSON-logic style)
  effect: TargetEffect | CapEffect | ExclusionEffect | AlertEffect | TemplateEffect;
  citationIds: string[];             // must contain at least one entry
  version: number;
  pack?: string;                     // "core" in v1; outcome pack id in v2
}

interface AlertEffect {
  category: "A_infeasible" | "B_upper_limit" | "C_life_stage" | "D_diet_gap" | "E_pairing" | "F_practical";
  severity: "warning" | "caution" | "info";
  enforced?: boolean;                // the engine already applies this limit → always shown as info (§6.1)
  aggregate?: string;                // alerts sharing a key collapse into one row (e.g. "pattern:vegan")
  message: string;                   // template, e.g. "{nutrient} is {pct}% short…"; stated as amounts (§6.1)
  action?: { label: string; op: "lockFood" | "unbanFood" | "raiseBudget" | "addSupplement"; arg?: string };
}

interface Citation {
  id: string; title: string; org?: string; authors?: string; year: number;
  edition?: string;                  // required for Dietary Guidelines citations ("2020-2025")
  url?: string; doi?: string;
  type: "gov-guideline" | "dri" | "position-stand" | "meta-analysis" | "rct" | "observational" | "fact-sheet" | "method";
  evidence?: "strong" | "moderate" | "emerging" | "insufficient";  // grades the CLAIM, not the document; omitted for "method"
  claimType: "dri" | "dietary-guidance" | "structure-function" | "authorized-health-claim" | "qualified-health-claim" | "safety" | "method";
  verified: boolean;                 // a person or agent opened the source and confirmed the claim
  claim: string;                     // the exact claim this citation supports, in one sentence
  caveat?: string;                   // states null or contrary results openly (e.g. the MIND diet RCT)
}

// ---- Templates (§5.7) ----
type TemplateGroupId =
  | "veg_dark_green" | "veg_red_orange" | "veg_starchy" | "veg_other" | "legumes"
  | "fruit" | "grain_whole" | "grain_refined" | "dairy"
  | "meat_poultry" | "red_processed_meat" | "eggs" | "seafood" | "nuts_seeds" | "soy" | "oils";

interface TemplateTarget {
  group: TemplateGroupId;
  unit: "cup_eq" | "oz_eq" | "g";
  period: "day" | "week";
  byKcal: Record<number, number>;          // 1000…3200 → amount; interpolated; extrapolation flagged
  scaleWith?: "carb" | "fat";              // macro-split rescaling, bounded
  under: number[]; over: number[];         // piecewise-linear penalty slopes (asymmetric)
  segmentBreaksPct: number[];              // e.g. [10]
  zeroOverWhenProteinSurplus?: boolean;    // protein foods, dairy, legumes, soy, nuts_seeds
  citationIds: string[];                   // each row cites its table and edition; §7.3 applies
}

interface Template {
  id: string;                              // "usda.us-style.omnivore"
  pattern: EatingPattern;
  edition: string;                         // from the adapter that produced it, e.g. "DGA-2020-2025"
  displayName: string;                     // why-panel wording: "USDA healthy eating pattern, Mediterranean-style"
  derivedFrom?: string; derivationNote?: string;
  targets: TemplateTarget[];
  characterRuleIds: string[];              // e.g. red meat ≤ 350 g/wk, olive oil as main fat, as Rules
  evidence: NonNullable<Citation["evidence"]>;
  version: number;
}

// ---- Candidate matrix (§5.8): an active-set cache ----
type BudgetBandId = "lt40" | "40_60" | "60_80" | "80_110" | "gt110";     // weekly; scaled for other periods

interface CellKey {
  pattern: EatingPattern; lifeStage: "standard" | "preg_lact";
  kcal: number; proteinBand: 0 | 1 | 2 | 3; macroPreset: Profile["macro"]["presetId"];
}

// Shared, de-duplicated food sets. Many cells (e.g. neighbouring kcal levels) use the same set.
// Stored as sorted food indexes, gap + varint encoded in the file; decoded to number[] at load.
type FoodSetId = number;
interface FoodSetTable { sets: number[][] }               // sets[FoodSetId] = sorted food indexes into foods.v{N}

interface CellVariant {                    // a cost variant of the cell's basket
  variant: "lean" | "mid" | "full";        // lean = cheapest feasible; full = closest to template, unconstrained by budget
  foodSet: FoodSetId;                      // WHICH foods; amounts are recomputed (§5.8)
  costPerWeekNational: number;             // at national-average prices, at the cell's reference profile
  qa: { hei2020: number; kirbyMedas: number; driMet: boolean };   // scored on the reconstructed basket
}

interface MatrixCell { key: CellKey; status: "ok" | "infeasible"; templateId: string; variants: CellVariant[] }

interface Matrix {
  manifest: MatrixManifest;                // input hashes, solver version + options (§5.8)
  foodSets: FoodSetTable;
  substitutes: number[][];                 // per food index: top-3 same-group substitutes (for repair)
  cells: MatrixCell[];
}

interface Blueprint {
  period: Profile["budget"]["period"]; weeks: 1 | 2 | 4;   // monthly = 4 weeks (shown as "about a month")
  items: Array<{ foodId: string; grams: number; displayQty: string; cost: number; checkoutCost: number; priceSourceId: string; reasons: Reason[] }>;
  totals: { cost: number; checkoutCost: number; carryover: Array<{ foodId: string; grams: number }>; kcal: number; macros: Record<"protein_g" | "carb_g" | "fat_g", number> };
  coverage: Array<{ nutrient: NutrientId; amount: number; target: Target; status: "met" | "short" | "below_ai" | "over" | "covered_by_supplement" }>;
  plantsCount: number;
  alerts: FiredAlert[];
  compromises?: CompromiseOption[];
  templateId: string;
  templateDrift: Partial<Record<TemplateGroupId, { over: number; under: number; cause?: string }>>;
  seedCellKey?: CellKey & { variant: CellVariant["variant"] };
  repair?: { widened: boolean; reasons: string[] };
}
```

`Reason` now includes `{ kind: "template"; groupId: TemplateGroupId; templateId: string }` and `{ kind: "cap"; capId: string }`. These drive "starting point" lines in the why panel and the "why isn't this in my week?" answers.

User data (Profile, UserPriceSource[], locks/bans, saved blueprints) lives in IndexedDB via Dexie. Export writes one versioned JSON file, and import validates it with Zod and migrates older versions.

---

## 5. Engine

### 5.1 Targets
| Target | Default rule | Source |
|---|---|---|
| Energy | Mifflin-St Jeor BMR × activity factor; lose −15%, gain +10% (editable); pregnancy +340 kcal in the 2nd trimester, +452 in the 3rd. **Endurance or mixed training:** activity factor for non-exercise activity, plus exercise energy from weekly training hours (MET-based estimate). **The basket's energy target = total − `kcalOutsideBasket`**; nutrients from outside the basket are not counted (conservative) | Mifflin et al. 1990; National Academies DRI (energy); Compendium of Physical Activities (verify edition) |
| Protein | Levels: Standard 0.8 g/kg (RDA; default when training is "None" and the goal is Maintain) · Active 1.4 (default for endurance, and at least this when losing fat) · High 1.6 (default for strength or mixed, and at least this when building muscle) · Very high 2.0–2.2. The default is the higher of the training and goal suggestions; the person can pick another level. Or a fixed g/day override. Shown in g/kg and g/lb. Scope mode: Standard unless overridden | National Academies DRI; ISSN position stand (Jäger et al. 2017; 1.4–2.0 g/kg); Morton et al. 2018 meta-analysis |
| Carbs / fat | Remaining calories split by preset + slider. Fat floor 20% of kcal. Info alert when outside the AMDR | National Academies AMDR |
| Saturated fat | < 10% of kcal (soft, high weight) | Dietary Guidelines (2020–2025 and 2025–2030; cite the edition) |
| Fiber | ≥ 14 g per 1,000 kcal | DRI (AI) / Dietary Guidelines |
| Vitamins and minerals | RDA/AI as the minimum, UL as a hard maximum, using the right age, sex and life-stage group. `Target.basis` records RDA vs AI | National Academies DRIs (NIH ODS tables) |
| Iron, vegetarian/vegan | Requirement × 1.8 | National Academies DRI (iron) |
| Sodium | ≤ 2,300 mg/day (CDRR), hard limit. A user override may only *tighten* it (e.g. 1,500). A cited exception for heavy endurance training ships **only if its citation is verified**; until then, endurance users see an info note instead | National Academies (2019); exercise and fluid replacement position stand (to verify) |
| Added sugar | < 10% of kcal (re-verify against the 2025–2030 wording before encoding) | Dietary Guidelines (cite the edition) |
| Variety | **[v0.5] Opt-in (`profile.plantsGoal`), off by default.** When off, `plantsTarget` is 0, the plant integer columns and the variety stage are skipped, and the count is still shown. The anti-collapse rules in §5.2 keep the basket varied. ≥ 30 distinct plants per week (soft target, adjustable). Graded **emerging**. Worded as "associated with greater gut-microbiome diversity", never "improves gut health" | McDonald et al. 2018 (American Gut Project, observational), *mSystems* |
| EPA + DHA | ~250–500 mg/day (soft), e.g. via 8 oz seafood per week; seafood amounts yield to FDA/EPA limits for pregnant, nursing or could-become-pregnant users | Dietary Guidelines; FDA/EPA Advice about Eating Fish |

All targets are calculated per day and multiplied by the number of weeks × 7 for the planning period. Upper limits are checked against the **daily average**. Foods that could deliver a toxic dose in one sitting also have `maxGPerServing`. A supplement the user takes marks the matching targets `coveredBySupplement` (v1 doesn't know doses, so these nutrients are neither counted nor pushed). An info line reminds the user that their supplement's dose counts toward the safe upper limit.

### 5.2 Optimization model (mixed-integer program)
**Solver:** HiGHS compiled for the browser (`highs` npm package), run in a Web Worker so the UI stays responsive. Use the **persistent model API** (`createModel`, with `setSolution` / `setBasis` / `changeRowBounds` / `changeColCost`), not one-shot LP text. Only the persistent API supports warm starts and in-place edits for live sliders. Set `time_limit` and `mip_rel_gap` per mode (live re-solve, repair, full solve). The engine tests (§11) include a benchmark harness that records cold vs warm timings.

**Variables** (for each allowed food *f*)
- `x_f ≥ 0`: grams for the planning period
- `y_f ∈ {0,1}`: whether the food is included
- `s_n⁻ ≥ 0`: shortfall on each soft nutrient minimum *n* (normalized to % of the target)
- `v⁻ ≥ 0`: shortfall on the plant-variety target
- `d_g⁺, d_g⁻ ≥ 0`: over/under deviation from the template target of each template group *g* (§5.7)

**Hard constraints**
- **Allowed foods:** filtered by eating pattern, allergens, exclusions and bans. **Foods tagged `pregnancyCaution` and liver are excluded** for pregnant users. They are never listed and then warned about.
- **Minimum useful amount and caps:** `minServingG·y_f ≤ x_f ≤ maxGPerDay·days·y_f`; `x_f ≤ maxGPerWeek·weeks` where set. FDA/EPA seafood limits apply as caps for pregnant, nursing and could-become-pregnant users.
- **Locked foods:** `y_f = 1` for locked liked foods (with a locked amount if the user set one).
- **Upper limits:** `Σ a_fn·x_f ≤ max_n` for every hard maximum (UL, sodium, safety caps, and user-tightened maxima).
- **Energy and macros:** energy within ±3% of the basket's energy target; carb and fat each within ±5 percentage points of the slider split.
- **Diversity:** no single food supplies more than `share_max` (default 40%) of any one nutrient's total: `a_fn·x_f ≤ share_max · Σ_g a_gn·x_g`. This keeps the plan from leaning on one nutrient-dense food. **Exception:** a nutrient with fewer than 3 meaningful sources among the allowed foods (e.g. EPA/DHA for an omnivore who allows one fish) is exempt, otherwise the solve becomes impossible. The report says when one food is the main source.
- **Anti-collapse limits.** Least-cost models pile onto a few cheap staples: a replication of the USDA Thrifty Food Plan model (Zhao et al., *Food Policy* 130, 2025, article 102781; verify title and DOI) selected only 29 of 97 food categories.
  - no single food exceeds `kcal_share_max` (default 25%) of total kcal, or `cost_share_max` (default 25%) of total cost;
  - at least `min_distinct_foods` (default 15) foods in the plan, and at least 2 distinct foods in each included food group;
  - at least 4 food groups present.
- **Budget:** `Σ price_f·x_f ≤ B` (which mode applies is set in §5.5).

**Soft constraints**
- `Σ a_fn·x_f + s_n⁻·min_n ≥ min_n` for each nutrient minimum (skipped when `coveredBySupplement`)
- `Σ_{plantKey k} z_k + v⁻ ≥ 30`, where `z_k ≤ Σ y_f` over foods with that plant key
- **Template deviation:** `Σ_f equiv_fg·x_f + d_g⁻ − d_g⁺ = T_g` for each template group, penalized piecewise-linearly and asymmetrically (§5.7). This replaces the earlier "food-group floors".
- **Template character rules:** red and processed meat ≤ 350 g/week (Nordic Nutrition Recommendations 2023; verify raw vs cooked weight); an extra penalty on processed meat; olive or canola oil as the main added fat.
- **Liked foods:** a small penalty for leaving out unlocked liked foods. This is the "stay close to current eating" idea from the Thrifty Food Plan, simplified.

**Implementation notes (v1 build):**
- **Minimum amounts:** an included food must reach at least **two servings a week** as a daily average (`minServingG × 2 / 7`). This lets foods eaten a few times a week (fish, cheese, liver) fit, for example under the pregnancy seafood cap. Display rounding and whole packages handle the shopping side.
- **Template groups:** the U.S.- and Mediterranean-style tables have no separate eggs row, so eggs count toward `meat_poultry` for those templates.
- **Elastic rules:** energy, macro bands, budget, kcal and cost shares, distinct foods and food groups are elastic with heavy penalties in a first *feasibility* stage, so a solve always returns a plan.
- **Diversity stage:** the per-nutrient 40% share rule is its own stage, placed right after protein and micronutrients. Nutrient adequacy beats diversity.
- **Budget tolerance:** stages ranked below "Staying under budget" may spend up to 25% more than that stage's minimum cost, never above the budget.
- **"Approximate" label:** a plan is labelled approximate if a time limit hits in the feasibility, protein, micronutrient or cost stage.
- **Trip stage (audit fix):** directly after the cost stage, a *trip* stage minimizes whole-package spend (`Σ y_f · packagePrice_f`, normalized by the weekly budget), fixed within 20%. It stops the plan from adding one more food whose single package costs more than its weekly share. The report shows both numbers: "this week's share" and "First trip ≈ $X in whole packages". `overBudget` is set and flagged in the report when the share is above the budget.
- **Per-stage gaps and time:** `mip_rel_gap` is 1% for adequacy stages, 3% for cost and trip, and 5% for the others. The cost stage gets twice the time limit (minimum 0.5 s). Helper total columns (`tot_<nutrient>`, `tot_kcal`, `tot_cost`) keep the share rows sparse.
- **Safety floors (audit fixes):** a carbohydrate floor at the RDA (130 g; 175 g pregnant; 210 g breastfeeding) overrides the low-carb preset; when losing weight, energy never drops below max(1,500 kcal male / 1,200 female, BMR); protein is at least 1.1 g/kg when pregnant and 1.3 g/kg when breastfeeding; a minimum never exceeds its UL; with training hours entered, the non-exercise activity factor is capped at "light" so training isn't counted twice.
- **Exclusions:** liver and "avoid" fish are excluded for pregnant, breastfeeding and could-become-pregnant users; `pregnancyCaution` foods are excluded when pregnant.
- **Supplements:** nutrients covered by a supplement are neither pushed nor counted in "targets met". EPA+DHA isn't counted for vegetarian and vegan patterns (no reliable whole-food source); an info alert covers algae oil instead.
- **Displayed amounts:** amounts are shown as purchased weight (`edible ÷ (1 − refusePct)`), so bananas and chicken thighs match what you buy.
- **Stretch mode** skips the protein and micronutrient stages and allows bounded slack, to find the cheapest workable basket for the "lean" matrix variants.
- **Solve time (journey audit round 3):**
  - The adequacy stages (feasibility, protein, micronutrients) and the user-requested stages ("Change it up", avoided forms) each get max(1.5 s, 2 × per-stage time).
  - An adequacy stage that times out with a shortfall is retried once, warm-started, with 3× the time.
  - The interactive limit is 6 s, and the first result from the matrix is instant.
  - "Approximate" means only that an adequacy stage timed out; a cost time-out just means the week might be a little cheaper.
- **First trip within the budget:** whole packages and items of everything included (counted exactly: 2.1 boxes of pasta are 3 boxes, as at checkout), plus one trip's worth of what's sold by weight, must fit in 98% of the weekly budget. The constraint is elastic with the budget's weight; the 2% margin covers weighed foods rounded to the quarter pound. Before the food-quality suite (F2 in `docs/research/quality-findings.md`) packages beyond the first were counted linearly against 92%, and three reference profiles came to $62–65 at checkout on a $60 budget.
- **Healthier defaults from the template:**
  - added fats (oils, and butter by its fat) are capped at 1.5 × the pattern's oils allowance, and each oil or butter at twice the US 90th-percentile daily amount (NHANES `usual.g90`, scaled to the person's energy) (F4: the Italian week had 5½ tbsp of oil and butter a day);
  - legumes are capped at 3 cup-equivalents a day, more for over 2,600 kcal (F3: the vegetarian week had 4¼ cups and 72 g of fiber);
  - dairy (milk, yogurt, cheese, soy milk) is capped at 4 cup-equivalents a day, scaled the same way;
  - **one form of a food a week** (`SAME_FOOD` in `src/engine/forms.ts`): at most one of light and albacore tuna, dried and canned chickpeas or black beans, the two pastas, breads, rices, yogurts, white fish, the mushrooms and the spinaches, unless the person locked more than one (two forms of one food read as a mistake, not variety); the matrix's adapted set keeps the first;
  - fruit, vegetables and grains have soft floors at half the pattern's amounts, pursued with micronutrients (F3: the vegetarian week had no grains);
  - pregnant and breastfeeding omnivores and pescatarians have a soft floor of 8 oz seafood a week, inside the 12 oz cap.
- **Budget slack [v0.5]:** "Balanced basket" (`budgetMode: "balanced"`, default) fixes cost within 25% of the minimum for the later stages. "Cheapest week" (`budgetMode: "cheapest"`) tightens that to 2%. There is no longer a lock floor. Before v0.5: unless "Staying under budget" is ranked first, stages after cost may spend up to the lower of 75% of the budget and 1.6 × the minimum cost, for a more usual basket. Ranking budget first keeps the strict cheapest week.
- **No freezer:** foods sold frozen are left out.
- **Honest budget copy:** "$X can't cover N targets" appears only when the plan spends at least 95% of the budget. If another option meets more targets within the budget, the worker uses it as the plan.

**Objective: lexicographic stages.** Each stage is solved, then fixed within its tolerance before the next.
1. **User priorities**, in ranked order (each fixed within 1%).
2. **Cost:** minimum cost subject to stage 1 (`C_min`).
3. **Template:** minimize the template deviation penalty, subject to cost ≤ min(B, `C_min`·(1 + τ)), with τ = 5% by default. The template never spends budget slack the user didn't ask for.
4. **Preferences:** liked foods, and a slight penalty on very large amounts.

**Stage sequence as built [v0.7]** (`stagesFor` in `src/engine/optimize.ts`; a stage with no terms is skipped):
1. `feasibility` (elastic rules), then `all_targets` / `balanced` in the trade-off modes.
2. The user's ranking: `protein`, `micros`, then `diversity` after the last adequacy stage; `cost` and `trip` where "Staying under budget" is ranked (at the end when it isn't); `variety` (plants) where ranked.
3. `pantry_sodium` (§5.14, only with cuisines picked): right after the last nutrition stage, before cost wherever the ranking allows.
4. Right after the last nutrition, cost or trip stage (so before a lower-ranked plant-variety stage), in this order: `forms` (§5.12), `variation` ("Change it up", §5.11), `familiar` (§5.17 usual foods and amounts, with §5.14's cuisine bonus), `roundout` (§5.15, Balanced only), `shuffle` (§5.11b).
5. `template`, then `preferences`.

**Candidate pools [v0.8]** (§5.17): before these stages run, `plan` picks which foods the model may use: the familiar pool first, widening to uncommon foods when its minimum cost is more than 15% (Balanced) or 5% (Cheapest) above the uncommon pool's, and to every allowed food (rare ones too) only when no curated pool can meet every target within the budget. A fixed set (the matrix's quick result) is solved as given.

The template term is a **tie-breaker below the user's priorities**. Diet-quality scores (HEI, MEDAS) are never in the objective: they are validation gates (§5.7).

**Price per food:** the cheapest `available` user price source, otherwise the default. It is converted to dollars per gram of edible food using the purchase unit's grams and `refusePct`. **Checkout cost** rounds each item up to whole purchase packages. The difference is reported as carryover.

### 5.3 Displaying amounts
Amounts are converted back to the food's main purchase unit and rounded to sensible steps (whole items, ¼ lb, whole packages when the food is sold as a package). The optimizer re-checks constraints after rounding. If rounding breaks a hard limit, it rounds down instead.

### 5.4 Range bands in the optimizer
- **Default:** uses the user-set value for each food (core value unless the slider moved it).
- **Conservative mode:** uses p10 to check minimums and p90 to check upper limits. This guarantees targets even if the food bought is at the low end of the range.

### 5.5 When the budget can't cover everything: compromise options
If the default solve leaves any shortfall above 0 within budget, the report shows three option cards. Each card shows its cost, targets met, and what it gives up. This is goal programming: finding the most nutritious diet a budget allows (see Frontiers in Nutrition 2022, cited in the research report).
**[v0.5] Built as re-solved least-cost LPs rather than duals** (§2.2, "What your targets cost"). The top entry is the report's "Biggest cost driver" line. A **"what's driving your cost"** line uses shadow prices from the continuous version of the problem (integer choices relaxed) to name the constraints that cost the most (e.g. "your protein target accounts for most of the spend").

1. **Protect my priorities:** the budget is a hard limit and priorities are solved in ranked order (the default solve above).
2. **Balanced:** the budget is a hard limit; minimize the *largest* normalized shortfall so the gaps are spread evenly.
3. **Stretch:** all minimums are hard and cost is minimized. Shows the extra cost per period and an item-by-item list of what it buys ("+$3.80/wk: sardines close the omega-3 gap").

### 5.6 Explanations
- **Why a food is included:** its contribution share to each target it helps, top 3 shown. When the template influenced the choice, a "starting point" line appears: "Part of a USDA healthy eating pattern (Mediterranean-style): legumes 3 times a week."
- **Why a food is *not* included** (Food library, §2.3): the binding reason, from the cap that binds, the eating-pattern filter, or "cheaper foods cover the same nutrients" (computed by forcing `y_f = 1` and comparing cost). An action is offered where one exists.
- **Why a target is short:** run in order:
  1. Re-solve with no budget limit. If the target is met, the cause is **budget**, and the app reports the extra cost.
  2. Otherwise, check whether the allowed foods can reach the target at their caps. If not, the cause is **restrictions or eating pattern**: name the best excluded sources ("vitamin B12: your top sources are excluded by vegan; fortified foods or a supplement can cover it").
  3. Otherwise, the cause is a **conflict** with another hard limit, such as calories or sodium. Name the binding limit.
- **Template drift:** each food group that drifts more than 25% from its template target records a cause (budget, eating pattern, protein target, exclusion, price). The why panel can show it ("less seafood than the starting point: budget").
- **Swap:** suggest 3 alternatives from the same food group, ranked by how similar their nutrient profile is (cosine similarity on target-normalized nutrient vectors), adjusted for price. Choosing one bans the old food, locks the new one, and re-solves. Shows the change in cost and coverage.

### 5.7 Starting templates
Templates give the optimizer a healthy starting point, so it adjusts a sensible basket rather than building one from nothing. They are **internal**: the user never picks a diet. The why panel names the template as a rule source (`claimType: dietary-guidance`, wording "USDA healthy eating pattern, Mediterranean-style", never "Mediterranean diet"). Disclosing a default doesn't weaken it (Steffel et al. 2016; Paunov et al. 2019).

**Roster** (all from the USDA Food Patterns, Dietary Guidelines 2020–2025 Appendix 3, via the adapter in §3.4):

| Eating pattern | Template | Character rules on top | Evidence |
|---|---|---|---|
| Omnivore (default) | Healthy U.S.-Style | Mediterranean-style fat and protein choices: olive or canola oil as the main fat; legumes, fish and nuts favored (from the PREDIMED 14-item screener, minus the wine and sofrito items); red meat ≤ 350 g/wk | moderate |
| Pescatarian | Healthy Mediterranean-Style without meat or poultry | Seafood yields to FDA/EPA limits by life stage | moderate |
| Vegetarian | Healthy Vegetarian | — | moderate |
| Vegan | Healthy Vegetarian, with fortified soy in place of dairy and legumes or soy in place of eggs | hPDI-style caps on refined grains, juice and sweets | moderate (adequacy) |

**Supporting roles:**
- **DASH:** a validation check.
- **Nordic recommendations:** budget swaps (oats, rye, cabbage, root vegetables, canned fish) and the red-meat cap.
- **MIND:** a soft preference for leafy greens and berries (emerging).
- **EAT-Lancet:** a range check on the vegan template.
- **High protein:** a modifier on any template, not a template of its own.
- **Portfolio:** v2.
- **Japanese/Okinawan:** not a v1 template.

**How user inputs bend a template:**
- **Calorie level:** amounts are interpolated between the 12 published levels (1,000–3,200 kcal). They are not scaled linearly per 1,000 kcal, because dairy per 1,000 kcal varies about 2.2× across levels. Above 3,200 kcal they are extrapolated and flagged.
- **Macro split:** rescales the grain, fruit and oil targets, within bounds.
- **Protein above the template's level:** the over-penalty on protein foods, dairy, legumes, soy and nuts/seeds is zero, but the red-meat cap still applies.
- **A group emptied by allergies, exclusions or the eating pattern:** its term is removed. The engine never keeps a target it can't reach.
- **Budget:** handled by the cost guard (stage 3, §5.2).

**Validation (build time and CI):** every precomputed basket must meet all of these:
- HEI-2020 ≥ 80.
- Kirby-MEDAS ≥ 80% of the items that apply.
- All reference DRIs and hard limits.
- Every template group within ±10%.

Drift of more than 25% in any golden test must trace to a cause. Pitfalls to handle:
- Olive oil at the screener's 4 tbsp/day is about 480 kcal, so "main fat" is a rule and the amount is a soft target.
- Exclude alcohol items everywhere.
- Don't double-count legumes (vegetable vs protein).
- Score after rounding.

### 5.8 Candidate matrix (precomputed active sets, amounts recomputed at runtime)
A precomputed matrix of candidate baskets gives an **instant first result**, consistent reviewed quality, test fixtures and a fallback when the solver fails. It never replaces optimization. Allergen subsets alone (2⁹ = 512) would push a matrix-only design past a million cells, and user prices must still drive the plan.

**What is cached: the food set, not the amounts.**
- **Choosing which foods to buy is the expensive part.** It's the integer, branch-and-bound part of the MIP. The matrix caches that choice for each cell: the cell's **active set**, about 25 food indexes.
- **Amounts are recomputed on the device.** With the food set fixed, the remaining problem is a small continuous LP (about 25 variables) that solves in milliseconds.
- **Why this beats caching whole baskets** (including the delta encoding considered earlier):
  - **It's tiny.** About 2,400 cell variants reference roughly 1,000 de-duplicated food sets of about 25 indexes each, gap and varint encoded. That's about 25–40 KB raw and under 20 KB compressed, an order of magnitude below whole baskets.
  - **It's always exact for the user.** The LP computes grams for the user's exact kcal, macros, protein and prices. There's no scaling step, no rounding drift between cells, and blending neighbours is never needed.
  - **It's the warm start HiGHS benefits from most.** Passing the food choices (the `y_f` values) as a partial start gives branch-and-bound a good incumbent immediately. A full set of amounts usually breaks the user's budget or protein rows and gets rejected.
  - **It holds up under the user's inputs.** Excluded foods drop out of the set and substitutes come in. Nothing cached becomes wrong; it just becomes a starting point.

**Axes**

| Axis | Values |
|---|---|
| Eating pattern | omnivore / pescatarian / vegetarian / vegan (exact match) |
| Calorie level | 1,600–3,200 kcal in 200 kcal steps; 3,400–4,000 only for High and Very high protein |
| Protein band | Standard / Active / High / Very high (stored as protein % of kcal; selection rounds **up**) |
| Carb/fat preset | the 4 presets (exact match; the slider position is repaired) |
| Life stage | standard, plus a pregnancy/lactation slab (4 patterns × 1,800–2,800 kcal × Standard/Active × Higher-carb/Balanced) |

That's about 800 cells, each with 2–3 cost variants.

**Budget is not an axis; it filters.**
- Each cell stores 2–3 **cost variants**, each with its own food set and its cost at national averages:
  - `lean`: the cheapest feasible set;
  - `full`: the template-optimal set with no budget limit;
  - `mid`: optional.
- Selection takes the richest variant whose cost fits the user's budget band (or exact budget).
- If none fits, it takes the closest (cheapest) one, and repair moves it toward the budget. The trade-off cards (§5.5) then explain what's short.
- A cell with no feasible `lean` set is stored as an **infeasible tombstone** and routes straight to compromise mode.

**Selection:**
1. Eating pattern and life stage match exactly.
2. The protein band rounds up.
3. Calorie level is the nearest one.
4. The preset matches exactly.
5. The budget variant is chosen as above.

The result is a food set, not a basket.

**Runtime: three steps, each replacing the last result on screen.**
1. **Adapt the set (instant, no solver).**
   - Remove excluded, banned, allergen and pregnancy-excluded foods, and add locked foods.
   - For each removed food, add its top-3 same-group substitutes from the cached `substitutes` table, skipping any that are themselves excluded.
2. **Fixed-set LP (milliseconds).** The §5.2 model with food choices fixed to the adapted set:
   - Amounts `x_f` are continuous in `[0, max_f]` and use the user's own prices, targets and budget.
   - Hard rows that could make it infeasible (energy band, macro bands) are **elastic**, with high-penalty slack, so it always returns a plan.
   - Any food that ends up below its `minServingG` is dropped, and the LP re-solves once.
   - This is the **first result** the report shows, and it is also the solver-failure fallback (§2.2).
3. **Neighbourhood MIP (background).**
   - It covers the adapted set plus the substitutes of each member, about 40–80 foods.
   - It is warm-started with step 2's solution as the incumbent (`setSolution`), and adds a **stay-close-to-candidate** penalty (mostly at the group level) after the cost stage.
   - It widens to the full food set if it is infeasible, or clearly worse than a quick bound.
   - Its result replaces step 2's. That replacement is not reported in "what changed" (§2.2).

What the runtime steps handle, so the cache never has to:
- allergies, exclusions and bans (substitute within the group);
- locks;
- the user's own prices;
- DRIs by the user's sex and age (cells are built for the stricter of the male and female 19–50 values);
- pregnancy limits outside the slab;
- exact kcal and the macro slider;
- calories from outside the basket;
- supplements;
- the planning period.

Live slider changes skip step 1. They re-run step 2 on the current set for immediate feedback, then the MIP warm-started from the previous solution.

**Encoding details (build time):**
- Food indexes refer to `foods.v{N}.json`. Each set is sorted, then stored as gaps, varint-encoded.
- Identical sets are stored once, and cells reference them by `FoodSetId`.
- `substitutes` (top-3 per food, by the §5.6 swap ranking at national prices) adds under 1 KB.
- The build reports the file size and the share of de-duplicated sets.

**Build and CI:**
- `scripts/build-matrix.ts` solves every cell and variant with the full stage sequence and stores its food set. **QA runs on the reconstructed basket**: the build re-runs runtime step 2 (fixed-set LP) for the cell's reference profile and scores *that*, so what's tested is exactly what users get. Each variant must pass the §5.7 gate and the anti-collapse rules, or it must be a tombstone proven infeasible by the solver status. Reconstruction must match the full solve's priority stages within 1%.
- **Staleness and gates (v1 build):** the manifest stores `foodsHash` and `referenceHash`, which are SHA-256 hashes of the *parsed* foods array and of the DRI + pattern rows (not the raw files, whose `generatedAt` changes every build). The app ignores a matrix whose hashes don't match and solves from scratch. The build fails if any variant has fewer than 8 foods or an HEI-2020 under 60. The manifest's `qa` block counts tombstones, variants with HEI under 80, and full variants missing a DRI target. `npm run check:citations` fails when an alert, DRI row, pattern row or food cites an unknown id; with `KIRBY_STRICT=1` (release) it also fails when an alert's citation is unverified.
- **Property tests:**
  - *Monotonicity:* a richer variant never meets fewer targets or scores lower on HEI.
  - *Stability:* neighbouring calorie levels share most foods (Jaccard ≥ 0.7, a proposal).
- **Releases:** a CI diff lists cells that changed by more than a threshold between releases, and a fixed sample of about 20 cells per release goes to human review.
- **Manifest:** `matrix.v{N}.json` carries content hashes of foods, prices, rules, templates, adapters (§3.4), the HiGHS version and the solver options. If any of these don't match the bundled data at load, the app ignores the matrix and runs the full solve. A stale matrix costs speed, never correctness.
- **Citations:** cells inherit their template's citations, and §7.3 applies to them too.

---

### 5.9 Storage, shopping trips and spoilage
**Inputs:** `profile.shopping = { tripsPerWeek: 1 | 2, freezer: boolean }` (defaults 1 and true). The trip window is W = 7 / trips days.

**Data:** `food.perishability`:
- `shelfDays`: the planning value, FoodKeeper's *minimum* at the usual storage place;
- `storage`: pantry, fridge or freezer;
- `freezable` and `freezerDays`;
- `frozenAltId` and `cannedAltId`.

These come from the USDA FSIS FoodKeeper through the `fsis.foodkeeper` adapter (§3.4) and a reviewed `data/foodkeeper-map.yaml`. Unmapped foods keep their curated value.

**Usable days** per trip: u_f = W if the food is stored frozen, or is freezable and the user has a freezer; otherwise min(W, `shelfDays`).

**Shelf-life cap** (hard): the daily average x_f ≤ `maxGPerDay` · s · u_f / W, where s is the household scale (§5.10). A person can't eat more than a common-sense daily amount on the days the food is still good. Short-lived foods therefore shrink when trips are far apart, and frozen or canned forms win.

**Trip-bound foods:** a food is *trip-bound* when it isn't stored frozen, isn't (freezable and a freezer is available), and `shelfDays` < 2W. A leftover can't last into the next trip's window. For trip-bound foods sold by package or volume (milk, a bag of spinach, a clamshell of berries):
- an integer column n_f counts **packages per trip**;
- n_f · packageGrams ≥ x_f · W ÷ (1 − refusePct);
- the food's cost is **trips · n_f · packagePrice ÷ 7 per day, instead of price per gram · x_f**.
- **Package sizes:** there is one integer column per size the user can buy, from the default quote plus each available user price for a package or volume unit. So a half gallon can replace a gallon that would spoil, when the user has that price. Pack columns are integer in the first (fixed-set) result too, so the quick result and the refined one agree.
- **Reported cost for these items** is what's actually paid, `checkoutCost` = Σ packs × price × trips × weeks. It's split into eaten (`cost`) and likely spoiled (`spoilageCost`) in proportion to grams.

Whatever can't be eaten in time is paid for in the cost stage and in the budget, so the optimizer buys package-sized amounts or picks another food. Weight-sold and item-sold foods (loose produce, the meat counter) have no rounding loss and keep price per gram. The fixed-set first result (§5.8) uses a continuous n_f; the refine step restores integrality.

**Report:**
- `totals.spoilageCost` = Σ (trips · packs needed per trip · packagePrice − eaten cost) for the planning period. A small preference term on n_f keeps the solver from buying packages it doesn't need. It's shown as "≈ $X of packages may go unused", with a tip: freeze, use in another meal, or pick a smaller size.
- `overBudget` uses share + spoilage.
- **Eat-first order:** each item has `useWithinDays` (`shelfDays` when it's < 7). The grocery list shows an "Eat first" group, labelled "days 1–3", "days 1–5" and so on, after each trip.
- A freezable item whose `shelfDays` < W gets the tip "Freeze part of it on day 1".
- **Two trips:** trip-bound and short-lived (< 7 days) foods are split evenly into Trip 1 (day 1) and Trip 2 (mid-week), each rounded to whole packages. Everything else is bought on Trip 1.
- **First trip:** `totals.firstTripCost` counts only trip-1 packages of split items. The report shows "First trip ≈ $X · mid-week top-up ≈ $Y".
- **What to buy:** `item.buyQty` uses the same container and rounding as checkout ("1 × 16-oz jar", "2 dozen"). The row leads with it, and the amount actually used this week follows. In 2- and 4-week plans, short-lived foods are bought weekly, so their line and first-trip cost are per week.

**Not modelled:** home inventory or logging (deliberately; see the report), opened-vs-unopened clocks beyond FoodKeeper's own entry, and fridge space.

### 5.10 Households (per-person profiles)
> **[v0.5] Parked: the code and tests stay; it's off the roadmap.** Families need child, toddler and teen-pregnancy rules before this is safe to show, and that is a different product from a single-adult nutrition-per-dollar tool.
>
> **Status: built and tested, hidden for now** (`src/features.ts` → `FEATURES.household = false`). v1 plans for one person: the stepper and Settings don't show the household editor, and saved members are ignored.

**Members:** the profile is the primary person. `profile.members[]` holds the other people. Each member has:
- `label`, age (4–100), sex, height, weight and activity;
- life stage: pregnant or breastfeeding, adults only;
- `couldBecomePregnant`, goal, protein level and supplements;
- `kcalOutsideBasket`, for example school lunch.

These settings are **shared by the whole household**: eating pattern, allergens, exclusions, likes and bans, macro preset, budget, priorities, conservative mode and shopping. Allergens and exclusions are a union, because one shared basket can't hold food someone can't eat.

**Per-person targets:**
- **Adults:** §5.1, unchanged.
- **Children 4–18:**
  - DRI groups `c4_8`, `m9_13`, `f9_13`, `m14_18` and `f14_18` (DGA 2020–2025 Appendix 1, verified; ULs and some minerals recalled);
  - energy from the IOM (2005) EER equations, with a physical-activity coefficient from the activity level;
  - the protein RDA (0.95 g/kg at 4–13, 0.85 g/kg at 14–18);
  - goal fixed at maintain, so there is never a deficit for a child;
  - no protein levels or calorie overrides;
  - the same carbohydrate floor (130 g).

  Children under 4 aren't supported in v1. They need choking, whole-milk and texture rules.

**Household targets** (K = Σ k_i, the household basket kcal; k_i is each person's basket kcal):
- **Energy, protein, fiber and every minimum:** the sum of the per-person values. A supplement covers its nutrient only for the person who takes it.
- **Macros:** carbs and fat use the kcal-weighted average of the per-person percentages. The carb floor = Σ per-person floor grams ÷ K.
- **Upper limits:** each person is assumed to eat their energy share k_i/K of everything. So the household max_n = min over i of (UL_n,i · K / k_i). A child's lower ULs (zinc, sodium, iron, calcium) bind this way. With calories eaten elsewhere, each person's UL is first scaled to their basket share of their day (UL · kcalBasket / kcalTotal), for everyone including a household of one. The report says "shares assume food is split by appetite".
- **Only counted targets add up:** a supplement-covered target, a child's EPA+DHA, and potassium when anyone is in scope mode don't contribute to the summed minimums, and scope mode makes potassium uncounted for the whole household.
- **Even-split check:** iron and folate minimums for pregnant or breastfeeding adults are kept per person. When their appetite share of the basket falls below 95% of their own target, the report raises a caution naming them.
- **Seafood:**
  - For each pregnant, breastfeeding or could-become-pregnant adult: seafood ≤ 340 g/week · K / k_i.
  - For each child: seafood ≤ 3 FDA/EPA child servings a week (2 oz at 4–7, 3 oz at 8–10, 4 oz at 11+) · K / k_i.
  - "Avoid" fish is left out when any member is a child or pregnant-like. "Good choice" fish (albacore) is capped at one serving a week by the same share rule (4 oz for pregnant-like adults; the child serving for children). Liver and `pregnancyCaution` foods are left out when any member needs that, and **liver is also left out while a child under 14 shares the basket**, because no child retinol UL is tracked.
  - The alert names *why* ("someone in your household is pregnant").
- **Scale:** s = K / k_primary scales per-food daily caps (`maxGPerDay`, `maxGPerWeek`) and the red-meat cap (50 g/day · s). Minimum servings are not scaled.
- **Scope mode** turns on if any adult says they manage a condition.

**Matrix (§5.8):**
- The cell is chosen from the primary person's kcal and protein band, with the `preg_lact` stage if any member is pregnant or breastfeeding.
- The cost is scaled by K / cell kcal.
- The refine step re-solves with the household's real targets.

**Report:** the header reads "For 3 people · 6,900 kcal/day", and Nutrients shows household totals. USDA's economies-of-scale factors (+20% for 1 person … −10% for 7+) are used only as copy and a sanity check, never as a multiplier. Shared whole packages already create the economy.

### 5.11 "Change it up"
A one-tap fresh variation for repetition fatigue:
- **Request:** `PlanRequest.vary = { avoid: [{ foodId, weight }] }`. It lists the current plan's foods except locked ones, with weight = 1 + that food's share of the plan's grams.
- **Stage:** a **variation** stage runs right after the last of the adequacy, diversity, cost and trip stages, whatever the user's ranking, and before any lower-ranked stage such as plant variety. It minimizes Σ weight_f · y_f over the avoided foods.
  - All earlier stages stay fixed within their tolerances: nutrition first, then cost (within the §5.2 budget tolerance, never above the budget) and trip.
  - The template and preference stages follow as usual.
  - It is deterministic: the same plan gives the same variation.
- **State:** the avoid list is saved with the plan (`variation`, plus `basis`, the foods of the plan it moved away from). Pressing again avoids the current plan and that basis only, so the list never grows beyond two plans. Changing the profile keeps the variation. "Back to my usual plan" clears it.
- **Diff card:** "9 new foods · 6 kept · +$2.10/week · 24/24 targets". Undo restores the previous plan.

### 5.11b Seeded variety
Without this, the same profile always gave the same basket, because every stage's tie-break was fixed.
- **Seed:** the store keeps a random 32-bit `seed`, saved on this device (not exported) and part of the plan-cache key. A new or cleared profile, an import and the first load of an older save get a fresh one. Editing the profile keeps it, so the list doesn't reshuffle on every tweak. Reloading gives the same plan.
- **Stage:** `PlanRequest.seed` adds a **shuffle** stage after nutrition, diversity, cost, trip, forms and "Change it up" are locked. It minimizes Σ (u_f − 0.5) · y_f, with u_f drawn per (seed, food id). Locked and liked foods are exempt. It can only choose among baskets those stages already found equal, so targets, budget, locks and avoided forms hold.
- **Band:** the existing cost tolerance (25% over the minimum on "Balanced basket"). "Cheapest week" keeps its 2% lock, so it varies little by design.
- **Matrix:** a seeded plan skips the cached food set, like "Change it up", so it solves from the full list.
- **Tests:** unseeded requests (matrix builds, tests) stay exact.

**Unit prices (food detail):** $ per 100 g edible, plus $ per 10 g protein for protein foods (≥ 10 g protein per 100 kcal), or $ per 5 g fiber for foods with ≥ 3 g fiber per 100 g.

### 5.12 Food forms: fresh, frozen, canned, dried
Least-cost plans lean on canned food, which isn't always what people want: sodium, texture and taste matter. So the user can set a **form preference per food type**.

**Food types and forms:**
- vegetables: fresh, frozen, canned;
- fruit: fresh, frozen, canned;
- beans: dried (cook yourself), canned (ready to eat);
- fish and meat: fresh, frozen, canned.

A food's form is read from its id and name in `src/engine/forms.ts`. A test checks that every food in these types gets one. Tofu, tempeh, soy milk, edamame and eggs aren't in any type.

**Setting:** `profile.formPrefs[type][form]` is "prefer" or "avoid". Absent means neutral. There is **no default lean**: with nothing set, the plan is pure nutrition and cost.

**How it's applied** (soft, never a ban):
1. **Cost objective:** an avoided form's price is weighted ×1.35 and a preferred form's ×0.9. This applies to the cost stage objective only; budgets and every reported cost stay real money.
2. **"Forms" stage:** right after nutrition and cost are settled, and before "Change it up" and lower-ranked stages such as plant variety, a stage minimizes the number of avoided-form foods and locks that count. An avoided form can therefore stay only when an adequacy or cost stage needed it, never just to add plant variety or match the template.
3. **Preferences stage:** avoided forms get a small penalty and preferred forms a small bonus, to break ties.

**Report:** an avoided-form item that stays is labelled "Canned, though you'd rather avoid it: needed for a target or much cheaper". Locked foods are exempt.

**Measured:** on real data, the default $60 strength profile went from 2 canned items (black beans, tomatoes) to 0 with "avoid canned", at the same cost and with 24/24 targets met.

### 5.13 Supplement doses
Kirby used to mark a supplemented nutrient "covered" and stop counting it, because it didn't know the dose. Now each supplement kind has a **typical label dose** (`src/engine/supplements.ts`). The user can edit any amount to match their label, in the stepper and under Adjust → Supplement doses.

| Supplement | Typical daily dose assumed |
|---|---|
| B12 | 250 µg |
| Vitamin D | 25 µg (1,000 IU) |
| Prenatal | 800 µg folic acid (1,360 µg DFE), 27 mg iron, 10 µg vitamin D, 150 µg iodine |
| Calcium | 500 mg |
| Fish or algae oil | 300 mg EPA+DHA |
| Multivitamin | ~100% DV, including 900 µg vitamin A RAE (450 µg preformed), 400 µg folic acid, 8 mg iron and 150 µg iodine |
| Iron | 65 mg (325 mg ferrous sulfate) |

**Rules:**
- `target.supplementDose` holds the day's dose. The target itself is unchanged.
- **Optimizer:** food must supply `min − dose` and stay under `max − dose`.
- **Coverage:** amount = food + dose, checked against the full target. Supplemented nutrients count toward "targets met" again.
- **Dose alone at or above the UL** (e.g. a 65 mg iron tablet): `supplementOverUl`. No food limit is applied, and a caution alert says prescribed doses can be higher for a reason.
- **Calories eaten elsewhere:** food's share of the UL is (UL − dose) × basket kcal ÷ total kcal.
- **Algae or fish oil** makes EPA+DHA a counted target even for plant-based patterns.
- **Households:** doses add up, and each person's food share stays under (their UL − their dose).

### 5.14 Dishes, cuisines and pantry kits **[v0.7]**
Design source: `docs/research/cuisine-preferences.md` (taxonomy §3, kits §5, dishes §6, shapes §8). This section is what is built.

**Rules that don't change:** cuisine is asked as a culinary preference ("What do you like to cook and eat?"), never nationality, heritage or location, and is never inferred. Multi-select; the default is **Anything**. A dish is a name plus ingredient roles: no recipe text, no quantities shown, never a day or a meal slot. Seasonings and sauces are a one-time **pantry kit**, never optimized and never in the weekly cost or the budget, but their sodium is counted.

**Data** (`data/cuisines.yaml`, `data/dishes.yaml`, `data/pantry.yaml` → `npm run data` → `public/data/dishes.v1.json`, schema `DishesFileZ` in `src/data/schema.ts`):
- **11 cuisines** (`CUISINE_IDS`, chip order west to east) with a label, a hint, a `kit` and an `optionalKit`. "Anything" is not an id; it carries the **Basics kit**.
- **107 dishes** (104 dishes, 3 sides/snacks that never count as complete). Each has 2–5 `roles`; a role's `slots` are an AND of ORs over food ids (`onions + @bell-pepper`), optionally `optional`, with `standIn` foods and a `minGPerWeek`. Also `pantry` uses (optional ones, `perServing`), the declared `patterns`, per-pattern `swaps` (replace, add or drop roles; add or remove pantry), `kind`, `origin` subtags, `styleName` / `alwaysStyle`.
- **63 pantry items** with package, a **price range marked `source: "estimate"`** (not observed; route through §3.2 before relying on it), sodium tier, `sodiumMgPerUse` (approximate: soy sauce, fish sauce, oyster sauce and miso are SR Legacy values *as remembered* with provenance `recalled`, which a `KIRBY_STRICT=1` build reports until verified; seasoned salts and bouillon use typical label ranges; other high/moderate items the tier floor of 300/100 mg per use), `addedSugar`, allergens, `mayContain` (label checks), `patternOk`, pattern `alternatives` and `nameByPattern`.
- **The build fails** on unknown food, pantry or cuisine ids, duplicate ids, a dish with fewer than 2 or more than 5 roles, a pantry id that is also a food, a stand-in outside its role, or declared patterns its roles (after swaps) can't back up.
- **At load** (`src/data/load.ts`) the file is optional like the matrix: missing or invalid → `AppData.dishes = null` and no dish layer; dishes naming unknown foods are dropped. `AppData.dishesHash` is its content hash. The PWA precaches it with the other `*.json`.

**Profile** (defaults in `defaultProfile`; older saves and imports get them via `sanitizeProfile`, which drops unknown or repeated ids and reads `"anything"` as `[]`):

| Field | Default | In the plan-cache key? |
|---|---|---|
| `cuisines: CuisineId[]` | `[]` = Anything | Yes, when non-empty (with `dishesHash`) |
| `cuisineLean: "light" \| "moderate" \| "strong"` | `"moderate"` | Yes, when cuisines are picked (meaningless for Anything) |
| `hiddenDishIds: string[]` | `[]` | Yes, when non-empty (hidden dishes are never rewarded) |
| `pantryOwned: string[]` | `[]` | **No**: ownership changes the kit cost and dish order only; the sodium reserve doesn't depend on it |

Default values add nothing to the key (`planKeyProfile` in `src/store/store.ts`). The optimizer applies the pantry sodium reserve and the lean only when cuisines are picked, but whole-portion shaping ("Portions" below) uses the dish data's portions for every profile, so since v0.7.1 `dishesHash` (which covers `portions`) joins every key and older cached plans re-solve once.

**Engine API** (`src/engine/dishes.ts`, pure, tested in `dishes.test.ts`):
- `eligibleDishes(dishes, profile, foods, { pantry?, allCuisines? })` → `EligibleDish[]`: every required role fillable from `allowedFoods` (pattern, allergens, exclusions, bans, pregnancy, freezer), not hidden, and in a picked cuisine (all for Anything or `allCuisines`). Swaps: the one keyed at or below the user's pattern applies; stricter patterns' swaps are fallbacks when the default roles can't be filled (an omnivore with an egg allergy gets the tofu scramble). Pantry items that don't fit the pattern take their alternative (fish sauce → soy sauce) or drop; allergen items drop.
- `matchDishes(planItems, dishes, ctx)` → `{ complete, sides }` over all cuisines. A role is filled by a food at ≥ `minGPerWeek`, default 2 × the role's real-world portion for that food per week (one dish = 2 servings, §5.3; `caps.minServingG` when the data has no portions; see "Portions" below). Display names follow the stand-in rule ("Lo mein-style noodles (with spaghetti)"). Order: picked cuisines first, fewest unowned pantry items, variety across cuisines, more optional roles, chip order. The report shows `MAX_DISHES_SHOWN` (6). Grams are not split between dishes; days are never assigned. It runs after the solve, so it also works for the fixed-set LP.
- `foodToDishes(foodId, dishes, ctx)`: eligible dishes using a food (food detail, Kitchen "use in").
- `pantryKit(profile, data)`: the deduplicated kit for the picked cuisines (Basics for Anything), with alternatives, allergen drops, label checks, owned flags and a one-time `cost` range (required, not owned) and `costWithOptional`.
- `pantrySodiumReserve(matchedDishes, pantry, profile, opts?)`: Σ dishes × 2 servings × uses per serving (default half a typical use: 1 Tbsp soy sauce per 2 servings) × mg per use, over required items of the saltiest 6 dishes, so it doesn't depend on order or ownership; **capped at 50% of the weekly limit** (`opts.sodiumMaxMgPerDay`, else a user override, else 2,300 mg). The optimizer reserves it in the sodium row (see Optimizer below). It also lists added-sugar items; grams are counted only where an item has `addedSugarGPerUse` (none yet: the research doc gives no figures).
- `cuisineStaples(cuisines, dishes, n)`: the foods the picked cuisines' dishes lean on most (a sole option in a slot scores 1, one of k scores 1/k, optional roles half), for the optimizer's adapted set (§5.8 step 1). Empty for Anything.

**UI built:** the Step 4 chip group (§2.1) and Settings → Your answers → "What you like to cook" (§2.3). There is **no strength setting**: the Adjust sheet's "Lean toward my dishes" control was removed in v0.8 (below). Code: `src/app/Cuisines.tsx`; chip labels and hints come from `dishes.v1.json`, so with no dish data the question is hidden.

**Screens:** the dish card and sheet, "Goes into", Kitchen "use in", the List's pantry kit and the Nutrients sodium line are in §2.4.

**Optimizer: familiar foods, never dishes [v0.8]** (`src/engine/cuisine.ts`, `optimize.ts`; tests in `cuisine.test.ts`). Kirby answers one question, "can I meet my nutrition targets within my budget?", with a grocery list that is a reasonable baseline the person then tweaks. It does not plan meals, so the solve never counts, completes or rewards dishes and never steers the basket toward making them. Cuisines only say which foods are familiar. **Anything (`cuisines: []`) adds nothing**: no columns, rows or stages, so those plans are byte-identical with or without dish data (tested), and `dishesHash` stays out of their cache key. With cuisines picked and `PlanRequest.dishes` given:
- **Model** (`cuisineModel`): `familiarFoods`, the foods in any role of the picked cuisines' eligible dishes (`eligibleDishes`: pattern with swaps, allergens, exclusions, not hidden; `kind: "dish"` only), and the pantry sodium reserve.
- **`familiar` stage:** −$0.25 a week on `y_f` per familiar food (`FAMILIAR_FOOD_WEIGHT`, the form-preference scale) for each of the picked cuisines' everyday dishes that uses it, up to 4 dishes (−$1; `SIGNATURE_DISHES_MAX`), so a cuisine's signature foods (Italian: pasta, canned tomatoes, garlic, onions) pull harder than a food one dish uses, in the same stage as the usual-food and usual-amount charges (§5.17), minimized with the week's cost and locked on those terms only (2% / $0.10 slack). A tiebreak toward foods the person knows, inside the cost band the earlier stages set. It sits after `forms` and `variation` and before `roundout` and `shuffle`.
- **Removed in v0.8:** the dish-completion binaries, the "dishes" stage rewards (Moderately $3, Strongly $6 per dish and at least 2 dishes), the completion dive and the lean setting. `Profile.cuisineLean` is still read from old saves but ignored, and is no longer in the plan-cache key. Reason: product direction (a grocery list, not a menu); also, with the food know-how rules the lean completed fewer dishes anyway (13 vs 19 over 4 profiles × 3 cuisines).
- **How much of each food** should follow the usual proportions of everyday meals; that is the next step (proposed, §12).
- **Fixed-set LP** (the quick matrix result) has no `y`, so no lean: the report's dish list comes from `matchDishes` after the solve either way.
- **Matrix (§5.8 step 1):** cuisine is not a matrix axis. `adaptSet` adds `cuisineStaples` of the picked cuisines (10 per cuisine, at most 24, hidden dishes left out, allowed foods only), like locked foods; the refine step's neighbourhood includes them and their substitutes, and falls back to the full list as before.
- **Pantry sodium reserve** (research §5.3): `pantrySodiumReserve` over the eligible dishes (every eligible dish of the picked cuisines, exactly the inputs the Nutrients sheet uses — `pantryReserveFor` — so the saltiest 6 at 2 servings each), against the profile's sodium max, capped at 50% of the limit. The sodium row becomes `Σ a_sodium·x_f − g ≤ max − reserve` with `0 ≤ g ≤ reserve`, so the limit itself stays hard. A `pantry_sodium` stage minimizes `g` right after the nutrition stages (before cost when the ranking allows): the reservation never costs a nutrient target and never makes a plan infeasible. It is estimated before the solve from eligible dishes, not the plan's matched dishes, so the quick and refined results agree; that makes it conservative. `Blueprint.totals.pantrySodiumMgPerDay` and `Blueprint.pantrySodium = { mgPerDay, mgPerWeek, estimatedMgPerWeek, capped, dishIds }` for the Nutrients tab ("≈ X mg/day from your pantry kit (estimated)"); coverage rows still count food only.

**Not built yet:** household scaling of the reserve, and added-sugar grams for pantry items.

#### Portions: real-world amounts **[v0.7.1]**
Real-world dishes size and round out the basket so its amounts look like food people buy and cook. **Boundary (§1.2): this is not meal planning.** Kirby never allocates a food to dishes, never shows "this dish uses X of your kale", never shows servings per dish, and never assigns days or meals. Everything shown describes the food.

**Data** (`data/portions.yaml` + snapshots → `npm run data` → `dishes.v1.json`; `scripts/lib/portions.ts`, tests in `scripts/portions.test.ts`). Every food in every dish role (default and swap roles) gets `portionG[foodId]`: grams per serving **as purchased on the Kirby food's own nutrient basis** (raw meat and fish, dry grains and legumes, drained canned foods, raw vegetables), and `portionRef[foodId]`, an id in `DishesFile.portions.refs` (`{ source, label, provenance }`). `portions.foods` gives each food its own reference serving, the fallback for foods no dish names. Source priority, per figure:
1. **`fndds`** — USDA FNDDS 2021–2023 (FoodData Central Survey CSV, 2024-10-31 release; filtered snapshot `data/raw/fdc-fndds/2021-2023`, written by `scripts/fndds-snapshot.ts`, zip checksum in its `source.json`). The dish's own recipe: ingredient share of input weight (nested recipes expanded to leaves) × the dish's serving weight, converted to the food's basis with `ingredientReady` factors (cooked meat → raw 85/114, cooked rice ÷ 3.11, cooked pasta ÷ 2.55, cooked legumes ÷ 2.57 …). Serving weight follows the RACC for mixed dishes: the FNDDS 1-cup weight when cup-measurable, else 140 g (+55 g with a sauce topping), or a stated count ("2 croquettes"). Provenance `usda.fdc.fndds`, status `derived`, locator = food code and serving.
2. **`racc`** — FDA 21 CFR 101.12 Table 2 and USDA FSIS 9 CFR 317.312 / 381.412 (eCFR snapshot `data/raw/fda-racc/2026-12`). Provenance `fda.racc` or `usda.fsis.racc`, status `verified`. Flavor roles (aromatics, sofrito, sauce base) and topping roles use the garnish/flavor and topping references.
3. **`estimate`** — a curated figure with a one-line rationale. Provenance `kirby.portion-estimate`, status `estimate`.

Coverage of required (role, food) figures: **198 FNDDS (28%), 465 RACC (66%), 43 estimate (6%)**; 93 of 338 required roles and 37 dishes use an FNDDS recipe. An FNDDS figure below the group's plausible floor (a cup of minestrone holds 5 g of dry pasta) is not a serving of that food: the role falls back to the reference figure and the build lists it. **The build fails** on a food in a role with no figure, unknown food, dish or ref ids, an FNDDS code or portion missing from the snapshot, an FNDDS dish none of whose roles matched, and any figure outside the group's plausible range (`PLAUSIBLE_G`: protein 15–260 g, dairy 4–300, legume 8–260, grain 10–170, vegetable 2–300, fruit 8–300, nut-seed 3–60, fat-oil 1–30, other 0.2–10). Downloads are untrusted data: the snapshot is CSV/XML parsed as data only.

**Engine** (`src/engine/portions.ts`, pure; tests in `portions.test.ts`):
- `portionFor(foodId, { profile, foods, data })` / `portionTable(...)` → `{ g, source, from, ref?, refLabel? }`: the **upper median** of the food's role figures over eligible dishes (the picked cuisines' dishes when any use the food; every cuisine for Anything), with up to 3 dish names closest to that median; else the food's own reference serving; else `caps.minServingG` (`estimate`).
- **Matcher realism:** a role is filled at ≥ 2 × that role's portion a week (`roleMinGPerWeek`; replaces `minServingG × 2`). The optimizer never counts dishes (v0.8), so this only decides which dish ideas the Week card names.
- **Whole-portion shaping** (`optimize.ts`, stage `portions`): the **last** lexicographic stage, after `preferences` (locked with a $0.02 tolerance when shaping follows). With the include binaries `y` fixed (no food added or dropped, so the matrix and food set are unchanged), each basket food with portion `P_f` gets an integer `k_f` (servings a week, within ±2 of the current amount) and `d_f ≥ |7·x_f − P_f·k_f|`; the stage minimizes Σ `d_f / P_f`. Every earlier stage's lock row still holds (nutrition targets, the §5.2 cost band and budget, trip and shelf caps, locks, forms, dishes), plus a cost-neutral row: the week's spend may rise by at most **$0.25** (`SHAPING_COST_SLACK`). Only in the default mode of a full or neighbourhood solve, with dish data carrying portions; skipped for the fixed-set LP and other modes.
- **Who gets it:** everyone (`PORTION_SHAPING = "all"`). Rule from the owner: apply to Anything only if every test profile keeps every target and the median weekly cost changes by under $1. Measured with `scripts/portion-eval.ts` (8 profiles, app pipeline, work-limited): 0 targets lost, median +$0.05 a week (max +$0.52, eaten share; spend is capped at +$0.25), mean distance from a whole number of servings 0.21–0.30 → 0.06–0.23, share of foods within 0.1 of a whole serving 18–41% → 29–84%. Interactive (6 s limit) refine times were unchanged (4.0–6.6 s → 4.1–6.2 s; the stage takes 0.3–0.7 s from the shared limit).
- **Light completion term for Anything:** measured on main before the merge and off there (+$0.20 median, 0.5–1.3 s slower); removed with the rest of dish completion in v0.8.
- **Plan items** gain `portionG` (rounded for display: whole grams under 20 g, 5 g steps under 200 g, 10 g above), `portionsPerWeek` (nearest half, at least ½), `portionSource`, `portionFrom` (≤ 3 dish names) and `portionRef` (the reference label).

**UI** (`src/app/Portion.tsx`, `portionLine` / `portionSourceText` in `format.ts`): Food detail (under the amount) and each Kitchen eat-first row show one line, **"About 4 servings this week · a serving is about 70 g, as used in stir-fry and saag"** ("a week" for 2- and 4-week plans). It is a `<details>`: tapping shows where the serving size comes from (the FNDDS recipe, the RACC category, or "Kirby estimate" with its rationale) and that it's a typical amount for one person, weighed as bought. The wording never names a day, a meal, or an amount per dish. 44 px tap target, wraps at 360 px (E2E: `e2e/dishes.spec.ts`, axe clean).


### 5.15 Food know-how: what Kirby takes care of [v0.8: steps 1–3 built, 4 proposed]
Most people shop without thinking about how much calcium spinach really gives, arsenic in rice, or whether a vegan week has enough lysine. Tradition and cooking habit cover some of this, and research covers the rest. **Kirby takes the opinionated position:** it accounts for these considerations while building the list within the budget, so the user doesn't need to know them in advance. It explains them only when that helps.

Source: `reports/Conventional food wisdom catalogue.md`, which covers the evidence, grades and the measured cost of each rule. It builds on `reports/Food pairings and preparation tips.md` (`data/food-pairings.json`).

**Four kinds of rule:**

| Kind | What it does | Cheapest week | Balanced basket |
|---|---|---|---|
| **1. Target correctness** | Changes whether a target is really met (absorption, amino acids, the form a nutrient must come in) | Applies | Applies |
| **2. Risk limit** | Caps or rotates foods that carry a contaminant or a known risk | Applies | Applies |
| **3. Round-out** | Buys helper foods with the headroom Balanced is allowed to spend (§5.2) | Listed as left out, with its cost | Applies |
| **4. Explain only** | Preparation and cooking know-how; no cost | On tap | On tap |

Kinds 1 and 2 are correctness, not extras. A cheapest week that counts spinach calcium at face value claims a target it doesn't meet. "Cheapest" must never mean quietly worse.

**Evidence bar:**
- **To change what the optimizer buys** (kinds 1–3), a rule needs grade A or B, on the catalogue's A/B/C scale (the same scale as `data/food-pairings.json`).
- **Grade C** items are explain-only.
- **Contested or myth items** are never adopted; the catalogue lists them.

**Measured cost.** The rules were priced on six profiles in Cheapest week mode with `scripts/experiments/wisdom-costs.ts` (catalogue, "What the rules cost").
- **Kinds 1 and 2 together:** +$0.36 to +$1.65 a week outside pregnancy, with all targets still met.
- **Pregnancy (pescatarian, 2nd trimester):** all rules together added +$8.55 a week, against at most +$2.03 for any one rule. This must be re-measured before it ships (see Open questions).

#### Kind 1: target correctness

| Rule | Who | How it's modeled | Default |
|---|---|---|---|
| **Absorbable calcium** | Everyone | Per-food factor relative to milk, applied to the calcium coefficient in the LP and in coverage. Coverage shows absorbable calcium. | Spinach 0.18; beans, lentils, split peas and edamame 0.75; fortified soy milk 0.8 (the label doesn't say which calcium salt); almonds and tahini 0.7 (unverified); dairy, calcium-set tofu, kale, collards, broccoli and cabbage 1.0 |
| **Iron by meat, fish and poultry** | Omnivore and pescatarian; **not** pregnant or breastfeeding | The iron minimum ramps from 1.8× the RDA (no meat, fish or poultry) to 1.0× at 50 g cooked per day. Fish counts. Linear: helper `m ≤ 50`, `m ≤ Σ cookedYield_f · x_f` over meat, poultry and fish; row `Σ iron_f · x_f + 0.8 · RDA · m / 50 ≥ 1.8 · RDA`. The target never goes above the UL. | Ramp as described. Eggs and whey don't count. |
| **Zinc for phytate** | Vegetarian and vegan | Zinc minimum × 1.5 (NASEM: "up to 50%" more), kept under the UL. A phytate model (EFSA 2014 requirements by phytate intake) can replace it later. | × 1.5 |
| **B12 from fortified sources** | Age 51+ | Fortified foods (`tags.fortified` includes `vit_b12_ug`) plus any B12 supplement dose must supply ≥ 50% of the B12 RDA (NASEM: "mainly" from fortified foods or supplements). | 50% |
| **Folic acid** | Could become pregnant, or pregnant | `folic_acid_ug` minimum of 400 µg (CDC). A prenatal or multivitamin dose (§5.13) counts toward it. | 400 µg |
| **Lysine and sulfur amino acids** *(phase 2)* | Vegetarian and vegan | Weekly floors on digestible lysine and methionine + cysteine. Digestible amount = FDC amino acid amount × a digestibility factor by food class (FAO 2013 reference pattern). Needs: FDC nutrients 501–512 in ingest (83 of 95 foods have them), and checks on fortified soy milk, cheddar and ground beef, whose SR values look wrong. | Phase 2 |
| **ALA** *(phase 2)* | Everyone | Adequate Intake 1.1 g (women) / 1.6 g (men). Needs ALA in ingest. | Phase 2 |

The 1.8× iron factor for vegetarians and vegans (§5.1) already allows for poorer plant-iron absorption. **No rule may also discount bean or grain iron food by food**, which would count the same penalty twice. Oxalate is not modeled for iron: it doesn't measurably reduce iron absorption.

#### Kind 2: risk limits

| Rule | How | Default |
|---|---|---|
| **Rice arsenic** | One shared row: Σ inorganic arsenic per gram × grams of rice ≤ the weekly budget. FDA means: white 0.102 µg/g dry, brown 0.156. | 14 µg/week, which allows about 135 g dry white rice or 90 g brown. Pregnancy is the same. |
| **Cadmium** | Per-food weekly caps (`caps.maxGPerWeek`). A weekly cadmium total from FDA Total Diet Study means can replace them later. | Sunflower seeds 150 g/week; fresh spinach 350 g/week |
| **Canned light tuna** | Per-food weekly cap for every adult; the life-stage seafood cap (§5.2) still applies | 340 g/week |
| **Red and processed meat** | Existing row (§5.2, `optimize.ts`): 350 g/week, stricter than WCRF's 350–500 g cooked | Unchanged |
| **Deli ham** | Not offered unless the user likes or locks it; then the red meat row still applies | Off by default |
| **Dried spices** *(pantry kit items, §5.14 and §5.16)* | No nutrient credit (so the optimizer never picks a spice for its iron or manganese); 2–3 g/day each; cinnamon ≤ ½ tsp/day when eaten daily (cassia coumarin, EFSA TDI) | As stated |

Limits on food amounts are **enforced** caps: an alert about one is info, never a warning (§6.1).

#### Kind 3: round-outs (Balanced headroom) **[built, step 3]**
Balanced may spend up to 25% above the cheapest week (§5.2). A **`roundout` stage** spends what is left of that headroom after the `familiar` stage (§5.14), before `shuffle`, `template` and `preferences`. It runs only for an ordinary Balanced plan: not Cheapest week, trade-off modes or matrix builds (any explicit `budgetTolerance`), so the matrix is unchanged.

Each round-out is a shortfall column, valued in dollars a week per daily unit short (`ROUND_OUTS` in `src/engine/knowhow.ts`), the same currency as the dish rewards. The stage minimizes week cost plus those values and locks only the shortfalls:

| Round-out | Goal (per day) | $/week per unit short |
|---|---|---|
| Whole grains | ≥ 50% of grain oz-eq, rice excluded (arsenic budget) | 1.50 per oz-eq |
| Vegetables | the template's vegetable total | 3.50 per cup-eq |
| Fruit | the template's fruit amount | 3.50 per cup-eq |
| Nuts | the template's nuts and seeds, sunflower seeds excluded (cadmium) | 3.00 per oz-eq |

- **Unsalted forms:** not modeled; the food set has no salted/unsalted pairs yet. The pantry sodium reserve (§5.14) covers seasoning salt.
- **Seasonings:** not a round-out. The pantry kit (§5.14) is the seasoning layer: chosen by cuisine, one-time, outside the weekly budget (see §5.16).
- **Order vs cuisines.** Round-outs follow the small `familiar` tiebreak (§5.14). (A shared stage with the v0.7 dish rewards was measured and completed fewer dishes; the dish rewards were later removed.) The lock keeps 2% or $0.25 a week of slack: an exact lock left the preferences stage no room, and two identical time-limited solves then shared only 35% of their foods (`adversarial.test.ts`).
- **Measured** (`plan` via the app's firstResult + refine, work-limited), Balanced before → after, every target still met:

  | Profile | Cost | Vegetables (cup-eq/day) | Fruit |
  |---|---|---|---|
  | Omnivore man 30 | $40.99 → $43.38 | 1.3 → 2.0 of 2.3 | 1.0 → 2.2 of 1.9 |
  | Woman 30, could become pregnant | $33.77 → $35.81 | 1.2 → 2.1 of 2.3 | 0.8 → 1.6 of 1.6 |
  | Vegetarian man 40 | $34.01 → $34.01 | 1.3 → 2.3 of 2.3 | 1.0 → 1.8 of 1.9 |
  | Vegan woman 26 | $35.99 → $36.49 | 2.5 → 2.2 of 2.3 | 0.8 → 1.1 of 1.5 |
  | Woman 68 | $36.22 → $33.20 | 2.0 → 1.8 of 1.8 | 1.1 → 1.4 of 1.5 |
  | Vegetarian man, Mexican picked | $33.66 → $34.42 | 2.0 → 2.3 of 2.3 | 1.0 → 1.9 of 1.9 |

  Whole grains stay short for the woman who could become pregnant: enriched refined grain is where her folic acid comes from (kind 1 outranks kind 3).

**What the cheapest week leaves out** (Cheapest week only, collapsed on the Week dashboard): each round-out gap of at least 10% of its goal, with an estimated weekly cost from the cheapest allowed food that closes it (whole grains: the extra over refined), and a "Switch to Balanced" button. Estimates, not a solve. `Blueprint.roundOut` carries the gaps for every plan; "About your list" says which round-outs a Balanced week reached.

#### Disclosure: silent, on tap, shown
Most of this stays out of sight: Kirby applies it while building the list. Every rule has a **default disclosure level** and the **conditions that raise it**.

| Level | Where | Default for |
|---|---|---|
| **Silent** | Applied, never mentioned | Absorbable calcium, the iron ramp, zinc × 1.5, the rice and cadmium caps, deli ham off |
| **On tap** | A food's "Why it's here" panel (`FoodDetail.tsx`), as one line next to its nutrient shares, or the optional **"About your list"** section on the report | Round-out reasons ("Kale: calcium your body absorbs well"), preparation tips (rinse rice and cook it in extra water; crush garlic and let it stand), what a swap avoided ("Pasta instead of more rice: keeps arsenic low") |
| **Shown** | On the report, as an alert (§6) | Only when it changes what this person should do or is a real risk for them |

**Raised to shown when:**
- **B12 at 51+:** the basket can't meet the fortified share within budget (`b12.fortified_51`).
- **Folic acid:** the basket can't meet 400 µg within budget and no prenatal or multivitamin is selected (`folic.before_pregnancy`).
- **Rice above the cap:** a locked rice staple goes over the arsenic budget (`rice.arsenic.locked`); the lock wins, and the alert says by how much.
- **Daily cinnamon:** in a household with a child (`spice.cinnamon.child`).
- **Cheapest week:** the "What the cheapest week leaves out" line appears only in that mode.

**Each fact appears once** (§2.2). When a rule is raised to an alert, its on-tap line is removed. Personal rules use the catalogue's `applies_to` and `can_ignore` populations, as `data/food-pairings.json` does: vitamin C with plant iron is on tap for a vegan and silent for an omnivore man.

**Wording** follows §6.1 and §7.5. Say what Kirby did and why, in terms of nutrients and foods ("kept rice to 3 servings a week to limit arsenic"), never as an outcome claim. No disease words.

#### Data and code
- **Food data:** `data/foods.curated.yaml` gains:
  - `absorb: { calcium_mg: 0.18 }` (per-nutrient factors, default 1);
  - `iAsUgPerG` for rice;
  - `cookedYield` for meat, poultry and fish (from existing `eqNote` values).
  
  Weekly caps use the existing `caps.maxGPerWeek`.
- **Rules:** `data/know-how.json` holds the catalogue in the shape of `data/food-pairings.json`: `id`, `kind`, `grade`, `rule`, `disclosure { default, raiseWhen }`, `applies_to`, `can_ignore`, `foods`, `source_ids`. Tips already in `food-pairings.json` are referenced by ID, not copied.
- **Engine:**
  - Kind-1 rows are built in `buildModel` with the nutrient minimums.
  - Kind-2 rows are built with the existing red meat and seafood rows.
  - The round-out stage goes in `stagesFor` after cost and before "Change it up" (§5.11).
  - `whyIncluded` (`explain.ts`) returns typed reasons, not only nutrient shares.
- **Matrix:** kinds 1 and 2 change which foods are optimal, so `npm run matrix` must be rebuilt, and the build gate re-checks `driMet` and HEI.

#### Rollout
1. **Built.** Kind 1 (absorbable calcium, iron ramp, zinc, B12 at 51+, folic acid) and kind 2 (rice, cadmium, tuna, deli ham), silent, plus the rebuilt matrix.
   - **Code:** `src/engine/knowhow.ts` holds the constants. Rules are applied in `targets.ts` and `optimize.ts` (the rows, `coverageFor`). Tests are in `knowhow.test.ts`.
   - **Coverage:** a coverage row's `amount` is the absorbed amount, and `totalAmount` keeps the full amount for upper limits. The iron row carries the basket's effective minimum (rule `iron.meat_fish_ramp`).
   - **Deli ham:** has its own reasons in "Why not?" and the food library, and "Include it" likes it.
   - **Matrix:** median lean variant +$1.05–1.10 a week. Full variants missing a target: 19, unchanged. Brown rice left every basket (the arsenic budget), with oats, whole-wheat pasta and quinoa taking its place. Sunflower seeds dropped from 643 to 441 variants.
   - **Cheapest week by profile:**

     | Profile | Before | After |
     |---|---|---|
     | Omnivore woman, could become pregnant | $28.29 | $30.50 |
     | Vegan woman | $28.33 | $28.94 |
     | Vegetarian man | $31.66 | $32.53 |
     | Pregnant pescatarian | $34.86 | $37.16 |

     All targets are met. The lifter and retiree profiles came out cheaper ($41.30 → $37.05 and $30.18 → $29.64) because the rebuilt matrix seeds a better plan, not because of the rules.
   - **Households:** the iron ramp is off (per-person meat shares aren't modeled), and members' fortified-B12 amounts are summed.
2. **On-tap reasons and alerts. Built** (`knowHowNotes`, `aboutYourList` in `src/engine/knowhow.ts`; alerts in `src/rules/alerts.ts`):
   - **On tap, per food** (FoodDetail, collapsed notes under "Why it's here"): only rules that touched that food for this person. These cover calcium counted as absorbed, meat or fish helping iron, fortified B12 at 51+, folic acid (only for someone who could become pregnant), the rice allowance, and the cadmium caps.
   - **On tap, per list** ("About your list", collapsed at the foot of the Nutrients tab): one line per rule that applied this week. The iron line names the minimum used and the usual one.
   - **Nutrients tab:** calcium rows say "Counts what you absorb (N mg in the food)". A raised iron minimum says why.
   - **Shown (alerts)**, only when the basket can't follow a rule:
     - `b12.fortified_51`: fortified B12 plus supplement is under half the target. Its "I take B12" action adds the supplement.
     - `folic.before_pregnancy`: replaces the generic folic acid shortfall, so the fact appears once. Its "I take a prenatal" action appears unless a prenatal or multivitamin is already listed.
     - `rice.arsenic.locked`: only when a locked rice takes the week over 14 µg.
   - **Citations** (verified): `nasem-appj-b12-older`, `nasem-appj-folic-acid`, `fda-arsenic-food`.
   - **Deferred:** `spice.cinnamon.child` waits for step 4, on the pantry kit's cinnamon (§5.16).
3. **Round-out stage and "What the cheapest week leaves out". Built** (kind 3 above). Per-food round-out reasons are not shown: a food often serves several goals at once, so the reason is given once, for the list.
4. **Phase 2:** amino acids and ALA (ingest), then the pantry-kit additions in §5.16 (why seasoning is there, cinnamon for children, ¼-plant spices).

### 5.16 Herbs, spices and aromatics [v0.8, proposed]
**Why they're added.** Spices and herbs earn their place in a basket because they make low-salt, vegetable- and legume-heavy food taste good. Grades:
- **B:** they raise liking and choice of vegetables.
- **B, one small coached trial:** the SPICE program cut sodium by about 950 mg/day.
- **A:** AHA and NIDDK advise using herbs and spices instead of salt.

The reason is **not** a health effect of the spice itself:
- polyphenol and anti-inflammatory claims at culinary doses are grade C or unverified;
- most culinary-dose trials are McCormick-funded;
- the best of those trials was null on its primary outcome.

The food set has no dried herbs or spices; the pantry kit (§5.14) holds them. Garlic and onions are foods, in only 3 of 835 precomputed baskets because at culinary doses they add almost nothing to tracked nutrients; dishes now give them a reason to be bought.

**Design (revised for v0.7's pantry kit, §5.14):** the pantry kit already is the seasoning layer: seasonings and sauces chosen by the picked cuisines (Basics for Anything), one-time, outside the weekly cost and budget, with ownership tracked and their sodium reserved inside the sodium limit. The earlier proposal (a `seasoning` food group priced as a weekly round-out, matched to foods by a `pairsWith` list) is **dropped**: it would price the same jars twice and pick them without the cuisine the person chose. Know-how adds only what the kit doesn't do:
- **Why it's there** (on tap, the kit's rows): "Seasoning lets you use less salt" for herbs, spices, vinegar and citrus (grade A advice). No health claim for the spice itself.
- **Cinnamon and children** (step 4, kind 2): when the kit includes cinnamon and the household has a child, an info alert (`spice.cinnamon.child`): cassia coumarin, EFSA TDI; at most ½ tsp a day when eaten daily.
- **Plant variety** (opt-in, §5.1): each distinct herb or spice in the kit the person owns or buys counts ¼ plant, at most 2 plants a week, and the app says this is Kirby's counting rule. The American Gut question behind "30 plants" didn't mention herbs or spices. The ¼-point rule is a UK convention with no published validation.
- **Garlic, onions and fresh herbs** stay vegetables (foods), where dishes already use them as aromatics.
- **No nutrient credit**, ever: the kit is never optimized for nutrients (§5.14).

### 5.17 Usual foods and amounts [v0.8]
**Why.** Kirby answers "can I meet my nutritional requirements within my budget?" with a grocery list. That list is a baseline the person tweaks, so it should look like groceries they already buy, in amounts they'd recognize; otherwise they replace half of it. Before this, the cheapest way to fill plant variety and micronutrients often pulled in foods few people eat (sardines, split peas, flaxseed, soy milk for an omnivore) and a lot of one food (2× the usual oil).

**Data** (`scripts/usual/nhanes.py` → `data/canonical/usual.json` → `Food.usual`):
- NHANES 2017–2018 dietary recalls (What We Eat in America, individual foods, days 1 and 2, adults 19+, survey weights) broken into ingredients with the FNDDS 2017–2018 recipes, recursively. A chicken burrito counts toward chicken, beans, tortillas, cheese.
- `data/survey-map.yaml` groups survey ingredient codes into each Kirby food's family, with a factor from the eaten form to Kirby's edible form (cooked rice → dry ×0.36, cooked meat → raw ×1.33, cooked dry beans → dry ×0.4). Processed products that are another grocery item (candy, fries, almond milk) are left out.
- Per food: **reach** (share of adults eating at least a quarter of a minimum serving on at least one of two days), **g50 / g90** (median and 90th percentile edible grams a day per 2,000 kcal among day-1 eaters), and **meals** (share eaten at breakfast, lunch, dinner, snacks).
- **Fallback to traditional dishes:** with fewer than 30 survey eaters, amounts are one and two minimum servings (the dish layer's serving), and a food the survey barely sees (reach < 0.5%) counts as uncommon rather than rare when at least 2 everyday dishes in `data/dishes.yaml` use it.

| Tier | Reach | Examples |
|---|---|---|
| everyday | ≥ 10% | eggs, milk, bread, chicken, rice, onions, bananas, cold cereal |
| common | 3–10% | oats, yogurt, canned tuna, black beans, brown rice, cabbage |
| uncommon | 0.5–3% (or dish-vouched) | lentils, soy milk, tofu, kale, sardines, split peas |
| rare | < 0.5% | chia seeds, edamame (no dish vouches) |

**By eating pattern.** For vegetarian, vegan and pescatarian people, uncommon foods in the legume and protein groups (tofu, tempeh, lentils, split peas, soy milk, tilapia, sardines) count as common: they are those people's everyday protein, even though few US adults overall eat them (`STAND_IN_GROUPS`). Rare ones stay rare.

**Optimizer** (`src/engine/usual.ts`, `plan` in `src/engine/optimize.ts`):
- **Which foods: a curated pool, widened only when needed.** The familiar pool is everyday and common foods, plus foods the picked cuisines' everyday dishes use (§5.14) and liked foods. If its minimum cost (the LP relaxation solved through the `cost` stage, so nutrition and plant variety count; `PlanRequest.relax`) is more than **15% above** the uncommon pool's (**5%** in Cheapest week), or it can't meet every target within the budget, the solve widens to uncommon foods. Rare foods come in only when no curated pool can meet every target within the budget: cost alone never brings them in, so even the cheapest week stays culinarily sensible. The blueprint records which pool it used (`Blueprint.pool`). This is the soft part: nothing is ever excluded when a target or the budget needs it.
- **How much: a charge above the usual amount.** In the `familiar` stage, each food's amount above its g90 (scaled to the basket's energy) costs **$4 a week per g90 over**, and each food used costs **$0, $0.50, $1.50 or $3 a week** by tier (free for foods the picked cuisines use, which keep the −$0.25 bonus). The stage trades these against the week's cost inside the cost band and locks with 2% / $0.10 of slack.
- A weight-only version was tried first and did nearly nothing: the `familiar` stage runs after cost with little time, and cheap rare plants made plant variety cheapest. An LP-only cost check was also wrong for the same reason (no minimum servings or variety).

**Measured** (v0.9, full solves at the 6 s interactive limit; relaxed minimum cost per day of the familiar and uncommon pools, then the plan's weekly cost and pool):

| Profile | Familiar | Uncommon | Balanced | Cheapest |
|---|---|---|---|---|
| Man 30 | $3.72 | $3.62 (+2.8%) | $25.45 familiar | $24.26 familiar |
| Woman 30 | $3.76 | $3.63 (+3.6%) | $25.02 familiar | $23.80 familiar |
| Vegetarian man 40 | $3.94 | $3.94 (0%) | $25.97 familiar | $24.39 familiar |
| Vegan woman 26 | $3.86 | $3.86 (0%) | $31.01 familiar | $31.49 familiar |
| Woman 68 | $3.64 | $3.32 (+9.6%) | $28.50 familiar | $22.11 uncommon |
| Man 30, Italian | $3.66 | $3.62 (+1.1%) | $25.84 familiar | $24.26 familiar |

Every target is met in every case. Tofu and lentils count as familiar for vegetarian and vegan people (stand-ins, above), so their familiar pool costs the same as the uncommon one. Woman 68's familiar week costs about 10% more: within the Balanced tolerance, beyond the Cheapest one, where the uncommon pool saves about $6 a week.

**Why the relaxation.** The probes used to be time-limited MIP solves (half the solve's time limit). Those minima depended on how far the search got: re-measured, the every-food pool came out dearer than the familiar pool in 4 of 6 profiles, which a true minimum can't do (it's a superset), so the choice leaned familiar partly by luck. The relaxation is solved to optimality, so a wider pool is never dearer (checked in all 12 cases above), it takes about 0.1 s per pool, and it treats both pools alike. It drops minimum servings and package sizes, so it understates the absolute cost (about $26 a week against plans of $24–31), not the comparison.

Earlier (v0.8 matrix): in the familiar pool, man 30's Balanced week is eggs, milk, cold cereal, bread, bananas, orange juice, chicken thighs, tuna, peanut butter, cheddar, pasta, black beans, chickpeas, broccoli, corn, peppers, cabbage and mushrooms. The uncommon pool keeps a few of the cheap foods (sardines, split peas) where they save more than 5–15%.

**Preview** (Step 4 and Settings → What you like to cook): "Your list starts from foods like these", the familiar pool grouped by breakfast, lunch and dinner, and snacks (by the survey's meal shares), the picked cuisines' foods first; seasonings and fats are left out. It updates as cuisines, pattern and allergies change. It previews the pool, not the plan.

**Trade-off options** ("Use more of your budget", "Balance the gaps", §5.6) solve in the pool the current plan used (`PlanRequest.pool`), one solve each: they go over budget by design, so they would otherwise widen through every pool.

**Cost.** Up to three solves per plan (cost-only probes of the familiar and uncommon pools at half the time limit, then the real solve), more only when a pool fails. The matrix (§5.8) is built with the same pools, so the quick result already starts familiar.

**Open:** the tier cut-offs (10%, 3%, 0.5%) and tolerances (15%, 5%) are Kirby's choices, not from a source, kept for now and to be tuned if lists look wrong; reach is for all US adults (the stand-in rule covers eating patterns); the 2017–2018 cycle is the last full pre-pandemic one.

### 5.18 Every day, not just on average [v0.8]
**Why.** The nutrient targets are daily averages over time, which is how the DRIs are defined (usual intake), so how a person spreads the list over the week barely matters for vitamins and minerals: the body keeps stores of them. Protein is different. The body keeps no protein store, and training outcomes follow a consistent daily intake, so someone aiming for 200 g a day needs every day to get there. And the cheapest way to meet a target can be a lot of one kind of food (about 5 cups of cooked beans a day for a 200 g week on a budget), which Kirby should neither hide nor silently prevent. Kirby still never assigns foods to days or meals (§1.2): these keep the list a weekly grocery list.

**Daily protein (every plan).** A protein-dense food (≥ 5 g per 100 g, `DAILY_PROTEIN_DENSE`) counts toward the protein target only when it is eaten at least one serving a day (`daily_f` binary, x_f ≥ minServingG · scale · daily_f; counted protein q_f ≤ protein · x_f and ≤ protein · max · daily_f). Foods eaten a few times a week (fish twice a week) are extra on those days. Eating each daily food's daily amount then reaches the target on every day. It is its own `daily` stage, after every nutrition stage (protein, micronutrients, diversity, pantry sodium) and before cost: it never costs another target, so on a budget too tight for both, the weekly protein and micronutrients come first. Measured (full solves): a 200 g protein week costs $58.81 instead of $55.30, with 195 g instead of 185 g from daily foods; ordinary weeks are unchanged. The fixed-set LP (the matrix's quick result) doesn't apply it; the refined plan does.

**"Do you eat the same things every day, or like variety?"** (Step 4 and Settings → What you like to cook; `Profile.eatingRhythm`, absent = variety). "Same things most days": calories also come from daily foods, at most `SAME_DAY_EXTRAS` (3) other foods (seasonings and fats aside), both in the `daily` stage, and no minimum number of different foods; the 30-plants goal stays opt-in. "I like variety": today's lists.

**Each day** (Week tab card and sheet, `src/app/daily.ts`): the week as one day. Daily foods with their daily amount in kitchen units (pieces, cups from the USDA cup-equivalents with "cooked" for dry beans and grains, cooked ounces for meat and fish, ounces of cheese, tablespoons of oil, else grams), protein and kcal; "Every day gets" protein, kcal, carbs and fat against the targets; foods eaten a few times a week listed apart with servings a week. A reference, not a menu: "Arrange it into meals however you like."

**Large amounts** (`src/engine/amounts.ts`). `scripts/usual/nhanes.py` also measures each USDA food-pattern group (beans, meat and poultry, nuts and seeds, dairy, grains, vegetable subgroups, fruit, oils) as a whole: the 90th percentile of the group's equivalents per 2,000 kcal among adults eating it that day (`reference.usualGroups`; beans 1.13 cup-eq, meat and poultry 6.7 oz-eq). Beans are judged as a group, not bean by bean: three kinds each at a usual amount are still a lot of beans. For vegetarian and vegan people, beans and soy stand in for meat, so their high adds the meat high (1 cup beans = 4 oz-eq). When a group reaches **2×** its high (`LARGE_GROUP_FACTOR`) for the basket's energy, a warning note says so: "About 5¼ cups of beans, lentils and peas a day. That's 3× what most people eat (1¾ cups cooked pinto beans, …). It's the cheapest way to meet your targets on your budget." Two choices: **Keep it** (`largeAmountsOk`, the note doesn't ask again) or **Use ordinary amounts** (`amountCaps`: the group capped at its high per 2,000 kcal, scaled at solve time, elastic so it never makes a plan infeasible); the re-solve shows the cost change with Undo. Measured: the 200 g week goes from $49.94 with 5¼ cups of beans a day to $66.34 with more chicken, eggs, cheese, bread and pasta, every target met.

**Open:** the 2× threshold and the 5 g/100 g protein-dense cut-off are Kirby's choices; the note doesn't show the cost of ordinary amounts before the tap (that needs a second solve).

### 5.19 Eat as you go [v0.9, first version built]
**Why.** Kirby is for intuitive eaters ("Kirby eats everything"): people who don't follow a meal plan and want to know they're still getting what they need. The weekly list (§5.1–5.18) makes the week possible; this makes it hold up when the person eats 2 cups of oats instead of 1, or skips the fruit today. The question stays the same, "can I meet my targets within my budget?", asked again as the week goes.

**Scope change.** This brings a narrow kind of food logging into v1 (§1.4 listed it as out): logging only from the person's own pantry, by food and amount, with no food database search, no photos and no barcode lookup of unknown foods. Kirby still never assigns foods to days or meals (§1.2): every meal starts from a food the person picked, and every suggestion is something they can take or leave.

**The pantry.** Done shopping (§2.4) turns the week's list into the pantry: each food with the amount bought (the list amount, adjustable per line if they bought more or less). The pantry lives with the trip state on the device only. Logging draws it down. Starting a new list starts a new pantry.

**Logging what you ate.** By food and amount, from the pantry: scroll the list, tap a food, set the amount in kitchen units, and save. The picker steps − "1¾ cups cooked" + in the food's natural unit, with its other units to switch to (`src/app/units.ts`): pieces from the item purchase unit (½ steps), cups from the USDA cup-equivalents (¼ steps; "cooked" for dry beans), cooked grains as cups cooked (1 oz-eq = ½ cup cooked), ready-to-eat cereal as cups (1 oz-eq = 1 cup), cooked ounces for meat and fish, ounces for cheese, nuts and tofu, tablespoons for oil and nut butters (1 oz-eq = 1 tbsp), and always grams. Pieces are edible weight (the item less its peel or shell: a medium banana is 118 g, not the 185 g bought) and are offered only when a serving is at least a quarter of one (no "bunch" of kale or "head" of garlic), in quarter steps when a serving is under half of one. USDA counts 2 cups of raw leafy greens or cottage cheese and ½ cup of dried fruit as a cup-equivalent; those are converted to kitchen cups. Garlic is in cloves (3 g), chia and ground flax in tablespoons (12 g, 7 g), raisins in tablespoons (9 g), Brazil nuts by the nut (5 g) and whey by the scoop (30 g). An amount above zero never reads as zero. It starts at the food's usual amount (its "Each day" amount, §5.18, over meals a day, or all of it for a whole-day log), snapped to the unit so what's shown is what's logged, with "Usual" to go back; grams, protein and calories show underneath. Every amount on these screens uses the same units. A log can be the whole day at once or one meal at a time. A day runs from midnight to midnight.

**Food from outside the list.** Not counted. After logging, Kirby can offer "Add it to your pantry?" With a full entry (name, amount, and the label's calories, protein, carbs, fat, fiber and sodium per serving), it counts from then on like any pantry food. Without one, Kirby counts nothing for it and says the day's numbers leave it out. Kirby never estimates an unknown food.

**Build a meal.** The person starts with one pantry food and an amount ("2 cups of oats"). Kirby completes it into a whole meal:
- **Size:** what's left of today's targets (protein, calories, carbs and fat ranges) split across the meals left today. Meals left = meals a day (a setting, default 3) minus meals logged today, at least 1. A late first meal is bigger; a light day leaves more for dinner.
- **Which foods:** dishes first. Dishes from the dish library (§5.14) that use the starting food and can be made from what's in the pantry, ordered as on the Dishes sheet. If none fits, a pairing by food group from the pantry: a protein food, a starch, a vegetable or fruit, and a fat where the meal needs one. Kirby suggests no food the pantry doesn't hold.
- **Pairing partners** are scored against the foods already picked: the pairing weight (`data/pairings.yaml` → `public/data/pairings.v1.json`, `src/app/pairings.ts`; research in `docs/research/pairings.md`) plus 0.25 per dish in the library that uses both, up to +1. The weights (−1..1, between 62 food categories covering every food) measure how much more or less often two foods are eaten in the same meal than chance, over 53,256 adult meals in NHANES/WWEIA 2015–2018 (normalized PMI, shrunk toward 0 where thin), with recipe co-occurrence from Ahn et al. 2011 averaged in for cooking fats and aromatics; 26 pairs are Kirby's judgment (whey powder, liver with onions). Breakfast and main-meal weights are used where measured: breakfast for the day's first meal before 11, or when most of the starting food's meals are breakfasts (oats 0.89, orange juice 0.72). A partner with any measured negative weight against a food already picked (−0.15 or lower, `PAIR_VETO`; the data leaves |weight| < 0.15 out as neutral) is ruled out: chicken + peanut butter −0.9, but also tuna + peanut butter and pasta + peanuts, which had filled meals as grab-bags. **A pair a library dish uses together is never a clash**, whatever the survey says: pasta with beans scores −0.5 at main meals in NHANES, but pasta e fagioli and minestrone are in the library (pinto beans stand in for borlotti there). **One food per role:** a partner is also ruled out when a food already picked fills the same role: the same category (pinto and black beans), two alternatives for one role (chicken or beef, bread or tortillas), or one of the `onePerMeal` groups in `data/pairings.yaml` (legumes: beans, chickpeas, lentils and split peas; fish: canned tuna, oily fish, white fish, shrimp). NHANES shows a few of these together in small numbers (canned tuna + oily fish, chickpeas + lentils); a suggestion from a pantry reads better with one. Then vegetables before fruit, then the most food left. Partners added to reach the meal's size must go with it (a positive score against the foods already picked): a lighter meal beats a grab-bag. Salt and seasonings are never partners. **A real portion or nothing:** every suggested food (in Build a meal and Round out today) is at least one serving (the food's `minServingG`: 2 oz of canned fish, an egg, ½ cup of carrots) and within its fair share; a food whose fair share is under a serving isn't suggested. Only the starting food can be less, since the person chose its amount. **And no more than a meal's worth:** a partner is at most a big day's amount of that food (`mealCap`: the NHANES 90th percentile among people who eat it, `usual.g90`, × energy/2,000 within 0.75–1.5), oil or butter at most 2 tbsp and nut butters 2 tbsp (F1: a meal had 6½ slices of bread, or 3½ tbsp of oil). **The meal's style rules partners in or out:** at breakfast, only foods with at least 15% of their meals at breakfast (eggs, dairy, fruit, bread, nut butter; not chicken, beans or carrots) and no cooking oil; at a main meal, and in Round out today, nothing almost only eaten at breakfast (oats, cereal: 80% or more) (F7, F13). **Milk** is a classic companion: it joins cereal or oats when the pairing weight is 0.5 or more (F8).
- **Dish options** keep every required food, and any optional food the dish's name promises (no "cabbage and peas sabzi" without peas); a dish is offered only when it makes a meal: two foods or more, a protein-rich food (10 g per 100 g), and at least half the meal's calories (no "egg drop soup" as one egg). Its name follows its stand-ins ("Sheet-pan chickpeas and vegetables"). When no dish fits, the pairing is offered (F5, F6, F14). The NPMI method citation (Bouma 2009) is not yet verified. When the fair-share caps leave the meal more than 15% short of its protein or calories, the next partner for what's furthest behind joins, up to 6 foods.
- **How much of each:** a small LP over the chosen foods. It reaches the meal's protein first, then its calories and the carb and fat ranges. Each food is capped at its fair share: 1.5 days' worth of what's left of it (what's left over the days left, times `FAIR_SHARE` 1.5), so one meal never uses up something the rest of the week needs, but at least one serving while that much is left: half a can of tomatoes goes into one dinner, not 26 g into each. Per day, not per meal: a meal uses a few of the week's foods, not a slice of every one (measured: a per-meal share left meals at 35 g of a 50 g protein share). The starting food's amount is kept as given.
- The person changes any amount, swaps a food, or removes one. "I ate this" logs it.

**Recalculate or trust the process.** After every log, one check: can the food left in the pantry still meet the targets for the rest of the week? This is the fixed-set LP from the matrix's quick result (§5.8), with the pantry's remaining amounts as upper bounds and the days left. It takes milliseconds.
1. **Trust the process.** The pantry still covers the rest of the week. Nothing to do and nothing shown beyond the logged numbers. Most swaps and bigger or smaller portions land here.
2. **Round out today.** The week is fine but today is short (protein below its target, or calories more than 10% below) and only the last meal is left. Kirby suggests up to 3 pantry foods for the gap, within their fair shares, chosen to go together: in the same MIP, each pair of chosen foods earns its pairing score (main-meal weight plus the dish-library bonus, as in Build a meal) at `PAIR_REWARD` 0.3 of the meal's miss per unit, so a perfect pair is worth about 3% of the protein gap and taste breaks ties without costing the targets; a pair with a measured negative weight (unless a library dish uses both), or two foods for one role (as in Build a meal: two kinds of beans, two fish), can't be chosen together. Salt and seasonings are never suggested. No recalculation.
3. **Recalculate the week.** The pantry can't cover the rest of the week. Kirby names the targets that fall short and offers the smallest top-up shop: whole packages of this week's own foods (already familiar, and together they met every target), at the person's prices, minimising the cost of reaching the week check's bar; "I bought these" adds them to the pantry. Beside it, the closest the pantry alone gets: daily amounts for the days left.

"Round it out" therefore depends on the pantry. If the pantry can still serve the targets, Kirby rounds out from it; if it can't, the round-out is the top-up shop.

**Not yet decided.**
- Households (§5.10): decided for now: Kirby is individual-only, households stay hidden (`FEATURES.household = false`), and eat-as-you-go is for one person. Whose day a log counts against in a shared pantry is for when households return.
- The 1.5× fair-share factor and the 10% calorie threshold for "today is short" are first guesses.
- Whether a top-up shop counts against this week's budget or is shown on its own.
- Micronutrients: they are weekly averages (§5.18), so they only enter the week check, never the daily round-out.
- The week check holds the protein average to 97% of its target, calories to 90% and counted micronutrients to 90%: averages over the days left, not the §5.18 every-day protein rule.

**Code:** `src/app/asyougo.ts` (the week check, build a meal, round out today and the top-up shop; pure apart from the solver, tested in `asyougo.test.ts`; in `src/app` so it isn't an input of the matrix build); `src/store/pantry.ts` (validation of the device-only `pantry` key) and the store actions `logFoods`, `removeLog`, `setStock`, `addCustomFood`, `noteOffList`, `setMealsPerDay`; `src/app/EatAsYouGo.tsx` (Kitchen → Today: protein and calorie meters, the week check's verdict, Log food, Build a meal, Round out today, What to do); `src/app/solver.ts` loads the solver on the main thread (these LPs take milliseconds). E2E: `e2e/asyougo.spec.ts`. Meals a day (2–5, default 3, kept from one pantry to the next) is set under Today; "What you bought" changes or removes any line of the pantry.

## 6. Alerts: built-in nutrition knowledge

Alerts are `Rule`s with `kind: "alert"`. They are evaluated after each solve against the profile and the blueprint. Each alert has a citation and, where possible, a one-tap action. Starter catalog for v1 (agents add more using the same format; every alert needs a verified citation):

| ID | Cat. | Trigger | Severity | Message (short) | Source |
|---|---|---|---|---|---|
| `infeasible.nutrient` | A | any nutrient short (or below the AI) | warning | "{n} is {pct}% short because of {cause}." or "{n} is below the Adequate Intake…" + compromise options | Engine (§5.6) |
| `ul.near` | B | nutrient > 90% of its UL | caution | "Close to the safe upper limit for {n}." | DRI UL tables |
| `ul.supplement` | B | user takes a supplement for a nutrient with a UL | info | "Your {supplement} counts toward the safe upper limit for {n}; check its label dose." | DRI UL tables |
| `fish.mercury.albacore` | B/C | albacore in plan, and pregnant, breastfeeding or could become pregnant | info (**enforced**) | "Albacore kept to 1 serving a week." | FDA/EPA Advice about Eating Fish |
| `fish.mercury.general` | B | high-mercury fish in plan, any adult | caution | "Rotate fish types; prefer lower-mercury choices." | FDA/EPA Advice about Eating Fish |
| `seafood.lifestage` | C | pescatarian or seafood-heavy plan + pregnant, nursing or could become pregnant | info (**enforced**) | "Seafood kept within FDA/EPA amounts for pregnancy." (verify the cap before encoding) | FDA/EPA Advice about Eating Fish |
| `liver.vitA` | B | liver in plan (not pregnant; excluded during pregnancy) | info (**enforced**) | "Liver kept to small portions; it's very high in preformed vitamin A." | NIH ODS Vitamin A; DRI UL |
| `brazilnut.selenium` | B | Brazil nuts in plan | info (**enforced**) | "Brazil nuts kept to 1–2 a day; that covers your selenium." | NIH ODS Selenium |
| `pregnancy.foodsafety` | C | pregnant | info | "Kirby leaves out foods to avoid in pregnancy. At home: choose pasteurized dairy, and cook fish, eggs and meat through." | FDA/CDC Listeria guidance |
| `pregnancy.folate` | C | pregnant (unless a prenatal is selected) | info | "Folate needs rise; a prenatal supplement is commonly recommended. Ask your clinician." | DRI; NIH ODS Folate |
| `pregnancy.vegan` | C | pregnant + vegan | warning | "Vegan eating in pregnancy needs a clinician's plan. Kirby's guidance covers non-pregnant adults." | Academy of Nutrition and Dietetics 2025 position (scope) |
| `vegan.b12` | D (`aggregate: pattern:vegan`) | vegan, B12 not met by fortified foods, no B12 supplement | warning | "No plant food reliably supplies B12. Use fortified foods or a supplement." | NIH ODS B12; Academy of Nutrition and Dietetics 2025 position |
| `vegan.epa_dha` | D (`aggregate`) | vegan/vegetarian, no fish oil/algae supplement | info | "Plant ALA converts poorly to EPA/DHA; algae oil is an option." | NIH ODS Omega-3 |
| `plant.iron` | D/E (`aggregate`) | vegetarian/vegan | info | "Iron target raised 1.8×. Pair beans and greens with vitamin C foods." | DRI Iron; NIH ODS Iron |
| `vegan.iodine` | D (`aggregate`) | vegan | info | "Few plant foods supply iodine; use iodized salt. Seaweed's iodine varies widely, so Kirby counts only foods with a measured value." | NIH ODS Iodine |
| `protein.complementary` | E (`aggregate`) | vegetarian/vegan | info | "Eat a mix of legumes, grains, nuts and seeds over the day; they don't need to be combined in the same meal." | Academy of Nutrition and Dietetics 2025 position |
| `iron.calcium.timing` | E | iron-rich and calcium-rich foods both prominent | info | "Calcium can reduce iron absorption; space them apart when you can." | NIH ODS Iron |
| `macro.outside_amdr` | B | carb or fat share outside the AMDR | info | "This split is outside the typical range (AMDR). Here's what that means." | National Academies AMDR |
| `allergen.crosscontact` | — | user has allergies | info | "Check labels for 'may contain' warnings. Kirby can't see cross-contact." | FDA food allergen labeling (FALCPA) |
| `perishable.period` | F* | period > food's shelfDays | info | "Buy {food} in week {k}, or use the frozen version." | Practical (no citation needed; marked `practical`) |
| `disclaimer.medical` | — | always (footer) | — | "Not medical advice. If you have a medical condition, take medication, or are pregnant, check with a clinician." | — |

\* `perishable.period` ships in v1 because the planning-period feature depends on it. The rest of category F (fiber ramp-up, sodium from canned foods, medication interactions such as grapefruit or vitamin K with warfarin) comes in v1.5.

### 6.1 Severity, aggregation and tone
- **An enforced cap is info, not a warning.** If the engine already applies a limit (`enforced: true`), the alert says what Kirby did ("kept to 1 serving a week"). It is never an orange warning about something the user can't get wrong.
- **One row per eating pattern.** Alerts that share an `aggregate` key collapse into one row ("3 things to know as a vegan"), which expands to the list. Stacked rows imply a diet is risky.
- **Warnings are for actions the user can take:** a real shortfall, a pregnancy scope limit, or a UL approached through a choice they made.
- **No evidence pips on method lines** ("how it works", goal programming). Pips appear only on graded claims.
- **The app has to be accurate, not just cautious.** If an alert repeats a common myth (for example, "complementary proteins must be eaten in the same meal"), that is a bug. Where official sources disagree, cite the most current US authority and say so.
- **Tone rule:** state limits as amounts ("keep to 1 serving a week"), never vague words like "in moderation". No scare words ("toxic", "spike") and no shaming scores. Alerts talk about nutrients and foods, never diagnoses. Nothing says a choice is "fine for many people". The app doesn't know that.

---

## 7. Knowledge base: format and rules

### 7.1 Files
```
data/
  sources.yaml            # active adapter per SourceKind + reconciliation precedence (§3.4)
  raw/<source>/<edition>/ # committed raw snapshots with checksums
  canonical/              # adapter outputs (generated)
  foods.curated.yaml      # ~250 foods: id, fdcId, group, units, caps, tags, branded match query
  templates/*.yaml        # template definitions and character rules (§5.7)
  rules/core.targets.yaml
  rules/core.caps.yaml
  rules/core.alerts.yaml
  rules/packs/            # v2: recovery.yaml, skin.yaml, gut.yaml, …
  copy/approved-scope.yaml # statements allowed past the claims lint (§7.5)
  citations.yaml
```

### 7.2 Example rule
```yaml
- id: vegan.b12
  kind: alert
  when: { all: [ { profile: eatingPattern, eq: vegan }, { coverage: vit_b12_ug, status: short }, { not: { profile: supplements, includes: b12 } } ] }
  effect:
    category: D_diet_gap
    severity: warning
    aggregate: "pattern:vegan"
    message: "No plant food reliably supplies vitamin B12. Use fortified foods or a supplement."
    action: { label: "Show fortified options", op: lockFood, arg: fortified:vit_b12_ug }
  citationIds: [nih-ods-b12, and-vegetarian-2025]
  version: 2
  pack: core
```

### 7.3 Citation rules (for agents)
- **Never make up a citation.** Each citation needs a real URL or DOI, and the `claim` field must state exactly what the source says.
- A new citation starts as `verified: false`. Set it to `true` only after opening the source and confirming the claim and any numbers in it.
- The production build **fails** if any rule, template or matrix cell references a citation with `verified: false`, or uses a value whose provenance is `recalled` (§3.4). Dev builds show an "unverified" badge instead.
- **Grade the claim, not the document.** A fact sheet or guideline is a *source*. The grade reflects the evidence behind the specific claim ("No plant food reliably supplies B12" is strong). Method citations carry no grade.
- Dietary Guidelines citations always name their edition.
- Prefer, in order: government DRIs and guidelines → position stands → meta-analyses → RCTs → observational studies. The UI shows the grade as Strong / Moderate / Emerging / Insufficient.

### 7.4 Outcome packs (v2, design now)
> **[v0.5] Parked.** Packs move Kirby toward health claims, the largest legal risk in §7.5, and away from cost. The one exception worth keeping in view is blood pressure (DASH-style sodium and potassium), which uses only existing nutrients.
A pack is a YAML file of `target`, `cap` and `alert` rules, all with `pack: <id>`. Turning on a pack adds or tightens constraints. The optimizer doesn't change. The stepper gains an optional step 6, "Anything else you want to support?", with packs as chips. Example: `recovery` → protein distribution, carbs scaled to training volume, omega-3; `skin` → vitamin C, zinc, omega-3 (graded "emerging" where that's accurate).

**Default evidence grades by pack:**

| Pack | Grade |
|---|---|
| recovery | strong (ISSN) |
| skin | moderate (glycemic load) |
| gut | moderate for microbiome markers, emerging for symptoms |
| sleep | emerging |
| brain | insufficient (caveat: MIND diet RCT, NEJM 2023, found no benefit) |
| bone | "adequacy from food" only (caveat: draft USPSTF D grade against vitamin D/calcium supplements for fracture prevention in community-dwelling adults) |

### 7.5 Claims policy (enforced at build time)
- Pack rules may only use `claimType` `dietary-guidance`, `structure-function`, `dri` or `safety`. An authorized health claim is allowed only if quoted word for word from FDA.
- A **lint fails the build** if user-facing text contains disease terms (acne, insomnia, dementia, Alzheimer's, osteoporosis, fracture, IBS, diabetes, kidney disease, treat, cure, prevent). Three kinds of text are exempt: a verbatim authorized claim, the medical disclaimer, and the **scope statements in `data/copy/approved-scope.yaml`**. Scope statements name conditions only to say Kirby *can't* account for them (§2.1).
- Wording is always "meets these nutrient targets, and here's the research on those nutrients". It never claims the app itself improves an outcome ("Kirby improves your sleep"), in the app or in any marketing. Templates are described as "a USDA healthy eating pattern", never as a named diet with health promises.
- A legal review happens before v2 ships. Basis: FDA claim categories, FDA General Wellness guidance (Jan 2026), FTC Health Products Compliance Guidance (2022).

---

## 8. Food set (curation guide)
- ~250 foods covering the most commonly bought US grocery items across all groups. Include budget staples (dried and canned beans, rice, oats, eggs, frozen vegetables, canned fish, chicken thighs and breasts, peanut butter, milk, bananas, potatoes, cabbage, carrots), plus enough variety to reach 30 plants on a budget.
- **Naming rule:** generic name plus the label attribute that matters for nutrition or safety, e.g. "Soy milk, fortified", "Cheese, pasteurized", "Tuna, canned light", "Oats (check gluten-free label if needed)". Brands are never named.
- Include the common generic **fortified** items (fortified soy milk, fortified cereal, iodized salt), because vegan diets depend on them.
- Include common generic protein staples (e.g. "whey protein powder, generic"), clearly labeled. Supplements as such are v1.5.
- Every food needs: purchase units with grams (including typical package sizes), refuse %, food-group equivalents (`equiv`), caps that make sense in a kitchen, perishability, allergen, cross-contact and diet tags, a plant key where it applies, and a default price.
- **Example caps:** garlic ≤ 6 g/day; Brazil nuts ≤ 10 g/day; albacore ≤ 113 g/week when the life-stage rule applies; liver ≤ 85 g per serving; oils ≤ 45 g/day; spinach ≤ 300 g/day.

---

## 9. Tech stack
- **TypeScript**, **React** + **Vite**, **vite-plugin-pwa** (installable, works offline)
- **Tailwind CSS**; **Recharts** for charts; **Zustand** for state; **Zod** for schemas; **Dexie** (IndexedDB) for user data
- **highs** (HiGHS compiled for the browser, persistent model API) in a Web Worker
- **Vitest** (unit and engine tests), **Playwright** (end-to-end tests at phone size)
- No backend. Deployed as a static site.

```
src/
  app/            # routes: /start (stepper), /report, /prices, /foods, /settings
  components/
  engine/         # targets.ts, model.ts (builds the MIP), solve.worker.ts, templates.ts, matrix.ts (decode + select),
                  # repair.ts, explain.ts, compromise.ts, rounding.ts
  rules/          # evaluator for `when` conditions, alert firing and aggregation
  data/           # loaders + Zod schemas for public/data/*.json
  store/          # Zustand + Dexie persistence, export/import
ingest/           # SourceAdapter implementations + canonical Zod schemas (§3.4)
scripts/          # ingest.ts, build-foods.ts, build-prices.ts, build-rules.ts, build-templates.ts, build-matrix.ts
data/             # curated YAML (source of truth), raw snapshots, generated canonical files
docs/SPEC.md
```

---

## 10. Build milestones (each ends with passing tests)

| M | Deliverable | Done when |
|---|---|---|
| 0 | Project setup, CI, lint (including the claims lint), empty pages | `npm test` and `npm run build` pass; app installs as a PWA |
| 1 | Ingest adapters + data pipeline + 30-food seed set | Adapters emit canonical shapes that pass their Zod schemas; provenance is recorded; `foods.json` builds from FDC bulk data; units, refuse and food-group equivalent conversions are tested; swapping in a test adapter for the same kind changes no downstream code |
| 2 | Targets + rules evaluator | Golden profiles (§11) produce the expected targets, each with rule IDs, citations and `basis` (RDA vs AI); scope mode and supplements adjust targets correctly |
| 3 | Optimizer + templates | Golden profiles solve in < 500 ms on a mid-range phone; all hard limits hold; no food exceeds `share_max`; every plan has ≥ 15 distinct foods and ≥ 4 food groups, and no food is > 25% of grams or cost; all template baselines pass the §5.7 gate; drift attribution is tested; the cold vs warm benchmark is recorded |
| 4 | Candidate matrix | Matrix builds within the bundle budget; every cell's reconstructed basket passes the gate or the cell is a proven tombstone; the fixed-set LP is deterministic and returns in < 50 ms on a mid-range phone; monotonicity and stability properties hold; neighbourhood-MIP plans' priority stages are within 1% of a cold full solve; stale-manifest and solver-failure fallbacks behave as in §2.2 |
| 5 | Stepper | Finishes in ≤ 5 screens with defaults; the under-18 stop screen, scope mode, and hiding "Lose fat" in pregnancy all work; all inputs are editable from the report |
| 6 | Report | All sections render; the first result comes from the cached food set (fixed-set LP); slider changes re-solve live; checkout vs this week's share shown; works at 360 px width |
| 7 | Prices | User price sources change the plan; nutrient-per-dollar rankings are correct; the matrix is rebuilt and diffed after price-set changes |
| 8 | Alerts + explanations + compromises | §6 catalog fires correctly for golden profiles; severity and aggregation rules hold (§6.1); diagnosing the cause and "why isn't this in my week?" are tested |
| 9 | Full food set (~250), range bands, export/import, polish | Production build passes the citation and provenance checks (§7.3) |

---

## 11. Golden test profiles
1. **Lifter, budget-conscious:** male, 30, 80 kg, strength training, maintain, omnivore, 1.8 g/kg protein, $60/week. Expect: all targets met, protein per dollar shown, ≥ 20 plants. Protein surplus incurs zero template penalty and the red-meat cap holds. Cost rises ≤ τ vs template off.
2. **Vegan, tight budget:** female, 26, 60 kg, light activity, $35/week. Expect: the vegan notes collapse into one row (B12, iodine, EPA/DHA); iron target × 1.8; compromise options shown if any target is short; the seed cell is the vegan `lean` variant.
3. **Pregnant pescatarian:** 32, 2nd trimester, $70/week. Expect: +340 kcal; "Lose fat" hidden; seafood within FDA/EPA amounts; albacore cap shown as info (enforced); liver and `pregnancyCaution` foods absent from the list; food-safety and folate notes; the seed comes from the life-stage slab.
4. **Can't be met:** omnivore, 90 kg, 2.2 g/kg protein, $20/week. Expect: the seed is the cheapest variant; compromise options; each shortfall reports "budget" as its cause with the extra cost needed.
5. **Low-carb preset:** 25% of kcal from carbs. Expect: AMDR info alert (no "fine for many people"); grain target rescaled and vegetable floor intact; fiber target still pursued.
6. **Allergy-heavy:** peanut, tree nut, dairy and egg allergies. Expect: no allergen foods anywhere in the output; the cross-contact note is on the report and the shared list; nut and dairy template terms removed or substituted, never left as constant penalties; calcium covered by other sources or flagged.
7. **Retiree in scope mode:** female, 68, light activity, manages a condition. Expect: scope statement shown; DRI-only targets for 51+; no potassium "short" push; calcium and vitamin D marked covered by supplement when selected.
8. **Endurance athlete:** female, 34, 58 kg, endurance, 10 training hours/week, Higher carb. Expect: energy includes exercise energy (no 25% underestimate); protein default Active; sodium cap unchanged unless the endurance exception's citation is verified (then cited).
9. **Cutting with outside calories:** male, 28, 85 kg, lose, 400 kcal/day outside the basket. Expect: basket energy = target − 400; nutrients from outside are not counted; targets are editable from Adjust.
10. **Under 18:** age 16. Expect: stop screen; no plan generated.

For every profile, assert the selected `seedCellKey` and record repair vs cold timings. Also test the solver-disabled fallback: the cell is shown only when it contains no excluded food. And test a stale manifest: the full solve is used.

---

## 12. Open questions
- **Decided: budgets are fixed dollar bands, and they filter** (§5.8). Each matrix cell holds cost variants priced at national averages, and the user's band filters them. If none fit, Kirby takes the closest one and repair moves it toward the budget. The optimizer naturally leans on nutrient-dense staples, so bands relative to cost per calorie aren't needed. Draft weekly bands: under $40 · $40–60 · $60–80 · $80–110 · $110+. Bi-weekly and monthly scale the same bands.
- **Decided: starting templates use the 2020–2025 USDA Food Patterns** through a swappable adapter (§3.4). Migrate to 2025–2030 once its table is verified and supports the template groups.
- **Decided: the matrix caches active food sets, not amounts** (§5.8). Food choice, the expensive integer part, is precomputed; amounts are recomputed on the device by a millisecond LP. This replaces the delta-encoding proposal: it's an order of magnitude smaller, exact for every user, and gives the solver the warm start it benefits from most.
- Exact macro preset values. Draft carb/fat splits, as % of the calories left after protein: Higher carb 75/25 · Balanced 60/40 · Lower carb 45/55 · Low carb 30/70 (used in the mock-ups; at 1.6 g/kg protein, Balanced stays inside the AMDR and Lower/Low carb trigger the AMDR info alert).
- Matrix tuning: number of cost variants (2 vs 3), the life-stage slab's size, the Jaccard stability threshold, the template cost tolerance τ.
- ~~What the monthly view shows for perishables~~ **Decided:** bi-weekly and monthly views split the shopping list by week, so perishables are bought in the week they're used.
- Regional price index: ship one only if a citable source exists. Until then, show the observation year and a "your total may differ" note.
- **Release:** a personal tool first, then released free (decided). Revisit how to keep it running (hosting is just a static site, so cost is near zero) and whether to accept donations at public launch.
- **Demand validation:** before launch, test the positioning with real users (e.g. Reddit communities, a few interviews). The persona review (`docs/design/persona-review.md`) is a projection, not research.
- Name and branding.
- **Food know-how defaults (§5.15–5.16), proposed and open to change:**
  - the iron ramp reaches full credit at 50 g cooked meat, fish or poultry a day, fish counts, and pregnancy and breastfeeding are excluded;
  - rice arsenic budget of 14 µg a week;
  - cadmium handled by per-food caps first;
  - spices count ¼ plant each, at most 2 a week;
  - B12 at 51+: at least 50% from fortified sources.
- ~~**Cuisine lean with know-how (§5.14–5.15):**~~ **Resolved in v0.8:** dish completion was removed (§5.14), and the Italian test now checks familiar foods. Original note: with the know-how food data and rebuilt matrix, the work-limited lean completes fewer dishes in some omnivore profiles. Across 4 profiles × 3 cuisines the gain was 13 dishes vs 19 on v0.7's data (vegetarian profiles unchanged or better). `cuisine.test.ts` "an Italian basket … makes more Italian dishes" gets +1 instead of +2 and fails; it passes with v0.7's food data or with any one of the absorption, rice or cap rules undone, and more solver nodes don't help. Not loosened: options are a dish-completion dive that can also swap protein foods, a multi-profile test, or accepting the trade.
- ~~Pregnancy cost of know-how~~ **Resolved:** the $8.55 a week estimate included the iron ramp at its 1.8× upper bound. With pregnancy excluded from the ramp, as built, the pregnant pescatarian profile costs +$2.30 a week.
- **Protein default vs the 2025–2030 DGA** (1.2–1.6 g/kg): keep the RDA-based default for now, and offer 1.0–1.2 g/kg from 65. Revisit once the DGA text itself is verified (only secondary sources were reachable).

---

## 13. Disclaimer (shown in the app)
Kirby provides general nutrition information based on public guidelines and research. It is not medical advice and does not diagnose, treat, or replace a clinician. If you are pregnant or breastfeeding, have a medical condition, or take medication, talk to a qualified health professional before changing your diet.
