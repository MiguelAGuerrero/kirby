# Food-quality findings

Rules that the food-quality suite (`src/quality/*.test.ts`, run with `npx vitest run src/quality`) was meant to hold,
but that the current build fails. Each one was taken out of the suite rather than loosened until it passed. For each
finding: the exact assertion, what Kirby produced, and whether I think it's a real problem or a threshold judgment.

Measured on 2026-12-05 against the data in `public/data/` at the time. Baskets were solved the way the suite solves
them (`plan()` with the template, targets, dishes and `workLimit: { nodes: 2 }`), for the six reference profiles of
SPEC §5.17 at the default $60 weekly budget (`src/quality/setup.ts`, `PROFILES`). Build a meal was run from every food
in each week's pantry, at a third of the food's daily amount (at least one serving), on day 1 with nothing logged.

Severity: **high** = a suggestion a user would find plainly wrong; **medium** = odd, or wrong in a way that matters
over time; **low** = cosmetic or latent.

## Status (2026-12-05)

All but F9 are fixed, and their rules now run in the suite for every profile. Fixes, in order:

| # | Fix | Commit |
|---|---|---|
| F10, F11, F12 | Pieces are edible weight; pieces too big for a serving dropped; kitchen cups for leafy greens, cottage cheese and raisins; garlic in cloves, chia, flax and raisins in tbsp; nothing above zero reads as zero | bae2f8a |
| F1, F5, F6, F14 | Per-meal cap (`mealCap`: NHANES 90th percentile, scaled; oil, butter and nut butters 2 tbsp); dishes keep required and named foods, are offered only as a meal, and are named after their stand-ins | 01048da |
| F7, F8, F13 | Breakfast partners are breakfast foods and never cooking oil; main meals and Round out today never get oats or cereal; milk joins cereal and oats | 025d348 |
| F2, F3, F4 | First trip counts whole packages exactly (98% of budget); grain floor; legumes ≤ 3 cup-eq a day; butter in the added-fat cap; each oil or butter ≤ 2× its usual daily high | a861715 |
| F9, F15, F16 | Culinary sense over survey scores (the user's call: lists and suggestions should be culinarily sensible). A pair a library dish uses together is never a clash (pasta e fagioli; pinto beans stand in for borlotti in it and in minestrone); any measured negative pairing (≤ −0.15) rules a partner out, and size top-ups must go with the meal; a small stock still makes one real portion (half a can of tomatoes in one dinner); one form of a food a week (`SAME_FOOD`); a cuisine's signature foods weigh up to 4× (Italian: canned tomatoes, pasta, garlic, onions); dairy ≤ 4 cup-eq a day | (this change) |

F15 (found by `src/engine/cuisine.test.ts` after F2–F4): the no-cuisine week bought light **and** albacore tuna, and
dried **and** canned chickpeas, so it counted more "familiar Italian" foods than the Italian week (12 to 11) though
the Italian week had 6× the pasta, mozzarella and garlic. Two forms of one food on one list is the bug.

F16 (found re-checking Build a meal): mild mismatches passed the −0.5 veto to fill calories (tuna + white bread +
peanut butter + chickpeas; sardines + pasta + carrots + 58 g peanuts), and the Italian kitchen never put its tomatoes
in a meal: 17 g a day spread over the week's meals was under a serving every time.

Still open: olive oil. The Italian week has no olive oil; a $7.49 bottle is more than the cuisine bonus pays for.

## Findings as first measured

| # | Area | Finding | Severity |
|---|---|---|---|
| F1 | Build a meal, Round out | One meal uses a whole day's worth of a food (6½ slices of bread, 3½ tbsp of oil, 4 tbsp of peanut butter) | high |
| F2 | Basket | The checkout total is over the weekly budget for 3 of 6 profiles | medium |
| F3 | Basket | The vegetarian week has no grains and 4¼ cups of cooked legumes a day | medium |
| F4 | Basket | The Italian week has no tomatoes, garlic, onions or olive oil, and 5½ tbsp of added fat a day | medium |
| F5 | Build a meal | Dish options leave out the dish's main food ("Scrambled eggs and toast" without eggs) | high |
| F6 | Build a meal, dishes | Dish options with one food or no protein ("Egg drop soup": 1 egg; cabbage + 3½ tbsp oil) | medium |
| F7 | Build a meal | Breakfast foods get chickpeas and cooking oil (orange juice + peanut butter + chickpeas) | medium-high |
| F8 | Build a meal | Milk is never suggested as a partner, so cereal comes without milk | low-medium |
| F9 | Build a meal | Vegetarian pairing meals from a legume come in 30–40% under the meal's protein and calories | low |
| F10 | Units | Garlic, kale, onions, chia, flax and Brazil nuts read "0 head", "0 bunch", "0 oz" | medium |
| F11 | Units | "Cup" is a USDA cup-equivalent, not a kitchen cup, for leafy greens, raisins and cottage cheese | medium |
| F12 | Units | A piece counts its whole weight as eaten: "1 banana" logs 185 g, not 118 g | high |
| F13 | Pairings | Chicken + peanut butter and oats + chicken aren't vetoed at breakfast; oats + beans aren't at a main meal | low-medium |
| F14 | Build a meal | Dish names don't follow stand-ins or missing roles ("Sheet-pan chicken" made with chickpeas) | low |

---

## F1. One meal uses a whole day's worth of a food (high)

**Assertions** (in `src/quality/eat-as-you-go.test.ts` style, over every Build a meal option and every Round out
today suggestion, for each partner, not the starting food):

```ts
// No partner exceeds what 90% of US adults who eat that food eat in a whole day (usual.g90, scaled to the person's energy).
expect(i.grams).toBeLessThanOrEqual(food(i.foodId).usual!.g90 * targets.kcalBasket / 2000);
// No meal suggests more than 2 tbsp of oil or butter (FDA reference amount for oils: 1 tbsp).
if (food(i.foodId).group === "fat-oil") expect(i.grams).toBeLessThanOrEqual(27);
```

**Failures** (across the six weeks' pantries): 110 partner amounts in Build a meal options and 28 in round-outs fail
the first; 23 and 6 fail the second. Examples (meal size in brackets):

- Man 30, from 1 large egg: *Scrambled eggs and toast* = egg 50 g + **whole-wheat bread 200 g (6½ slices)** + bell pepper 87 g + cheddar 67 g [21 g protein, 913 kcal].
- Man 30, from canned tuna 2 oz: tuna 56 g + **bread 181 g (5½ slices)** + bell pepper 87 g + butter 27 g + chickpeas 40 g.
- Man 30, from ½ banana: banana 100 g + chickpeas 103 g + **canola oil 44 g (3½ tbsp)**.
- Man 30, from black beans ½ cup cooked: beans 40 g + bell pepper 87 g + **canola oil 45 g** + eggs 121 g.
- Woman 30, from a slice of bread: bread 32 g + cheddar 27 g + carrots 133 g + **peanut butter 64 g (4 tbsp)**.
- Vegetarian man 40, from mushrooms: mushrooms 35 g + sunflower seeds 17 g + **split peas 195 g dry (2½ cups cooked)**.
- Round out (man 30, half the day eaten): pasta 80 g + **canola oil 45 g** + cabbage 50 g.
- Round out (hand-stocked kitchen, after oatmeal with milk): **milk 964 g (4 cups)** + peanut butter 64 g + oats 119 g.

**Why it's real:** each partner is capped by its fair share (1.5 days of what's left) and by `caps.maxGPerDay`, but
there is no per-meal portion cap (`caps.maxGPerServing` exists only for liver). The LP fills the meal's calories with
the most energy-dense partner up to that cap, which for oil, nut butter and bread is a full day's maximum. These are
the same class of problem as the "1 oz tuna + 1 oz salmon + 3 eggs" bug, at the other end: amounts no cook would
serve. The threshold (a whole day's usual high, for one meal) is generous; the oil cap (2 tbsp) is a judgment, but
3½ tbsp of canola oil poured over a banana and chickpeas is not borderline.

## F2. The checkout total is over the weekly budget (medium)

**Assertion** (`src/quality/basket.ts`, rule `checkout`):

```ts
expect(w.bp.totals.checkoutCost).toBeLessThanOrEqual(w.profile.budget.amount + 0.01);
```

**Failures** ($60 weekly budget, one shopping trip a week): man 30 **$64.89** (week's share $44.70), woman 68
**$63.17** ($38.98), man 30 Italian **$61.90** ($46.38). Woman 30 ($59.60), vegetarian ($59.20) and vegan ($56.61)
pass, and still run the rule.

**Why it's real:** SPEC §5.2 holds the first trip (whole packages) to 92% of the budget so that rounding up at
checkout still fits, and §2.2 shows "First trip ≈ $X at checkout" next to the budget. These weeks have $13–21 of slack
on the week's share, so nothing forced the overage. My reading of `optimize.ts` (not verified by changing it): the
first-trip row counts one package per food chosen plus a linear amount beyond it, so a food that needs 2.1 packages is
counted as 2.1 and checkout charges 3 (man 30: 955 g of pasta → 3 one-pound boxes; 2.4 L of milk → a gallon). Over
19–20 foods that rounding is more than the 8% margin. A user with $60 would be charged $64.89.

## F3. The vegetarian week has no grains and 4¼ cups of legumes a day (medium)

**Assertions** (`src/quality/basket.ts`, rules `grain` and `legumes`):

```ts
expect(items.filter((i) => food(i.foodId).group === "grain")).not.toEqual([]);
expect(sum(items, (i) => equiv(i, "legumes"))).toBeLessThanOrEqual(3); // cup-eq a day
```

**Failure:** vegetarian man 40 (2,585 kcal): split peas 130 g dry (1½ cups cooked), pinto beans 104 g (1½ cups),
chickpeas 83 g (1¼ cups) = **4.2 cup-eq of legumes a day**, plus yogurt, orange juice, cabbage 2 cups, bananas,
peanut butter 4 tbsp, soy milk, milk 1¾ cups, mushrooms, spinach, carrots, sunflower seeds, canola oil, butter, salt.
**No bread, rice, pasta, oats, cereal, tortillas or potatoes.** Fiber comes to **72 g a day** (the AI is 38 g).

**Why it's real (with a threshold judgment):** the Dietary Guidelines' vegetarian pattern has 6–10 oz-eq of grains a
day; a week of groceries with none reads as a mistake to any cook. The 3-cup legume cap is my judgment (about 2½× the
US 90th-percentile bean eater); SPEC §5.18's own "large amount" note for vegetarians fires only above ~7 cups at this
energy, so by Kirby's rule this is ordinary. 72 g of fiber a day, mostly from beans and split peas, is likely to cause
real GI discomfort. Every other profile has a grain and ≤ 2 cups of legumes.

## F4. The Italian week isn't Italian, and is heavy on fat (medium; partly design)

**Assertion** (`src/quality/basket.ts`, rule `added-fat`):

```ts
expect(sum(items.filter((i) => food(i.foodId).group === "fat-oil"), (i) => i.gramsPerDay) / 13.5).toBeLessThanOrEqual(4);
```

**Failure:** man 30, Italian: **canola oil 45 g (3½ tbsp) + butter 28 g (2 tbsp) a day = 5.4 tbsp**. The other five
profiles are at 0–3.8 tbsp.

Also observed (not an assertion in the suite, since SPEC §5.14 says cuisines are only a $0.25 tie-break): the Italian
list has **no canned tomatoes (used by 8 of the 11 Italian dishes), no garlic, no onions, no olive oil, no mozzarella**,
and canola oil instead of olive oil. `matchDishes` finds one complete Italian dish (frittata), the same as the
no-cuisine man 30 week; the Italian week makes 4 complete dishes in all against man 30's 7.

**Why:** 5½ tbsp of added fat a day is ~2× the Dietary Guidelines oils allowance at this energy (36 g) even before
the butter; the oils cap (1.5× the template allowance) doesn't count butter. The cuisine part is a design judgment:
the tie-break is too weak to bring in a $1 can of tomatoes, so "Italian" changes nothing a cook would notice.

## F5. Dish options leave out the dish's main food (high)

**Assertion** (every dish option of Build a meal):

```ts
// Every required role of the dish has one of its foods in the option.
for (const r of eligible.roles) if (!r.optional) for (const s of r.slots) expect(s.some((id) => ids.includes(id))).toBe(true);
```

**Failures (7):**

- Man 30, from bell pepper ½: **"Scrambled eggs and toast with greens"** = bell pepper 50 g + bread 200 g + cheddar 79 g. No eggs.
- Man 30, from mushrooms: the same dish, mushrooms + bread 200 g + cheddar 79 g. No eggs.
- Woman 68, from yogurt ½ cup: **"Tuna or salmon salad sandwich"** = yogurt 100 g + bread 145 g. No tuna or salmon (tuna is in the pantry).
- Hand-stocked kitchen, from yogurt or bread: the same sandwich without fish.
- Man 30, from cheddar or milk: **"Mac and cheese with broccoli"** without broccoli; from broccoli, without milk.

**Why it's real:** `buildMeal` picks a food for each role, but `fit()` gives every non-starting food a 0/1 choice, so
the LP can drop a role's food to zero when that fits the meal's numbers better. The option keeps the dish's name. A
scrambled-eggs dish with no eggs is the kind of output the owner wants caught.

## F6. Dish options with one food, a fraction of the meal, or no protein (medium)

**Assertions:**

```ts
expect(o.items.length).toBeGreaterThanOrEqual(2);                       // every option
expect(o.items.some((i) => food(i.foodId).per100g.protein_g >= 10)).toBe(true); // dish options too, not only pairings
expect(o.macros.kcal).toBeGreaterThanOrEqual(0.5 * size.kcal);           // at least half the meal
// dish library: every kind "dish" has ≥ 2 required roles and a protein-rich food
```

**Failures:**

- From 1 egg (man 30, woman 30, woman 68): **"Egg drop soup" = 1 egg, 72 kcal, 6 g protein**, for a 913 / 660 / 527 kcal meal.
- From 1 egg or carrots: **"Rolled omelet" = 1 egg + carrots**, 126–204 kcal; "Frittata" = egg + pepper 105–268 kcal (man 30, Italian).
- Man 30, vegetarian, Italian, from cabbage, carrots or oil: **"Cabbage and peas sabzi" = cabbage 50 g + canola oil 45 g**
  (410 kcal, 1 g protein); 8 such options in all.
- Dish library: `cn-egg-drop-soup` and `jk-tamagoyaki` have one required role; 7 dishes of kind `dish` have no food
  with ≥ 10 g protein per 100 g in any role (`me-fasolakia`, `af-gomen`, `af-atakilt-wat`, `sa-rajma`,
  `sa-aloo-matar`, `sa-cabbage-sabzi`, `cn-garlic-greens`).

**Why it's real:** these are side dishes or light dishes offered as a meal. Options are sorted by miss, so a better
one usually comes first, but they're still shown as one of the three. Dishes don't get the protein/starch top-up that
pairings get, and none of these is padded to the meal's size. Rajma (kidney beans and rice) is a fine meal; the
protein cut-off (10 g/100 g, Build a meal's own) is why it's listed, so that one is a threshold artefact.

## F7. Breakfast foods get chickpeas and cooking oil (medium-high)

**Assertion** (pairing options whose starting food is mostly eaten at breakfast, `breakfastShare ≥ 0.6`):

```ts
// No meat, fish or legumes (eggs, tofu and soy milk aside), and no cooking oil, with a breakfast food.
expect(partners.filter((f) => (f.group === "protein" && f.id !== "eggs") || (f.group === "legume" && !["soy-milk-fortified", "tofu-firm"].includes(f.id)))).toEqual([]);
expect(partners.filter((f) => ["olive-oil", "canola-oil"].includes(f.id))).toEqual([]);
```

**Failures (7 + 3):**

- Vegetarian man 40, from orange juice ½ cup: **orange juice 124 g + peanut butter 64 g + chickpeas 100 g** — the
  reported "orange juice + beans + peanut butter" combination, with chickpeas in place of beans.
- Vegetarian, from milk / soy milk / ½ banana: milk (or soy milk, or banana) + peanut butter 4 tbsp + chickpeas 1¼–1½ cups (+ carrots).
- Man 30 and Italian, from ½ banana: **banana + chickpeas 1½ cups + canola oil 3½ tbsp**.
- Italian, from milk ¾ cup: milk + chickpeas + carrots + canola oil 3½ tbsp.

The narrower rule the owner asked for (oats and cereal starts) passes and is in the suite.

**Why it's real:** the pairing table has no measured weight for orange juice, peanut butter or bananas with chickpeas
(they score 0, not negative), so the veto never fires and chickpeas win on stock. Beans are vetoed against oats and
cereal, but not against the other breakfast foods. Cooking oil is the "fat" role filler even at breakfast.

## F8. Milk is never a partner (low-medium)

**Assertion:** from cereal in a pantry that holds milk, the best option includes milk.

**Failure:** woman 30, from cereal 1 cup: **cereal 28 g + bananas 300 g + peanut butter 54 g** (milk is in the pantry;
cereal + milk is +1.0). Vegan woman 26, from cereal: cereal + sunflower seeds + banana + almonds (soy milk in pantry).
Hand-stocked kitchen, from cereal: cereal + Greek yogurt + blueberries + peanut butter.

**Why it's real:** `kindsOf` gives milk (3.4 g protein/100 g) no role (not protein, starch, produce or fat), so it is
never a pairing candidate. It does appear through dishes (oatmeal with milk, mac and cheese).

## F9. Vegetarian legume meals come in short (low)

**Assertion** (pairing options): protein ≥ 75% and calories ≥ 75% of the meal's share.

**Failures (vegetarian man 40; meal share 20 g protein, 862 kcal):** from split peas ½ cup: split peas 43 g + carrots
77 g + canola oil 36 g + sunflower seeds 17 g = **14 g protein, 605 kcal**; from chickpeas ½ cup: 12 g, 600 kcal; from
pinto beans: 15 g, 622 kcal; from peanut butter 1½ tbsp: 626 kcal.

**Why:** "one legume per meal" rules out the other legumes, the starting legume's amount is the person's, and the
pantry has no grain (F3) for the starch role. A threshold judgment more than a bug; it mostly follows from F3.

## F10. Some foods read as "0 …" in their first unit (medium)

**Assertion** (`src/quality/units.test.ts` style):

```ts
// A food's minimum serving (caps.minServingG) reads as a non-zero amount in its first unit.
expect(unitCount(f.caps.minServingG, kitchenUnits(f)[0])).toBeGreaterThan(0);
```

**Failures:** garlic (first unit "head", 50 g: a 3 g clove and the 4 g usual high both read **"0 head"**), kale
("bunch", 250 g: 40 g reads **"0 bunch"**), onions ("onion", 123 g: 30 g reads **"0 onion"**), chia seeds and ground
flaxseed ("oz": 7 g reads **"0 oz"**), Brazil nuts ("oz": 5 g reads "0 oz").

**Why it's real:** the Today screen shows every amount in the first unit (`amt()` in `EatAsYouGo.tsx`), and logging
starts from it. Cloves for garlic, cups for kale, tablespoons for chia and flax, and pieces for Brazil nuts are the
units a cook uses.

## F11. "Cup" is a cup-equivalent, not a kitchen cup, for some foods (medium)

**Assertion:** a food's "cup" weighs within ±20% of a kitchen cup of it (USDA FoodData Central household measures).
The suite keeps this rule for 15 foods where it holds (milk, juice, yogurt, canned tomatoes, frozen vegetables,
canned beans, berries, cereal...).

**Failures:**

| Food | Kirby's "1 cup" | Kitchen cup (USDA) | Why |
|---|---|---|---|
| Spinach, fresh | 60 g | 30 g | 2 cups raw leafy greens = 1 cup-eq |
| Romaine | 94 g | 47 g (shredded) | same |
| Cottage cheese 1% | 452 g | 226 g | 2 cups cottage cheese = 1 cup-eq dairy |
| Raisins | 72.5 g | 145 g | ½ cup dried fruit = 1 cup-eq |

**Why it's real:** `units.ts` turns USDA cup-*equivalents* into cups. For these foods the equivalent is defined as 2
cups or ½ cup, so "1 cup of spinach" is really two, and "¼ cup of cottage cheese" is really half a cup. Logs are off
by 2× either way. (Also seen, low: "1½ bell pepper" — the plural of the label is "bell pepper"; salt and whey protein
have only grams, where a cook would use teaspoons and scoops.)

## F12. A piece counts its whole weight as eaten (high)

**Assertion:** a piece's grams are its edible grams (`KitchenUnit.grams` is documented as "Edible grams in one unit"):

```ts
expect(kitchenUnits(food("bananas"))[0].grams).toBeCloseTo(118, -1); // USDA medium banana, edible
expect(kitchenUnits(food("eggs"))[0].grams).toBeCloseTo(50, -1);     // USDA large egg, without shell
```

**Failure:** the piece unit takes the item purchase unit's weight as is, which includes the refuse: banana **185 g**
(edible 118 g; refuse 36%), egg **57 g** (50 g; 12%), orange **180 g** (131 g; 27%), avocado **200 g** (136 g; 32%),
apple 200 g (180 g), sweet potato 150 g (120 g), bell pepper 164 g (refuse 18%).

**Why it's real:** logging "1 banana" counts 185 g of edible banana, 57% more than eaten; "2 eggs" counts 14% more
protein than eaten; and the week check and today's meters run on these grams. The "Each day"
guide's `kitchenAmount` (src/engine/kitchen.ts) divides by the same whole-item weight (man 30's 214 g of banana a day
reads "1 banana" but is nearly two edible bananas). Fix: multiply the item grams by
`1 − refusePct/100` in `kitchenUnits`.

## F13. Gaps in the vetoes (low-medium, mostly latent)

**Assertions** (`src/quality/tradition.test.ts` style):

```ts
for (const style of [undefined, "breakfast", "main"]) {
  expect(pairings.weight("chicken-thigh", "peanut-butter", style)).toBeLessThanOrEqual(PAIR_VETO); // breakfast: −0.4
  expect(pairings.weight("oats-rolled", "chicken-thigh", style)).toBeLessThanOrEqual(PAIR_VETO);  // breakfast −0.45, main −0.35
}
expect(pairings.weight("oats-rolled", "black-beans-dry", "main")).toBeLessThanOrEqual(PAIR_VETO);   // −0.25
```

**Observed effect:** in a pantry whose rice was mostly spoken for (a fixed-set LP pantry I tried while exploring),
Build a meal from black beans gave **black beans 60 g + broccoli + olive oil + oats 128 g dry** as a main meal. In the
suite's pantries the scoring picks better partners, so it is latent. Orange juice, peanut butter and bananas have no
weight at all with chickpeas (see F7).

**Why:** the NHANES weights are measured, and breakfast chicken + peanut butter is rare enough to be shrunk toward 0;
a 26-pair "Kirby's judgment" list exists for exactly these cases. A threshold judgment on how strict the veto should be.

## F14. Dish names don't follow what's in the option (low)

- Man 30 (no chicken in the pantry), from broccoli, sweet potato, chickpeas or oil: **"Sheet-pan chicken and
  vegetables"** made with chickpeas. `matchDishes` would call it by its stand-in name (`dishDisplayName`); `buildMeal`
  uses `dish.name`.
- **"Cabbage and peas sabzi"** offered with no peas (the peas role is optional).
- Together with F5, the name on an option can promise a food that isn't in it.

---

## Thresholds I was unsure about

- **Added fat ≤ 4 tbsp a day** (F4): from the Dietary Guidelines oils allowance (27–36 g) × ~1.5, butter included.
  Only the Italian week fails.
- **Legumes ≤ 3 cups a day** (F3): my judgment; Kirby's own large-amount rule is far looser for vegetarians.
- **Per-meal partner ≤ the usual whole-day high** (F1): deliberately generous; a per-meal portion cap would be stricter.
- **Usual-amounts rule in the suite (each food ≤ 2× its usual daily high):** canola oil in the Italian week is at 1.96×,
  so it passes narrowly; a small solver change could flip it, which would be a fair signal.
- **Pairing protein ≥ 75% of the meal** (F9): the existing test uses 60%; I left any protein floor for pairing meals
  out of the suite rather than pick a number that passes.
- **Cost $3–$10 a day:** the upper bound is the USDA Thrifty Food Plan; the lower bound is a sanity floor.
