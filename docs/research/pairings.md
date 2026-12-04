# Pairing weights for "Build a meal"

Research for SPEC §5.19 (Build a meal). Data: `data/pairings.yaml`. Scripts that regenerate it: `docs/research/pairings/`. Nothing here is wired into the engine yet.

## Problem

`buildMeal` picks partners by `affinity`: how many of the ~107 dishes in `data/dishes.yaml` use both foods. Most food pairs share no dish, so the score is usually 0 and the tie-breaks (vegetables first, then most food left) decide. That is how meals like chicken + peanut butter, or orange juice + 2 cups of pinto beans + peanut butter, get built. Kirby needs a dense, cited measure of which foods people eat **in the same meal**.

## Sources

| id | What it is | Used for | Verified |
|---|---|---|---|
| `nhanes-wweia` | What We Eat in America / NHANES 2015-2016 and 2017-2018 Individual Foods files (DR1IFF/DR2IFF `_I` and `_J`), food descriptions (DRXFCD), demographics (DEMO). [DR1IFF_J docs](https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2017/DataFiles/DR1IFF_J.htm), [DR1IFF_I docs](https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2015/DataFiles/DR1IFF_I.htm) | Primary: which foods are eaten together at one eating occasion | **Yes.** Both documentation pages opened. Confirmed one record per food per recall day, the food code `DR1IFDCD`, the occasion name `DR1_030Z` (1 breakfast, 2 lunch, 3 dinner, 4 supper, 5 brunch, 6 snack, 10-19 Spanish names), the start time `DR1_020`, and recall status `DR1DRSTZ` (1 = reliable). Files downloaded from wwwn.cdc.gov on 2026-12-04 |
| `ahn2011` | Ahn, Ahnert, Bagrow, Barabási. *Flavor network and the principles of food pairing.* Sci Rep 2011;1:196, [doi:10.1038/srep00196](https://doi.org/10.1038/srep00196), [PMC3240947](https://pmc.ncbi.nlm.nih.gov/articles/PMC3240947/) | Secondary: ingredients used together in the same recipe | **Yes, with a provenance caveat.** Opened the PMC full text and confirmed 56,498 recipes from allrecipes, epicurious and menupan. The publisher's supplementary file was blocked (a CAPTCHA on PMC, a proxy 403 on static-content.springer.com), so `srep00196-s3.csv` came from a public mirror (github.com/lingcheng99/Flavor-Network). The mirror file carries the paper's header and exactly 56,498 recipes. sha256 `34dfbe5c55eb1b227a161eb654d71012ce1c4cada7670903bd9f3fe1620ccba1`. Re-check it against the publisher's copy when nature.com is reachable |
| `shea2023` | Shea, Rogers, Barger. Innovation in Aging 2023;7(S1):90, [PMC10737551](https://pmc.ncbi.nlm.nih.gov/articles/PMC10737551/) | Method precedent: mutual information on NHANES to find co-consumed food groups | Yes (abstract only) |
| `bouma2009` | Bouma. *Normalized (pointwise) mutual information in collocation extraction.* GSCL 2009 | Method citation for NPMI | **No.** The host could not be reached from this environment. Open it and confirm the definition before a strict build relies on it |
| `kirby-judgment` | — | 26 pairs: whey protein powder (19 pairs), liver + onions (1). No dataset measures these | n/a |

NHANES files used (sha256, downloaded 2026-12-04 from `https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/{2015,2017}/DataFiles/<name>.xpt`):

```
dc0d7a563f393bd368e23b524fbfd6f98a960f3932bfa8931ca35e6dbb0b6d4f  DR1IFF_J.xpt
805af3e91647dc4e62aff5b3758cfb94802123f443ca6bc0e0cb2ead93e5f895  DR2IFF_J.xpt
36b516fa303611f075e80ce1c44360a8c964261adcc67b7aa3f2df8b937532f5  DR1IFF_I.xpt
00c11f34fb2ef383d8c974d71c98edfdb9855aafc5aee7fc33ee3cea55b26ef1  DR2IFF_I.xpt
583e6e2153af1f200388371317b3866f02ca6ab66a16c2aba7c0614bad1f9a03  DRXFCD_J.xpt
3ea8b5d3fff62e86633f83cd7721345fc38e556072b75a5672052b36a2dfb282  DRXFCD_I.xpt
c0b46e0345ea19404928656277c8b0d10b0cca348a9b2fe4fc3c67e8b7ee73ec  DEMO_J.xpt
c9297c6c37ae8f78f29be9568fa2a03cf3b112616a39afee04030fc775a66a0d  DEMO_I.xpt
```

To regenerate, set `NHANES_DIR` (the folder with these files) and `AHN_CSV` (the recipe CSV). From an empty working directory, run `nhanes_pairs.py`, then `ahn_pairs.py`, then `build.py`, then `emit.py <out.yaml>`, all from `docs/research/pairings/`. The output was checked to be byte-identical to `data/pairings.yaml`.

Considered and not used:
- **USDA MyPlate sample meals.** They show the plate structure, which `buildMeal` already has, not pair strengths.
- **The 2017-March 2020 NHANES pre-pandemic file.** Its recall structure differs.
- **Recipe1M and Yummly.** They are not government or peer-reviewed datasets of record.

## Method

1. **Categories.** The 95 Kirby foods are grouped into 62 categories, and every food id is in exactly one. The grouping is by culinary role, for example `beans` = black, kidney and pinto, `cooking-greens` = spinach, kale and collards, `tree-nuts` = almonds, walnuts and Brazil nuts. Many categories hold a single food. Pairs are scored between categories, which gives far more data per cell than single foods would.
2. **Map NHANES foods.** Each NHANES food code is mapped to categories with regular expressions on its description (`docs/research/pairings/nhanes_map.py`).
   - A mixed dish maps to several categories: "Pasta with tomato-based sauce and meat" → pasta, tomatoes, beef. Pizza → cheese and tomatoes. Hummus → chickpeas and tahini.
   - NHANES descriptions include classifier phrases such as "(including carrots, broccoli, and/or dark-green leafy (no potatoes))". These are stripped first, because they describe a class of dish, not its ingredients.
   - Some groups are excluded: sweets and desserts (53), snacks and crackers (54), sugars and candy (91), beverages other than milk and 100% juice (92-95), cream and creamers (12), dairy desserts (13), and infant and baby foods.
   - 5,164 of the 7,083 codes in the 2017-2018 food-description file map to at least one category.
3. **Define meals.** A meal is one adult's (18+) foods with the same eating-occasion name and start time, on a reliable recall day. Only breakfast or brunch and lunch, dinner or supper occasions are counted. That gives 53,256 meals (18,374 breakfast, 34,882 main) from 18,916 recall days. Counts are unweighted, so they describe associations in the sample, not national estimates.
4. **Score.** Each pair is scored with NPMI, the normalized pointwise mutual information. Values run from -1 (never together) through 0 (together as often as chance) to 1 (always together). `p(a,b)` is smoothed by +0.5 meal.
   - `weight = clamp(NPMI / 0.30, -1, 1) × m/(m+10)`, where `m` = max(observed, expected co-occurring meals).
   - 0.30 is about the 95th percentile of NPMI among measurable pairs, so the classic pairs saturate at 1.
   - The `m/(m+10)` factor shrinks thinly supported pairs toward 0.
   - A pair is scored only if at least 5 co-occurring meals are expected by chance or at least 10 are observed. This makes both "never together, although common" (a clash) and "often together" measurable, and leaves rare pairs unknown rather than guessed.
   - The same score is computed within breakfast meals (`breakfast`) and within main meals (`main`).
5. **Recipes (Ahn).** Dessert and baking recipes are dropped: any recipe with vanilla, cocoa or gelatin, or with wheat + butter + egg together. This removes 15,887 recipes and leaves 40,611. Ingredients are mapped to categories, and the remaining recipes are scored the same way (`recipe`). Recipe data measures "in the same dish", not "in the same meal" (toast and eggs are rarely one recipe). It is used in two ways:
   - **Blended.** It is averaged with NHANES when the pair includes a cooking fat or onion/garlic, which are cooked into dishes and under-reported in NHANES descriptions (133 pairs).
   - **Fallback.** It is used at half strength when NHANES cannot judge the pair (68 pairs).
6. **Keep.** Pairs with |weight| ≥ 0.15, or any context weight with |w| ≥ 0.3, are kept. Weights are rounded to 0.05. Pairs left out mean "neutral or unknown, use 0".
7. **Same-role negatives.** Negative pairs within one role are marked `note: same role: alternatives, not a clash`. Examples are bread + tortillas (-1) and rice + pasta (-0.15): people pick one or the other. This affects 49 pairs.

## Result

`data/pairings.yaml` has 62 categories, a `mealStyle.breakfastShare` map, and 1,111 pairs:

| Source | Pairs |
|---|---|
| NHANES | 884 |
| NHANES + recipe blend | 133 |
| Recipe only | 68 |
| Judgment | 26 |

568 pairs are positive and 539 negative.

Examples (overall weight; breakfast / main where measured):

| Pair | weight | breakfast | main | Reading |
|---|---|---|---|---|
| rice + beans | 1.0 | 0.85 | 0.95 | classic |
| milk + cereal | 1.0 | 1.0 | 0.95 | classic |
| beans + tortillas | 1.0 | 0.95 | 1.0 | classic |
| yogurt + berries | 0.9 | 0.9 | 0.8 | classic |
| poultry + rice | 0.85 | 0.9 | 0.6 | classic |
| oats + milk | 0.8 | 0.45 | 0.6 | classic |
| peanut butter + bread | 0.8 | 0.8 | 0.8 | classic |
| oats + bananas | 0.75 | 0.5 | — | classic |
| pasta + tomatoes | 0.65 | 0.7 | 0.45 | classic |
| peanut butter + bananas | 0.6 | 0.4 | 0.55 | classic |
| eggs + bread | 0.5 | 0.9 | 0.15 | breakfast pair |
| poultry + broccoli | 0.5 | — | 0.3 | good |
| eggs + potatoes | 0.0 | 0.9 | -0.2 | depends on the meal |
| orange juice + beans | -0.25 | -0.1 | 0.0 | mild clash (meal-type mismatch) |
| peanut butter + canned tuna | -0.3 | — | -0.2 | clash (thin data) |
| peanut butter + beans | -0.75 | -0.45 | -0.6 | clash |
| poultry + peanut butter | -0.9 | -0.4 | -0.8 | clash |
| oats + beef | -0.95 | — | — | clash |

Run on the two reported bad meals:
- **Chicken + peanut butter** scores -0.9.
- **Orange juice + pinto beans + peanut butter** sums to -0.25 + 0.05 - 0.75 = -0.95.

With these weights, chicken's best partners would be rice, lettuce, potatoes and broccoli. Beans' best would be rice, tortillas, avocado and tomatoes.

## Gaps and caveats

- **American eating, including fast food.** NHANES is US intake. It reflects sandwiches, burgers and pizza as well as home cooking. Some pairs that are classic elsewhere score low: eggs + rice is -0.45 overall. The `main` context and the dish library partly correct for this. A Kirby cuisine preference could relax negatives for the person's cuisine.
- **Context matters.** Overall weights mix meal types, so eggs (69% breakfast) look negative with every dinner food. Use `breakfast`/`main` when the meal type is known.
- **Description mapping is heuristic.** Regexes are imperfect. For example, flour tortillas count as `tortillas`, pecans and cashews as `tree-nuts`, generic "fish" as `white-fish`, and any "made with oil" as `vegetable-oil`. Mixed dishes give their components a built-in pairing, which is intended (pizza → cheese + tomatoes).
- **Thin categories:**
  - liver: 32 meals
  - pumpkin: 34 meals
  - tahini: 127 meals, almost all hummus
  - soy: 172 meals
  - quinoa/bulgur: 174 meals
  - olive oil: 220 meals

  Their pairs are fewer and shrunk. Salt and whey have no measured pairs.
- **Recipe data is dish-level, and the dataset is from 2011.** Its "cheese" covers parmesan, and it has no spinach or tortillas. It has an unverified mirror provenance, as noted above.
- **Unweighted counts.** Survey weights were not applied, so these are sample associations, not national estimates. They are adequate for ranking.
- **Not a health signal.** A negative weight means "rarely eaten together", not "bad together".

## Recommendation for `buildMeal` (not implemented)

1. **Load and expand.** Load `data/pairings.yaml` at build time into `public/data`, and expand categories to food ids: `w(x, y) = w(cat(x), cat(y))`, and 0 when the pair is absent or the foods are in the same category.
2. **Pick the meal type.** If the starting food's `breakfastShare` is 0.6 or more (oats, cereal, milk, eggs, orange juice, bananas, raisins), or the local time is before 10:30, use `breakfast` weights. Otherwise use `main`. Fall back to `weight` when the context field is missing.
3. **Score partners together with the dish library, not instead of it.** Keep the dish-first path unchanged: a dish from the library that fits is still the best answer. In the food-group fallback, score each candidate as `score(id) = Σ over chosen c of [ pair(c, id) + 0.25 × min(affinity(c, id), 4) ]`. Dish affinity becomes a bonus of up to +1 per chosen food, enough to lift a dish-proven pair above a merely common one but not above a strong measured pair. Then apply the existing tie-breaks.
4. **Veto clashes.** Skip a candidate if any `pair(c, id) ≤ -0.5` with a food already chosen, unless the note says "same role". If every candidate for a role is vetoed, leave the role empty rather than force a clash. The solver's protein and calorie top-up already handles shortfalls.
5. **Gate the top-up rounds.** Apply the same score and veto in the "furthest behind" top-up rounds, so a protein top-up after oats + milk picks yogurt or peanut butter, not chicken.
6. **Make it citable.** Show nothing new in the UI. If a "why these foods" line is ever added, cite `nhanes-wweia`. Before a `KIRBY_STRICT=1` build, either verify `bouma2009` or drop it, since it is only a method reference. Keep `kirby-judgment` pairs out of anything shown as evidence.
7. **Tests to add when integrating:**
   - chicken never pairs with peanut butter.
   - oats pairs with milk or yogurt and fruit.
   - pinto beans pairs with rice or tortillas, not orange juice.
   - the dish path wins whenever a dish fits.
