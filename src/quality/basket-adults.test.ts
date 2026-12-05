/** Weekly baskets for the man and woman of 30 (SPEC §5.17's reference profiles). Rules: ./basket.ts. */
import { basketRules } from "./basket";

basketRules("man 30", {
  checkout: "F2 (checkout over budget)",
});
basketRules("woman 30");
