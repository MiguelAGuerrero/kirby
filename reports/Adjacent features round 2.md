# Kirby round 2: spoilage, households and "Change it up"

*2026-11-28. This synthesizes `research_notes/adjacent-features-2.md` (26 features, 13 data sources). It builds on the first competitive scan and on `docs/recommendations.md`. Most app-feature evidence is from search snippets; data sources marked **read** were opened.*

## The gap: nobody plans for when food will be eaten

The apps we found split into two camps:
- **Waste apps** (Kitche, NoWaste, Fridgely, Pantry Check) track what you *already bought* and nag you to use it. They need barcode scanning and expiry logging, and reviewers complain about wrong dates and logging fatigue.
- **Meal planners** (Mealime, Eat This Much, Plan to Eat) shrink waste by reusing ingredients across recipes. None asks how often you shop, and none caps a perishable by how long it keeps.

So no product we found treats spoilage as a **cost the plan pays up front**. That fits Kirby's model exactly:
- **Money:** a 10-oz bag of spinach that one person can't finish in 5 days costs the whole bag.
- **Time:** a second trip adds time but saves food.
- **Limits:** without a freezer, "buy chicken for the week" doesn't work.

These are constraints and cost terms in the optimizer, not a log. Waste matters in money terms:
- **EPA, 2025:** about **$728 per person per year**, or **$2,913 for a household of four** (about $56 a week). Snippet.
- **USDA ERS:** consumer-level loss was 290 lb and $371 per person in 2010. Read.

## Decisions (with the user's choices)

| Area | Decision | Why |
|---|---|---|
| Perishability | **Constrain the plan, with an optional mid-week top-up.** The user picks 1 or 2 trips a week and says whether they have a freezer. | Waste is a cost, and the plan should avoid it, not report it afterward |
| Shelf-life data | **USDA FSIS FoodKeeper** through a new source adapter. Plan on the *minimum* days; map each food by hand in a reviewable file. | 661 products with pantry, fridge and freezer ranges; US government data. The mirror is read; the official file returned 403, so the citation stays unverified until it's re-checked |
| Spoilage cost | For perishables sold in packages, the plan pays for **whole packages each trip**. What can't be eaten in time counts as spoilage cost, inside the budget. | It makes the spinach-bag problem visible to the optimizer, and package-sized buys win |
| Eat-first order | The grocery list is sorted and labelled by days of life after the trip ("eat in days 1–3"), with a freeze tip where it helps. | Kitche's "use it up", without pantry logging |
| Household | **Per-person profiles.** Minimums are summed. Each person's upper limits and safety caps are checked against their share of the food, split by energy. Exclusions apply to everyone. | Eat This Much says its multiplier "won't handle multiple people's different nutrition targets". This is Kirby's edge, and the only safe way to include children and pregnancy |
| Children | Members aged 4–18 get child DRIs (DGA Appendix 1, verified from the PDF), IOM energy equations and the protein RDA. There is no weight-loss goal for children. Under 4 is not supported in v1. | Toddlers need choking, whole-milk and texture rules that Kirby doesn't model yet |
| "Change it up" | **Fresh variation.** Re-solve with a penalty on last week's foods. Nutrition stages stay fixed, cost stays within tolerance. Show the difference: new foods and the cost change. | Eat This Much's regenerate "may repeat options"; a penalty on recent foods can be explained, and a shuffle can't |
| Unit price | Food detail shows **$ per 100 g edible** and **$ per 10 g protein** (or per the main nutrient the food was picked for). | 86% of e-commerce sites lack unit price (Baymard, snippet); it's cheap to add and on-message |

## Borrowed later (ranked)

1. **Cheapest form: fresh, frozen or canned.** The ERS Fruit and Vegetable Prices CSVs (read, public domain) give $ per cup-equivalent by form, for example corn: canned $0.68, frozen $0.69, fresh $1.42. They also fill the missing default `prices` adapter.
2. **Time as a cost.** `prepMinutes` and a weekly time budget, so canned beans vs dry beans becomes an honest trade-off. No app we found estimates weekly prep time.
3. **SNAP produce match.** Double Up Food Bucks and similar programs as a capped price rule, plus WIC as prepaid quantities. The user enters these; Kirby never claims a product is approved.
4. **Kitchen equipment filter.** An ordered tag from none to oven, as already planned.
5. **"Often" foods.** A soft bonus, separate from locks. Cross-week rotation under the Variety priority.
6. **Seasonal produce index** (AMS retail ad ratios) and an **optional footprint cap** (Poore & Nemecek category means, shown as a number, never a grade).

## Deliberately not copied

- **Pantry inventory and expiry logging.** It brings back the logging fatigue Kirby avoids; Kirby predicts the eat-first order from the trip date instead.
- **Recipes from leftovers.** Recipes are out of scope.
- **"You threw away $X" dashboards.** They need logging. Show the spoilage the plan *avoids* instead.
- **A multiplier presented as household nutrition.**
- **Past-date "look, smell, taste" advice** for meat, fish, eggs or pregnancy.
- **State WIC or SNAP product lists.**
- **Flyer feeds and crowdsourced prices.** They need a server.
- **Footprint letter grades.**
- **A random shuffle as the variety tool.**
- **Location lookups.**
