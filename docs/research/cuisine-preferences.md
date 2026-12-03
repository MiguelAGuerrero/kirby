# Cuisine preferences, dishes and pantry kits

Status: research and design proposal, for the "dish and cuisine" layer. No code has changed. Food ids are from `public/data/foods.v1.json` (95 foods, checked when this was written). Pantry ids are new and defined in §5.

## 1. Summary

- **What it is.** Kirby keeps building the cheapest week of generic foods that meets the targets. The new layer does two things on top: it **leans the basket** toward foods that complete everyday dishes from the cuisines the user picks, and it **names the dishes** the week's groceries can make ("These groceries make: tacos, chili, dal"). It never schedules meals, assigns days or shows recipe text. The copy never says "meal plan" (SPEC §1.2).
- **Taxonomy.** There are 11 cuisine families plus **Anything**, at the grain of a US supermarket aisle or restaurant category. "Asian" is split four ways. A single "Asian" chip would cover Indian dal and Japanese teriyaki, which share almost no pantry items, so picking it would tell the engine nothing (§3.3).
- **Onboarding.** One multi-select chip group at the top of Step 4 ("Your foods"). It asks **"What do you like to cook and eat?"**, with no limit on picks. "Anything" is the default, so skipping costs nothing, and it takes about 5–10 seconds. It is edited later in Settings → Your answers, and the strength of the lean is adjusted in the Adjust sheet, not in onboarding (§4).
- **Dishes.** 104 dishes are buildable today, 7–11 per cuisine. Each dish has 2–5 roles, and each role lists Kirby food ids as any-of options. Another ~55 well-known dishes are blocked by missing foods and are listed separately (§6.13).
- **Pantry kits.** 5–10 seasonings and sauces per cuisine, de-duplicated into 63 shared items. Each has a package size, an **estimated** US price range, allergens, whether it suits each eating pattern, and a sodium tier. Soy sauce, fish sauce, miso, bouillon, seasoned salts and curry roux are the big sodium sources, and their sodium has to be reserved inside the existing 2,300 mg cap (§5).
- **Honest limits.** Kirby serves American, Italian, Mexican, Mediterranean and Southern cooking well today. It serves Southeast Asian, Japanese & Korean, Caribbean and West African cooking poorly. The ten foods that fix most of the gaps are coconut milk, limes, fresh ginger, scallions, cilantro, rice noodles, plantains, black-eyed peas, cauliflower and eggplant (§7).

## 2. Constraints from the product owner and the spec

| Constraint | Where it comes from | Effect on this design |
|---|---|---|
| Ask about **culinary preference**, never nationality, ethnicity or heritage | Owner | Question copy, chip labels, no flags, no inference from name or location (§4.4) |
| Multi-select; friendly, non-offensive labels | Owner | Chips that toggle; geographic order, not a popularity ranking (§4.2) |
| Dishes are names plus ingredient roles only; no recipe text | Owner; SPEC §1.4 "Not in v1: recipes" | `Dish` has `roles[]` and `pantry[]`, with no steps and no quantities shown |
| Seasonings and sauces are a one-time **pantry kit**: not optimized, sodium counted | Owner | Kit cost is shown apart from the weekly cost; kit sodium is reserved in the sodium row (§5.3) |
| Kirby is not a meal planner | SPEC §1.2 | "Dishes these groceries can make", never "Monday: tacos" |
| The stepper stays under 2 minutes, one screen per step | SPEC §1.3, §2.1 | One chip group, skippable, defaulting to Anything |
| Templates stay internal; users never pick a diet | SPEC §5.7 | Cuisine is a soft preference on top of the healthy template, not a new template |
| Every rule has a source | SPEC §1.3 | Pantry prices are marked as estimates until they go through the price pipeline; sodium figures are marked as approximate |

## 3. Cuisine taxonomy

### 3.1 The list

The ids are stable kebab-case and are never shown to users. The chip order is **geographic, roughly west to east**, so the order doesn't read as a ranking of how mainstream each cuisine is.

| Order | id | Chip label | Example hint (second line on the chip) |
|---|---|---|---|
| 0 | `anything` | Anything | no preference |
| 1 | `american-classics` | American classics | chili, roast chicken, mac & cheese |
| 2 | `southern-soul` | Southern & soul food | red beans & rice, greens, jambalaya |
| 3 | `mexican-tex-mex` | Mexican & Tex-Mex | tacos, burrito bowls, enchiladas |
| 4 | `caribbean-latin` | Caribbean & Latin American | arroz con pollo, black beans & rice, jerk chicken |
| 5 | `italian` | Italian | pasta, minestrone, frittata |
| 6 | `mediterranean-middle-eastern` | Mediterranean & Middle Eastern | hummus, shakshuka, lentils & rice |
| 7 | `west-african-ethiopian` | West African & Ethiopian | peanut stew, jollof rice, lentil wot |
| 8 | `south-asian` | Indian & South Asian | dal, chana masala, chicken curry |
| 9 | `chinese` | Chinese | stir-fries, fried rice, tomato & egg |
| 10 | `japanese-korean` | Japanese & Korean | teriyaki bowls, curry rice, bibimbap |
| 11 | `southeast-asian` | Southeast Asian | chicken adobo, Thai basil stir-fry, gado-gado |

### 3.2 Why this grain

- **A family is the right size when its dishes share a pantry kit and a set of staple foods.** That is what the engine uses. "Italian" shares tomatoes, pasta, olive oil and dried herbs. "Mexican & Tex-Mex" shares tortillas, beans, cumin and chili. A narrower split (Sicilian vs Tuscan) changes nothing in the basket. A broader one ("European") mixes kits that don't overlap.
- **Users have to recognize each label at a glance.** These are the categories US supermarkets, delivery apps and recipe sites already use. YouGov's 24-market cuisine survey found that 88% of Americans who had tried Italian food liked it, along with 86% for Mexican, 84% for Chinese and 74% for Japanese [S1, S2], so those four get their own chips.
- **Pairs are merged where both the dishes and the kit overlap, and the merged label is still a common phrase:**
  - *Mexican & Tex-Mex*: Tex-Mex is how much of the US cooks "Mexican" at home.
  - *Mediterranean & Middle Eastern*: chickpeas, tahini, bulgur, olive oil, cumin and paprika are shared, and US stores shelve these foods together.
  - *Japanese & Korean*: rice bowls, soy sauce, sesame oil, tofu and a fermented paste (miso or gochujang). Each dish carries an `origin` subtag (`japanese` or `korean`), so the chip can be split later without changing the dish data (§8).
  - *Southern & soul food*: soul food is the term Black Southern cooks use themselves, and pairing it with "Southern" keeps it inclusive and accurate. It stays separate from *American classics* because its dishes (red beans, greens, jambalaya, salmon croquettes) and its kit (Cajun seasoning, hot sauce, vinegar) are different.
- **Two families exist because Kirby's foods serve them unusually well, not because they are the biggest:**
  - *West African & Ethiopian*: peanut butter, sweet potatoes, collards, lentils, tomatoes and rice cover groundnut stew, jollof, misir wot and gomen. These are some of the most nutrient-dense, cheapest dishes in the whole set.
  - *Caribbean & Latin American*: rice, black and kidney beans, chicken and pork chops. Mexican is excluded from this chip and has its own.
- **Considered and left out for v1:**
  - French, Spanish, German, Eastern European. Their everyday home dishes overlap heavily with *American classics* (roast chicken, potatoes, cabbage) and *Mediterranean*. Eastern European (cabbage, potatoes, beets, kielbasa, dill) is the best candidate for a 12th chip once beets, dill and sausage exist.
  - Hawaiian, Cajun as its own chip (it sits inside *Southern*), and Native American.
  - "Healthy", "Comfort food", "Quick". These are styles, not cuisines, and they belong in a different control.

### 3.3 Is "Asian" acceptable?

**Recommendation: no "Asian" chip. Use the four chips above.**

- **It carries no signal.** The engine needs a kit and staple foods. Dal (turmeric, cumin, lentils), teriyaki (soy, mirin, rice) and chicken adobo (vinegar, soy, bay) have almost nothing in common. A user who picks "Asian" because they cook stir-fries would get a kit with garam masala and fish sauce.
- **It reads as flattening.** Food writers have criticized "Asian" and "pan-Asian" as menu and label categories because they blur very different cuisines [S3, S4]. Survey data reported in the same coverage found that nearly two-thirds of Asian Americans identify more with their specific ethnicity than with the broad label [S5]. These sources are opinion and commentary, not systematic studies, but a label that nobody would choose for "European food" shouldn't be used for Asian food either.
- **Splitting costs very little.** It adds 3 chips (about 1 second of scanning). The geographic order keeps the four next to each other, so someone who thinks "Asian" finds them together.
- **Where competitors stand.** Samsung Food's Family Hub Meal Planner offers "Asian" next to French, Italian and Spanish [S6]. That is a recipe-discovery product with no kit or basket consequence, so its coarse grain costs it less than it would cost Kirby.
- If the owner still wants an umbrella, it could be a **section caption** ("East, South & Southeast Asia") over the four chips. It should never be a chip of its own.

### 3.4 How "Anything" behaves

- **It is the default.** It is pressed on load, and a user who skips the step keeps it.
- **It is exclusive.** Tapping any cuisine unpresses Anything, and unpressing the last cuisine presses Anything again.
- **Effect on the basket:** no cuisine lean. The optimizer behaves exactly as it does today.
- **Effect on the report:** the dish matcher (§8) still runs over every cuisine and shows the 3–6 dishes the basket completes best. Ties break by the fewest pantry items needed, then by the chip order. Many people discover from this list that the basket already makes food they like.
- **Pantry kit:** no cuisine kit. The **Basics kit** (§5.2) is offered instead: black pepper, garlic powder, onion powder, paprika and Italian seasoning.

## 4. Onboarding gauge UX

### 4.1 Where it sits

**Recommendation: the first group in Step 4, "Your foods", above Allergies.**

- **Step 3 ("How you eat") is already full.** It holds protein, the macro chart and slider, and the eating pattern, and SPEC §2.1 requires each step to fit on one phone screen.
- **Step 4 is already about food likes and dislikes, and already has a Skip button** (`Stepper.tsx`: `s === 4 && … Skip`). The cuisine group goes before Allergies because it is quick and positive, and it frames the allergy and "Never include" questions that follow.
- **The progress bar stays at 5 steps.** No new step is added.
- **The eating pattern (Step 3) comes before cuisines, which helps.** Dish hints could filter out examples that don't fit the user's pattern. **Don't do this in v1:** hints that change would make labels move around.

### 4.2 Copy and chip design

```
What do you like to cook and eat?                 ← field label (existing .field style)
Pick any. We'll lean your groceries toward dishes like these.   ← .small .muted helper

[ Anything        ]  [ American classics          ]
[ no preference   ]  [ chili, roast chicken, mac… ]
[ Southern & soul food ] [ Mexican & Tex-Mex ]
 …
```

