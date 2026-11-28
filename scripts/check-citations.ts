/**
 * Citation coverage gate (backend audit P0). Every citation id that the app can show — alert rules,
 * DRI rows, pattern rows and foods — must exist in reference.v1.json. With KIRBY_STRICT=1, the ids
 * behind user-facing alerts must also be verified.
 */
import { readFileSync } from "node:fs";
import { FoodsFileZ, ReferenceFileZ } from "../src/data/schema";

export function alertCitationIds(source: string): string[] {
  const ids = new Set<string>();
  for (const m of source.matchAll(/citationIds:\s*\[([^\]]*)\]/g)) for (const q of m[1]!.matchAll(/"([^"]+)"/g)) ids.add(q[1]!);
  return [...ids];
}

export function checkCitations(opts: { strict: boolean; root?: string }): { errors: string[]; warnings: string[] } {
  const root = opts.root ?? ".";
  const ref = ReferenceFileZ.parse(JSON.parse(readFileSync(`${root}/public/data/reference.v1.json`, "utf8")));
  const foods = FoodsFileZ.parse(JSON.parse(readFileSync(`${root}/public/data/foods.v1.json`, "utf8"))).foods;
  const known = new Map(ref.citations.map((c) => [c.id, c]));
  const errors: string[] = [];
  const warnings: string[] = [];
  const need = (id: string, where: string, mustVerify: boolean) => {
    const c = known.get(id);
    if (!c) errors.push(`${where}: unknown citation "${id}"`);
    else if (!c.verified) (mustVerify && opts.strict ? errors : warnings).push(`${where}: citation "${id}" is not verified`);
  };
  for (const id of alertCitationIds(readFileSync(`${root}/src/rules/alerts.ts`, "utf8"))) need(id, "alerts", true);
  for (const r of ref.dri) for (const id of r.citationIds) need(id, "dri rows", false);
  for (const r of ref.patterns as Array<{ patternId: string; citationIds?: string[] }>) for (const id of r.citationIds ?? []) need(id, `pattern ${r.patternId}`, false);
  for (const f of foods) for (const id of (f as { citationIds?: string[] }).citationIds ?? []) need(id, `food ${f.id}`, false);
  return { errors: [...new Set(errors)], warnings: [...new Set(warnings)] };
}

if (process.argv[1]?.endsWith("check-citations.ts")) {
  const { errors, warnings } = checkCitations({ strict: process.env.KIRBY_STRICT === "1" });
  if (warnings.length) console.warn(`${warnings.length} warnings, e.g.\n  ${warnings.slice(0, 5).join("\n  ")}`);
  if (errors.length) {
    console.error(`Citation check failed:\n  ${errors.join("\n  ")}`);
    process.exit(1);
  }
  console.log("Citation check passed.");
}
