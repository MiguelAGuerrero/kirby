import type { Food, FoodGroup } from "../data/schema";

export const GROUP_LABEL: Record<FoodGroup, string> = { protein: "Protein foods", dairy: "Dairy & alternatives", grain: "Grains", legume: "Beans & lentils", vegetable: "Vegetables", fruit: "Fruit", "nut-seed": "Nuts & seeds", "fat-oil": "Oils & fats", other: "Other" };
export const GROUP_ORDER: FoodGroup[] = ["protein", "dairy", "grain", "legume", "vegetable", "fruit", "nut-seed", "fat-oil", "other"];
/** The aisle a food is listed under: soy milk and the like sit with dairy. */
export const displayGroup = (f: Food): FoodGroup => (f.group === "legume" && (f.equiv.dairy ?? 0) > 0 ? "dairy" : f.group);