- **Component:** the existing `.chips` group of `button.chip` with `aria-pressed`, as already used for allergies and supplements. Each chip has two lines: the label (14px, weight 600 when pressed) and the hint (`.xsmall .muted`, one line, truncated with an ellipsis). The group sits in a two-column grid on phones. That gives 6 rows of about 52px, roughly 330px tall.
- **The group's accessible name** is the question: `role="group" aria-label="What do you like to cook and eat?"`. Each chip's accessible name is its label plus hint, for example "Italian: pasta, minestrone, frittata".
- **No icons, flags or photos.** SPEC §2.2 already rules out food photos, and flags would encode nationality. If a visual is needed later, use a small dish-shape glyph (bowl, skillet, tortilla) drawn in-house, never a person or a flag.
- **How many to pick:** any number, with no maximum. Picking many simply weakens the lean, because the union of their foods covers most of the set. That is honest, and it needs no warning. Copy says "Pick any", not "Pick up to 3".
- **Skip:** the existing Step 4 Skip button keeps Anything. No error, no nag.
- **After the stepper:** the report header line gains one quiet line under the headline, "Leaning toward: Italian, Mexican & Tex-Mex · Change". It is omitted for Anything.

### 4.3 Editing later

- **Settings → Your answers → "What you like to cook"** opens the same chip group. A change triggers a normal re-solve, and the "what changed" strip names it ("Leaning toward Indian & South Asian · +$0.40/week").
- **The Adjust sheet holds the strength control** (§4.5), next to "How to spend". It is not in onboarding.
- **The Groceries tab gains a "Dishes these make" card.** Each dish row has a Hide action ("Not for me"), stored as `hiddenDishIds`. This is how people prune individual dishes without a long survey.

### 4.4 Wording to avoid

| Avoid | Why | Use instead |
|---|---|---|
| "Your cuisine", "your culture", "your background", "heritage", "roots", "where are you from", "your family's food" | Nationality or ethnicity framing; the owner's hard rule | "What do you like to cook and eat?" |
| "Ethnic food", "international", "world food", "exotic", "foreign" | These treat American food as the default and everything else as other | The cuisine names themselves |
| "Oriental" | An offensive term for Asian people and food | "Chinese", "Japanese & Korean", … |
| "Authentic", "traditional to you", "real Mexican" | Gatekeeping, and it implies Kirby judges authenticity | "dishes like", "-style" when a stand-in is used (§8.3) |
| "Asian" as one chip | Too coarse to act on, and reads as flattening (§3.3) | The four chips |
| "Latino", "Hispanic", "Black", or any group-of-people word | Describes people, not food | "Caribbean & Latin American", "Southern & soul food" |
| Country flags or people in costume | Nationality imagery | No icons, or dish glyphs |
| "Meal plan", "Monday's dinner" | Kirby is not a meal planner (SPEC §1.2) | "Dishes these groceries can make" |

Also:
- **Never infer cuisine** from the user's name, language, location or prices.
- **Keep the answer private.** It stays on the device like every other answer (SPEC §1.3) and is used only to shape the basket and the dish list.

### 4.5 A "how much should this shape my basket" control

**Recommendation:** leave it out of onboarding. Put one three-stop control in the Adjust sheet, labelled **"Lean toward my dishes: Lightly · Moderately (default) · Strongly"**, and show its cost next to each stop.

- **Why it is worth having, but not in onboarding:**
  - Leaning costs money: a basket that completes chana masala needs chickpeas *and* canned tomatoes, even when the optimizer would rather buy lentils.
  - SPEC §1.3 says trade-offs are shown openly, and the Adjust sheet is where costs show live. In onboarding the user can't yet see the trade-off, and the stepper's time budget is better spent elsewhere.
- **The stops are tie-break weights in the existing preference stage**, the same mechanism liked foods and form preferences use (`optimize.ts`, `prefTerms`):
  - *Lightly*: food-level bonus only.
  - *Moderately*: plus a dish-completion bonus.
  - *Strongly*: a larger bonus, with a minimum of 2 complete dishes, made elastic so it can never cause infeasibility.

  Nutrition targets and the budget are never relaxed. The stage order in SPEC §5.2 is unchanged.
- **No "how adventurous are you?" control.** Adventurousness is about discovering recipes, which Kirby doesn't do. The "Change it up" feature (SPEC §5.11) already covers variety.

### 4.6 What competitors do

The web was partly reachable. These findings come from help-centre pages and search snippets, not from walking each app's screens. The Yummly web host could not be fetched from this environment.

| App | How it collects cuisine or taste | Note |
|---|---|---|
| Mealime | Onboarding asks for diet type, allergies and **dislikes**; these are edited later in Settings → Eating preferences [S7, S8]. Cuisine appears as a **recipe search filter**, not an onboarding question [S9] | Dislikes come first; cuisine is optional discovery |
| Eat This Much | Settings → Food Preferences has "I want to eat…" (primary diet type) and "I don't want to eat…" (exclusions) [S10]. No cuisine selector was found | Diet plus exclusions only |
| PlateJoy | A long onboarding questionnaire covering goals, activity, foods to avoid, leftovers and batch cooking [S11]. The exact cuisine question wasn't found | Thorough, but slow |
| Yummly | Taste preferences cover dislikes, then likes, diets, allergies and "favorite cuisines" [S12, S13] | Cuisine is one input among several |
| Samsung Food (Family Hub Meal Planner) | Setup asks you to "select your preferred cuisines", with examples including Asian, French, Italian and Spanish, then preferred ingredients. Both can be edited later alongside diets, dislikes and skills [S6, S14] | The closest analog: a multi-select of cuisines at setup |

**Takeaways for Kirby:**
1. A multi-select cuisine chip list at setup, editable later, is an established pattern (Samsung Food, Yummly).
2. Most apps put dislikes and exclusions first. Kirby already has those in Step 4.
3. None of these apps ties a cuisine to a one-time pantry purchase or to a cost trade-off. That is new to Kirby.
4. None found asks about nationality or heritage, which supports the owner's rule.

## 5. Pantry kits

### 5.1 Rules

- **Kirby foods are never in a kit.** The kit lists only items that aren't in `foods.v1.json`. Salt (`salt-iodized`), oils (`olive-oil`, `canola-oil`), `butter`, `garlic`, `onions`, `tahini` and `peanut-butter` are optimized foods. A dish that needs them lists them as roles, not as pantry items.
- **Kits are not optimized.** The kit is a one-time checklist ("You may already have these"), and the user ticks off what they already own. Its cost appears as "One-time pantry kit ≈ $X" and is **never added to the weekly cost or checked against the budget**.
- **The kit follows the user's eating pattern and allergens.**
  - Items that conflict are swapped for an alternative or dropped: fish sauce becomes soy sauce for vegetarian and vegan users, chicken bouillon becomes vegetable bouillon, dashi is dropped, and Worcestershire is flagged because it contains anchovy.
  - An allergen-tagged item is never offered to a user with that allergy. Soy sauce, for example, contains soy and wheat (§5.4).
- **Two kinds of sodium.** See §5.3.
- **Added sugar.** Ketchup, mirin, kecap manis, hoisin-type sauces and sugar itself carry added sugar. Kirby already tracks `added_sugar_g`, so these items are marked as added-sugar sources and treated the same way as sodium (§5.3). This goes slightly beyond the owner's brief, but leaving them out would hide grams Kirby counts everywhere else.

### 5.2 Kit per cuisine

The kit is the union of the pantry items of the dishes in §6, trimmed to 5–10 per cuisine. Items marked (opt) are offered but left unticked by default.

| Cuisine | Kit (pantry ids) |
|---|---|
| Basics (for Anything) | `black-pepper`, `garlic-powder`, `onion-powder`, `paprika`, `italian-seasoning` |
| `american-classics` | `black-pepper`, `garlic-powder`, `chili-powder`, `cumin-ground`, `thyme-dried`, `bouillon`, `ketchup`, `mustard-yellow`, `cinnamon-ground`, `worcestershire` (opt) |
| `southern-soul` | `cajun-seasoning`, `hot-sauce`, `vinegar-white`, `black-pepper`, `red-pepper-flakes`, `bay-leaves`, `smoked-paprika`, `all-purpose-flour`, `bouillon` |
| `mexican-tex-mex` | `cumin-ground`, `chili-powder`, `oregano-dried`, `salsa-jarred`, `lime-juice`, `chipotle-in-adobo`, `bouillon`, `taco-seasoning` (opt), `enchilada-sauce` (opt) |
| `caribbean-latin` | `adobo-seasoning`, `sazon`, `oregano-dried`, `cumin-ground`, `bay-leaves`, `vinegar-white`, `jerk-seasoning`, `olives-green`, `bouillon`, `tomato-paste` |
| `italian` | `italian-seasoning`, `oregano-dried`, `red-pepper-flakes`, `black-pepper`, `garlic-powder`, `bouillon`, `tomato-paste`, `breadcrumbs` (opt) |
| `mediterranean-middle-eastern` | `cumin-ground`, `paprika`, `coriander-ground`, `lemon-juice`, `oregano-dried`, `cinnamon-ground`, `shawarma-spice` (opt), `olives-kalamata` (opt) |
| `west-african-ethiopian` | `berbere`, `curry-powder`, `thyme-dried`, `bay-leaves`, `cayenne`, `ginger-ground`, `tomato-paste`, `bouillon`, `turmeric-ground` |
| `south-asian` | `garam-masala`, `cumin-ground`, `turmeric-ground`, `coriander-ground`, `chili-powder-kashmiri` (or `cayenne`), `ginger-ground`, `mustard-seed`, `curry-powder` (opt) |
| `chinese` | `soy-sauce`, `sesame-oil`, `rice-vinegar`, `cornstarch`, `ginger-ground`, `oyster-sauce`, `doubanjiang`, `dried-red-chilies`, `sichuan-peppercorns` (opt) |
| `japanese-korean` | `soy-sauce`, `sesame-oil`, `rice-vinegar`, `mirin`, `miso`, `gochujang`, `gochugaru`, `dashi-granules` (opt, not vegetarian), `japanese-curry-roux` (opt) |
| `southeast-asian` | `fish-sauce`, `soy-sauce`, `vinegar-white`, `bay-leaves`, `lime-juice`, `sriracha`, `sambal-oelek`, `kecap-manis` (opt), `oyster-sauce` (opt) |

### 5.3 Sodium (and added sugar) accounting

The owner's rule "sodium counted" needs a definite method, because the kit is bought once but used every week. Proposal:

1. **Each sodium-notable pantry item gets a `perServing` use amount within each dish** (for example, soy sauce at 1 Tbsp per 2 servings of stir-fry), in the dish data.
2. **After the dish matcher picks the week's dishes,** Kirby estimates weekly pantry sodium as
   `Σ dishes × servings_per_week × perServing × sodium_per_use`.
   *Servings per week* is a conservative default: each dish shown counts as 2 servings for one person.
3. **That figure is reserved in the existing sodium row** before the solve: `Σ a_sodium·x_f ≤ max_sodium − pantrySodium`, where the max is 2,300 mg/day × 7, or tighter if the user set it (SPEC §5.1).
   - The reservation is capped at 50% of the weekly limit, so the basket can't become infeasible because of seasonings.
   - The Nutrients tab shows "≈ X mg/day from your pantry kit (estimated)" as its own segment of the sodium limit marker.
4. **Prefer lower-sodium forms by default:** reduced-sodium soy sauce, low-sodium bouillon, and salt-free seasoning blends (chili powder, Italian seasoning and garlic powder are normally unsalted; Cajun, adobo, jerk, taco seasoning and sazón usually contain salt).
5. **Added sugar uses the same mechanism** against the `added_sugar_g` limit, for items marked `addedSugar: true`.

