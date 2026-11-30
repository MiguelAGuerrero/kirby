/**
 * BLS flat files (https://download.bls.gov/pub/time.series/): tab-separated, header row, cells padded with spaces.
 *
 * BLS asks automated clients to identify themselves and answers 403 to anonymous ones (curl's default User-Agent, for
 * one). A descriptive client name is accepted; BLS's policy also asks for a contact address, so when BLS_CONTACT_EMAIL
 * is set it is added to the User-Agent. The address is sent to BLS only and is never written to the repo.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const BLS_BASE = "https://download.bls.gov/pub/time.series";

export function blsUserAgent(env: Record<string, string | undefined> = process.env): string {
  const email = env.BLS_CONTACT_EMAIL?.trim();
  if (!email) return "kirby-price-pipeline/0.1";
  if (!/^[^\s@()]+@[^\s@()]+\.[^\s@()]+$/.test(email)) throw new Error("BLS_CONTACT_EMAIL is set but is not an email address");
  return `kirby-price-pipeline/0.1 (${email})`;
}

/** Downloads one flat file (e.g. "ap/ap.item") and keeps a copy under data/.download/bls/ (gitignored). */
export async function blsFetch(path: string, root: string): Promise<Buffer> {
  const url = `${BLS_BASE}/${path}`;
  const res = await fetch(url, { headers: { "User-Agent": blsUserAgent() } });
  if (!res.ok) throw new Error(`BLS: ${url} → HTTP ${res.status}${res.status === 403 ? " (BLS rejected the client; set BLS_CONTACT_EMAIL=<contact address> so the User-Agent carries one)" : ""}`);
  const data = Buffer.from(await res.arrayBuffer());
  const dir = join(root, "data/.download/bls");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, path.split("/").pop()!), data);
  return data;
}

/** Rows keyed by the (trimmed) header names; cells trimmed; blank lines skipped. */
export function parseBlsTsv(text: string): Record<string, string>[] {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim() !== "");
  const header = (lines.shift() ?? "").split("\t").map((h) => h.trim());
  return lines.map((l) => {
    const cells = l.split("\t");
    return Object.fromEntries(header.map((h, i) => [h, (cells[i] ?? "").trim()]));
  });
}

export function toTsv(header: string[], rows: Record<string, string>[]): string {
  return [header.join("\t"), ...rows.map((r) => header.map((h) => r[h] ?? "").join("\t"))].join("\n") + "\n";
}

export interface Obs {
  /** "YYYY-MM", or "YYYY" for an annual average (period M13). */
  period: string;
  annual: boolean;
  value: number;
}

/** Observations of a `*.data.*` file by series id, oldest first. Rows without a numeric value ("-") are dropped. */
export function observationsBySeries(rows: Record<string, string>[]): Map<string, Obs[]> {
  const out = new Map<string, Obs[]>();
  for (const r of rows) {
    const m = /^M(\d{2})$/.exec(r.period ?? "");
    if (!m || !/^\d{4}$/.test(r.year ?? "") || !/^\d+(\.\d+)?$/.test(r.value ?? "")) continue;
    const month = Number(m[1]);
    if (month < 1 || month > 13) continue;
    const obs: Obs = month === 13 ? { period: r.year!, annual: true, value: Number(r.value) } : { period: `${r.year}-${m[1]}`, annual: false, value: Number(r.value) };
    const list = out.get(r.series_id!) ?? [];
    list.push(obs);
    out.set(r.series_id!, list);
  }
  for (const list of out.values()) list.sort((a, b) => a.period.localeCompare(b.period));
  return out;
}

/** Months from "YYYY-MM" a to b (b later → positive). */
export function monthsBetween(a: string, b: string): number {
  const [ay, am] = a.split("-").map(Number) as [number, number];
  const [by, bm] = b.split("-").map(Number) as [number, number];
  return (by - ay) * 12 + (bm - am);
}

export interface BlsSource {
  page: string;
  retrievedAt: string;
  filter: string;
  files: { name: string; url: string; sha256: string }[];
}
