# Kirby — v1 Product & Technical Spec

> **Kirby is a grocery optimizer: the grocery list that does the nutrition math.**
> Tell it your goals, budget and store prices, and it builds the cheapest week of real food
> that meets your targets, with every rule cited. What it produces is your *nutrition blueprint*:
> a weekly list of generic foods and amounts. Take it to the store, or to any recipe app.
> Kirby gives general nutrition information, not medical advice.

Status: draft v0.2 (adds the changes from `reports/Nutrition app competitive landscape.md`) · Audience: the coding agents and humans building v1 · Platform: mobile-friendly web app (installable, works offline), US only, English
Release plan: a personal tool first, then released free to the public once it's good enough. No accounts, no ads, no supplement sales.

---

## 1. Product summary

### 1.1 The problem
Eating for several goals at once is a lot to keep in your head: high protein, a budget, variety, micronutrients, plus all the "don't eat too much X" and "if you're vegan, watch Y" rules. Most people either research all of it themselves or ignore it.

### 1.2 The core promise
**"Tell us what you want → here's how you get that, and here's what to watch out for."**

**Positioning:** Kirby organizes everything around the **weekly grocery basket**, which no other product does. Meal planners organize around recipes, trackers around food logs, test-based apps around biology, and price tools around stores. Kirby works *alongside* macro coaches and trackers ("set your targets there, buy your week here"). It is not a recipe app, so app copy never uses the phrase "meal plan".

1. A short **stepper** collects goals, preferences, restrictions and budget.
2. A cost-aware **optimizer** builds a weekly **blueprint**: foods, amounts and cost.
3. A **report** shows the blueprint, nutrient coverage, trade-offs and **alerts**, and every recommendation cites its source.
4. The user **adjusts** the plan with sliders, swaps, locks and bans, and their own price sources. The report updates live.

### 1.3 Design principles
- **The report is the app.** The stepper is just the way in. It should take under 2 minutes, and every answer can be changed later from the report. Returning users go straight to the report.
- **Common sense is built in, not left to the user.** Realistic serving caps, minimum useful amounts, variety and food-safety limits are part of the optimizer, so its output is always something a person could actually eat.
- **Trade-offs are shown openly.** If the budget can't meet every goal, the app says so, explains why, and offers compromise options.
- **Every rule has a source.** No target, cap or alert ships without a citation, and no citation ships until a person or agent has checked it against the real source (see §7.3).
- **Foods are generic, not brands.** Nutrient values have ranges that the user can adjust. The app never says "buy brand X".
- **Your data stays on your device.** No accounts and no server for user data. Export/import is a v1 feature, not something added later.

### 1.4 Scope

| | v1 (this spec) | v1.5 | v2 |
|---|---|---|---|
| Onboarding | 5-step stepper | | |
| Output | Weekly blueprint (planning period: weekly / bi-weekly / monthly) | Meal-by-meal view (e.g. pre-workout template) | |
| Foods | Hand-picked set of ~250 common US grocery foods | | |
| Prices | National average defaults + the user's own price sources | | |
| Supplements | — | Database where the user enters products, with label facts pre-filled from the **NIH ODS Dietary Supplement Label Database** (a curated subset bundled at build time, or a lookup the user triggers). Links to ConsumerLab/Labdoor, but none of their data is copied in | |
| Alerts | Categories A–E (§6) | Category F (practical) | Alerts from health-outcome packs |
| Health outcomes | — | | Rule packs: recovery, sleep, skin, gut, digestion, brain, metabolism, bone, immunity |