Approximate sodium for the high-sodium sauces. These are derived from USDA FoodData Central SR Legacy per-100 g values as remembered for this draft; **verify each fdcId at ingest**, since FDC could not be queried from this environment.

| Item | ≈ mg sodium per Tbsp | Basis |
|---|---|---|
| Soy sauce (regular) | ~880 (reduced-sodium ≈ 40% less, per label) | FDC SR Legacy "soy sauce made from soy and wheat (shoyu)" ≈ 5,490 mg/100 g × 16 g. Approximate |
| Fish sauce | ~1,400 | FDC SR Legacy "fish sauce" ≈ 7,850 mg/100 g × 18 g. Approximate |
| Miso | ~630 | FDC SR Legacy "miso" ≈ 3,730 mg/100 g × 17 g. Approximate |
| Oyster sauce | ~490 | FDC SR Legacy "oyster sauce" ≈ 2,730 mg/100 g × 18 g. Approximate |
| Bouillon (prepared) | ~700–1,000 per cup prepared | Typical label range; low-sodium versions much lower. Estimate |
| Seasoned salts (adobo, sazón, Cajun, jerk, taco) | several hundred mg per ¼ tsp | Typical label; varies 3–5× between brands. Estimate |

### 5.4 Shared pantry list

**Prices** are rough 2025–26 US shelf prices for store-brand or common national-brand packages at a large supermarket. They are **estimates based on general knowledge, not observed data.** No retailer page could be checked from this environment. Before shipping they should go through the existing price pipeline (SPEC §3.2), with `source: "estimate"`. Flour and sugar have BLS Average Price series and could be sourced properly.

**Sodium tiers** are for a typical use (1 tsp of a spice, 1 Tbsp of a sauce):
- **High**: ≥ 300 mg, must be reserved.
- **Moderate**: 100–300 mg, reserved.
- **Low**: < 100 mg, ignored.

**Patterns:** "all" means it suits omnivore, pescatarian, vegetarian and vegan. **Allergens** use Kirby's 9-allergen keys.

| id | Item | Typical package | Est. US price | Sodium | Allergens | Patterns | Used by |
|---|---|---|---|---|---|---|---|
| `black-pepper` | Black pepper, ground | 3 oz | $2–4 | Low | — | all | most |
| `garlic-powder` | Garlic powder | 3–3.5 oz | $1.25–3 | Low | — | all | am, it, basics |
| `onion-powder` | Onion powder | 2.5–3 oz | $1.25–3 | Low | — | all | basics |
| `paprika` | Paprika (sweet) | 2.5 oz | $1.25–3 | Low | — | all | me, so, basics |
| `smoked-paprika` | Smoked paprika | 2 oz | $2–4 | Low | — | all | so (vegan greens/beans) |
| `chili-powder` | Chili powder blend (unsalted) | 2.5–3 oz | $1.25–3 | Low (check: some blends contain salt) | — | all | am, mx |
| `chili-powder-kashmiri` | Kashmiri chili powder | 3.5 oz | $3–5 (Indian grocer/online) | Low | — | all | sa |
| `cayenne` | Cayenne pepper | 1.5–2 oz | $1.25–3 | Low | — | all | af, so, sa |
| `cumin-ground` | Cumin, ground | 1.5–2 oz | $1.50–4 | Low | — | all | am, mx, cl, me, sa |
| `coriander-ground` | Coriander, ground | 1–1.5 oz | $2–4 | Low | — | all | me, sa |
| `turmeric-ground` | Turmeric, ground | 1.5–2 oz | $1.50–4 | Low | — | all | sa, af |
| `garam-masala` | Garam masala | 1.5–3.5 oz | $3–6 | Low | — | all | sa |
| `curry-powder` | Curry powder | 1.5–2 oz | $2–4.50 | Low | — | all | af, sa |
| `ginger-ground` | Ginger, ground | 1.5 oz | $1.50–4 | Low | — | all | cn, sa, af |
| `cinnamon-ground` | Cinnamon, ground | 2.4 oz | $1–3 | Low | — | all | am, me |
| `mustard-seed` | Mustard seed, brown/black | 2–3.5 oz | $2–5 | Low | — (mustard is not one of the 9 US allergens) | all | sa |
| `oregano-dried` | Oregano, dried | 0.75–1 oz | $1–3 | Low | — | all | mx, cl, it, me |
| `italian-seasoning` | Italian seasoning | 0.75–1 oz | $1–3 | Low | — | all | it, am, basics |
| `thyme-dried` | Thyme, dried | 0.6–1 oz | $1.25–3.50 | Low | — | all | am, so, af |
| `bay-leaves` | Bay leaves | 0.1–0.2 oz | $1.50–4 | Low | — | all | so, cl, af, sea |
| `red-pepper-flakes` | Crushed red pepper | 1.5 oz | $1.25–3 | Low | — | all | it, so |
| `dried-red-chilies` | Dried red chilies, whole | 2–3 oz | $2–5 | Low | — | all | cn |
| `sichuan-peppercorns` | Sichuan peppercorns | 1–2 oz | $4–8 (specialty) | Low | — | all | cn |
| `gochugaru` | Korean chili flakes | 3.5–8 oz | $4–8 (Korean grocer/online) | Low | — | all | jk |
| `berbere` | Berbere spice blend | 1.5–2 oz | $5–9 (specialty/online) | Low–moderate (some blends salted) | — | all | af |
| `shawarma-spice` | Shawarma blend | 1.5–2 oz | $3–6 | Low–moderate (check salt) | — | all | me |
| `cajun-seasoning` | Cajun/Creole seasoning (salted) | 2.5–8 oz | $1.50–4 | **High** | — | all | so |
| `jerk-seasoning` | Jerk seasoning, dry or wet | 2–6 oz | $2–5 | **High** (most contain salt) | — | all | cl |
| `adobo-seasoning` | All-purpose adobo seasoning | 8 oz | $2–4 | **High** | — | all | cl |
| `sazon` | Sazón seasoning packets | 8 packets (~1.4 oz) | $1.50–3 | **High** | — | all | cl |
| `taco-seasoning` | Taco seasoning packet (opt) | 1 oz | $0.50–1.50 | **High** | — (some contain wheat or milk; check label) | all | mx |
| `bouillon` | Bouillon base: chicken, or vegetable for V/Ve | 3.75–8 oz jar (≈ 38 cups) | $2–6 | **High** | — (some contain wheat, soy or milk; check label) | chicken = O; vegetable = all | most |
| `soy-sauce` | Soy sauce, reduced-sodium preferred | 10–15 oz | $1.50–4 | **High** | soy, wheat (tamari: soy only) | all | cn, jk, sea, cl |
| `fish-sauce` | Fish sauce | 6.8–24 oz | $3–6 | **High** | fish | O, P | sea |
| `oyster-sauce` | Oyster sauce (mushroom "vegetarian oyster sauce" for V/Ve) | 9–18 oz | $3–5 | **High** | shellfish, wheat (often) | O, P | cn, sea |
| `miso` | Miso paste | 14–17.6 oz | $4–8 | **High** | soy | all | jk |
| `dashi-granules` | Dashi granules (bonito) (opt) | 1.7–4 oz | $3–7 | **High** | fish | O, P | jk |
| `gochujang` | Gochujang | 17.6 oz | $4–8 | **High** | soy, wheat (most) | all | jk |
| `doubanjiang` | Chili bean paste (doubanjiang) | 8–13 oz | $3–6 | **High** | soy, wheat (most) | all | cn |
| `japanese-curry-roux` | Japanese curry roux blocks (opt) | 3.5–7.8 oz | $3–6 | **High** | wheat, often soy and milk | check label | jk |
| `kecap-manis` | Sweet soy sauce (opt) | 10–12 oz | $3–6 | **High**; added sugar | soy, wheat | all | sea |
| `olives-green` | Green olives, jarred | 5–10 oz | $2–4 | **High** | — | all | cl |
| `olives-kalamata` | Kalamata olives (opt) | 6–10 oz | $3–5 | **High** | — | all | me |
| `hot-sauce` | Louisiana-style hot sauce | 6–12 oz | $1.25–4 | Moderate (per tsp) | — | all | so, am |
| `sriracha` | Sriracha | 17 oz | $3–6 | Moderate; some added sugar | — | all | sea |
| `sambal-oelek` | Sambal oelek | 8 oz | $3–5 | Moderate | — | all | sea |
| `salsa-jarred` | Salsa, jarred | 16 oz | $1.75–4 | Moderate | — | all | mx |
| `enchilada-sauce` | Enchilada sauce, canned (opt) | 10 oz | $1.25–3 | Moderate | — (some contain wheat) | all | mx |
| `chipotle-in-adobo` | Chipotles in adobo | 7 oz can | $1.50–3 | Moderate | — | all | mx |
| `ketchup` | Ketchup | 20–32 oz | $1.50–4 | Moderate; added sugar | — | all | am |
| `mustard-yellow` | Yellow mustard | 14–20 oz | $1–2.50 | Moderate | — | all | am |
| `worcestershire` | Worcestershire sauce (opt) | 10 oz | $1.50–4 | Low per tsp | fish (anchovy) | O, P | am |
| `tomato-paste` | Tomato paste | 6 oz can | $0.60–1.50 | Low (no-salt-added) | — | all | it, cl, af |
| `mirin` | Mirin (or rice vinegar plus sugar) | 10 oz | $3–6 | Low; added sugar | — | all | jk |
| `sesame-oil` | Toasted sesame oil | 5–8 oz | $3–6 | Low | sesame | all | cn, jk |
| `rice-vinegar` | Rice vinegar, unseasoned | 10–12 oz | $2–4 | Low (seasoned versions: moderate, plus sugar) | — | all | cn, jk |
| `vinegar-white` | Distilled white or cider vinegar | 32 oz | $1–2.50 | Low | — | all | so, cl, sea |
| `lime-juice` | Lime juice, bottled | 15 oz | $2–4 | Low | — | all | mx, sea |
| `lemon-juice` | Lemon juice, bottled | 15 oz | $2–4 | Low | — | all | me |
| `cornstarch` | Cornstarch | 16 oz | $1.50–3 | Low | — | all | cn |
| `all-purpose-flour` | All-purpose flour (thickener and breading) | 2–5 lb | $2–4.50 (BLS AP series exists for flour) | Low | wheat | all | so, am |
| `breadcrumbs` | Breadcrumbs (opt; or crumb `white-bread-enriched`) | 15 oz | $1.50–3 | Moderate | wheat; often milk, soy | check label | it |
| `mayonnaise` | Mayonnaise (opt) | 30 oz | $3–6 | Low–moderate | egg | O, P, V | am |

That is 63 items. Cuisine abbreviations: am = American classics, so = Southern & soul food, mx = Mexican & Tex-Mex, cl = Caribbean & Latin American, it = Italian, me = Mediterranean & Middle Eastern, af = West African & Ethiopian, sa = Indian & South Asian, cn = Chinese, jk = Japanese & Korean, sea = Southeast Asian.

**Policy flags for the engineer:**
- `all-purpose-flour`, `cornstarch` and `mayonnaise` carry real calories. At thickening amounts (1–2 Tbsp per dish) this is negligible. If breading or mayo use grows, they should become Kirby foods instead.
- `tomato-paste` is nutritionally a vegetable and is a good candidate for promotion to a food (§7.3).

## 6. Dishes per cuisine

