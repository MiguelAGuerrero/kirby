import re
# (category, include regex, exclude regex) applied to the lowercased NHANES long food description.
# A food code may map to several categories (mixed dishes: "Pasta with tomato-based sauce and meat").
R = [
 ("poultry", r"\bchicken\b|\bturkey\b", r"liver|luncheon|deli|bologna|broth|bouillon|flavored|turkey bacon|turkey sausage|frankfurter|hot dog"),
 ("beef", r"\bbeef\b|ground beef|hamburger|cheeseburger|meatball|meat loaf|meatloaf|\bsteak\b|with meat\b|and meat\b|meat sauce", r"liver|\bbun\b|steak sauce|broth|bouillon|gravy|frankfurter|hot dog|bologna|jerky|corned|salami|pastrami|luncheon|flavored|without meat|meatless|chicken|turkey|pork|fish|tuna|salmon"),
 ("pork", r"\bpork\b|pork chop", r"sausage|bacon|beans|luncheon|rind|skin|bologna|frankfurter|hot dog"),
 ("deli-meat", r"\bham\b|luncheon meat|deli\b|prepackaged or deli", r"hamburger|graham|champagne"),
 ("liver", r"\bliver\b", r"liverwurst|braunschweiger|pate|sausage"),
 ("eggs", r"\beggs?\b|omelet|french toast", r"egg noodle|eggplant|egg roll|eggnog|egg substitute|egg white|noodles|egg drop|egg bread"),
 ("canned-tuna", r"\btuna\b", r""),
 ("oily-fish", r"salmon|sardine", r""),
 ("white-fish", r"\bcod\b|tilapia|pollock|flounder|haddock|catfish|fish stick|\bfish\b", r"salmon|tuna|sardine|sauce|oil|shellfish|crab|shrimp"),
 ("shrimp", r"shrimp|prawn", r""),
 ("milk", r"^milk, (whole|reduced|low|fat free|nfs|lactose)|^soy milk|^almond milk|made with milk|with milk\b|^milk\b", r"chocolate|flavored|human|dry|evaporated|condensed|coffee|tea|cocoa|shake|malted|buttermilk"),
 ("yogurt", r"yogurt|yoghurt|parfait", r"frozen|covered|dressing|dip\b|sauce"),
 ("cheese", r"cheese|quesadilla|cheeseburger|pizza|lasagna|nachos", r"cream cheese|cottage|cheesecake|cheese flavored|cheese-flavored|cheez|goldfish|without cheese|cheese sauce|cheese dip|crackers|dressing"),
 ("cottage-cheese", r"cottage", r""),
 ("beans", r"\bbeans?\b|refried|frijoles|chili con carne with beans", r"green beans|string beans|snap beans|wax beans|jelly|coffee|lima|soy|baked beans|pork and beans|without beans|bean sprouts|black-eyed|pinto bean sprouts|cocoa|vanilla|garbanzo|chickpea|fava|mung|edamame"),
 ("chickpeas", r"chickpea|garbanzo|hummus", r""),
 ("lentils-peas", r"lentil|split pea|\bdal\b|\bdhal\b", r""),
 ("soy", r"tofu|tempeh|edamame|soybean curd|\bsoybeans\b(?! oil)", r""),
 ("peanut-butter", r"peanut butter", r"cookie|candy|cup|crackers|bar\b|flavored"),
 ("peanuts", r"\bpeanuts?\b", r"peanut butter|peanut oil|peanut sauce|candy|brittle"),
 ("tree-nuts", r"almonds?\b|walnuts?|brazil nut|pecans?\b|cashews?|mixed nuts|pistachio|hazelnut|macadamia", r"almond milk|almondmilk|almond butter|pie|candy|cookie|bar\b|flavored|^cereal"),
 ("seeds", r"sunflower seed|pumpkin seed|pepitas|chia|flax", r""),
 ("tahini", r"tahini|sesame paste|hummus", r""),
 ("oats", r"oatmeal|\boats?\b|granola|muesli|overnight oats", r"cookie|bar\b|baby|^cereal \("),
 ("rice", r"\brice\b|risotto|paella|jambalaya|sushi", r"rice cake|rice cereal|krispies|crisped|rice noodle|rice milk|rice pudding|rice wine|vinegar|crispy rice|rice flour|rice paper|baby"),
 ("bread", r"\bbread\b|\btoast\b|toasted|sandwich|\bsub\b|hoagie|\broll\b|\bbun\b|bagel|english muffin|biscuit|pita|\bburger|cheeseburger|hamburger|croissant|french toast", r"for use on a sandwich|breaded|bread crumbs|cornbread|sweet roll|egg roll|spring roll|roll-up|rolled|cinnamon|banana bread|zucchini bread|pumpkin bread|bread stuffing|croutons|biscuit, cracker|lobster roll"),
 ("pasta", r"pasta|spaghetti|macaroni|noodles?\b|lasagna|ravioli|linguine|fettuccine|penne|\bziti\b|tortellini|lo mein|chow mein|ramen", r"rice noodle|egg noodle soup|chow mein noodles|without pasta|^spaghetti sauce|^pasta sauce"),
 ("cereal", r"^cereal \(|^cereal, ready-to-eat", r"baby"),
 ("tortillas", r"tortilla|\btaco|burrito|enchilada|quesadilla|tostada|fajita|nachos|chalupa|gordita", r"tortilla chips|chips|sauce|seasoning"),
 ("grain-salad-grains", r"quinoa|bulgur|tabbouleh|couscous|barley", r"beverage|malt"),
 ("potatoes", r"potato|french fries|hash brown|tater tots", r"sweet potato|chips|sticks|crisps|potato salad with egg"),
 ("sweet-potatoes", r"sweet potato|\byams?\b", r"chips|pie"),
 ("cabbage", r"cabbage|coleslaw|cole slaw|sauerkraut", r""),
 ("carrots", r"carrot", r"cake|juice"),
 ("aromatics", r"onions?\b|garlic", r"onion rings|flavored|garlic bread|salt|powder"),
 ("broccoli", r"broccoli", r""),
 ("cooking-greens", r"spinach|\bkale\b|collard|turnip greens|mustard greens|\bchard\b|\bgreens\b", r"salad greens|mixed greens|lettuce"),
 ("lettuce", r"lettuce|romaine|salad greens|mixed greens|garden salad|green salad|caesar salad|tossed salad", r"tuna salad|chicken salad|egg salad|potato salad|fruit salad|macaroni salad|pasta salad"),
 ("bell-peppers", r"bell pepper|sweet pepper|green pepper|red pepper|^pepper, (raw|cooked|for use)|^peppers?, |stuffed pepper|fajita", r"hot|chili|jalape|black pepper|pepperoni|sauce|peppermint|pepper type|flakes|banana pepper"),
 ("tomatoes", r"tomato|salsa|marinara|spaghetti sauce|pasta sauce|pizza|lasagna|chili con carne", r"ketchup|green tomato|tomato juice|without tomato|alfredo|cream sauce|white pizza"),
 ("pumpkin", r"pumpkin", r"seed|pie|bread|spice|latte"),
 ("mixed-veg", r"mixed vegetables|peas and carrots|vegetable combination|vegetables, ns|stir fry vegetables|mixed veg|vegetable soup|with vegetables|and vegetables|added vegetables", r"juice|for use with"),
 ("peas", r"\bpeas\b|green peas", r"split pea|chickpea|black-eyed|cowpea|pigeon|snow peas|sugar snap|peas and carrots"),
 ("corn", r"\bcorn\b|elote", r"cornbread|chips|flakes|cornmeal|tortilla|corn dog|popcorn|syrup|oil|starch|grits|hominy|cereal|candy|corn chowder|bran|muffin|nuts"),
 ("green-beans", r"green beans|string beans|snap beans", r""),
 ("zucchini", r"zucchini|summer squash|squash, summer", r"bread|cake|muffin"),
 ("cucumber", r"cucumber", r"pickle"),
 ("mushrooms", r"mushroom", r"soup, cream of"),
 ("avocado", r"avocado|guacamole", r"oil"),
 ("bananas", r"banana", r"bread|chips|pepper|pudding|cake|muffin|flavored"),
 ("apples", r"\bapples?\b|applesauce", r"juice|cider|pineapple|pie|crisp|cobbler|turnover|cinnamon|flavored|dumpling|fritter"),
 ("oranges", r"^orange, raw|^oranges|clementine|tangerine|mandarin", r"juice|chicken|marmalade|soda|drink|flavored|canned"),
 ("berries", r"blueberr|strawberr|raspberr|blackberr|berries", r"jam|jelly|preserves|syrup|drink|juice|flavored|cranberr|pie|muffin|shortcake|cobbler|dried|^cereal"),
 ("raisins", r"raisin", r"bread|bran|cookie|bagel|cinnamon"),
 ("grapes", r"\bgrapes?\b", r"juice|grapefruit|jelly|drink|leaves"),
 ("peaches", r"peach", r"drink|juice|pie|cobbler|nectar|crisp"),
 ("orange-juice", r"orange juice", r"drink|beverage|flavored|blend|with other"),
 ("olive-oil", r"olive oil", r""),
 ("vegetable-oil", r"(vegetable|canola|corn|soybean) oil|made with oil|fried with oil|cooked with oil|with oil\b|cooking oil", r"olive"),
 ("butter", r"\bbutter\b", r"peanut butter|almond butter|nut butter|apple butter|butter flavored|butter-flavored|buttermilk|butterscotch|butternut|butter pecan|butter blend|margarine|butter cookie|butter crackers|cookie, butter|crackers, butter|\(ritz\)"),
 ("whey", r"protein powder|whey", r""),
]
RC = [(c, re.compile(i), re.compile(e) if e else None) for c,i,e in R]
EXCLUDE_PREFIX = ("11000000","117","12","13","53","54","578","67","76","91","92","93","94","95")
def cats_for(code, desc):
    s = f"{int(code):08d}"
    if s.startswith(EXCLUDE_PREFIX): return set()
    d = desc.lower()
    # NHANES mixed-dish codes describe their vegetable class, not ingredients: "and vegetables (including carrots,
    # broccoli, and/or dark-green leafy (no potatoes))". Drop those classifier phrases.
    d = re.sub(r"\b(including|excluding)\b[^;]*", " ", d)
    d = re.sub(r"\bno potatoes\b", " ", d)
    out = set()
    for c, inc, exc in RC:
        if inc.search(d) and not (exc and exc.search(d)): out.add(c)
    return out
