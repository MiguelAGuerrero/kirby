import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cats import CATS
P = json.load(open('pairs_auto.json')); NH = json.load(open('nhanes_counts.json')); AH = json.load(open('ahn_counts.json'))
OUT = sys.argv[1]
STARCH = {"rice","bread","pasta","cereal","tortillas","oats","grain-salad-grains","potatoes","sweet-potatoes"}
ANIMAL = {"poultry","beef","pork","deli-meat","liver","canned-tuna","oily-fish","white-fish","shrimp"}
FAT = {"olive-oil","vegetable-oil","butter"}
keep = [e for e in P if abs(e['weight']) >= 0.15 or abs(e.get('breakfast', 0)) >= 0.3 or abs(e.get('main', 0)) >= 0.3]
for e in keep:
    for g in (STARCH, ANIMAL, FAT):
        if e['a'] in g and e['b'] in g and e['weight'] < 0: e['note'] = "same role: alternatives, not a clash"
JUDG = [
 ("liver","aromatics",0.6,"liver and onions; too rare in both datasets to measure (32 NHANES meals with liver)"),
 ("whey","milk",0.7,"protein shake base"),("whey","oats",0.5,"stirred into oatmeal / overnight oats"),
 ("whey","bananas",0.6,"shake/smoothie fruit"),("whey","berries",0.6,"shake/smoothie fruit"),
 ("whey","yogurt",0.4,"stirred into yogurt"),("whey","peanut-butter",0.4,"shake add-in"),
]
SAVORY = ["poultry","beef","pork","deli-meat","canned-tuna","oily-fish","white-fish","shrimp","beans","lentils-peas","rice","pasta","tortillas","potatoes","aromatics","broccoli","cooking-greens","tomatoes","lettuce"]
JUDG += [("whey", s, -0.5, "unflavored powder is a shake ingredient; not eaten with savory foods") for s in SAVORY]
share = {c: round(NH['breakfast']['single'].get(c, 0) / NH['all']['single'][c], 2) for c in CATS if NH['all']['single'].get(c, 0) >= 30}
order = {c: i for i, c in enumerate(CATS)}
for e in keep:
    if order[e['a']] > order[e['b']]: e['a'], e['b'] = e['b'], e['a']