### 6.1 Notation

**Alias groups** are shorthand for any-of sets. The engineer should expand them, and they all point to real ids in `foods.v1.json`:

| Alias | Expands to |
|---|---|
| `@poultry` | `chicken-breast`, `chicken-thigh` |
| `@ground-meat` | `ground-beef-90`, `ground-turkey-93` |
| `@whitefish` | `tilapia-frozen`, `cod-frozen` |
| `@canned-tuna` | `tuna-light-canned`, `tuna-albacore-canned` |
| `@soy-protein` | `tofu-firm`, `tempeh` |
| `@black-beans` | `black-beans-dry`, `black-beans-canned` |
| `@chickpeas` | `chickpeas-dry`, `chickpeas-canned` |
| `@rice` | `white-rice-enriched`, `brown-rice` |
| `@pasta` | `pasta-enriched`, `whole-wheat-pasta` |
| `@bread` | `whole-wheat-bread`, `white-bread-enriched` |
| `@tomato` | `tomatoes-canned`, `tomatoes-fresh` |
| `@bell-pepper` | `bell-pepper-red`, `bell-pepper-green` |
| `@mushrooms` | `mushrooms-white`, `mushrooms-white-uv`, `mushrooms-crimini-uv` |
| `@spinach` | `spinach-fresh`, `spinach-frozen` |
| `@greens` | `collards-frozen`, `kale`, `spinach-fresh`, `spinach-frozen` |
| `@yogurt` | `greek-yogurt-nonfat`, `yogurt-plain-lowfat` |
| `@oil` | `olive-oil`, `canola-oil` |
| `@milk` | `milk-1pct`, `soy-milk-fortified` |

**Roles** are written `role: a / b / c`, which means any one of those ids fills the role.
- A trailing `?` marks an optional role. It is ignored when deciding whether a dish is complete, but rewarded when present.
- `+` inside a role means *both* are needed. It is used only for aromatics, for example `onions + garlic`.
- Every dish has 2–5 roles.

**Patterns:**
- **O** omnivore, **P** pescatarian, **V** vegetarian, **Ve** vegan.
- `Ve*` means vegan through the named swap, which the dish naturally allows.
- The patterns column describes the dish with its default roles. Swaps are in the notes.

**Foods outside dishes.** These foods appear in no dish role on purpose: `whey-protein`, `fortified-cereal`, `orange-juice-fortified`, `brazil-nuts`, `chia-seeds`, `flaxseed-ground` (except as an egg replacer), `sunflower-seeds`, `pumpkin-seeds`, `cottage-cheese-1pct` (except one Italian role), `grapes`, `strawberries-frozen`, `peaches-canned`, `oranges` and `edamame-frozen` (except one snack). They stay in the basket as "extras and snacks", and the dish layer must not push them out (§8).

### 6.2 American classics (`american-classics`): 11 dishes

| id | Dish | Roles | Pantry | Patterns | Notes |
|---|---|---|---|---|---|
| `am-chili` | Chili | meat?: `@ground-meat` / `tempeh`; beans: `kidney-beans-canned` / `pinto-beans-dry` / `@black-beans`; tomato: `tomatoes-canned`; aromatics: `onions` + `@bell-pepper` | `chili-powder`, `cumin-ground` | O, V, Ve | Bean-only or tempeh chili is a natural vegan form |
| `am-chicken-noodle-soup` | Chicken noodle soup | protein: `@poultry` / `@chickpeas`; noodles: `@pasta`; veg: `carrots` + `onions` | `bouillon`, `thyme-dried`, `bay-leaves`, `black-pepper` | O; Ve* | Ve*: chickpeas and vegetable bouillon. Celery is missing (optional) |
| `am-meatloaf` | Meatloaf with mashed potatoes | meat: `@ground-meat`; binder: `oats-rolled` + `eggs`; side: `potatoes`; veg: `green-beans-frozen` / `broccoli-frozen` | `ketchup`, `garlic-powder`, `worcestershire` | O | Lentil loaf is possible, but less "classic" |
| `am-burger-plate` | Burger plate with oven fries | patty: `@ground-meat` / `@black-beans`; bun: `@bread`; topping: `romaine` / `tomatoes-fresh` / `onions`; fries: `potatoes` / `sweet-potatoes` | `ketchup`, `mustard-yellow` | O, V; Ve* | Bean burger binder: `eggs` (V) or `flaxseed-ground` (Ve*). Buns are missing, so it's "on toast" |
| `am-mac-cheese-broccoli` | Mac and cheese with broccoli | pasta: `@pasta`; cheese: `cheddar`; milk: `milk-1pct`; veg: `broccoli-frozen` / `peas-frozen` | `all-purpose-flour`, `mustard-yellow` | V | `butter` is a basket food |
| `am-roast-chicken-veg` | Sheet-pan chicken and vegetables | protein: `@poultry` / `@chickpeas`; starch: `potatoes` / `sweet-potatoes`; veg: `carrots` / `broccoli-frozen` / `green-beans-frozen`; fat: `@oil` | `italian-seasoning`, `garlic-powder`, `black-pepper` | O; Ve* | Ve*: roasted chickpeas |
| `am-tuna-sandwich` | Tuna or salmon salad sandwich | fish: `@canned-tuna` / `salmon-canned` / `@chickpeas`; binder: `@yogurt`; bread: `@bread`; crunch?: `cucumber` / `romaine` | `mustard-yellow`, `mayonnaise` (opt) | P; Ve* | Ve*: smashed chickpea salad, with mustard as the binder |
| `am-oatmeal` | Oatmeal with fruit and nut butter | oats: `oats-rolled`; milk: `@milk`; fruit: `bananas` / `apples` / `blueberries-frozen` / `raisins`; topping?: `peanut-butter` / `walnuts` / `almonds` | `cinnamon-ground` | V; Ve* | Ve*: `soy-milk-fortified` |
| `am-eggs-toast` | Scrambled eggs and toast with greens | eggs: `eggs`; bread: `@bread`; veg: `@spinach` / `@mushrooms` / `@bell-pepper`; cheese?: `cheddar` | `black-pepper` | V | Tofu scramble is a vegan swap (`tofu-firm`, with `turmeric-ground`) |
| `am-split-pea-soup` | Split pea soup | peas: `split-peas-dry`; veg: `carrots` + `onions`; ham?: `ham-deli` | `bay-leaves`, `thyme-dried`, `bouillon` | O; Ve* | Ve*: leave out the ham and add `smoked-paprika` |
| `am-pork-chops-sweet-potato` | Pork chops with sweet potatoes and green beans | meat: `pork-loin-chops`; starch: `sweet-potatoes` / `potatoes`; veg: `green-beans-frozen` / `cabbage`; fruit?: `apples` | `thyme-dried`, `garlic-powder` | O | |

### 6.3 Southern & soul food (`southern-soul`): 9 dishes

| id | Dish | Roles | Pantry | Patterns | Notes |
|---|---|---|---|---|---|
| `so-red-beans-rice` | Red beans and rice | beans: `kidney-beans-canned`; rice: `@rice`; trinity: `onions` + `bell-pepper-green`; meat?: `ham-deli` | `cajun-seasoning`, `bay-leaves`, `hot-sauce` | O; Ve* | Andouille and celery are missing; ham stands in |
| `so-collard-greens` | Collard greens | greens: `collards-frozen` / `kale`; aromatics: `onions` + `garlic`; meat?: `ham-deli` | `vinegar-white`, `red-pepper-flakes`, `hot-sauce`, `smoked-paprika` | O; Ve* | Smoked turkey is missing. Ve*: smoked paprika |
| `so-jambalaya` | Jambalaya | protein: `@poultry` / `shrimp-frozen`; rice: `white-rice-enriched`; tomato: `tomatoes-canned`; trinity: `onions` + `@bell-pepper` | `cajun-seasoning`, `bay-leaves`, `thyme-dried` | O, P | P: shrimp only |
| `so-blackened-fish` | Blackened fish with rice and greens | fish: `@whitefish`; rice: `@rice`; veg: `collards-frozen` / `green-beans-frozen` | `cajun-seasoning` | P | Catfish is missing; tilapia is the usual budget stand-in |
| `so-salmon-croquettes` | Salmon croquettes | fish: `salmon-canned`; binder: `eggs` + `oats-rolled`; aromatic: `onions`; side?: `green-beans-frozen` / `cabbage` | `black-pepper`, `hot-sauce` | P | Classic soul-food use of canned salmon, which also brings its calcium-rich bones |
| `so-smothered-chicken` | Smothered chicken or pork chops | meat: `@poultry` / `pork-loin-chops`; gravy: `onions` + `@mushrooms`; base: `@rice` / `potatoes` | `all-purpose-flour`, `bouillon`, `black-pepper` | O | |
| `so-fried-cabbage` | Fried cabbage | cabbage: `cabbage`; aromatic: `onions`; meat?: `ham-deli` | `black-pepper`, `red-pepper-flakes` | O; Ve* | Ve*: no ham, with `smoked-paprika` |
| `so-pinto-beans-greens` | Pinto beans and greens | beans: `pinto-beans-dry`; greens: `@greens`; aromatic: `onions`; meat?: `ham-deli` | `bay-leaves`, `hot-sauce` | O; Ve* | Usually served with cornbread, which needs cornmeal (missing) |
| `so-liver-onions` | Liver and onions | meat: `beef-liver`; aromatic: `onions`; side: `potatoes` | `all-purpose-flour`, `black-pepper` | O | Food is tagged `pregnancyCaution`; existing filters apply |

### 6.4 Mexican & Tex-Mex (`mexican-tex-mex`): 11 dishes

