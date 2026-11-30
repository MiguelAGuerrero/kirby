/**
 * `npm run prices:refresh`: re-download the BLS average price, BLS CPI and USDA AMS retail snapshots, then ingest and rebuild public/data.
 * BLS_CONTACT_EMAIL, when set, is sent to BLS as the contact in the User-Agent (ingest/lib/bls.ts).
 * MARS_API_KEY is the USDA My Market News key for the weekly retail reports (ingest/adapters/ams-retail.ts).
 * Writes data/.download/price-changes.md (gitignored): the default prices that moved, for the pull request the monthly
 * workflow (.github/workflows/prices.yml) opens.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { blsUserAgent } from "../ingest/lib/bls";
import type { Food } from "../src/data/schema";
import { buildAll } from "./build-data";
import { ingest } from "./ingest";

/** A move this large between two refreshes is worth a look before merging (a wrong unit or a bad upstream value). */
export const CHECK_RATIO = 1.25;

type Priced = Pick<Food, "id" | "defaultPrice">;

/** Markdown summary of default prices that changed between two builds. */
export function priceChanges(before: Priced[], after: Priced[], warnings: string[] = []): string {
  const old = new Map(before.map((f) => [f.id, f.defaultPrice]));
  const rows: string[] = [];
  let check = 0;
  for (const f of after) {
    const a = old.get(f.id);
    const b = f.defaultPrice;
    if (!b || (a && a.amount === b.amount && a.source === b.source && a.observedDate === b.observedDate)) continue;
    const comparable = a !== undefined && a.unitLabel === b.unitLabel;
    const ratio = comparable ? b.amount / a.amount : 1;
    const big = ratio > CHECK_RATIO || ratio < 1 / CHECK_RATIO;
    if (big) check++;
    const pct = comparable ? `${ratio >= 1 ? "+" : "-"}${Math.abs((ratio - 1) * 100).toFixed(1)}%${big ? " (check)" : ""}` : "";
    rows.push(`| ${f.id} | ${a ? `$${a.amount.toFixed(2)} (${a.source} ${a.observedDate})` : "none"} | $${b.amount.toFixed(2)} (${b.source} ${b.observedDate}) | ${pct} | ${b.unitLabel} |`);
  }
  const counts: Record<string, number> = {};
  for (const f of after) if (f.defaultPrice) counts[f.defaultPrice.source] = (counts[f.defaultPrice.source] ?? 0) + 1;
  const bySource = Object.entries(counts).sort().map(([k, v]) => `${v} ${k}`).join(", ");
  const lines = [`Default prices by source: ${bySource}.`, ""];
  if (!rows.length) lines.push("No default price changed.");
  else {
    const flagged = check ? ` ${check} moved more than ${Math.round((CHECK_RATIO - 1) * 100)}% (marked "check"): look at those before merging.` : "";
    lines.push(`${rows.length} default price(s) changed.${flagged}`, "", "| Food | Before | After | Change | Per |", "|---|---|---|---|---|", ...rows);
  }
  if (warnings.length) lines.push("", "Warnings:", ...warnings.map((w) => `- ${w}`));
  return lines.join("\n") + "\n";
}

const WARNING = "WARNING: price ";

async function main(root: string) {
  const foodsPath = join(root, "public/data/foods.v1.json");
  blsUserAgent(); // fail before any work on a malformed contact address
  const before = existsSync(foodsPath) ? (JSON.parse(readFileSync(foodsPath, "utf8")) as { foods: Priced[] }).foods : [];
  await ingest(root, { refresh: "bls.average-prices" });
  await ingest(root, { refresh: "bls.cpi.food" });
  const warnings: string[] = [];
  // The USDA retail reports need an API key. Without one (or when USDA is down) the previous snapshot is kept.
  try {
    await ingest(root, { refresh: "usda.ams.retail-features" });
  } catch (e) {
    const w = `USDA AMS advertised prices were NOT refreshed (${(e as Error).message}); the previous snapshot is in use`;
    console.log(WARNING + w);
    warnings.push(w);
  }
  const log = (s: string) => {
    console.log(s);
    if (s.startsWith(WARNING)) warnings.push(s.slice(WARNING.length));
  };
  const { foods } = buildAll(root, { log });
  const summary = priceChanges(before, foods.foods, warnings);
  mkdirSync(join(root, "data/.download"), { recursive: true });
  writeFileSync(join(root, "data/.download/price-changes.md"), summary);
  console.log("\n" + summary);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main(process.cwd()).catch((e) => {
    console.error((e as Error).message);
    process.exit(1);
  });
}