**Not in v1:** accounts or sync, recipes or day-by-day meal plans, food logging, photo AI, adaptive TDEE, brand recommendations, barcode scanning, **retailer price APIs** (Kroger's API needs a client secret that only a server can keep, and Kirby has no server), tests or biomarkers, AI chat, guidance for medical conditions (beyond a "talk to your clinician" note), keto (it conflicts with the fiber and 30-plants targets), users under 18, languages other than English.

---

## 2. User flow

### 2.1 Stepper: "What do you want?"
Every step has defaults, so the user can skip ahead. Each step should fit on one phone screen.
The stepper starts on a **welcome screen with a sample blueprint**, so the user sees what they'll get (a basket of foods, not recipes) before answering any questions.

| # | Step | Inputs | Notes |
|---|---|---|---|
| 1 | **About you** | Age (18+), sex (for reference values), height, weight, activity level, pregnant / breastfeeding / neither (+ trimester) | Life stage changes the targets and turns on the safety alerts |
| 2 | **Your goal** | Lose / maintain / gain; training type (none, endurance, strength, mixed) | Shows the calculated calories and protein (§5.1); user can edit both |
| 3 | **How you eat** | Protein level (Standard / Active / High / Very high, each mapped to a g/kg value); macro preset (Higher carb / Balanced / Lower carb / Low carb) + carb/fat slider (live chart in the style of Renaissance Periodization); **eating pattern**: omnivore / pescatarian / vegetarian / vegan | The remaining calories are split between carbs and fat. The word "eating pattern" is used because MacroFactor uses "diet style" for the macro split |
| 4 | **Off the table / must have** | The 9 major US allergens; foods or food groups to exclude; **foods you usually eat** (gently preferred); favorite foods (always included) | Typeahead search over the food set |
| 5 | **Budget** | Amount, period (weekly by default; bi-weekly; monthly); drag to rank priorities: Protein · Micronutrients · Variety · Staying under budget | Uses national average prices; the user is told they can add their own later |

**Price entry is left out of the stepper on purpose.** Adding your own prices happens from the report, where its effect on the plan is visible right away.

### 2.2 Report: "Here's how you get that"
The report shows information as visuals first, with text second. It uses the visual vocabulary in `docs/design/ui-audit.md` §2: meter rings, range bars, limit markers, severity markers, evidence pips, price-source dots and food-group icons. Every chart has a text equivalent and opens its rule and source when tapped. The layout has a fixed top area and two tabs:

1. **At a glance (top)**
   - A budget bar: "$59.94 of $60", with the budget marked as a tick and "est. · 2023 avg prices" when national averages are in use.
   - Three rings: **targets met** (segmented, e.g. 21/24), **protein** (with g per $ underneath), and **plants** (e.g. 17/30).
   - A macro bar, plus a one-line "what changed" strip with Undo after each re-solve.
2. **Heads up**
   - One 56px row per alert: severity marker, title, chevron. Tapping a row expands its message, action, source and evidence. The first warning starts expanded.
   - The **trade-off options** (§5.5) live in a Heads up row when the budget is short. Each is a radio row with a 24-tick strip showing targets met and the cost.
   - Each fact appears once. Plant variety is shown by its ring, not repeated as an alert.
3. **Tabs: Groceries | Nutrients**
   - **Groceries:**
     - Foods grouped under a food-group icon with the group's subtotal.
     - Each row shows name · quantity · price-source dot · cost. Tapping a row opens Food detail (§2.3), which also holds the daily average.
     - A share icon exports the plain-text list.
     - *No checklist view:* it drifted toward food logging.
   - **Nutrients:**
     - "Needs attention" comes first: short nutrients as range bars with a target tick, and limits (sodium, added sugar) as limit markers with a hatched zone above the upper limit.
     - Met targets are collapsed behind one row ("21 targets met").
4. **Adjust** is a bottom sheet opened from the header. It holds the budget, the planning period, the carb/fat slider with preset stops, the priority reorder, conservative mode and "Edit my answers". The at-a-glance numbers stay visible above it and update live (target: under 500 ms, debounced).

**Imagery:** food-group icons drawn in-house (inline SVG) only. No per-food icons or food photos, for reasons of maintenance, offline size and brand implication. No pie or radar charts, scores, red "danger" styling or trend lines.

### 2.3 Other screens
- **My prices:** list and add price sources per food (store or label, price, unit, whether it's available, and an optional **sale/temporary** flag). Includes:
  - A **"Price these first"** list at the top: the foods that make up most of the plan's cost, so a few entries improve accuracy the most.
  - A **stale badge** on prices older than 90 days.
  - **Nutrient-per-dollar** rankings (protein per dollar by default, any nutrient available), filtered by the user's eating pattern. When the filter leaves nothing (e.g. B12 for a vegan), it falls back to fortified foods or a supplement.
  - A **protein-quality note** (DIAAS/PDCAAS) shown next to protein per dollar.
- **Food detail:** an icon and the amount; "why it's here" bars (share of each nutrient coming from this food); one-line safety notes with an expandable source; Lock / Ban; ranked swaps showing the change in cost.
- **Food library:** browse the food set; see each food's nutrient profile, ranges and caps; set it to prefer, exclude or always include.
- **Settings:** export/import (JSON file), units (imperial by default, metric optional), reset, about and disclaimer.

---

## 3. Data sources

| Data | Source | Use |
|---|---|---|
| Core nutrient values | USDA FoodData Central: **Foundation Foods**, falling back to **SR Legacy** | One reference value per 100 g edible portion for each curated food |
| Range bands | USDA FDC **Branded Foods** (many label entries per generic food) + Foundation Foods sample-level data where it exists | Statistical spread (p10 / p50 / p90) per nutrient |
| Portion weights and refuse | FDC food portions; SR Legacy refuse % | Converts purchase units ("1 medium banana", "1 lb bone-in") to grams of edible food |
| Default prices | USDA ERS *Fruit and Vegetable Prices* (includes yield factors); BLS *Average Price Data*; curated manual estimates for the rest | National average baseline, stamped with its date |
| Reference intakes | National Academies DRIs (RDA/AI/UL, AMDR, CDRR) via NIH ODS tables | Nutrient targets and upper limits |
| Guidance | **Dietary Guidelines for Americans, 2025–2030** (released Jan 7 2026; RealFood.gov), FDA/EPA fish advice, NIH ODS fact sheets, position stands (ISSN, Academy of Nutrition and Dietetics), peer-reviewed meta-analyses | Rules and alerts. **Never cite MyPlate or MyPlate Plan** (retired). Check every number taken from the guidelines against the 2025–2030 text before marking it verified |

### 3.1 Range bands
The user wants nutrient values that vary like real products do, without naming brands. Method:

1. For each curated food, define a **match query** against Branded Foods: search terms, FDC category, exclude-terms (e.g. "Greek yogurt, plain, nonfat" excludes "flavored", "vanilla", "honey"). Matches are reviewed by hand and saved as a fixed list.
2. Normalize each match to per 100 g and compute **p10, p50, p90 and n** for each nutrient.
3. Use the band only if **n ≥ 10**. Otherwise fall back to a default ±% band for each nutrient class, flagged as `estimated`.
4. Branded label data only covers the nutrients on the label (energy, protein, fat, carbs, fiber, sugars, sodium, calcium, iron, potassium, vitamin D, and sometimes others). Other nutrients use Foundation sample data if available, otherwise the default band.
5. The **core value** always comes from the curated Foundation/SR Legacy entry, not from the branded median. The band is shown around it.
6. In the UI, the user's slider moves a food's value within its band (or a custom value). The optimizer uses whatever the user set.

### 3.2 Default prices
- Every default price has `{ amount, unit, source, observedDate, region: "US national" }`.
- The UI always labels them as "national average ({observation year})" so nobody mistakes them for local prices. ERS calls its own figures "very broad averages".
- Kirby connects to **no retailer APIs in v1**. Prices come from defaults or from the user.
- Foods without an official price get a curated estimate marked `source: "estimate"`.

### 3.3 Build-time pipeline
Scripts in `scripts/` produce versioned static JSON in `public/data/`, which is bundled with the app. The app makes no API calls at runtime.

```
data/foods.curated.yaml      ─┐
FDC bulk downloads (CSV)     ─┼─► scripts/build-foods.ts ─► public/data/foods.v{N}.json
data/branded-matches/*.json  ─┘
ERS / BLS price files        ───► scripts/build-prices.ts ─► public/data/prices.v{N}.json
data/rules/*.yaml            ───► scripts/build-rules.ts  ─► public/data/rules.v{N}.json
data/citations.yaml          ───► (validated by build-rules: every citation a rule references must exist)
```

Use the FDC **bulk downloads**, not the rate-limited API. The build environment's network must allow `fdc.nal.usda.gov`, `ers.usda.gov` and `bls.gov`.

---

## 4. Data model (TypeScript; validated with Zod at build time and at load)

```ts
type NutrientId = string;            // e.g. "protein_g", "vit_b12_ug", "epa_dha_mg", "sodium_mg"

interface Food {
  id: string;                        // stable slug: "chicken-breast-raw"
  name: string;                      // "Chicken breast, boneless, skinless, raw"
  group: FoodGroup;                  // protein | dairy | grain | vegetable | fruit | legume | nut-seed | fat-oil | other
  fdcId: number;                     // core reference entry
  per100g: Record<NutrientId, number>;          // core values, edible portion
  bands?: Record<NutrientId, { p10: number; p50: number; p90: number; n: number; estimated?: boolean }>;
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
    patternOk: EatingPattern[];      // which eating patterns allow it
    plantKey?: string;               // for counting distinct plants ("bell-pepper" covers all colors)
    pregnancyCaution?: boolean;
    fortified?: NutrientId[];        // e.g. fortified soy milk → ["vit_b12_ug","vit_d_ug","calcium_mg"]
  };
  defaultPrice?: PriceQuote;
}

interface PurchaseUnit { label: string; grams: number; kind: "weight" | "item" | "package" | "volume" }
// e.g. { label: "lb", grams: 453.6, kind: "weight" }, { label: "medium banana", grams: 118, kind: "item" }

interface PriceQuote { amount: number; unitLabel: string; source: string; observedDate: string; region?: string }

interface UserPriceSource extends PriceQuote {
  id: string; foodId: string; storeLabel: string; available: boolean;
  temporary?: boolean;               // sale or one-off price (e.g. clearance); flagged in the UI
}

interface Profile {                  // what the stepper collects
  ageYears: number; sex: "female" | "male"; heightCm: number; weightKg: number;
  activity: "sedentary" | "light" | "moderate" | "very" | "extra";
  lifeStage: "none" | "pregnant" | "breastfeeding"; trimester?: 1 | 2 | 3;
  goal: "lose" | "maintain" | "gain"; training: "none" | "endurance" | "strength" | "mixed";
  overrides?: {
    kcal?: number; proteinGPerKg?: number; carbG?: number; fatG?: number;   // paste targets from MacroFactor/Carbon
    nutrients?: Record<NutrientId, { min?: number; goal?: number }>;       // can never set a value above the UL
  };
  proteinLevel: "standard" | "active" | "high" | "very_high";  // maps to a g/kg value (§5.1)
  macro: { presetId: "higher_carb" | "balanced" | "lower_carb" | "low_carb"; carbShareOfRemainder: number };   // 0–1, the slider
  eatingPattern: EatingPattern; allergens: Allergen[];          // EatingPattern = omnivore | pescatarian | vegetarian | vegan
  excludeFoodIds: string[]; excludeGroups: FoodGroup[]; alwaysIncludeFoodIds: string[];
  usualFoodIds: string[];                                       // soft preference (§5.2)
  budget: { amount: number; period: "weekly" | "biweekly" | "monthly" };
  priorities: Array<"protein" | "micros" | "variety" | "budget">;  // ranked
  conservativeMode: boolean;
}

interface Target {                   // computed per nutrient from the profile + rules
  nutrient: NutrientId; min?: number; goal?: number; max?: number; unit: string;
  hardMax: boolean;                  // UL / CDRR / safety caps are hard limits
  ruleIds: string[];                 // where this target came from
}

interface Rule {
  id: string;                        // "protein.training.min"
  kind: "target" | "cap" | "exclusion" | "alert";
  when: Condition;                   // when the rule applies, based on the profile and/or the plan (JSON-logic style)
  effect: TargetEffect | CapEffect | ExclusionEffect | AlertEffect;
  citationIds: string[];             // must contain at least one entry
  version: number;
  pack?: string;                     // "core" in v1; outcome pack id in v2
}

interface AlertEffect {
  category: "A_infeasible" | "B_upper_limit" | "C_life_stage" | "D_diet_gap" | "E_pairing" | "F_practical";
  severity: "warning" | "caution" | "info";
  message: string;                   // template, e.g. "{nutrient} is {pct}% short…"
  action?: { label: string; op: "lockFood" | "unbanFood" | "raiseBudget" | "addSupplement"; arg?: string };
}

interface Citation {
  id: string; title: string; org?: string; authors?: string; year: number;
  url?: string; doi?: string;
  type: "gov-guideline" | "dri" | "position-stand" | "meta-analysis" | "rct" | "observational" | "fact-sheet";
  evidence: "strong" | "moderate" | "emerging" | "insufficient";
  claimType: "dri" | "dietary-guidance" | "structure-function" | "authorized-health-claim" | "qualified-health-claim" | "safety";
  verified: boolean;                 // a person or agent opened the source and confirmed the claim
  claim: string;                     // the exact claim this citation supports, in one sentence
  caveat?: string;                   // states null or contrary results openly (e.g. the MIND diet RCT)
}

interface Blueprint {
  period: Profile["budget"]["period"]; weeks: 1 | 2 | 4;   // monthly = 4 weeks (shown as "about a month")
  items: Array<{ foodId: string; grams: number; displayQty: string; cost: number; priceSourceId: string; reasons: Reason[] }>;
  totals: { cost: number; kcal: number; macros: Record<"protein_g" | "carb_g" | "fat_g", number> };
  coverage: Array<{ nutrient: NutrientId; amount: number; target: Target; status: "met" | "short" | "over" }>;
  plantsCount: number;
  alerts: FiredAlert[];
  compromises?: CompromiseOption[];
}
```

User data (Profile, UserPriceSource[], locks/bans, saved blueprints) lives in IndexedDB via Dexie. Export writes one versioned JSON file, and import validates it with Zod and migrates older versions.

---

## 5. Engine

### 5.1 Targets
| Target | Default rule | Source |
|---|---|---|
| Energy | Mifflin-St Jeor BMR × activity factor; lose −15%, gain +10% (editable); pregnancy +340 kcal in the 2nd trimester, +452 in the 3rd | Mifflin et al. 1990; National Academies DRI (energy) |
| Protein | Levels: Standard 0.8 g/kg (RDA; default when not training) · Active 1.4 · High 1.6 (default when training) · Very high 2.0–2.2 | National Academies DRI; ISSN position stand (Jäger et al. 2017; 1.4–2.0 g/kg); Morton et al. 2018 meta-analysis |
| Carbs / fat | Remaining calories split by preset + slider. Fat floor 20% of kcal. Info alert when outside the AMDR | National Academies AMDR |
| Fiber | ≥ 14 g per 1,000 kcal | DRI (AI) / Dietary Guidelines |
| Vitamins and minerals | RDA/AI as the minimum, UL as a hard maximum, using the right age, sex and life-stage group | National Academies DRIs (NIH ODS tables) |
| Iron, vegetarian/vegan | Requirement × 1.8 | National Academies DRI (iron) |
| Sodium | ≤ 2,300 mg/day (CDRR), hard limit | National Academies (2019) |
| Added sugar | < 10% of kcal | Dietary Guidelines |
| Variety | ≥ 30 distinct plants per week (soft target, adjustable). Graded **emerging**. Worded as "associated with greater gut-microbiome diversity", never "improves gut health" | McDonald et al. 2018 (American Gut Project, observational), *mSystems* |
| EPA + DHA | ~250–500 mg/day (soft), e.g. via 8 oz seafood per week | Dietary Guidelines; see citations file |

All targets are calculated per day and multiplied by the number of weeks × 7 for the planning period. Upper limits are checked against the **daily average**. Foods that could deliver a toxic dose in one sitting also have `maxGPerServing`.

### 5.2 Optimization model (mixed-integer program)
**Solver:** HiGHS compiled for the browser (`highs` npm package), run in a Web Worker so the UI stays responsive.

**Variables** (for each allowed food *f*)
- `x_f ≥ 0`: grams for the planning period
- `y_f ∈ {0,1}`: whether the food is included
- `s_n⁻ ≥ 0`: shortfall on each soft nutrient minimum *n* (normalized to % of the target)
- `v⁻ ≥ 0`: shortfall on the plant-variety target

**Hard constraints**
- Allowed foods: filtered by eating pattern, allergens, exclusions and bans; pregnancy exclusions where they apply.
- Minimum useful amount and caps: `minServingG·y_f ≤ x_f ≤ maxGPerDay·days·y_f`; `x_f ≤ maxGPerWeek·weeks` where set.
- Locked and always-included foods: `y_f = 1` (with a locked amount if the user set one).
- Upper limits: `Σ a_fn·x_f ≤ max_n` for every hard maximum (UL, sodium, safety caps).
- Energy within ±3% of the target; carb and fat each within ±5 percentage points of the slider split.
- **Diversity:** no single food supplies more than `share_max` (default 40%) of any one nutrient's total: `a_fn·x_f ≤ share_max · Σ_g a_gn·x_g`. This keeps the plan from leaning on one nutrient-dense food. **Exception:** a nutrient with fewer than 3 meaningful sources among the allowed foods (e.g. EPA/DHA for an omnivore who allows one fish) is exempt, otherwise the solve becomes impossible. The report says when one food is the main source.
- **Anti-collapse limits** (least-cost models pile onto a few cheap staples: a 2025 replication of the USDA Thrifty Food Plan model selected only 29 of 97 food categories):
  - no single food exceeds `kcal_share_max` (default 25%) of total kcal, or `cost_share_max` (default 25%) of total cost;
  - at least `min_distinct_foods` (default 15) foods in the plan, and at least 2 distinct foods in each included food group;
  - at least 4 food groups present.
- Budget: `Σ price_f·x_f ≤ B` (which mode applies is set in §5.5).

**Soft constraints**
- `Σ a_fn·x_f + s_n⁻·min_n ≥ min_n` for each nutrient minimum
- `Σ_{plantKey k} z_k + v⁻ ≥ 30`, where `z_k ≤ Σ y_f` over foods with that plant key
- Food-group floors from the Dietary Guidelines (soft, penalized)
- Staying close to the user's usual foods: a small penalty for leaving out foods in `usualFoodIds`. This is the "stay close to current eating" idea from the Thrifty Food Plan, simplified

**Objective (default)**
Minimize `Σ w_p · (shortfalls of priority p) + λ_cost · cost + λ_pref · (preference penalty)`, where the weights `w_p` come from the user's priority ranking. In practice this is solved **lexicographically**: solve for the top priority, fix it within 1%, then solve for the next, and so on. The preference penalty favors foods the user marked "prefer" and slightly penalizes very large amounts, which keeps the list balanced.

**Price per food:** the cheapest `available` user price source, otherwise the default. It is converted to dollars per gram of edible food using the purchase unit's grams and `refusePct`.

### 5.3 Displaying amounts
Amounts are converted back to the food's main purchase unit and rounded to sensible steps (whole items, ¼ lb, whole packages when the food is sold as a package). The optimizer re-checks constraints after rounding. If rounding breaks a hard limit, it rounds down instead.

### 5.4 Range bands in the optimizer
- **Default:** uses the user-set value for each food (core value unless the slider moved it).
- **Conservative mode:** uses p10 to check minimums and p90 to check upper limits. This guarantees targets even if the food bought is at the low end of the range.

### 5.5 When the budget can't cover everything: compromise options
If the default solve leaves any shortfall above 0 within budget, the report shows three option cards. Each card shows its cost, targets met, and what it gives up. This is goal programming: finding the most nutritious diet a budget allows (see Frontiers in Nutrition 2022, cited in the research report).
A **"what's driving your cost"** line uses shadow prices from the continuous version of the problem (integer choices relaxed) to name the constraints that cost the most (e.g. "your protein target accounts for most of the spend").

1. **Protect my priorities:** the budget is a hard limit and priorities are solved in ranked order (the default solve above).
2. **Balanced:** the budget is a hard limit; minimize the *largest* normalized shortfall so the gaps are spread evenly.
3. **Stretch:** all minimums are hard and cost is minimized. Shows the extra cost per period and an item-by-item list of what it buys ("+$3.80/wk: sardines close the omega-3 gap").

### 5.6 Explanations
- **Why a food is included:** its contribution share to each target it helps, top 3 shown.
- **Why a target is short:** run in order:
  1. Re-solve with no budget limit. If the target is met, the cause is **budget**, and the app reports the extra cost.
  2. Otherwise, check whether the allowed foods can reach the target at their caps. If not, the cause is **restrictions or eating pattern**: name the best excluded sources ("vitamin B12: your top sources are excluded by vegan; fortified foods or a supplement can cover it").
  3. Otherwise, the cause is a **conflict** with another hard limit, such as calories or sodium. Name the binding limit.
- **Swap:** suggest 3 alternatives from the same food group, ranked by how similar their nutrient profile is (cosine similarity on target-normalized nutrient vectors), adjusted for price. Choosing one bans the old food, locks the new one, and re-solves. Shows the change in cost and coverage.

---

## 6. Alerts: built-in nutrition knowledge

Alerts are `Rule`s with `kind: "alert"`. They are evaluated after each solve against the profile and the blueprint. Each alert has a citation and, where possible, a one-tap action. Starter catalog for v1 (agents add more using the same format; every alert needs a verified citation):

| ID | Cat. | Trigger | Severity | Message (short) | Source |
|---|---|---|---|---|---|
| `infeasible.nutrient` | A | any nutrient short | warning | "{n} is {pct}% short because of {cause}." + compromise options | Engine (§5.6) |
| `infeasible.variety` | A | plants < target | info | "{k} plants this week (target 30). +{$} reaches 30." | McDonald 2018 |
| `ul.near` | B | nutrient > 90% of its UL | caution | "Close to the safe upper limit for {n}." | DRI UL tables |
| `fish.mercury.albacore` | B/C | albacore in plan, and pregnant, breastfeeding or could become pregnant | warning (cap enforced) | "Limit albacore to 1 serving/week; choose light tuna or salmon." | FDA/EPA Advice about Eating Fish |
| `fish.mercury.general` | B | high-mercury fish in plan, any adult | caution | "Rotate fish types; prefer lower-mercury choices." | FDA/EPA Advice about Eating Fish |
| `liver.vitA` | B/C | liver in plan; excluded during pregnancy | caution / exclusion | "Liver is very high in preformed vitamin A; keep portions small." | NIH ODS Vitamin A; DRI UL |
| `brazilnut.selenium` | B | Brazil nuts in plan | info (cap enforced) | "1–2 nuts covers your daily selenium; more risks exceeding the UL." | NIH ODS Selenium |
| `pregnancy.foodsafety` | C | pregnant + foods tagged `pregnancyCaution` | warning | "Avoid unpasteurized dairy, raw or undercooked fish, eggs and meat, and cold deli meats." | FDA/CDC Listeria guidance |
| `pregnancy.folate` | C | pregnant | info | "Folate needs rise; a prenatal supplement is commonly recommended — ask your clinician." | DRI; NIH ODS Folate |
| `vegan.b12` | D | vegan, B12 not met by fortified foods | warning | "No plant food reliably supplies B12. Use fortified foods or a supplement." | NIH ODS B12; Academy of Nutrition and Dietetics position (Melina et al. 2016) |
| `vegan.epa_dha` | D | vegan/vegetarian | info | "Plant ALA converts poorly to EPA/DHA; consider algae oil." | NIH ODS Omega-3 |
| `plant.iron` | D/E | vegetarian/vegan | info | "Iron target raised 1.8×. Pair beans and greens with vitamin C foods." | DRI Iron; NIH ODS Iron |
| `vegan.iodine` | D | vegan | info | "Few plant foods supply iodine; use iodized salt or seaweed in moderation." | NIH ODS Iodine |
| `protein.complementary` | E | vegetarian/vegan | info | "Eat a mix of legumes, grains, nuts and seeds over the day; they don't need to be combined in the same meal." | Academy of Nutrition and Dietetics position (Melina et al. 2016) |
| `iron.calcium.timing` | E | iron-rich and calcium-rich foods both prominent | info | "Calcium can reduce iron absorption; space them apart when you can." | NIH ODS Iron |
| `macro.outside_amdr` | B | carb or fat share outside the AMDR | info | "This split is outside the general reference ranges; fine for many people, but here's what to know." | National Academies AMDR |
| `perishable.period` | F* | period > food's shelfDays | info | "Buy {food} in week {k}, or use the frozen version." | Practical (no citation needed; marked `practical`) |
| `disclaimer.medical` | — | always (footer) | — | "Not medical advice. If you have a medical condition, take medication, or are pregnant, check with a clinician." | — |

\* `perishable.period` ships in v1 because the planning-period feature depends on it. The rest of category F (fiber ramp-up, sodium from canned foods, medication interactions such as grapefruit or vitamin K with warfarin) comes in v1.5.

**The app has to be accurate, not just cautious.** If an alert repeats a common myth (for example, "complementary proteins must be eaten in the same meal"), that is a bug. Where official sources disagree, cite the most current US authority and say so.

**Tone rule:** state limits as amounts ("keep to 1 serving a week"). No scare words ("toxic", "spike") and no shaming scores. Alerts talk about nutrients and foods, never diagnoses.

---

## 7. Knowledge base: format and rules

### 7.1 Files
```
data/
  foods.curated.yaml      # ~250 foods: id, fdcId, group, units, caps, tags, branded match query
  rules/core.targets.yaml
  rules/core.caps.yaml
  rules/core.alerts.yaml
  rules/packs/            # v2: recovery.yaml, skin.yaml, gut.yaml, …
  citations.yaml
```

### 7.2 Example rule
```yaml
- id: vegan.b12
  kind: alert
  when: { all: [ { profile: diet, eq: vegan }, { coverage: vit_b12_ug, status: short } ] }
  effect:
    category: D_diet_gap
    severity: warning
    message: "No plant food reliably supplies vitamin B12. Use fortified foods or a supplement."
    action: { label: "Show fortified options", op: lockFood, arg: fortified:vit_b12_ug }
  citationIds: [nih-ods-b12, and-vegetarian-2016]
  version: 1
  pack: core
```

### 7.3 Citation rules (for agents)
- **Never make up a citation.** Each citation needs a real URL or DOI, and the `claim` field must state exactly what the source says.
- A new citation starts as `verified: false`. Set it to `true` only after opening the source and confirming the claim and any numbers in it.
- The production build **fails** if any rule references a citation with `verified: false`. Dev builds show a "unverified" badge instead.
- Prefer, in order: government DRI and guidelines → position stands → meta-analyses → RCTs → observational studies. Record the `evidence` grade; the UI shows it as Strong / Moderate / Emerging.

### 7.4 Outcome packs (v2, design now)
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
- A **lint fails the build** if user-facing text contains disease terms (acne, insomnia, dementia, Alzheimer's, osteoporosis, fracture, IBS, diabetes, treat, cure, prevent), unless the text is a verbatim authorized claim or the medical disclaimer.
- Wording is always "meets these nutrient targets, and here's the research on those nutrients". It never claims the app itself improves an outcome ("Kirby improves your sleep"), in the app or in any marketing.
- A legal review happens before v2 ships. Basis: FDA claim categories, FDA General Wellness guidance (Jan 2026), FTC Health Products Compliance Guidance (2022).

---

## 8. Food set (curation guide)
- ~250 foods covering the most commonly bought US grocery items across all groups. Include budget staples (dried and canned beans, rice, oats, eggs, frozen vegetables, canned fish, chicken thighs and breasts, peanut butter, milk, bananas, potatoes, cabbage, carrots), plus enough variety to reach 30 plants on a budget.
- Include the common generic **fortified** items (fortified soy milk, fortified cereal, iodized salt), because vegan diets depend on them.
- Include common generic protein staples (e.g. "whey protein powder, generic"), clearly labeled. Supplements as such are v1.5.
- Every food needs: purchase units with grams, refuse %, caps that make sense in a kitchen, perishability, allergen and diet tags, a plant key where it applies, and a default price.
- **Example caps:** garlic ≤ 6 g/day; Brazil nuts ≤ 10 g/day; albacore ≤ 113 g/week when the life-stage rule applies; liver ≤ 85 g per serving; oils ≤ 45 g/day; spinach ≤ 300 g/day.

---

## 9. Tech stack
- **TypeScript**, **React** + **Vite**, **vite-plugin-pwa** (installable, works offline)
- **Tailwind CSS**; **Recharts** for charts; **Zustand** for state; **Zod** for schemas; **Dexie** (IndexedDB) for user data
- **highs** (HiGHS compiled for the browser) in a Web Worker
- **Vitest** (unit and engine tests), **Playwright** (end-to-end tests at phone size)
- No backend. Deployed as a static site.

```
src/
  app/            # routes: /start (stepper), /report, /prices, /foods, /settings
  components/
  engine/         # targets.ts, model.ts (builds the MIP), solve.worker.ts, explain.ts, compromise.ts, rounding.ts
  rules/          # evaluator for `when` conditions, alert firing
  data/           # loaders + Zod schemas for public/data/*.json
  store/          # Zustand + Dexie persistence, export/import
scripts/          # build-foods.ts, build-prices.ts, build-rules.ts
data/             # curated YAML (source of truth)
docs/SPEC.md
```

---

## 10. Build milestones (each ends with passing tests)

| M | Deliverable | Done when |
|---|---|---|
| 0 | Project setup, CI, lint, empty pages | `npm test` and `npm run build` pass; app installs as a PWA |
| 1 | Data pipeline + 30-food seed set | `foods.json` builds from FDC bulk data; schema tests pass; units and refuse conversions tested |
| 2 | Targets + rules evaluator | Golden profiles (§11) produce the expected targets, each with rule IDs and citations |
| 3 | Optimizer | Golden profiles solve in < 500 ms on a mid-range phone; all hard limits hold; no single food exceeds `share_max`; every plan has ≥ 15 distinct foods and ≥ 4 food groups, and no food is > 25% of grams or cost |
| 4 | Stepper | Finishes in ≤ 5 screens with defaults; all inputs editable from the report |
| 5 | Report | All 6 sections render; slider changes re-solve live; works at 360 px width |
| 6 | Prices | User price sources change the plan; nutrient-per-dollar rankings are correct |
| 7 | Alerts + explanations + compromises | §6 catalog fires correctly for golden profiles; diagnosing the cause (§5.6) is tested |
| 8 | Full food set (~250), range bands, export/import, polish | Production build passes the citation check (§7.3) |

---

## 11. Golden test profiles
1. **Lifter, budget-conscious:** male, 30, 80 kg, strength training, maintain, omnivore, 1.8 g/kg protein, $60/week. Expect: all targets met, protein per dollar shown, ≥ 20 plants.
2. **Vegan, tight budget:** female, 26, 60 kg, light activity, $35/week. Expect: B12, iodine and EPA/DHA alerts; iron target × 1.8; compromise options shown if any target is short.
3. **Pregnant pescatarian:** 32, 2nd trimester, $70/week. Expect: +340 kcal; albacore cap enforced; liver excluded; food-safety and folate alerts.
4. **Can't be met:** omnivore, 90 kg, 2.2 g/kg protein, $20/week. Expect: compromise options; each shortfall reports "budget" as its cause with the extra cost needed.
5. **Low-carb preset:** 25% of kcal from carbs. Expect: AMDR info alert; fiber target still pursued.
6. **Allergy-heavy:** peanut, tree nut, dairy and egg allergies. Expect: no allergen foods anywhere in the output; calcium covered by other sources or flagged.

---

## 12. Open questions
- **Decided: budgets are fixed dollar bands, and they filter.** Budget is not part of what defines a template. Each precomputed matrix cell (eating pattern × calorie level × protein level × carb/fat preset) holds a few cost variants of its basket, priced at national averages. The user's band filters out the variants they can't afford.
  - If none fit (a very tight budget), Kirby takes the **closest (cheapest) candidate** and the repair solve adjusts it to the budget. Leaning on nutrient-dense staples is how the optimizer handles a tight budget, so Kirby doesn't need bands relative to cost per calorie.
  - The trade-off cards (§5.5) explain what the budget can't cover.
  - Draft weekly bands: under $40 · $40–60 · $60–80 · $80–110 · $110+. Bi-weekly and monthly views scale the same bands.
- Exact macro preset values. Draft carb/fat splits, as % of the calories left after protein: Higher carb 75/25 · Balanced 60/40 · Lower carb 45/55 · Low carb 30/70 (used in the mock-ups; at 1.6 g/kg protein, Balanced stays inside the AMDR and Lower/Low carb trigger the AMDR info alert).
- ~~What the monthly view shows for perishables~~ **Decided:** bi-weekly and monthly views split the shopping list by week, so perishables are bought in the week they're used.
- Regional price index: ship one only if a citable source exists. Until then, show the observation year and a "your total may differ" note.
- **Release:** a personal tool first, then released free (decided). Revisit how to keep it running (hosting is just a static site, so cost is near zero) and whether to accept donations at public launch.
- **Demand validation:** before launch, test the positioning with real users (e.g. Reddit communities, a few interviews). The competitive research didn't capture Reddit opinion.
- Name and branding.

---

## 13. Disclaimer (shown in the app)
Kirby provides general nutrition information based on public guidelines and research. It is not medical advice and does not diagnose, treat, or replace a clinician. If you are pregnant or breastfeeding, have a medical condition, or take medication, talk to a qualified health professional before changing your diet.