| id | Dish | Roles | Pantry | Patterns | Notes |
|---|---|---|---|---|---|
| `mx-tacos` | Tacos | tortilla: `corn-tortillas`; filling: `@ground-meat` / `@poultry` / `@whitefish` / `@black-beans` / `pinto-beans-dry`; crunch: `cabbage` / `romaine`; topping?: `tomatoes-fresh` / `onions` / `avocado` | `cumin-ground`, `chili-powder`, `salsa-jarred`, `lime-juice` | O, P, V, Ve | |
| `mx-burrito-bowl` | Burrito bowl | rice: `@rice` / `quinoa`; beans: `@black-beans` / `pinto-beans-dry`; protein?: `@poultry` / `tofu-firm`; veg: `corn-frozen` / `@bell-pepper` / `romaine`; topping?: `avocado` / `cheddar` / `@yogurt` | `cumin-ground`, `salsa-jarred`, `lime-juice` | O, V, Ve | |
| `mx-enchiladas` | Enchiladas | tortilla: `corn-tortillas`; filling: `@poultry` / `@black-beans` / `pinto-beans-dry`; sauce: `tomatoes-canned`; cheese?: `cheddar` / `mozzarella-part-skim` | `chili-powder`, `cumin-ground`, `enchilada-sauce` (opt) | O, V; Ve* | Ve*: no cheese |
| `mx-huevos-rancheros` | Huevos rancheros | eggs: `eggs`; tortilla: `corn-tortillas`; beans: `@black-beans` / `pinto-beans-dry`; sauce: `tomatoes-canned` + `onions` | `salsa-jarred`, `chili-powder` | V | |
| `mx-tortilla-soup` | Chicken tortilla soup | protein: `@poultry` / `@black-beans`; broth veg: `tomatoes-canned` + `onions`; corn: `corn-frozen`; tortilla: `corn-tortillas`; topping?: `avocado` | `bouillon`, `cumin-ground`, `chipotle-in-adobo` | O; Ve* | Ve*: beans and vegetable bouillon |
| `mx-arroz-frijoles` | Mexican rice and beans | rice: `white-rice-enriched`; beans: `pinto-beans-dry` / `@black-beans`; tomato: `tomatoes-canned`; aromatics: `onions` + `garlic` | `cumin-ground`, `bouillon` | Ve (with vegetable bouillon) | |
| `mx-fajitas` | Fajitas | protein: `@poultry` / `shrimp-frozen` / `@mushrooms`; veg: `@bell-pepper` + `onions`; tortilla: `corn-tortillas`; topping?: `avocado` / `@yogurt` | `chili-powder`, `cumin-ground`, `lime-juice` | O, P, Ve | Flour tortillas are missing; corn works |
| `mx-calabacitas` | Calabacitas | squash: `zucchini`; corn: `corn-frozen`; tomato: `@tomato`; cheese?: `cheddar` / `mozzarella-part-skim` | `cumin-ground`, `oregano-dried` | V, Ve | Poblano is missing; `bell-pepper-green` is acceptable |
| `mx-tinga` | Chicken tinga tostadas | meat: `@poultry`; sauce: `tomatoes-canned` + `onions`; tortilla: `corn-tortillas`; crunch?: `cabbage` / `romaine` | `chipotle-in-adobo`, `oregano-dried` | O | |
| `mx-chilaquiles` | Chilaquiles | tortilla: `corn-tortillas`; sauce: `tomatoes-canned`; egg?: `eggs`; cheese?: `cheddar` | `salsa-jarred` | V | |
| `mx-picadillo` | Picadillo | meat: `@ground-meat`; veg: `potatoes` + `carrots`; peas?: `peas-frozen`; tomato: `tomatoes-canned` | `cumin-ground`, `oregano-dried` | O; Ve* | Ve*: lentil picadillo (`lentils-dry`) |

### 6.5 Caribbean & Latin American (`caribbean-latin`): 9 dishes

| id | Dish | Roles | Pantry | Patterns | Notes |
|---|---|---|---|---|---|
| `cl-arroz-con-pollo` | Arroz con pollo | meat: `@poultry`; rice: `white-rice-enriched`; veg: `peas-frozen` / `@bell-pepper`; sofrito: `onions` + `garlic`; tomato?: `tomatoes-canned` | `sazon`, `adobo-seasoning`, `bouillon`, `olives-green` | O | `origin`: Puerto Rican, Cuban, Dominican and others |
| `cl-black-beans-rice` | Cuban black beans and rice (moros) | beans: `@black-beans`; rice: `white-rice-enriched`; sofrito: `onions` + `bell-pepper-green` | `cumin-ground`, `oregano-dried`, `bay-leaves`, `vinegar-white` | Ve | |
| `cl-picadillo-cubano` | Cuban picadillo | meat: `@ground-meat`; tomato: `tomatoes-canned`; potato?: `potatoes`; sweet: `raisins`; rice?: `@rice` | `olives-green`, `cumin-ground`, `oregano-dried` | O; Ve* | Ve*: lentils or crumbled `tempeh` |
| `cl-jerk-chicken` | Jerk chicken with slaw and rice | meat: `@poultry` / `tofu-firm`; rice: `@rice`; beans?: `kidney-beans-canned`; slaw: `cabbage` + `carrots` | `jerk-seasoning`, `vinegar-white` | O; Ve* | Rice and peas proper needs coconut milk (§6.13). Ve*: jerk tofu |
| `cl-chuletas` | Pork chops with stewed beans | meat: `pork-loin-chops`; beans: `pinto-beans-dry` / `kidney-beans-canned`; rice: `@rice` | `adobo-seasoning`, `oregano-dried`, `vinegar-white` | O | Puerto Rican chuletas |
| `cl-habichuelas-guisadas` | Stewed beans (habichuelas guisadas) | beans: `pinto-beans-dry` / `kidney-beans-canned`; squash: `pumpkin-canned` / `potatoes`; sauce: `tomatoes-canned` + `onions`; pepper: `@bell-pepper` | `sazon`, `adobo-seasoning`, `tomato-paste` | Ve (check that the sazón has no chicken) | Canned pumpkin stands in for calabaza |
| `cl-pollo-guisado` | Stewed chicken (pollo guisado) | meat: `@poultry`; veg: `potatoes` + `carrots`; sauce: `tomatoes-canned` + `onions`; pepper: `@bell-pepper` | `adobo-seasoning`, `oregano-dried`, `bouillon`, `olives-green` | O | Dominican or Puerto Rican |
| `cl-pescado-criolla` | Fish in creole sauce | fish: `@whitefish` / `shrimp-frozen`; sauce: `tomatoes-canned` + `onions`; pepper: `@bell-pepper`; rice: `@rice` | `adobo-seasoning`, `bay-leaves` | P | |
| `cl-pollo-saltado` | Pollo saltado | meat: `@poultry`; potato: `potatoes`; veg: `tomatoes-fresh` + `onions`; rice: `@rice` | `soy-sauce`, `vinegar-white`, `cumin-ground` | O | Peruvian. The beef version (lomo) needs a steak cut |

### 6.6 Italian (`italian`): 11 dishes

| id | Dish | Roles | Pantry | Patterns | Notes |
|---|---|---|---|---|---|
| `it-pasta-marinara` | Pasta marinara | pasta: `@pasta`; sauce: `tomatoes-canned`; aromatics: `garlic` + `onions`; fat: `olive-oil`; cheese?: `mozzarella-part-skim` | `italian-seasoning`, `red-pepper-flakes` | Ve | Parmesan is missing |
| `it-bolognese` | Pasta bolognese | pasta: `@pasta`; meat: `@ground-meat` / `lentils-dry`; sauce: `tomatoes-canned`; soffritto: `carrots` + `onions` | `italian-seasoning`, `tomato-paste` | O; Ve* | Ve*: lentil bolognese |
| `it-minestrone` | Minestrone | beans: `kidney-beans-canned` / `@chickpeas`; pasta: `@pasta`; tomato: `tomatoes-canned`; veg: `zucchini` / `carrots` / `cabbage` / `@spinach` | `italian-seasoning`, `bouillon` | Ve (vegetable bouillon) | |
| `it-frittata` | Frittata | eggs: `eggs`; veg: `@spinach` / `zucchini` / `@bell-pepper` / `potatoes`; cheese?: `mozzarella-part-skim` / `cheddar` | `italian-seasoning`, `black-pepper` | V | |
| `it-pasta-e-ceci` | Pasta e ceci or pasta e fagioli | pasta: `@pasta`; beans: `@chickpeas` / `kidney-beans-canned`; tomato: `tomatoes-canned`; aromatics: `garlic` + `onions` | `red-pepper-flakes`, `bouillon` | Ve | |
| `it-cacciatore` | Chicken cacciatore | meat: `@poultry`; sauce: `tomatoes-canned`; veg: `@bell-pepper` + `@mushrooms`; side?: `@pasta` / `potatoes` | `oregano-dried`, `italian-seasoning` | O | |
| `it-baked-ziti` | Baked ziti with spinach | pasta: `@pasta`; ricotta stand-in: `cottage-cheese-1pct`; cheese: `mozzarella-part-skim`; sauce: `tomatoes-canned`; veg?: `@spinach` | `italian-seasoning` | V | Ricotta is missing; cottage cheese is the common budget stand-in |
| `it-tuna-pasta` | Pasta with tuna | pasta: `@pasta`; fish: `@canned-tuna`; sauce: `tomatoes-canned` / `olive-oil`; veg?: `peas-frozen` / `@spinach` | `red-pepper-flakes`, `lemon-juice` | P | |
| `it-chicken-parm` | Chicken parmesan | meat: `@poultry`; cheese: `mozzarella-part-skim`; sauce: `tomatoes-canned`; pasta: `@pasta` | `breadcrumbs` (or crumbed `@bread`), `italian-seasoning` | O | Parmesan is missing |
| `it-pasta-broccoli` | Pasta with broccoli and garlic | pasta: `@pasta`; veg: `broccoli-frozen`; aromatic: `garlic`; fat: `olive-oil` | `red-pepper-flakes` | Ve | |
| `it-pasta-sardines` | Pasta with sardines | pasta: `@pasta`; fish: `sardines-canned`; aromatic: `garlic` + `onions`; sweet?: `raisins` | `red-pepper-flakes`, `breadcrumbs` (opt) | P | Sicilian. Fennel and pine nuts are missing (optional) |

### 6.7 Mediterranean & Middle Eastern (`mediterranean-middle-eastern`): 9 dishes

| id | Dish | Roles | Pantry | Patterns | Notes |
|---|---|---|---|---|---|
| `me-hummus-plate` | Hummus plate | chickpeas: `@chickpeas`; tahini: `tahini`; fat: `olive-oil`; veg: `cucumber` / `tomatoes-fresh` / `@bell-pepper` / `carrots`; bread?: `@bread` | `lemon-juice`, `cumin-ground`, `paprika` | Ve | Pita is missing; bread stands in |
| `me-shakshuka` | Shakshuka | eggs: `eggs`; sauce: `tomatoes-canned`; veg: `@bell-pepper` + `onions`; bread?: `@bread` | `cumin-ground`, `paprika` | V | Tofu shakshuka is a known vegan variant (Ve*) |
| `me-mujadara` | Mujadara | lentils: `lentils-dry`; grain: `@rice` / `bulgur`; onions: `onions`; fat: `olive-oil`; side?: `@yogurt` / `cucumber` | `cumin-ground` | Ve | |
| `me-shawarma-bowl` | Chicken shawarma bowl | protein: `@poultry` / `@chickpeas`; grain: `@rice` / `bulgur` / `quinoa`; sauce: `@yogurt` / `tahini`; veg: `cucumber` / `tomatoes-fresh` / `romaine` | `shawarma-spice` (or `cumin-ground` + `paprika` + `coriander-ground`), `lemon-juice` | O; Ve* | Ve*: chickpeas with tahini sauce |
| `me-shepherds-salad` | Shepherd's salad with chickpeas | veg: `tomatoes-fresh` + `cucumber`; extra veg: `onions` / `@bell-pepper`; protein?: `@chickpeas`; fat: `olive-oil` | `lemon-juice`, `oregano-dried` | Ve | A Turkish salad (çoban salatası), with no cheese |
| `me-lentil-soup` | Red lentil soup | lentils: `lentils-dry`; veg: `carrots` + `onions`; fat: `olive-oil` | `cumin-ground`, `lemon-juice`, `bouillon` | Ve | Red lentils give the classic result; Kirby's lentils are generic |
| `me-fish-plaki` | Baked fish with tomatoes | fish: `@whitefish`; sauce: `@tomato` + `onions`; potato?: `potatoes`; fat: `olive-oil` | `oregano-dried`, `lemon-juice` | P | Greek |
| `me-fasolakia` | Green beans braised in tomato | beans: `green-beans-frozen`; sauce: `tomatoes-canned` + `onions`; potato?: `potatoes`; fat: `olive-oil` | `oregano-dried` | Ve | Greek |
| `me-bulgur-pilaf` | Bulgur pilaf | grain: `bulgur`; tomato: `@tomato`; aromatic: `onions`; pepper?: `@bell-pepper`; fat: `olive-oil` / `butter` | `paprika`, `bouillon` | V, Ve (with oil) | Turkish bulgur pilavı |

