/**
 * Alert catalog (SPEC §6) and the severity/aggregation rules (§6.1).
 * Conditions are typed predicates over the plan context; every alert lists its citations.
 */
import type { Food, NutrientId, ReferenceFile, TemplateGroupId } from "../data/schema";
import { GROUP_NOUN, largeGroups } from "../engine/amounts";
import { kitchenAmount, quarters } from "../engine/kitchen";
import type { Blueprint, Profile, Targets } from "../engine/types";
import { NUTRIENT_LABEL, formatAmount } from "../engine/labels";
import { RICE_IAS_UG_PER_WEEK } from "../engine/knowhow";

export interface AlertContext {
  profile: Profile;
  blueprint: Blueprint;
  targets: Pick<Targets, "kcalBasket" | "carbPct" | "fatPct" | "household" | "b12FortifiedMin">;
  foods: Map<string, Food>;
  /** Optional cause per short nutrient from the explainer (§5.6). */
  causes?: Partial<Record<NutrientId, string>>;
  /** Group usual amounts (reference file), for the large-amount note (SPEC §5.18). */
  usualGroups?: ReferenceFile["usualGroups"];
}

export type Severity = "warning" | "caution" | "info";

export interface FiredAlert {
  id: string;
  category: "A" | "B" | "C" | "D" | "E" | "F" | "scope";
  severity: Severity;
  enforced?: boolean;
  aggregate?: string;
  title: string;
  message: string;
  citationIds: string[];
  action?: { label: string; op: "showTradeoffs" | "lockFood" | "addSupplement" | "amountChoice"; arg?: Profile["supplements"][number] | string };
  children?: FiredAlert[];
}

const pregnantLike = (p: Profile) => p.lifeStage !== "none" || p.couldBecomePregnant === true;
const plantBased = (p: Profile) => p.eatingPattern === "vegan" || p.eatingPattern === "vegetarian";
const inPlan = (c: AlertContext, pred: (f: Food) => boolean) => c.blueprint.items.some((i) => { const f = c.foods.get(i.foodId); return f ? pred(f) : false; });
const PATTERN_NOUN: Record<Profile["eatingPattern"], string> = { omnivore: "omnivore", pescatarian: "pescatarian", vegetarian: "vegetarian", vegan: "vegan" };