keep.sort(key=lambda e: (order[e['a']], -e['weight'], order[e['b']]))
fmt = lambda v: ('%.2f' % v).rstrip('0').rstrip('.') if v not in (0,) else '0'
L = []
w = L.append
w("""# Pairing weights for "Build a meal" (SPEC §5.19): how strongly two foods go together IN THE SAME MEAL.
# Research and method: docs/research/pairings.md. Not wired into the engine yet (src/app/asyougo.ts `buildMeal`).
#
# METHOD (summary)
#   Primary evidence is what Americans actually eat together at one eating occasion: What We Eat in America /
#   NHANES 2015-2016 and 2017-2018 individual-foods files (day 1 and day 2 recalls, adults 18+, reliable recalls
#   only). A "meal" is one person's foods sharing an eating-occasion name and start time; only breakfast/brunch and
#   lunch/dinner/supper occasions are used (snacks and drinks are excluded). Every NHANES food code is mapped to the
#   Kirby categories below by its description (mixed dishes map to several: "Pasta with tomato-based sauce and meat"
#   -> pasta, tomatoes, beef); sweets, snacks, beverages other than milk/juice, infant and baby foods are excluded.
#   For each pair of categories, co-occurrence is scored with normalized pointwise mutual information (NPMI, -1..1;
#   0 = eaten together exactly as often as chance, <0 = less often than chance):
#       NPMI = ln(p(a,b) / (p(a) p(b))) / -ln p(a,b),   p(a,b) smoothed with +0.5 meal
#       weight = clamp(NPMI / 0.30, -1, 1) * m / (m + 10),  m = max(observed, expected co-occurring meals)
#   NPMI 0.30 is about the 95th percentile of measurable pairs; the m/(m+10) factor shrinks thinly supported pairs
#   toward 0. A pair is only scored when at least 5 co-occurring meals are expected by chance or at least 10 are
#   observed; otherwise it is left out (= unknown, treat as 0).
#   Secondary evidence is dish-level co-occurrence in 56,498 published recipes (Ahn et al. 2011), scored the same way
#   after dropping dessert and baking recipes (any with vanilla, cocoa or gelatin, or with wheat+butter+egg).
#   It is (a) averaged with the NHANES weight for pairs with a cooking fat or onion/garlic (cooked INTO dishes, which
#   NHANES descriptions under-report), and (b) used at half strength where NHANES cannot judge a pair.
#   Pairs with |weight| < 0.15 and no context weight of 0.3 or more are omitted as neutral.
#   Weights are rounded to 0.05.
#
# FIELDS (pairs)
#   a, b        category names (see `categories`; a category maps onto food ids in public/data/foods.v1.json)
#   weight      -1..1, all meals. Positive = traditionally eaten together; negative = eaten together less than chance
#               (a clash, or two alternatives for the same role: see note)
#   breakfast   same score computed within breakfast/brunch occasions only (present when measurable there)
#   main        same score within lunch/dinner/supper occasions only (present when measurable there)
#               Context weights are conditional on the meal type: "eggs+potatoes" is 0 overall, 0.9 at breakfast,
#               -0.2 at dinner. Prefer the context weight when the meal type is known.
#   recipe      the Ahn et al. recipe (same-dish) weight, for reference, when measurable
#   source      nhanes-wweia | ahn2011 | nhanes-wweia+ahn2011 (averaged) | kirby-judgment
#   n, exp      co-occurring meals (or recipes, for ahn2011) observed, and expected by chance
#   note        optional
#
# Regenerate: docs/research/pairings/ (Python; needs the NHANES XPT files and the Ahn CSV named in `sources`).
""")
w("sources:")
SRC = [
 ("nhanes-wweia", "What We Eat in America, NHANES 2015-2016 and 2017-2018: Individual Foods files, day 1 and day 2 (DR1IFF_I, DR2IFF_I, DR1IFF_J, DR2IFF_J), with food descriptions (DRXFCD_I, DRXFCD_J) and demographics (DEMO_I, DEMO_J)",
  "https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2017/DataFiles/DR1IFF_J.htm",
  ["https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2015/DataFiles/DR1IFF_I.htm"],
  "One record per food or beverage a participant reported for the recall day, with the USDA food code (DR1IFDCD), the eating occasion's name (DR1_030Z: 1 breakfast, 2 lunch, 3 dinner, 4 supper, 5 brunch, 6 snack, ...; Spanish names 10-19) and start time (DR1_020), and the recall status (DR1DRSTZ = 1: reliable and met the minimum criteria). Supports every nhanes-wweia weight: co-occurrence of Kirby food categories within %d adult meals (%d breakfast/brunch, %d lunch/dinner/supper) from %d adult recall days." % (NH['all']['n'], NH['breakfast']['n'], NH['main']['n'], NH['adult_recall_days']),
  True, "Opened both cycles' DR1IFF documentation pages on 2026-12-04 and confirmed the variables and codes above; downloaded the XPT files from wwwn.cdc.gov the same day (sha256 in docs/research/pairings.md). Counts are unweighted (sample associations, not national estimates)."),
 ("ahn2011", "Ahn Y-Y, Ahnert SE, Bagrow JP, Barabasi A-L. Flavor network and the principles of food pairing. Scientific Reports 2011;1:196. doi:10.1038/srep00196",
  "https://pmc.ncbi.nlm.nih.gov/articles/PMC3240947/", ["https://doi.org/10.1038/srep00196"],
  "56,498 recipes from allrecipes.com, epicurious.com and menupan.com, grouped into regional cuisines, published as Supplementary Dataset 2 (one recipe per line: cuisine, ingredients). Supports the recipe (same-dish) co-occurrence weights.",
  True, "Opened the PMC full text on 2026-12-04 and confirmed authors, DOI and the 56,498-recipe, three-repository dataset. The publisher's file (PMC and static-content.springer.com) was blocked by a CAPTCHA/proxy, so srep00196-s3.csv was taken from a public mirror (github.com/lingcheng99/Flavor-Network, data/srep00196-s3.csv, sha256 34dfbe5c...0ccba1); it has the paper's header and exactly 56,498 recipes, matching the paper."),
 ("shea2023", "Shea K, Rogers G, Barger K. Using network analysis to explore differences in dietary intakes across older adulthood. Innovation in Aging 2023;7(Suppl 1):90. doi:10.1093/geroni/igad104.0291",
  "https://pmc.ncbi.nlm.nih.gov/articles/PMC10737551/", [],
  "Precedent for the method: mutual information over NHANES 2015-2016 and 2017-March 2020 intakes to infer which WWEIA food groups are co-consumed (e.g. fruit with dairy). Method support only; no weight is taken from it.",
  True, "Opened 2026-12-04; conference abstract only, not a full paper."),
 ("bouma2009", "Bouma G. Normalized (pointwise) mutual information in collocation extraction. Proceedings of the Biennial GSCL Conference 2009",
  "https://svn.spraakdata.gu.se/repos/gerlof/pub/www/Docs/npmi-pfd.pdf", [],
  "Defines NPMI = PMI / -ln p(x,y), bounded -1 (never together) .. 0 (independent) .. 1 (always together). Method citation for the score.",
  False, "Not opened: the host was unreachable from this environment. Title and venue seen only in a secondary listing. Open and confirm the definition before a strict build relies on it."),
]
for sid, title, url, alt, claim, ver, cav in SRC:
    w(f"  - id: {sid}")
    w(f"    title: {json.dumps(title)}")
    w(f"    url: {url}")
    if alt: w(f"    alsoAt: [{', '.join(alt)}]")
    w(f"    supports: {json.dumps(claim)}")
    w(f"    verified: {'true' if ver else 'false'}")
    w(f"    caveat: {json.dumps(cav)}")