### 6.8 West African & Ethiopian (`west-african-ethiopian`): 7 dishes

| id | Dish | Roles | Pantry | Patterns | Notes |
|---|---|---|---|---|---|
| `af-groundnut-stew` | Peanut stew (maafe / groundnut stew) | protein: `@poultry` / `@chickpeas`; peanut: `peanut-butter`; tomato: `tomatoes-canned`; veg: `sweet-potatoes` / `@greens`; rice?: `@rice` | `bouillon`, `cayenne`, `ginger-ground` | O; Ve* | Senegal, Mali, Ghana. Ve*: chickpeas |
| `af-jollof-rice` | Jollof rice | rice: `white-rice-enriched`; base: `tomatoes-canned` + `bell-pepper-red` + `onions`; protein?: `@poultry` / `eggs`; veg?: `mixed-vegetables-frozen` | `tomato-paste`, `curry-powder`, `thyme-dried`, `bay-leaves`, `bouillon` | O; Ve* | Nigeria, Ghana. Scotch bonnet is missing; cayenne stands in |
| `af-fish-stew` | Tomato and pepper fish stew | fish: `@whitefish` / `sardines-canned`; base: `tomatoes-canned` + `bell-pepper-red` + `onions`; rice: `@rice` | `curry-powder`, `thyme-dried`, `cayenne` | P | |
| `af-misir-wot` | Misir wot (spiced lentils) | lentils: `lentils-dry`; aromatics: `onions` + `garlic`; tomato?: `tomatoes-canned`; base: `@rice` / `@bread` | `berbere`, `ginger-ground` | Ve | Ethiopian. Injera (teff) is missing; rice or bread stands in |
| `af-gomen` | Gomen (braised collards) | greens: `collards-frozen` / `kale`; aromatics: `onions` + `garlic`; fat: `butter` / `@oil` | `ginger-ground`, `turmeric-ground` | V, Ve (with oil) | |
| `af-atakilt-wat` | Atakilt wat (cabbage, carrot and potato) | veg: `cabbage` + `carrots`; potato: `potatoes`; aromatic: `onions`; fat: `@oil` | `turmeric-ground`, `cumin-ground` | Ve | |
| `af-doro-wat` | Doro wat (chicken stew) | meat: `@poultry`; eggs: `eggs`; onions: `onions`; fat: `butter` | `berbere`, `ginger-ground` | O | |

### 6.9 Indian & South Asian (`south-asian`): 11 dishes

| id | Dish | Roles | Pantry | Patterns | Notes |
|---|---|---|---|---|---|
| `sa-dal-tadka` | Dal tadka | lentils: `lentils-dry` / `split-peas-dry`; aromatics: `onions` + `garlic`; tomato: `@tomato`; rice: `@rice` | `turmeric-ground`, `cumin-ground`, `garam-masala`, `chili-powder-kashmiri` | Ve (oil), V (`butter` as ghee) | Toor and moong dal are missing; brown lentils and split peas work |
| `sa-chana-masala` | Chana masala | chickpeas: `@chickpeas`; sauce: `tomatoes-canned` + `onions`; base: `@rice` / `@bread` | `garam-masala`, `cumin-ground`, `coriander-ground`, `ginger-ground` | Ve | |
| `sa-rajma` | Rajma chawal | beans: `kidney-beans-canned`; sauce: `tomatoes-canned` + `onions`; rice: `@rice` | `garam-masala`, `cumin-ground`, `ginger-ground` | Ve | |
| `sa-chicken-curry` | Chicken curry | meat: `@poultry`; sauce: `tomatoes-canned` + `onions`; yogurt?: `@yogurt`; rice: `@rice` | `garam-masala`, `turmeric-ground`, `coriander-ground`, `ginger-ground` | O | |
| `sa-aloo-matar` | Aloo matar | potato: `potatoes`; peas: `peas-frozen`; sauce: `@tomato` + `onions` | `turmeric-ground`, `cumin-ground`, `garam-masala` | Ve | |
| `sa-palak-tofu` | Palak with tofu or chickpeas | greens: `spinach-frozen` / `spinach-fresh`; protein: `tofu-firm` / `@chickpeas`; aromatics: `onions` + `garlic`; tomato?: `@tomato` | `garam-masala`, `cumin-ground`, `ginger-ground` | Ve | Paneer is missing; tofu is a common swap. Label it "palak tofu", not "palak paneer" |
| `sa-khichdi` | Khichdi | rice: `white-rice-enriched`; lentils: `lentils-dry` / `split-peas-dry`; veg?: `mixed-vegetables-frozen` / `peas-frozen` | `turmeric-ground`, `cumin-ground` | Ve (oil), V (`butter`) | |
| `sa-egg-curry` | Egg curry | eggs: `eggs`; sauce: `tomatoes-canned` + `onions`; rice: `@rice` | `garam-masala`, `turmeric-ground`, `chili-powder-kashmiri` | V | |
| `sa-keema-matar` | Keema matar | meat: `@ground-meat` / `tempeh`; peas: `peas-frozen`; sauce: `@tomato` + `onions`; base: `@rice` / `@bread` | `garam-masala`, `cumin-ground`, `ginger-ground` | O; Ve* | Ground lamb or goat is missing; beef or turkey work. Ve*: crumbled tempeh |
| `sa-cabbage-sabzi` | Cabbage and peas sabzi | cabbage: `cabbage`; peas?: `peas-frozen`; carrot?: `carrots`; fat: `canola-oil` | `mustard-seed`, `turmeric-ground`, `cumin-ground` | Ve | The South Indian thoran also needs coconut and curry leaves (missing) |
| `sa-raita` | Cucumber raita (side) | yogurt: `@yogurt`; veg: `cucumber` / `tomatoes-fresh` / `onions` | `cumin-ground` | V | Side dish only. It never counts toward the "complete dishes" minimum |

### 6.10 Chinese (`chinese`): 10 dishes

| id | Dish | Roles | Pantry | Patterns | Notes |
|---|---|---|---|---|---|
| `cn-stir-fry` | Stir-fry with rice | protein: `@poultry` / `@soy-protein` / `shrimp-frozen` / `pork-loin-chops`; veg: `broccoli-frozen` / `@bell-pepper` / `cabbage` / `carrots` / `@mushrooms`; aromatics: `garlic` + `onions`; rice: `@rice` | `soy-sauce`, `cornstarch`, `ginger-ground`, `sesame-oil` | O, P, Ve | Fresh ginger and scallions are missing |
| `cn-fried-rice` | Egg fried rice | rice: `white-rice-enriched`; egg: `eggs`; veg: `peas-frozen` / `mixed-vegetables-frozen` / `carrots`; protein?: `ham-deli` / `@poultry` / `shrimp-frozen` / `tofu-firm` | `soy-sauce`, `sesame-oil` | V; Ve* | Ve*: tofu, no egg |
| `cn-tomato-egg` | Tomato and egg stir-fry | eggs: `eggs`; tomato: `tomatoes-fresh`; rice: `@rice` | `soy-sauce`, `cornstarch` | V | A staple of Chinese home cooking |
| `cn-egg-drop-soup` | Egg drop soup | egg: `eggs`; corn?: `corn-frozen`; tofu?: `tofu-firm` | `bouillon`, `cornstarch`, `sesame-oil` | V (vegetable bouillon) | Side or light meal |
| `cn-mapo-tofu` | Mapo tofu | tofu: `tofu-firm`; meat?: `@ground-meat` / `@mushrooms`; aromatic: `garlic`; rice: `@rice` | `doubanjiang`, `sichuan-peppercorns`, `cornstarch` | O; Ve* | Ground pork is missing; beef or turkey work. Ve*: mushrooms |
| `cn-kung-pao` | Kung pao chicken or tofu | protein: `@poultry` / `tofu-firm`; nuts: `peanuts-dry-roasted`; veg: `@bell-pepper` / `zucchini`; rice: `@rice` | `soy-sauce`, `rice-vinegar`, `dried-red-chilies`, `sichuan-peppercorns`, `cornstarch` | O; Ve* | |
| `cn-garlic-greens` | Garlic stir-fried greens | greens: `cabbage` / `@spinach` / `kale`; aromatic: `garlic`; fat: `canola-oil` | `soy-sauce` (opt) | Ve | Bok choy and gai lan are missing |
| `cn-lo-mein` | Lo mein-style noodles | noodles: `pasta-enriched`; protein: `@poultry` / `tofu-firm` / `shrimp-frozen`; veg: `cabbage` / `carrots` / `@mushrooms` / `@bell-pepper` | `soy-sauce`, `oyster-sauce`, `sesame-oil` | O, P, Ve | Spaghetti stands in for egg noodles. Label it "lo mein-style (with spaghetti)" |
| `cn-congee` | Congee | rice: `white-rice-enriched`; topping: `eggs` / `@poultry`; greens?: `@spinach` | `ginger-ground`, `soy-sauce`, `sesame-oil` | O, V | |
| `cn-steamed-fish` | Steamed fish with soy | fish: `@whitefish`; aromatic: `garlic`; rice: `@rice`; greens?: `@spinach` / `cabbage` | `soy-sauce`, `ginger-ground`, `sesame-oil` | P | The classic version uses fresh ginger and scallion (missing), so it's weaker today |

### 6.11 Japanese & Korean (`japanese-korean`): 10 dishes

| id | Dish | origin | Roles | Pantry | Patterns | Notes |
|---|---|---|---|---|---|---|
| `jk-teriyaki-bowl` | Teriyaki bowl | japanese | protein: `@poultry` / `tofu-firm`; rice: `@rice`; veg: `broccoli-frozen` / `carrots` / `edamame-frozen` | `soy-sauce`, `mirin`, `ginger-ground` | O; Ve* | Salmon fillet is missing |
| `jk-oyakodon` | Oyakodon | japanese | meat: `@poultry`; egg: `eggs`; onion: `onions`; rice: `white-rice-enriched` | `soy-sauce`, `mirin`, `dashi-granules` (opt) | O | |
| `jk-miso-soup` | Miso soup with tofu | japanese | tofu: `tofu-firm`; greens?: `@spinach` / `@mushrooms` | `miso`, `dashi-granules` (opt) | Ve (no dashi), P | Wakame and scallion are missing. Side dish |
| `jk-curry-rice` | Japanese curry rice | japanese | protein: `@poultry` / `@ground-meat` / `tofu-firm`; veg: `potatoes` + `carrots` + `onions`; rice: `@rice` | `japanese-curry-roux` (or `curry-powder` + `all-purpose-flour`) | O; Ve* | Roux is high in sodium and contains wheat. The scratch-roux route is lower in sodium |
| `jk-edamame` | Edamame (snack) | japanese | beans: `edamame-frozen`; salt: `salt-iodized` | — | Ve | Snack only. It does not count as a complete dish |
| `jk-tamagoyaki` | Rolled omelet (tamagoyaki / gyeran-mari) | both | egg: `eggs`; veg?: `carrots` / `onions` / `@spinach` | `soy-sauce`, `mirin` | V | |
| `jk-bibimbap` | Bibimbap | korean | rice: `@rice`; protein: `@ground-meat` / `tofu-firm`; veg: `@spinach` + `carrots` / `@mushrooms` / `zucchini`; egg?: `eggs` | `gochujang`, `sesame-oil`, `soy-sauce` | O, V; Ve* | Bean sprouts are missing |
| `jk-bulgogi-bowl` | Ground-beef bulgogi bowl | korean | meat: `ground-beef-90` / `tempeh`; rice: `@rice`; veg: `onions` / `carrots`; wrap?: `romaine` | `soy-sauce`, `sesame-oil`, `gochugaru` | O; Ve* | Thin-sliced beef is missing; the ground-beef version is a common US home adaptation. Label it "-style" |
| `jk-dubu-jorim` | Braised tofu (dubu jorim) | korean | tofu: `tofu-firm`; aromatic: `garlic` + `onions`; rice: `@rice` | `soy-sauce`, `gochugaru`, `sesame-oil` | Ve | |
| `jk-yakisoba` | Yakisoba-style noodles | japanese | noodles: `pasta-enriched`; protein: `pork-loin-chops` / `@poultry` / `tofu-firm`; veg: `cabbage` + `carrots` / `onions` | `worcestershire`, `soy-sauce`, `ketchup` | O; Ve* | Spaghetti stands in for yakisoba noodles (label it "-style"). Use soy-only sauce for vegan, since Worcestershire contains anchovy |

