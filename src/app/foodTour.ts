/**
 * The food conversation in onboarding step 4. Kirby walks through a day of eating (breakfast, lunch, dinner, sides,
 * veggies, snacks, drinks, what you cook with) and at each scene the person taps the foods they actually eat. Every
 * catalog food appears in exactly one scene, so nobody has to search or think of everything unprompted.
 *
 * Tapping a food marks it "liked" (a soft nudge for the planner). A scene also has a "Never" mode that keeps tapped
 * foods out of every plan. Foods nobody touched stay available (neutral).
 *
 * Each scene's foods are filtered to what the person's eating pattern and allergies allow, and a scene with nothing
 * left is skipped.
 */
export interface TourFood {
  id: string;
  /** Short, plain name for the card. The full catalog name stays on the List and in Foods. */
  label: string;
  /** A few words that tell near-duplicates apart ("whole grain", "dried"). */
  note?: string;
}

export interface TourSection {
  /** A small heading inside a scene ("Meat & poultry"). Omitted when the scene is one list. */
  title?: string;
  foods: TourFood[];
}

export interface TourScene {
  id: string;
  /** Short name for the "Breakfast · 2 of 11" line. */
  topic: string;
  /** What Kirby says, in its own voice, before the question. */
  say: string;
  /** The question itself. */
  question: string;
  sections: TourSection[];
}

export const TOUR_SCENES: TourScene[] = [
  {
    id: "breakfast", topic: "Breakfast", say: "Let's start with the morning.", question: "What does breakfast usually look like?",
    sections: [{ foods: [
      { id: "oats-rolled", label: "Oats" }, { id: "fortified-cereal", label: "Cereal", note: "whole-grain O's" }, { id: "eggs", label: "Eggs" },
      { id: "greek-yogurt-nonfat", label: "Greek yogurt" }, { id: "yogurt-plain-lowfat", label: "Plain yogurt" },
      { id: "whole-wheat-bread", label: "Whole-wheat toast", note: "whole grain" }, { id: "white-bread-enriched", label: "White toast" },
    ] }],
  },
  {
    id: "fruit", topic: "Fruit", say: "On to fruit.", question: "What's in your fruit bowl?",
    sections: [{ foods: [
      { id: "bananas", label: "Bananas" }, { id: "apples", label: "Apples" }, { id: "oranges", label: "Oranges" }, { id: "grapes", label: "Grapes" },
      { id: "blueberries-frozen", label: "Blueberries", note: "frozen" }, { id: "strawberries-frozen", label: "Strawberries", note: "frozen" },
      { id: "peaches-canned", label: "Peaches", note: "canned" }, { id: "raisins", label: "Raisins" }, { id: "avocado", label: "Avocado" },
    ] }],
  },
  {
    id: "lunch", topic: "Lunch", say: "Now lunch.", question: "What goes into a typical sandwich, wrap or lunch bowl?",
    sections: [{ foods: [
      { id: "ham-deli", label: "Deli ham" }, { id: "tuna-light-canned", label: "Tuna", note: "canned, light" }, { id: "tuna-albacore-canned", label: "Albacore tuna", note: "canned" },
      { id: "salmon-canned", label: "Salmon", note: "canned" }, { id: "sardines-canned", label: "Sardines", note: "canned" },
      { id: "cheddar", label: "Cheddar" }, { id: "mozzarella-part-skim", label: "Mozzarella" }, { id: "cottage-cheese-1pct", label: "Cottage cheese" },
      { id: "corn-tortillas", label: "Corn tortillas" },
    ] }],
  },
  {
    id: "dinner", topic: "Dinner", say: "Dinner is where most people have strong opinions.", question: "What's usually the star of the plate?",
    sections: [
      { title: "Meat & poultry", foods: [
        { id: "chicken-breast", label: "Chicken breast" }, { id: "chicken-thigh", label: "Chicken thighs" }, { id: "ground-turkey-93", label: "Ground turkey" },
        { id: "ground-beef-90", label: "Ground beef" }, { id: "pork-loin-chops", label: "Pork chops" }, { id: "beef-liver", label: "Beef liver" },
      ] },
      { title: "Fish & seafood", foods: [{ id: "tilapia-frozen", label: "Tilapia", note: "frozen" }, { id: "cod-frozen", label: "Cod", note: "frozen" }, { id: "shrimp-frozen", label: "Shrimp", note: "frozen" }] },
      { title: "Plant-based", foods: [{ id: "tofu-firm", label: "Tofu", note: "firm" }, { id: "tempeh", label: "Tempeh" }, { id: "edamame-frozen", label: "Edamame", note: "frozen" }] },
    ],
  },
  {
    id: "beans", topic: "Beans & lentils", say: "Quick one, since beans are cheap, filling and love-or-hate.", question: "Do beans or lentils make it into your week?",
    sections: [{ foods: [
      { id: "black-beans-dry", label: "Black beans", note: "dried" }, { id: "black-beans-canned", label: "Black beans", note: "canned" },
      { id: "pinto-beans-dry", label: "Pinto beans", note: "dried" }, { id: "kidney-beans-canned", label: "Kidney beans", note: "canned" },
      { id: "chickpeas-dry", label: "Chickpeas", note: "dried" }, { id: "chickpeas-canned", label: "Chickpeas", note: "canned" },
      { id: "lentils-dry", label: "Lentils" }, { id: "split-peas-dry", label: "Split peas" },
    ] }],
  },
  {
    id: "sides", topic: "Rice, pasta & potatoes", say: "Every plate needs something to anchor it.", question: "Which of these show up next to the main?",
    sections: [{ foods: [
      { id: "brown-rice", label: "Brown rice" }, { id: "white-rice-enriched", label: "White rice" },
      { id: "whole-wheat-pasta", label: "Whole-wheat pasta", note: "whole grain" }, { id: "pasta-enriched", label: "Pasta", note: "regular" },
      { id: "quinoa", label: "Quinoa" }, { id: "bulgur", label: "Bulgur" }, { id: "potatoes", label: "Potatoes" }, { id: "sweet-potatoes", label: "Sweet potatoes" },
    ] }],
  },
  {
    id: "greens", topic: "Greens", say: "Now the green stuff.", question: "Which leafy greens would you happily eat?",
    sections: [{ foods: [
      { id: "spinach-fresh", label: "Spinach", note: "fresh" }, { id: "spinach-frozen", label: "Spinach", note: "frozen" }, { id: "kale", label: "Kale" },
      { id: "collards-frozen", label: "Collard greens", note: "frozen" }, { id: "romaine", label: "Romaine lettuce" }, { id: "cabbage", label: "Cabbage" },
      { id: "broccoli-frozen", label: "Broccoli", note: "frozen" },
    ] }],
  },
  {
    id: "veg", topic: "Veggie drawer", say: "Next, the rest of the veggie drawer.", question: "Which of these do you tend to cook or snack on?",
    sections: [{ foods: [
      { id: "green-beans-frozen", label: "Green beans", note: "frozen" }, { id: "carrots", label: "Carrots" }, { id: "peas-frozen", label: "Green peas", note: "frozen" },
      { id: "corn-frozen", label: "Corn", note: "frozen" }, { id: "mixed-vegetables-frozen", label: "Mixed vegetables", note: "frozen" }, { id: "zucchini", label: "Zucchini" },
      { id: "cucumber", label: "Cucumber" }, { id: "bell-pepper-red", label: "Red bell pepper" }, { id: "bell-pepper-green", label: "Green bell pepper" },
      { id: "mushrooms-white", label: "Button mushrooms" }, { id: "mushrooms-white-uv", label: "Button mushrooms", note: "vitamin D-rich" },
      { id: "mushrooms-crimini-uv", label: "Baby bella mushrooms", note: "vitamin D-rich" },
    ] }],
  },
  {
    id: "cook", topic: "Cooking basics", say: "Almost there. What's always on your counter?", question: "What do you cook with?",
    sections: [
      { title: "Flavor base", foods: [
        { id: "onions", label: "Onions" }, { id: "garlic", label: "Garlic" }, { id: "tomatoes-fresh", label: "Tomatoes", note: "fresh" },
        { id: "tomatoes-canned", label: "Tomatoes", note: "canned" }, { id: "pumpkin-canned", label: "Pumpkin puree", note: "canned" },
      ] },
      { title: "Oils & fats", foods: [{ id: "olive-oil", label: "Olive oil" }, { id: "canola-oil", label: "Canola oil" }, { id: "butter", label: "Butter" }] },
    ],
  },
  {
    id: "snacks", topic: "Snacks", say: "Snack time.", question: "What do you reach for between meals?",
    sections: [{ foods: [
      { id: "peanut-butter", label: "Peanut butter" }, { id: "peanuts-dry-roasted", label: "Peanuts" }, { id: "almonds", label: "Almonds" }, { id: "walnuts", label: "Walnuts" },
      { id: "sunflower-seeds", label: "Sunflower seeds" }, { id: "pumpkin-seeds", label: "Pumpkin seeds" }, { id: "brazil-nuts", label: "Brazil nuts" },
      { id: "chia-seeds", label: "Chia seeds" }, { id: "flaxseed-ground", label: "Ground flaxseed" }, { id: "tahini", label: "Tahini" },
    ] }],
  },
  {
    id: "drinks", topic: "Drinks", say: "Last one, I promise.", question: "What do you drink or blend into a shake?",
    sections: [{ foods: [
      { id: "milk-1pct", label: "Milk", note: "low-fat" }, { id: "soy-milk-fortified", label: "Soy milk", note: "fortified" },
      { id: "orange-juice-fortified", label: "Orange juice", note: "fortified" }, { id: "whey-protein", label: "Whey protein powder" },
    ] }],
  },
];