export function evaluateAlerts(c: AlertContext): FiredAlert[] {
  const p = c.profile;
  const out: FiredAlert[] = [];
  const add = (a: FiredAlert) => out.push(a.enforced ? { ...a, severity: "info" } : a);
  const agg = `pattern:${p.eatingPattern}`;

  // A: shortfalls (counted, not covered by a supplement)
  const folicSpecific = p.couldBecomePregnant === true && p.lifeStage === "none";
  for (const row of c.blueprint.coverage) {
    if (!row.target.counted || (row.status !== "short" && row.status !== "below_ai")) continue;
    if (row.nutrient === "folic_acid_ug" && folicSpecific) continue; // "folic.before_pregnancy" says it below
    const label = NUTRIENT_LABEL[row.nutrient];
    const pct = Math.round(row.pct * 100);
    const title = row.status === "below_ai" ? `${label} below the Adequate Intake (${pct}%)` : `${label} at ${pct}% of target`;
    const cause = c.causes?.[row.nutrient];
    add({
      // Scope mode: anything suggesting more of a nutrient is information, not an action (SPEC §2.1; audit round 3).
      id: "infeasible.nutrient", category: "A", severity: p.managesCondition ? "info" : "warning", title,
      message: cause ?? `${formatAmount(row.nutrient, row.amount)} of ${formatAmount(row.nutrient, row.target.min ?? 0)} a day.`,
      // EPA+DHA has no DRI; its target comes from the Dietary Guidelines.
      citationIds: row.nutrient === "epa_dha_mg" ? ["usda-dga-2020-2025-epa-dha"] : ["nasem-dri"], ...(p.managesCondition ? {} : { action: { label: "See trade-offs", op: "showTradeoffs" as const } }),
    });
  }
  // B: near upper limits
  for (const row of c.blueprint.coverage) {
    const max = row.target.max;
    if (max === undefined || row.amount <= 0.9 * max) continue;
    // A supplement that alone is over the limit has its own caution below; don't call it "near" (journey audit P0).
    if (row.target.supplementOverUl) continue;
    if (row.amount > max * 1.001) {
      add({ id: "ul.over", category: "B", severity: "warning", title: `${NUTRIENT_LABEL[row.nutrient]} ${formatAmount(row.nutrient, row.amount)}, over the ${formatAmount(row.nutrient, max)} limit`, message: row.target.supplementDose ? "Food plus your supplement goes over the safe upper limit. Check the dose under Adjust → Supplement doses." : "Over the safe upper limit for daily intake.", citationIds: ["nasem-dri"] });
      continue;
    }
    // The solver enforces every upper limit, so being near one is information, not a caution (SPEC §6.1).
    const cannedBeans = c.blueprint.items.some((i) => i.foodId.includes("canned") && c.foods.get(i.foodId)?.group === "legume");
    add({ id: "ul.near", category: "B", severity: "info", enforced: true, title: `${NUTRIENT_LABEL[row.nutrient]} ${formatAmount(row.nutrient, row.amount)} of ${formatAmount(row.nutrient, max)}`, message: row.nutrient === "sodium_mg" ? `Close to the daily limit, mostly from bread, canned and packaged foods.${cannedBeans ? " Rinsing canned beans lowers it." : ""}` : "Close to the safe upper limit.", citationIds: row.nutrient === "sodium_mg" ? ["nasem-sodium-2019"] : ["nasem-dri"] });
  }
  if (p.supplements.length) {
    // Supplement doses (SPEC §5.13): food + dose is checked against the upper limit; a dose that is itself above the
    // limit is flagged rather than squeezed out of food (prescribed doses can be higher).
    const over = c.blueprint.coverage.filter((r) => r.target.supplementOverUl);
    for (const r of over) add({ id: `supplement.over_ul.${r.nutrient}`, category: "B", severity: "caution", title: `Your supplement alone gives ${formatAmount(r.nutrient, r.target.supplementDose ?? 0)} of ${NUTRIENT_LABEL[r.nutrient].toLowerCase()}`, message: `That's at or above the ${formatAmount(r.nutrient, r.target.max ?? 0)} upper limit for daily intake. Prescribed doses can be higher for a reason; if this one wasn't prescribed, check the label or ask a clinician.`, citationIds: ["nasem-dri"] });
    add({ id: "ul.supplement", category: "B", severity: "info", title: "Your supplements are counted", message: "Kirby assumes a typical label dose (you can edit it under Adjust). Food is planned to make up the rest of each target and to stay under the upper limits with the supplement included.", citationIds: ["nasem-dri"] });
  }

  // B/C: fish, liver, Brazil nuts — enforced caps
  if (pregnantLike(p) && inPlan(c, (f) => f.tags.fishMercury === "good")) add({ id: "fish.mercury.albacore", category: "C", severity: "warning", enforced: true, title: "Albacore kept to 1 serving a week", message: "FDA/EPA advice for pregnancy and breastfeeding. Light tuna, salmon and sardines are lower in mercury.", citationIds: ["fda-epa-fish"] });
  if (pregnantLike(p) && inPlan(c, (f) => f.group === "protein" && f.tags.allergens.includes("fish"))) add({ id: "seafood.lifestage", category: "C", severity: "info", enforced: true, title: "Seafood kept within FDA/EPA amounts", message: "No more than 12 oz a week in pregnancy and breastfeeding (FDA/EPA advise 8–12 oz), from lower-mercury choices.", citationIds: ["fda-epa-fish"] });
  if (!pregnantLike(p) && inPlan(c, (f) => f.tags.fishMercury === "avoid")) add({ id: "fish.mercury.general", category: "B", severity: "caution", title: "Rotate fish types", message: "Prefer lower-mercury choices such as salmon, sardines and light tuna.", citationIds: ["fda-epa-fish"] });
  if (inPlan(c, (f) => f.tags.liver === true)) add({ id: "liver.vitA", category: "B", severity: "caution", enforced: true, title: "Liver kept to small portions", message: "It's very high in preformed vitamin A.", citationIds: ["iom-vitamin-a-2001"] });
  if (inPlan(c, (f) => f.id.includes("brazil"))) add({ id: "brazilnut.selenium", category: "B", severity: "info", enforced: true, title: "Brazil nuts kept to 1–2 a day", message: "That covers your selenium without going over the upper limit.", citationIds: ["iom-selenium-2000", "fdc-sr-legacy"] });

  // C: life stage
  // Households (SPEC §5.10): one basket, so the strictest person's rules apply to everyone, and the alert says why.
  const members = p.members ?? [];
  if (members.some((m) => m.ageYears >= 18 && m.lifeStage === "pregnant") && p.lifeStage !== "pregnant")
    add({ id: "household.pregnancy", category: "C", severity: "info", enforced: true, title: "Foods to avoid in pregnancy are left out for everyone", message: "Someone in your household is pregnant, so liver, high-mercury fish and other caution foods aren't in the shared basket. At home: pasteurized dairy, and cook fish, eggs and meat through.", citationIds: ["cdc-listeria-pregnancy", "fda-epa-fish"] });
  if (members.some((m) => m.ageYears < 18))
    add({ id: "household.children", category: "C", severity: "info", enforced: true, title: "Seafood sized for children", message: "FDA/EPA advise 2–3 child-size servings a week of lower-mercury fish (2 oz at 4–7, 3 oz at 8–10, 4 oz at 11+). The highest-mercury fish are left out, albacore is kept to one child serving a week, and liver is left out while a child under 14 shares the basket.", citationIds: ["fda-epa-fish"] });
  if (members.length)
    add({ id: "household.shares", category: "D", severity: "info", title: "Amounts are for the whole household", message: "Targets add up everyone's needs. Upper limits assume food is shared roughly by appetite, so each person's share stays within their own limits for the nutrients Kirby tracks.", citationIds: ["nasem-dri"] });
  // Even-split check (round 2 audit P1): the household minimum is a sum, so a pregnant or breastfeeding member's
  // appetite share can fall short of her own iron or folate target even when the household total is met.
  const K = c.targets.kcalBasket;
  for (const person of c.targets.household?.persons ?? []) {
    for (const [n, min] of Object.entries(person.keyMins ?? {}) as Array<[NutrientId, number]>) {
      const row = c.blueprint.coverage.find((r) => r.nutrient === n);
      if (!row || !(K > 0)) continue;
      const share = (row.amount * person.kcal) / K;
      if (share < min * 0.95) add({ id: `household.share.${n}`, category: "C", severity: "caution", title: `${person.label}: ${NUTRIENT_LABEL[n]} depends on who eats what`, message: `Split by appetite, ${person.label} would get about ${Math.round((share / min) * 100)}% of her ${NUTRIENT_LABEL[n].toLowerCase()} target. Give her more of the ${n === "iron_mg" ? "iron-rich foods (beans, fortified cereal, meat)" : "folate-rich foods (beans, greens, fortified grains)"}, and ask a clinician about a prenatal.`, citationIds: n === "iron_mg" ? ["iom-iron-2001"] : ["iom-folate-1998"] });
    }
  }
  if ((p.training === "endurance" || p.training === "mixed") && (p.trainingHoursPerWeek ?? 0) >= 7)
    add({ id: "endurance.sodium", category: "D", severity: "info", title: "Long training sessions and sodium", message: "Heavy sweaters can lose a lot of sodium in long sessions. Kirby keeps the general 2,300 mg daily limit for food; sports drinks during training aren't counted.", citationIds: ["nasem-sodium-2019"] });
  if (p.lifeStage === "pregnant") {
    add({ id: "pregnancy.foodsafety", category: "C", severity: "info", title: "Foods to avoid in pregnancy are left out", message: "At home: choose pasteurized dairy, and cook fish, eggs and meat through.", citationIds: ["cdc-listeria-pregnancy"] });
    if (!p.supplements.includes("prenatal")) add({ id: "pregnancy.folate", category: "C", severity: "info", title: "Folate needs rise in pregnancy", message: "A prenatal supplement is commonly recommended. Ask your clinician.", citationIds: ["iom-folate-1998"] });
    if (p.eatingPattern === "vegan") add({ id: "pregnancy.vegan", category: "C", severity: "warning", title: "Vegan eating in pregnancy needs a clinician's plan", message: "Kirby's vegan guidance covers non-pregnant adults.", citationIds: ["and-vegetarian-position"] });
  }

  // D/E: eating-pattern notes (aggregated into one row)
  const b12 = c.blueprint.coverage.find((r) => r.nutrient === "vit_b12_ug");
  if (p.eatingPattern === "vegan" && !p.supplements.includes("b12") && b12 && b12.status !== "met") add({ id: "vegan.b12", category: "D", severity: "warning", aggregate: agg, title: "B12 needs fortified foods or a supplement", message: "No plant food reliably supplies vitamin B12.", citationIds: ["iom-b12-1998", "and-vegetarian-position"], action: { label: "Show fortified options", op: "lockFood", arg: "fortified:vit_b12_ug" } });
  if (plantBased(p) && !p.supplements.includes("fish_oil")) add({ id: "vegan.epa_dha", category: "D", severity: "info", aggregate: agg, title: "Long-chain omega-3s", message: "EPA and DHA come mainly from seafood, so a plant-based week has almost none. Algae oil is a plant source; add it under supplements if you take it.", citationIds: ["usda-dga-2020-2025-epa-dha"] });
  if (plantBased(p)) add({ id: "plant.iron", category: "D", severity: "info", aggregate: agg, title: "Iron target raised 1.8×", message: "Pair beans and greens with vitamin C foods.", citationIds: ["nasem-dri", "iom-iron-2001"] });
  // Iodine is now tracked from the USDA/FDA/ODS-NIH Iodine Database; the note only shows for plant-based weeks that fall short.
  const iodine = c.blueprint.coverage.find((r) => r.nutrient === "iodine_ug");
  if (plantBased(p) && iodine && (iodine.status === "short" || iodine.status === "below_ai")) add({ id: "vegan.iodine", category: "D", severity: "info", aggregate: agg, title: "Iodine", message: "Most foods are low in iodine; foods from the sea and iodized salt are the main sources. A little iodized salt in cooking closes the gap. Seaweed varies too widely to count on.", citationIds: ["iom-iodine-2001", "usda-iodine-db"] });
  if (plantBased(p)) add({ id: "protein.complementary", category: "E", severity: "info", aggregate: agg, title: "Mix your proteins over the day", message: "Eat a mix of legumes, grains, nuts and seeds over the day; they don't need to be combined in the same meal.", citationIds: ["and-vegetarian-position"] });

  // E: pairing
  const share = (n: NutrientId) => {
    const total = c.blueprint.coverage.find((r) => r.nutrient === n)?.amount ?? 0;
    if (!total) return 0;
    const row = c.blueprint.coverage.find((r) => r.nutrient === n);
    const all = row?.totalAmount ?? total; // shares of what's in the food, not of the absorbed amount (SPEC §5.15)
    return Math.max(0, ...c.blueprint.items.map((i) => { const f = c.foods.get(i.foodId); return f ? (i.gramsPerDay * f.per100g[n]) / 100 / all : 0; }));
  };
  if (share("iron_mg") > 0.3 && share("calcium_mg") > 0.3) add({ id: "iron.calcium.timing", category: "E", severity: "info", title: "Space calcium and iron apart", message: "Calcium can reduce iron absorption; space them apart when you can.", citationIds: ["iom-iron-2001"] });

  // Food know-how (SPEC §5.15): applied silently; an alert only when the basket can't follow a rule.
  const b12Row = c.blueprint.coverage.find((r) => r.nutrient === "vit_b12_ug");
  const b12Need = c.targets.b12FortifiedMin ?? 0;
  if (b12Need > 0 && c.blueprint.items.length) {
    const fortified = (b12Row?.target.supplementDose ?? 0) + c.blueprint.items.reduce((s, i) => { const f = c.foods.get(i.foodId); return s + (f?.tags.fortified?.includes("vit_b12_ug") ? (i.gramsPerDay * f.per100g.vit_b12_ug) / 100 : 0); }, 0);
    if (fortified < b12Need * 0.99) add({ id: "b12.fortified_51", category: "C", severity: "warning", title: "B12 from fortified foods or a supplement", message: `After 50, B12 in food is absorbed less well, so it's advised to get most of it from fortified foods or a supplement. This week has ${formatAmount("vit_b12_ug", fortified)} a day that way; ${formatAmount("vit_b12_ug", b12Need)} would be half your target.`, citationIds: ["nasem-appj-b12-older"], ...(p.supplements.includes("b12") ? {} : { action: { label: "I take B12", op: "addSupplement" as const, arg: "b12" } }) });
  }
  const folic = c.blueprint.coverage.find((r) => r.nutrient === "folic_acid_ug");
  if (folicSpecific && folic?.target.counted && (folic.status === "short" || folic.status === "below_ai")) {
    const has = p.supplements.includes("prenatal") || p.supplements.includes("multivitamin");
    add({ id: "folic.before_pregnancy", category: "C", severity: "warning", title: `Folic acid at ${Math.round(folic.pct * 100)}% of 400 µg`, message: `If you could become pregnant, 400 µg of folic acid a day from fortified foods or a supplement is advised. This week's fortified foods give ${formatAmount("folic_acid_ug", folic.amount)}.`, citationIds: ["nasem-appj-folic-acid"], ...(has ? {} : { action: { label: "I take a prenatal", op: "addSupplement" as const, arg: "prenatal" } }) });
  }
  const lockedRice = c.blueprint.items.filter((i) => (c.foods.get(i.foodId)?.iAsUgPerG ?? 0) > 0 && p.likedFoods.some((l) => l.locked && l.foodId === i.foodId));
  if (lockedRice.length) {
    const scale = c.targets.household?.scale ?? 1;
    const ias = c.blueprint.items.reduce((s, i) => s + i.gramsPerDay * 7 * (c.foods.get(i.foodId)?.iAsUgPerG ?? 0), 0) / scale;
    if (ias > RICE_IAS_UG_PER_WEEK * 1.02) add({ id: "rice.arsenic.locked", category: "B", severity: "caution", title: "More rice than Kirby would pick", message: `Rice carries some inorganic arsenic, so Kirby keeps it to about 3 servings a week and varies grains. Your locked rice puts this week at about ${Math.round((ias / RICE_IAS_UG_PER_WEEK) * 10) / 10}× that. Cooking rice in plenty of water and draining it lowers the arsenic (and some added vitamins).`, citationIds: ["fda-arsenic-food"] });
  }

  // B: AMDR (actual split)
  const kcal = c.blueprint.totals.kcal || 1;
  const carb = (4 * c.blueprint.totals.carbG) / kcal;
  const fat = (9 * c.blueprint.totals.fatG) / kcal;
  if (c.blueprint.items.length && (carb < 0.45 || carb > 0.65 || fat < 0.2 || fat > 0.35)) add({ id: "macro.outside_amdr", category: "B", severity: "info", title: "Outside the typical carb/fat range", message: "This split is outside the range linked to the lowest long-term risk (AMDR: 45–65% carbs, 20–35% fat). It's allowed, and Kirby still meets your other targets.", citationIds: ["nasem-dri"] });

  // Allergen cross-contact, scope, perishables
  if (p.allergens.length) add({ id: "allergen.crosscontact", category: "C", severity: "info", title: "Check labels for 'may contain'", message: "Kirby can't see cross-contact on packaging.", citationIds: ["fda-falcpa"] });
  if (p.managesCondition) add({ id: "scope.condition", category: "scope", severity: "info", title: "A general plan, not condition-specific", message: "Kirby can't account for health conditions or medications. Please check this list with your clinician or a registered dietitian.", citationIds: [] });
  const days = c.blueprint.weeks * 7;
  if (days > 7) {
    for (const i of c.blueprint.items) {
      const f = c.foods.get(i.foodId);
      if (f && f.perishability.shelfDays < days) {
        add({ id: "perishable.period", category: "F", severity: "info", aggregate: "perishables", title: `Buy ${f.name.split(",")[0]} weekly`, message: f.perishability.frozenAltId ? "Or use the frozen version." : "It won't keep for the whole period.", citationIds: [] });
      }
    }
  }
  // Large amounts (SPEC §5.18): say so and let the person choose, rather than silently accepting or preventing it.
  for (const lg of largeGroups(c.blueprint.items, c.foods, c.usualGroups, c.targets.kcalBasket, p)) {
    const noun = GROUP_NOUN[lg.group]!;
    const total = noun.unit === "cups" ? `${quarters(lg.amount)} ${lg.amount > 1.125 ? "cups" : "cup"}` : noun.unit === "oz" ? `${Math.round(lg.amount)} oz` : noun.unit === "eggs" ? `${Math.round(lg.amount)}` : `${Math.round(lg.amount)} g`;
    const list = lg.foods.slice(0, 3).map((m) => `${kitchenAmount(m.food, m.gramsPerDay)} ${m.food.name.split(",")[0]!.toLowerCase()}`).join(", ");
    add({
      id: `amount.large.${lg.group}`, category: "B", severity: "warning",
      title: `About ${total} of ${noun.name} a day`,
      message: `That's ${lg.factor >= 2.95 ? Math.round(lg.factor) : (Math.round(lg.factor * 2) / 2).toString().replace(".5", "½")}× what most people eat (${list}). It's the cheapest way to meet your targets on your budget. Keep it, or use ordinary amounts and let other foods make up the difference; the week may cost more.`,
      citationIds: ["nhanes-wweia-2017-2018"],
      action: { label: "Use ordinary amounts", op: "amountChoice", arg: lg.group satisfies TemplateGroupId },
    });
  }
  return out;
}