### 6.12 Southeast Asian (`southeast-asian`): 9 dishes

| id | Dish | origin | Roles | Pantry | Patterns | Notes |
|---|---|---|---|---|---|---|
| `sea-chicken-adobo` | Chicken adobo | filipino | protein: `@poultry` / `tofu-firm`; aromatic: `garlic` + `onions`; rice: `@rice` | `soy-sauce`, `vinegar-white`, `bay-leaves`, `black-pepper` | O; Ve* | Ve*: adobong tokwa (tofu adobo) |
| `sea-pad-kra-pao` | Thai basil stir-fry (pad kra pao) | thai | protein: `@ground-meat` / `@poultry` / `tofu-firm`; veg: `green-beans-frozen` / `@bell-pepper`; rice: `@rice`; egg?: `eggs` | `fish-sauce`, `oyster-sauce`, `soy-sauce` | O; Ve* | Holy or Thai basil is missing, so it reads "-style". Ve*: tofu with soy sauce instead of fish sauce |
| `sea-gado-gado` | Gado-gado | indonesian | veg: `potatoes` / `cabbage` / `green-beans-frozen` / `cucumber`; protein: `@soy-protein` / `eggs`; sauce: `peanut-butter` | `kecap-manis`, `sambal-oelek`, `lime-juice` | V; Ve (no egg) | An unusually good fit for Kirby's foods |
| `sea-tempe-orek` | Sweet-soy tempeh (tempe orek) | indonesian | tempeh: `tempeh`; veg?: `green-beans-frozen`; rice: `@rice` | `kecap-manis`, `sambal-oelek` | Ve | |
| `sea-peanut-noodles` | Peanut noodles | thai-american | noodles: `@pasta`; sauce: `peanut-butter`; protein?: `@poultry` / `tofu-firm`; veg: `cabbage` / `carrots` / `cucumber` | `soy-sauce`, `rice-vinegar`, `sriracha` | O; Ve | An American-Thai dish; honest with pasta |
| `sea-khao-pad` | Thai fried rice (khao pad) | thai | rice: `white-rice-enriched`; egg: `eggs`; protein?: `@poultry` / `shrimp-frozen` / `tofu-firm`; veg: `onions` / `tomatoes-fresh` / `cucumber` | `fish-sauce`, `soy-sauce`, `lime-juice` | O, P; V* | V*: soy sauce instead of fish sauce |
| `sea-larb` | Larb lettuce cups | lao-thai | meat: `@ground-meat` / `tofu-firm`; wrap: `romaine`; veg: `onions` / `cucumber`; rice: `white-rice-enriched` (toasted rice powder and side) | `fish-sauce`, `lime-juice`, `red-pepper-flakes` | O; Ve* | Mint and cilantro are missing, so it reads "-style" |
| `sea-com-ga` | Vietnamese-style chicken and rice | vietnamese | protein: `@poultry` / `@soy-protein`; rice: `@rice`; pickle: `carrots` + `cucumber`; greens?: `romaine` | `fish-sauce`, `rice-vinegar`, `lime-juice` | O; Ve* | Herbs and rice noodles (for bún) are missing |
| `sea-pancit-canton` | Pancit canton-style noodles | filipino | noodles: `pasta-enriched`; protein: `@poultry` / `shrimp-frozen` / `tofu-firm`; veg: `cabbage` + `carrots` | `soy-sauce`, `oyster-sauce`, `bouillon` | O, P; Ve* | Canton (wheat) noodles are missing; spaghetti is the closest match |

**Totals:** 11 + 9 + 11 + 9 + 11 + 9 + 7 + 11 + 10 + 10 + 9 = **107 rows**. Of these, 104 count as complete dishes; the 3 side or snack rows (`sa-raita`, `jk-edamame`, `jk-miso-soup`) don't.

### 6.13 Blocked dishes and the foods we'd need

These are well-known everyday dishes whose **signature** ingredient is not in `foods.v1.json`. They should not ship until the food exists. No food ids are invented here: the "missing food" column uses plain names.

| Cuisine | Blocked dish | Missing signature food(s) |
|---|---|---|
| american-classics | Pot roast | Beef chuck roast |
| american-classics | Cornbread; grits | Cornmeal / grits |
| american-classics | BLT | Bacon |
| southern-soul | Hoppin' John; black-eyed pea salad | Black-eyed peas |
| southern-soul | Gumbo | Okra, celery, andouille |
| southern-soul | Shrimp and grits | Grits (cornmeal) |
| southern-soul | Fried catfish | Catfish, cornmeal |
| mexican-tex-mex | Pozole | Hominy |
| mexican-tex-mex | Tamales, sopes, homemade tortillas | Masa harina |
| mexican-tex-mex | Burritos, quesadillas | Flour tortillas |
| mexican-tex-mex | Guacamole and pico de gallo (full) | Limes, cilantro, jalapeño |
| mexican-tex-mex | Chiles rellenos | Poblano peppers |
| caribbean-latin | Jamaican rice and peas | Coconut milk |
| caribbean-latin | Tostones, maduros, mangú | Plantains |
| caribbean-latin | Sancocho | Yuca, plantain, corn on the cob |
| caribbean-latin | Arroz con gandules | Pigeon peas |
| caribbean-latin | Pupusas, arepas | Masa harina, masarepa |
| caribbean-latin | Pabellón criollo | Plantain, flank steak |
| italian | Pizza | Flour and yeast (dough) |
| italian | Risotto | Arborio rice, parmesan |
| italian | Polenta | Cornmeal |
| italian | Eggplant parmesan | Eggplant, parmesan |
| italian | Pesto pasta | Basil, parmesan, pine nuts |
| mediterranean-middle-eastern | Tabbouleh | Parsley, lemons |
| mediterranean-middle-eastern | Falafel | Parsley and/or cilantro |
| mediterranean-middle-eastern | Greek salad, spanakopita | Feta (and phyllo) |
| mediterranean-middle-eastern | Baba ganoush, imam bayildi | Eggplant |
| mediterranean-middle-eastern | Pita sandwiches | Pita |
| west-african-ethiopian | Red-red | Black-eyed peas, plantain, palm oil |
| west-african-ethiopian | Egusi soup | Egusi (melon) seeds |
| west-african-ethiopian | Fufu, eba | Cassava, yam or plantain flour |
| west-african-ethiopian | Shiro | Chickpea flour |
| west-african-ethiopian | Injera (with any wot) | Teff flour |
| south-asian | Aloo gobi, gobi manchurian | Cauliflower |
| south-asian | Baingan bharta | Eggplant |
| south-asian | Palak or matar paneer | Paneer |
| south-asian | Roti, chapati, paratha | Atta (whole-wheat flour) |
| south-asian | Coconut curries, thoran | Coconut milk, grated coconut, curry leaves |
| south-asian | Moong dal, sprouted moong | Mung beans |
| chinese | Dumplings | Dumpling wrappers, ground pork |
| chinese | Bok choy stir-fry | Bok choy |
| chinese | Scallion pancakes | Scallions, flour |
| chinese | Lo mein with egg noodles (non-"style") | Egg noodles |
| japanese-korean | Onigiri, kimbap | Nori |
| japanese-korean | Kimchi fried rice, kimchi jjigae | Kimchi |
| japanese-korean | Japchae | Sweet-potato glass noodles |
| japanese-korean | Ramen, udon | Ramen or udon noodles |
| japanese-korean | Salmon teriyaki, grilled mackerel | Salmon fillet, mackerel |
| japanese-korean | Soondubu jjigae | Silken tofu, kimchi |
| southeast-asian | Thai green or red curry | Coconut milk |
| southeast-asian | Pho, bún, pad thai | Rice noodles, bean sprouts, limes, fresh herbs |
| southeast-asian | Sinigang | Tamarind, daikon |
| southeast-asian | Tinola | Fresh ginger, green papaya or chayote |
| southeast-asian | Lumpia | Spring roll wrappers |
| southeast-asian | Ginisang monggo | Mung beans |

**Foods we'd need, ranked by how many blocked dishes and "-style" stand-ins they fix.** Promoting them means a new food entry with an fdcId, price and caps, which is outside this doc. FoodData Central has SR Legacy or Foundation entries for most of these; confirm each id at ingest.

| Rank | Food (plain name) | Unblocks | Note |
|---|---|---|---|
| 1 | Coconut milk, canned (lite) | Thai curries, rice and peas, South Indian curries | High in saturated fat; lite cans halve it. Caps needed |
| 2 | Limes (fresh) | Guacamole, pico, larb, nuoc cham, ceviche-style dishes | Bottled `lime-juice` covers flavour today; fresh limes add vitamin C |
| 3 | Fresh ginger | Every Chinese, Japanese, Korean, Southeast Asian and Indian dish, with better fidelity | Tiny grams; could also stay in the pantry kit |
| 4 | Scallions | Chinese, Japanese, Korean, Southeast Asian and Mexican toppings; scallion pancakes | Cheap, perishable |
| 5 | Cilantro (and parsley) | Mexican, Middle Eastern, Southeast Asian and Indian dishes; tabbouleh, falafel | Fresh herbs, short shelf life |
| 6 | Rice noodles | Pho, pad thai, bún, pancit bihon | Removes "-style" from several dishes |
| 7 | Plantains | Tostones, maduros, mangú, sancocho, red-red | Potassium-rich and cheap |
| 8 | Black-eyed peas, dry | Hoppin' John, red-red, Southern peas | Same nutrient class as other legumes |
| 9 | Cauliflower, frozen | Aloo gobi, gobi dishes, roasted vegetables | |
| 10 | Eggplant | Baingan bharta, baba ganoush, eggplant parmesan, Chinese eggplant | |
| 11 | Kimchi | Korean staples; adds a fermented food | High sodium, so it must be capped |
| 12 | Masa harina | Tamales, sopes, pupusas, homemade tortillas | |
| 13 | Feta | Greek salad, spanakopita | High sodium |
| 14 | Paneer | Paneer curries | |
| 15 | Cornmeal / grits | Cornbread, grits, polenta, catfish | |
| 16 | Flour tortillas; pita | Burritos, quesadillas; pita sandwiches | |
| 17 | Bok choy / napa cabbage | Chinese and Korean greens | |
| 18 | Mung beans | Moong dal, ginisang monggo | |
| 19 | Nori | Onigiri, kimbap | Iodine-rich, so iodine caps needed |
| 20 | Okra, celery, jalapeño, poblano | Gumbo, the trinity, salsas, rellenos | |