/** A scene's foods that the person's pattern and allergies allow; a scene left empty is dropped. */
export function visibleTourScenes(allowedIds: ReadonlySet<string>): TourScene[] {
  return TOUR_SCENES
    .map((s) => ({ ...s, sections: s.sections.map((sec) => ({ ...sec, foods: sec.foods.filter((f) => allowedIds.has(f.id)) })).filter((sec) => sec.foods.length > 0) }))
    .filter((s) => s.sections.length > 0);
}

export const sceneFoodIds = (s: TourScene): string[] => s.sections.flatMap((sec) => sec.foods.map((f) => f.id));

/** How Kirby acknowledges the last scene before asking the next one. Varied, so it reads like a person. */
export function acknowledge(previousPicked: number, index: number): string {
  if (previousPicked === 0) return ["No problem.", "Fair enough.", "That's fine."][index % 3]!;
  if (previousPicked <= 2) return ["Got it.", "Nice.", "Okay."][index % 3]!;
  return ["Great list.", "Love the variety.", "That's plenty to work with."][index % 3]!;
}

/** The card label for a food, so a recap reads the way the cards did ("Deli ham", not "Ham, sliced deli meat"). */
export function tourLabel(id: string): string | undefined {
  for (const s of TOUR_SCENES) for (const sec of s.sections) for (const f of sec.foods) if (f.id === id) return f.note ? `${f.label} (${f.note})` : f.label;
  return undefined;
}
