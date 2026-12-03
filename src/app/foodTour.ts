/**
 * The guided food tour in onboarding step 4: one question per kind of food, each with the well-known foods in that
 * category as tappable cards. Picking a card marks the food "liked" (a soft nudge for the planner); answering "No" to
 * a card's question keeps every food in it out of the plan. Foods nobody picked stay available (neutral).
 *
 * Each card's foods are filtered to what the person's eating pattern and allergies allow before it is shown, and a card
 * with nothing left is skipped.
 */
export interface TourFood {
  id: string;
  /** Short, plain name for the card. The full catalog name stays on the List and in Foods. */
  label: string;
  /** A few words that tell near-duplicates apart ("whole grain", "dried"). */
  note?: string;
}

export interface TourCard {
  id: string;
  /** Short category name for the "Bread · 3 of 12" line. */
  topic: string;
  /** The question Kirby asks. */
  question: string;
  /** What to do on the cards, shown under the question. */
  hint: string;
  /** Answer labels for the gate. */
  yes: string;
  no: string;
  foods: TourFood[];
}

export const TOUR_CARDS: TourCard[] = [
  {
    id: "meat", topic: "Meat & poultry", question: "Do you eat meat or poultry?", hint: "Tap the ones you buy.", yes: "Yes", no: "No, I don't",
    foods: [
      { id: "chicken-breast", label: "Chicken breast" }, { id: "chicken-thigh", label: "Chicken thighs" },
      { id: "ground-turkey-93", label: "Ground turkey" }, { id: "ground-beef-90", label: "Ground beef" },
      { id: "pork-loin-chops", label: "Pork chops" }, { id: "ham-deli", label: "Deli ham" }, { id: "beef-liver", label: "Beef liver" },
    ],
  },
  {
    id: "fish", topic: "Fish & seafood", question: "Do you eat fish or seafood?", hint: "Tap the ones you like. Canned counts.", yes: "Yes", no: "No, I don't",
    foods: [
      { id: "tuna-light-canned", label: "Tuna", note: "canned, light" }, { id: "tuna-albacore-canned", label: "Albacore tuna", note: "canned" },
      { id: "salmon-canned", label: "Salmon", note: "canned" }, { id: "sardines-canned", label: "Sardines", note: "canned" },
      { id: "tilapia-frozen", label: "Tilapia", note: "frozen" }, { id: "cod-frozen", label: "Cod", note: "frozen" }, { id: "shrimp-frozen", label: "Shrimp", note: "frozen" },
    ],
  },
  {
    id: "eggs", topic: "Eggs", question: "Do you eat eggs?", hint: "Tap to include them.", yes: "Yes", no: "No, I don't",
    foods: [{ id: "eggs", label: "Eggs" }],
  },
  {
    id: "dairy", topic: "Dairy & milk alternatives", question: "Do you have milk, yogurt or cheese?", hint: "Tap the ones you like. Soy milk is here too.", yes: "Yes", no: "No, I don't",
    foods: [
      { id: "milk-1pct", label: "Milk", note: "low-fat" }, { id: "soy-milk-fortified", label: "Soy milk", note: "fortified" },
      { id: "greek-yogurt-nonfat", label: "Greek yogurt" }, { id: "yogurt-plain-lowfat", label: "Plain yogurt" },
      { id: "cheddar", label: "Cheddar" }, { id: "mozzarella-part-skim", label: "Mozzarella" }, { id: "cottage-cheese-1pct", label: "Cottage cheese" },
      { id: "whey-protein", label: "Whey protein powder" },
    ],
  },
  {
    id: "bread", topic: "Bread & tortillas", question: "Do you eat bread or tortillas?", hint: "White or whole grain? Tap every kind you buy.", yes: "Yes", no: "No, I don't",
    foods: [
      { id: "whole-wheat-bread", label: "Whole-wheat bread", note: "whole grain" }, { id: "white-bread-enriched", label: "White bread" },
      { id: "corn-tortillas", label: "Corn tortillas" },
    ],
  },
  {
    id: "grains", topic: "Rice, pasta & grains", question: "Do you eat rice, pasta, oats or cereal?", hint: "Tap the ones that show up in your week.", yes: "Yes", no: "No, I don't",
    foods: [
      { id: "oats-rolled", label: "Oats" }, { id: "fortified-cereal", label: "Breakfast cereal", note: "whole-grain O's" },
      { id: "brown-rice", label: "Brown rice" }, { id: "white-rice-enriched", label: "White rice" },
      { id: "whole-wheat-pasta", label: "Whole-wheat pasta", note: "whole grain" }, { id: "pasta-enriched", label: "Pasta", note: "regular" },
      { id: "quinoa", label: "Quinoa" }, { id: "bulgur", label: "Bulgur" },
    ],
  },
  {
    id: "beans", topic: "Beans & lentils", question: "Do you eat beans or lentils?", hint: "Dried are cheapest, canned are ready to go. Tap the kinds you like.", yes: "Yes", no: "No, I don't",
    foods: [
      { id: "black-beans-dry", label: "Black beans", note: "dried" }, { id: "black-beans-canned", label: "Black beans", note: "canned" },
      { id: "pinto-beans-dry", label: "Pinto beans", note: "dried" }, { id: "kidney-beans-canned", label: "Kidney beans", note: "canned" },
      { id: "chickpeas-dry", label: "Chickpeas", note: "dried" }, { id: "chickpeas-canned", label: "Chickpeas", note: "canned" },
      { id: "lentils-dry", label: "Lentils" }, { id: "split-peas-dry", label: "Split peas" },
    ],
  },
  {
    id: "soy", topic: "Tofu & soy", question: "Do you eat tofu, tempeh or edamame?", hint: "Tap the ones you like.", yes: "Yes", no: "No, I don't",
    foods: [{ id: "tofu-firm", label: "Tofu", note: "firm" }, { id: "tempeh", label: "Tempeh" }, { id: "edamame-frozen", label: "Edamame", note: "frozen" }],
  },
  {
    id: "greens", topic: "Greens", question: "Do you eat leafy greens, broccoli or cabbage?", hint: "Tap the ones you'd happily eat.", yes: "Yes", no: "No, I don't",
    foods: [
      { id: "spinach-fresh", label: "Spinach", note: "fresh" }, { id: "spinach-frozen", label: "Spinach", note: "frozen" },
      { id: "kale", label: "Kale" }, { id: "collards-frozen", label: "Collard greens", note: "frozen" },
      { id: "romaine", label: "Romaine lettuce" }, { id: "cabbage", label: "Cabbage" }, { id: "broccoli-frozen", label: "Broccoli", note: "frozen" },
    ],
  },
  {
    id: "veg", topic: "Everyday vegetables", question: "What about everyday vegetables, like green beans?", hint: "Tap the ones you like.", yes: "I eat some", no: "Not really",
    foods: [
      { id: "green-beans-frozen", label: "Green beans", note: "frozen" }, { id: "carrots", label: "Carrots" },
      { id: "peas-frozen", label: "Green peas", note: "frozen" }, { id: "corn-frozen", label: "Corn", note: "frozen" },
      { id: "mixed-vegetables-frozen", label: "Mixed vegetables", note: "frozen" }, { id: "zucchini", label: "Zucchini" },
      { id: "cucumber", label: "Cucumber" }, { id: "bell-pepper-red", label: "Red bell pepper" }, { id: "bell-pepper-green", label: "Green bell pepper" },
    ],
  },
  {
    id: "roots", topic: "Potatoes & kitchen staples", question: "Do you cook with potatoes, onions or tomatoes?", hint: "Tap the ones you keep around.", yes: "Yes", no: "No, I don't",
    foods: [
      { id: "potatoes", label: "Potatoes" }, { id: "sweet-potatoes", label: "Sweet potatoes" }, { id: "onions", label: "Onions" }, { id: "garlic", label: "Garlic" },
      { id: "tomatoes-fresh", label: "Tomatoes", note: "fresh" }, { id: "tomatoes-canned", label: "Tomatoes", note: "canned" }, { id: "pumpkin-canned", label: "Pumpkin puree", note: "canned" },
    ],
  },
  {
    id: "mushrooms", topic: "Mushrooms", question: "Do you eat mushrooms?", hint: "The sun-lamp ones are a good source of vitamin D.", yes: "Yes", no: "No, I don't",
    foods: [
      { id: "mushrooms-white", label: "Button mushrooms" }, { id: "mushrooms-white-uv", label: "Button mushrooms", note: "vitamin D-rich" },
      { id: "mushrooms-crimini-uv", label: "Baby bella mushrooms", note: "vitamin D-rich" },
    ],
  },
  {
    id: "fruit", topic: "Fruit", question: "Do you eat fruit?", hint: "Tap your usual fruit. Frozen and canned count.", yes: "Yes", no: "No, I don't",
    foods: [
      { id: "bananas", label: "Bananas" }, { id: "apples", label: "Apples" }, { id: "oranges", label: "Oranges" }, { id: "grapes", label: "Grapes" },
      { id: "blueberries-frozen", label: "Blueberries", note: "frozen" }, { id: "strawberries-frozen", label: "Strawberries", note: "frozen" },
      { id: "peaches-canned", label: "Peaches", note: "canned" }, { id: "raisins", label: "Raisins" }, { id: "avocado", label: "Avocado" },
      { id: "orange-juice-fortified", label: "Orange juice", note: "fortified" },
    ],
  },
  {
    id: "nuts", topic: "Nuts & seeds", question: "Do you eat nuts or seeds?", hint: "Nut butters count. Tap the ones you like.", yes: "Yes", no: "No, I don't",
    foods: [
      { id: "peanut-butter", label: "Peanut butter" }, { id: "peanuts-dry-roasted", label: "Peanuts" }, { id: "almonds", label: "Almonds" }, { id: "walnuts", label: "Walnuts" },
      { id: "sunflower-seeds", label: "Sunflower seeds" }, { id: "pumpkin-seeds", label: "Pumpkin seeds" }, { id: "chia-seeds", label: "Chia seeds" },
      { id: "flaxseed-ground", label: "Ground flaxseed" }, { id: "brazil-nuts", label: "Brazil nuts" }, { id: "tahini", label: "Tahini" },
    ],
  },
  {
    id: "oils", topic: "Oils & spreads", question: "What do you cook with?", hint: "Tap the ones in your kitchen.", yes: "I use some", no: "Neither",
    foods: [{ id: "olive-oil", label: "Olive oil" }, { id: "canola-oil", label: "Canola oil" }, { id: "butter", label: "Butter" }],
  },
];

/** A card's foods that the person's pattern and allergies allow; the card is skipped if none are left. */
export function visibleTourCards(allowedIds: ReadonlySet<string>): Array<TourCard> {
  return TOUR_CARDS.map((c) => ({ ...c, foods: c.foods.filter((f) => allowedIds.has(f.id)) })).filter((c) => c.foods.length > 0);
}

export type Gate = "yes" | "no" | undefined;

/** What a card currently says, from the draft: every food kept out is "No"; any liked food, or a recorded "yes", is "Yes". */
export function gateOf(card: TourCard, excluded: readonly string[], liked: readonly string[], saidYes: readonly string[]): Gate {
  if (card.foods.length > 0 && card.foods.every((f) => excluded.includes(f.id))) return "no";
  if (saidYes.includes(card.id) || card.foods.some((f) => liked.includes(f.id))) return "yes";
  return undefined;
}