## 7. Honest limits

### 7.1 How well each cuisine is served today

| Cuisine | Buildable dishes | Fidelity | Main gaps |
|---|---|---|---|
| American classics | 11 | **Good** | Buns, celery, bacon, cornmeal |
| Italian | 11 | **Good** | Parmesan, ricotta (cottage stands in), eggplant, fresh basil |
| Mexican & Tex-Mex | 11 | **Good** | Limes, cilantro, jalapeño, flour tortillas, masa, hominy |
| Mediterranean & Middle Eastern | 9 | **Good** | Parsley, feta, eggplant, pita, fresh lemons |
| Southern & soul food | 9 | **Good–fair** | Black-eyed peas, okra, cornmeal/grits, smoked meats, celery |
| Indian & South Asian | 11 | **Fair** | Cauliflower, eggplant, paneer, atta, cilantro, fresh ginger, coconut, mung dal |
| Chinese | 10 | **Fair** | Fresh ginger, scallions, bok choy, noodles, ground pork |
| West African & Ethiopian | 7 | **Fair** | Black-eyed peas, plantains, palm oil, cassava, teff; the berbere price |
| Caribbean & Latin American | 9 | **Fair–poor** | Plantains, yuca, coconut milk, pigeon peas, masa |
| Japanese & Korean | 10 | **Fair–poor** | Nori, kimchi, scallions, noodles, fresh fish fillets; several dishes are "-style" |
| Southeast Asian | 9 | **Poor** | Coconut milk, rice noodles, limes, fresh herbs (basil, cilantro, mint), lemongrass; 4 of 9 dishes are "-style" |

### 7.2 Other limits to state plainly

- **Stand-ins.** Spaghetti for Asian noodles, tofu for paneer, cottage cheese for ricotta and tilapia for catfish are common US home substitutions, but they aren't the dish.
  - The dish name must carry "-style" or "(with spaghetti)" whenever a role is filled only by a stand-in (§8.3).
  - The "Hide" action lets users drop any dish that misses the mark.
- **Kits cost money up front.** Several kits are $25–45 one-time if bought from scratch, more than a lean weekly basket. That is a real barrier for the budget-minded audience (SPEC §1.5).
  - Mitigations: the "you may already have these" ticks; the Basics kit; and showing the kit total separately so it never "breaks" the weekly budget.
  - Specialty items are marked (opt) where a supermarket swap exists: `berbere`, `sichuan-peppercorns`, `gochugaru`, `chili-powder-kashmiri`.
- **Sodium.** Asian and Caribbean kits rely on high-sodium sauces and seasoned salts. With the 2,300 mg/day cap, a week heavy in stir-fries can use a large share of the sodium budget on soy sauce alone. The reservation in §5.3 makes that visible. Defaults should be reduced-sodium versions, and the report should say so.
- **Fresh herbs and aromatics.** These are the biggest fidelity gap across six cuisines. They are cheap but perishable, which conflicts with the shelf-life logic (SPEC §5.9). They may fit better as an optional "fresh garnish" line than as optimized foods.
- **Cooking skill is not modelled.** The dish list mixes 10-minute dishes (tomato and egg, tacos) with longer ones (doro wat, meatloaf). The v1.5 kitchen filter (SPEC §1.4) would need a `prep` tag per dish.
- **Grain of the taxonomy.** Some cooks will find their cuisine split oddly or missing: Eastern European, Korean apart from Japanese, Central American apart from Caribbean.
  - The `origin` subtag on each dish allows splitting chips later without breaking saved profiles. Old ids map to the union of the new ones.

### 7.3 What would fix it, in order

1. **Add the top 10 foods in §6.13** (coconut milk through eggplant). That unblocks about 25 dishes and removes most "-style" labels in Southeast Asian, Caribbean and South Asian cooking.
2. **Promote `tomato-paste` to a food,** and consider promoting fresh ginger. Both are already near-universal across cuisines.
3. **Price the pantry list properly** through the existing price pipeline. BLS covers flour and sugar; the rest needs Kirby-observed or user prices (SPEC §3.2).
4. **Verify the sodium per use** of each high-sodium pantry item against FDC or labels, and store it with provenance like any food.
5. **Have a cook from each cuisine review the dish list and the stand-in labels** before release. This is the same "a person checks it" principle as SPEC §7.3, applied to cultural accuracy.

## 8. Notes for the engineer

### 8.1 Data shapes (proposal)

```ts
type CuisineId =
  | "american-classics" | "southern-soul" | "mexican-tex-mex" | "caribbean-latin" | "italian"
  | "mediterranean-middle-eastern" | "west-african-ethiopian" | "south-asian" | "chinese"
  | "japanese-korean" | "southeast-asian";

interface Cuisine { id: CuisineId; label: string; hint: string; order: number; kit: PantryId[]; optionalKit: PantryId[] }

interface DishRole { role: string; anyOf: FoodId[]; allOf?: FoodId[]; optional?: boolean; standIn?: FoodId[] }
interface Dish {
  id: string; name: string; cuisine: CuisineId; origin?: string;    // e.g. "korean", "filipino"
  roles: DishRole[];                                                  // 2–5
  pantry: Array<{ id: PantryId; optional?: boolean; perServing?: { amount: number; unit: "tsp" | "tbsp" | "cup" } }>;
  patterns: Pattern[];                                                // with default roles
  swaps?: Partial<Record<Pattern, { role: string; anyOf: FoodId[]; pantry?: PantryId[] }>>;
  kind: "dish" | "side" | "snack";                                    // sides/snacks never count toward "complete dishes"
}

interface PantryItem {
  id: PantryId; name: string; packageLabel: string;
  price: { lo: number; hi: number; source: "estimate" | "bls" | "observed"; observedDate?: string };
  sodium: "high" | "moderate" | "low"; sodiumMgPerUse?: { mg: number; per: string; provenance: Provenance };
  addedSugar?: boolean; allergens: Allergen[]; patternOk: Pattern[];
  alternatives?: Partial<Record<Pattern, PantryId>>;                  // e.g. fish-sauce → soy-sauce for V/Ve
}

// Profile additions
cuisines: CuisineId[] | "anything";          // default "anything"
cuisineLean: "light" | "moderate" | "strong"; // default "moderate", set in Adjust
hiddenDishIds: string[];
pantryOwned: PantryId[];                      // ticks on the kit checklist
```

### 8.2 Engine coupling

The existing preference stage is the right place, because it is tie-break weighting only:

- **Food-level lean (all stops).** Foods that appear in any role of a selected cuisine's dishes get a `-w_food` term on `y_f`, with the same mechanism and scale as form preferences (`-0.25`).
- **Dish completion (Moderately and Strongly).**
  - Add a binary `z_d` per eligible dish: the dish fits the user's pattern and allergens, isn't hidden, and its cuisine is selected.
  - For each required role r, `z_d ≤ Σ_{f ∈ anyOf_r} y_f`, and for each `allOf` member, `z_d ≤ y_f`.
  - Reward `-w_dish · z_d`. *Strongly* adds `Σ z_d ≥ 2`, made elastic.
  - This adds about 10–60 binaries, which is small next to the food set. Optional roles get no constraint and a small reward.
- **Preserving the "complete dish" promise.** A food chosen at a token amount shouldn't count as filling a role. Each role needs a minimum amount (the food's `minServingG`, or a per-role `minG`), applied when matching after the solve.
- **Matrix (SPEC §5.8).** Cuisine is **not** a matrix axis. It acts like liked foods in runtime step 1: add the top staples of the selected cuisines to the adapted set, then let steps 2–3 run. No cache change is needed.
- **The report's dish list** comes from a post-solve matcher, not from the MIP variables, so it also works in the fixed-set LP fallback.
  - It shows at most 6 dishes, preferring selected cuisines, then the fewest pantry items not yet owned, then variety across cuisines.
  - It never assigns days.
- **Sodium and sugar reservations** follow §5.3.

### 8.3 Naming stand-ins

If every food filling a role is listed in that role's `standIn[]`, the display name gets "-style", or a parenthetical for noodles ("lo mein-style (with spaghetti)"). Current stand-ins:
- `pasta-enriched` for egg, canton, yakisoba and rice noodles
- `tofu-firm` for paneer
- `cottage-cheese-1pct` for ricotta
- `ground-beef-90` for thin-sliced beef or ground pork
- `@whitefish` for catfish
- `pumpkin-canned` for calabaza
- `@bread` for pita, injera and roti

## 9. Sources

Competitor and popularity findings came from web search result pages and help-centre snippets, as noted in §4.6. Several hosts could not be fetched directly from this environment (for example the Yummly web host). Pantry prices and sodium figures in §5 are labelled estimates or approximations and are not drawn from these sources.

- [S1] YouGov, "America's favorite foods around the world" (US results of the 24-market cuisine study): https://yougov.com/en-us/articles/22648-americas-favorite-foods-around-world
- [S2] YouGov, "Italian cuisine is the world's most popular": https://yougov.com/en-gb/articles/22632-italian-cuisine-worlds-most-popular
- [S3] The Takeout, "What does 'Asian' even mean on a food label?": https://thetakeout.com/what-does-asian-even-mean-on-a-food-label-1848880770
- [S4] The New Gastronome, on "pan-Asian" as a category: https://thenewgastronome.com/?p=4075
- [S5] Refinery29, "Why the Asian-American food movement complicates what we think about authenticity" (2019): https://refinery29.com/en-us/2019/05/232632/asian-american-fusion-restaurants
- [S6] Samsung US support, "Get recipes and plan meals on your Family Hub smart fridge": https://www.samsung.com/us/support/answer/ANS10006833/
- [S7] Mealime support, "Choosing your dislikes": https://support.mealime.com/article/60-choose-your-dislikes
- [S8] Mealime support, "Update your eating preferences": https://support.mealime.com/article/43-i-do-i-change-my-eating-preferences
- [S9] Mealime support, "Getting Started Guide": https://support.mealime.com/article/151-getting-started-guide
- [S10] Eat This Much blog, "Tutorial #1: Set your weight goal and personalize your food preferences": https://blog.eatthismuch.com/eat-this-much-tutorial-1-set-your-weight-goal-and-personalize-your-food-preferences/
- [S11] Business Insider India, on PlateJoy's questionnaire: https://www.businessinsider.in/Your-insurance-might-cover-this-healthy-meal-plan-service---here's-how-PlateJoy-Health-works/Once-registered-head-to-your-new-landing-page/slideshow/67747818.cms
- [S12] Cool Mom Picks, on Yummly taste preferences (2010; may be out of date): https://coolmompicks.com/blog/2010/07/05/picky-people-holla-cook-with-yummly
- [S13] Microsoft Store listing for Yummly ("favorite cuisines"): https://www.microsoft.com/nb-no/p/yummly/9nblggh3v9bh
- [S14] Samsung Australia support, "Find recipes and plan meals on your Family Hub fridge": https://www.samsung.com/au/support/home-appliances/find-recipes-and-plan-meals-on-your-family-hub-fridge/
