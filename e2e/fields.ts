/**
 * Field crawler: finds every visible form control on the page (or inside a scope) and uses it the way a person does.
 * Text and number boxes are emptied with select-all + Backspace and then typed into one key at a time;
 * Playwright's fill() sets the whole value at once, which hides fields that rewrite themselves between keystrokes
 * (the inches box that snapped back to "0", target boxes that wiped themselves on the first digit).
 *
 * Any control added later is probed automatically; specs also list the fields each screen must have. Number boxes
 * must be text inputs with inputmode (see src/components/NumberField.tsx), so type="number" is reported too.
 */
import type { Locator, Page } from "@playwright/test";

const CONTROLS = "input:not([type=hidden]):not([type=file]), select, textarea";

export interface FieldReport {
  name: string;
  kind: string;
  problems: string[];
}

/** Realistic entries by field name; anything unlisted gets a generic number or word. */
const SAMPLES: Array<[RegExp, string]> = [
  [/^age$|their age/i, "34"],
  [/pounds/i, "165"],
  [/kilograms/i, "75.5"],
  [/feet/i, "5"],
  [/inches/i, "7"],
  [/centimeters/i, "172"],
  [/outside this list/i, "300"],
  [/calories/i, "2200"],
  [/protein|fixed amount/i, "150"],
  [/hours/i, "6"],
  [/exact amount/i, "85"],
  [/^price$/i, "3.49"],
  [/^store$/i, "Aldi"],
  [/search|find a food|never include|foods you like/i, "rice"],
  [/name or label/i, "Maya"],
];
/** `kind` is "number" for any box with a number keyboard. */
export const sampleFor = (name: string, kind: string) => SAMPLES.find(([re]) => re.test(name))?.[1] ?? (kind === "number" ? "12" : "hello");

/** Accessible-ish name: aria-label, else the label's own text (not its nested options or hints), else placeholder. */
async function tagControls(root: Page | Locator): Promise<Array<{ id: string; name: string; tag: string; type: string; numeric: boolean; disabled: boolean; readOnly: boolean }>> {
  const all = root.locator(CONTROLS);
  const n = await all.count();
  const out = [];
  for (let i = 0; i < n; i++) {
    const el = all.nth(i);
    if (!(await el.isVisible())) continue;
    const id = `probe-${Date.now().toString(36)}-${i}`;
    out.push(
      await el.evaluate((node, tagId) => {
        const e = node as HTMLInputElement;
        e.setAttribute("data-probe", tagId);
        const label = e.labels?.[0];
        const own = label ? [...label.childNodes].filter((c) => c.nodeType === Node.TEXT_NODE).map((c) => c.textContent).join("") : "";
        let name = e.getAttribute("aria-label") || own.trim();
        if (!name && label) {
          const copy = label.cloneNode(true) as HTMLElement;
          copy.querySelectorAll("select, option, input").forEach((x) => x.remove());
          name = copy.textContent ?? "";
        }
        name = (name || e.getAttribute("placeholder") || e.name || "(unnamed)").replace(/\s+/g, " ").trim();
        return { id: tagId, name, tag: e.tagName.toLowerCase(), type: (e.getAttribute("type") || "").toLowerCase(), numeric: ["numeric", "decimal"].includes(e.inputMode), disabled: e.disabled, readOnly: e.readOnly };
      }, id),
    );
  }
  return out;
}

export async function probeFields(page: Page, scope?: Locator): Promise<FieldReport[]> {
  const reports: FieldReport[] = [];
  for (const c of await tagControls(scope ?? page)) {
    const loc = page.locator(`[data-probe="${c.id}"]`);
    const kind = c.tag === "input" ? c.type || "text" : c.tag;
    const r: FieldReport = { name: c.name, kind, problems: [] };
    reports.push(r);
    // The page can change while earlier fields are probed (a sheet closes, a section collapses): skip what's gone.
    if (!(await loc.isVisible().catch(() => false))) continue;
    // Number inputs change value on scroll-wheel and arrow keys and accept "e" and "-": use a text box with inputmode.
    if (kind === "number") r.problems.push('type="number" (use type="text" with inputmode)');
    if (c.disabled || c.readOnly) {
      r.problems.push(c.disabled ? "disabled" : "read-only");
      continue;
    }
    if (kind === "select") {
      const options = await loc.evaluate((s) => [...(s as HTMLSelectElement).options].filter((o) => !o.disabled).map((o) => o.value));
      for (const v of options) {
        await loc.selectOption(v);
        const got = await loc.inputValue();
        if (got !== v) r.problems.push(`chose "${v}", shows "${got}"`);
      }
    } else if (kind === "checkbox") {
      const before = await loc.isChecked();
      await loc.click();
      if ((await loc.isChecked()) === before) r.problems.push("click didn't toggle it");
      else await loc.click();
    } else if (kind === "radio") {
      await loc.click();
    } else if (kind === "range") {
      const before = await loc.inputValue();
      await loc.focus();
      await page.keyboard.press("ArrowLeft");
      const left = await loc.inputValue();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      if (left === before && (await loc.inputValue()) === before) r.problems.push("arrow keys didn't move it");
    } else if (kind === "date") {
      await loc.fill("2026-01-15");
      if ((await loc.inputValue()) !== "2026-01-15") r.problems.push("date didn't take");
    } else {
      await loc.click();
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.press("Backspace");
      const cleared = await loc.inputValue();
      if (cleared !== "") r.problems.push(`can't be emptied: shows "${cleared}" after select-all + Backspace`);
      const sample = sampleFor(c.name, c.numeric ? "number" : kind);
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.press("Backspace");
      await page.keyboard.type(sample, { delay: 20 });
      const typed = await loc.inputValue();
      if (typed !== sample) r.problems.push(`typed "${sample}" key by key, shows "${typed}"`);
    }
  }
  return reports;
}

export const fieldNames = (r: FieldReport[]) => r.map((x) => x.name);
export const fieldProblems = (r: FieldReport[]) => r.filter((x) => x.problems.length).map((x) => `${x.name} (${x.kind}): ${x.problems.join("; ")}`);
