/**
 * Feature switches. Households (SPEC §5.10) are built and tested but hidden for now: the app plans for one person.
 * While hidden, any saved household members are ignored, so a plan never depends on people the user can't see.
 */
export const FEATURES = {
  household: false,
} as const;