w("  - id: kirby-judgment")
w('    title: "Kirby judgment (no measured source)"')
w('    supports: "Pairs neither dataset can measure: whey protein powder (not in the mapped NHANES groups) and liver with onions (too rare). Weights are deliberately moderate."')
w("    verified: false")
w("")
w("# Category -> Kirby food ids. Every id in public/data/foods.v1.json is in exactly one category.")
w("# `salt` (a seasoning, unmeasured) and `whey` have no measured pairs; buildMeal should not pick salt as a partner.")
w("categories:")
for c, ids in CATS.items(): w(f"  {c}: [{', '.join(ids)}]")
w("")
w("# Share of each category's NHANES meals that were breakfast/brunch (categories with 30+ meals). Use it to tell")
w("# breakfast-style foods (oats 0.89, cereal 0.86, orange juice 0.72) from savory-main ones (pasta 0.04, lettuce 0.03).")
w("mealStyle:")
w("  breakfastShare: {" + ", ".join(f"{c}: {fmt(v)}" for c, v in share.items()) + "}")
w("")
w("pairs:")
def line(e):
    ks = ['a','b','weight','breakfast','main','recipe','source','n','exp','note']
    parts = []
    for k in ks:
        if k not in e: continue
        v = e[k]
        if isinstance(v, float): v = fmt(v)
        elif k == 'note': v = json.dumps(v)
        parts.append(f"{k}: {v}")
    return "  - { " + ", ".join(parts) + " }"
cur = None
for e in keep:
    if e['a'] != cur:
        cur = e['a']; w(f"  # --- {cur}")
    w(line(e))
w("  # --- kirby-judgment")
for a, b, wt, note in JUDG:
    w(line({'a': a, 'b': b, 'weight': float(wt), 'source': 'kirby-judgment', 'note': note}))
open(OUT, 'w').write("\n".join(L) + "\n")
print(len(keep), 'measured +', len(JUDG), 'judgment pairs')
