/** Weekly baskets for the vegetarian man of 40 and the vegan woman of 26. Rules: ./basket.ts. */
import { basketRules } from "./basket";

basketRules("vegetarian man 40", {
  grain: "F3 (vegetarian week without grains)",
  legumes: "F3 (vegetarian week with 4 cups of beans a day)",
});
basketRules("vegan woman 26");
