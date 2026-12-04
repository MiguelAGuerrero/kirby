import itertools, collections, json, math
AHN = {
 "poultry": ["chicken","turkey"], "beef": ["beef","roasted_beef","raw_beef"], "pork": ["pork","roasted_pork"],
 "deli-meat": ["ham"], "liver": ["beef_liver","liver","chicken_liver","pork_liver"], "eggs": ["egg"],
 "canned-tuna": ["tuna"], "oily-fish": ["salmon","smoked_salmon","mackerel","herring"],
 "white-fish": ["cod","haddock","catfish","fish"], "shrimp": ["shrimp","prawn"], "milk": ["milk"],
 "yogurt": ["yogurt"], "cheese": ["cheddar_cheese","mozzarella_cheese","cheese","parmesan_cheese","swiss_cheese","provolone_cheese","romano_cheese"],
 "cottage-cheese": ["cottage_cheese"], "beans": ["black_bean","kidney_bean","red_kidney_bean","red_bean"],
 "chickpeas": ["chickpea"], "lentils-peas": ["lentil"], "soy": ["soybean"], "peanut-butter": ["peanut_butter"],
 "peanuts": ["peanut","roasted_peanut"], "tree-nuts": ["almond","walnut","pecan","cashew","hazelnut","macadamia_nut","pistachio"],
 "oats": ["oat","oatmeal"], "rice": ["rice","brown_rice"], "bread": ["bread","white_bread","wheat_bread","rye_bread"],
 "pasta": ["macaroni","egg_noodle"], "cereal": ["cereal","corn_flake"], "grain-salad-grains": ["barley","buckwheat"],
 "potatoes": ["potato","baked_potato"], "sweet-potatoes": ["sweet_potato","yam"], "cabbage": ["cabbage","sauerkraut"],
 "carrots": ["carrot"], "aromatics": ["onion","garlic"], "broccoli": ["broccoli"], "cooking-greens": ["kale"],
 "lettuce": ["lettuce"], "bell-peppers": ["bell_pepper","green_bell_pepper"], "tomatoes": ["tomato"], "pumpkin": ["pumpkin"],
 "peas": ["pea"], "zucchini": ["zucchini"], "cucumber": ["cucumber"], "mushrooms": ["mushroom","shiitake"],
 "avocado": ["avocado"], "bananas": ["banana"], "apples": ["apple"], "oranges": ["orange","mandarin","tangerine"],
 "berries": ["blueberry","strawberry","raspberry","blackberry"], "raisins": ["raisin"], "grapes": ["grape"], "peaches": ["peach"],
 "orange-juice": ["orange_juice"], "olive-oil": ["olive_oil"], "vegetable-oil": ["vegetable_oil"], "butter": ["butter"],
}
ING2CAT = {i: c for c, l in AHN.items() for i in l}
DESSERT = {"vanilla", "cocoa", "gelatin"}
n = 0; dropped = 0; c1 = collections.Counter(); c2 = collections.Counter()
for line in open(__import__('os').environ['AHN_CSV']):
    if line.startswith('#'): continue
    ing = set(line.strip().split(',')[1:])
    if ing & DESSERT or {"wheat", "butter", "egg"} <= ing: dropped += 1; continue
    n += 1
    cs = sorted({ING2CAT[i] for i in ing if i in ING2CAT})
    c1.update(cs); c2.update(itertools.combinations(cs, 2))
json.dump({'n': n, 'dropped': dropped, 'single': dict(c1), 'pair': {f'{a}|{b}': v for (a, b), v in c2.items()}}, open('ahn_counts.json', 'w'))
print('recipes kept', n, 'dropped as baking/dessert', dropped)