const SEVERITY_ORDER: Record<Severity, number> = { warning: 0, caution: 1, info: 2 };

/** Aggregate alerts sharing a key into one row and sort by severity (§6.1). */
export function groupAlerts(alerts: FiredAlert[], pattern?: Profile["eatingPattern"]): FiredAlert[] {
  const rows: FiredAlert[] = [];
  const groups = new Map<string, FiredAlert[]>();
  for (const a of alerts) {
    if (!a.aggregate) rows.push(a);
    else groups.set(a.aggregate, [...(groups.get(a.aggregate) ?? []), a]);
  }
  for (const [key, list] of groups) {
    if (list.length === 1) {
      rows.push(list[0]!);
      continue;
    }
    const sev = list.map((a) => a.severity).sort((a, b) => SEVERITY_ORDER[a] - SEVERITY_ORDER[b])[0]!;
    const noun = key.startsWith("pattern:") ? PATTERN_NOUN[(key.slice(8) as Profile["eatingPattern"]) ?? pattern ?? "omnivore"] : null;
    rows.push({
      id: `group.${key}`,
      category: "D",
      severity: sev,
      aggregate: key,
      title: noun ? `${list.length} things to know as a ${noun}` : `${list.length} foods to buy weekly`,
      message: list.map((a) => a.title).join(" · "),
      citationIds: [...new Set(list.flatMap((a) => a.citationIds))],
      children: list,
    });
  }
  return rows.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
}
