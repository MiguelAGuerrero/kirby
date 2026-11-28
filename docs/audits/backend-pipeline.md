# Backend / pipeline audit — Kirby

Scope: the build-time data pipeline (`ingest/`, `scripts/`, `data/`) and the in-browser optimizer (`src/engine/`). Audited 2026-11-28 at commit `9c910be`.

What I ran: `npm run data` (passes, 194 strict warnings), `KIRBY_STRICT=1 npm run data` (exit 1), `npx vitest run ingest scripts src/engine` (101/101 pass, 49 s), `tsc` (clean), `eslint` (clean), `npm audit`, and a probe that measures model size and timing on the real 92-food set. After the runs, the tree was restored to its committed state.

## P0

**P0-1. Any data rebuild makes the matrix stale.**
- `buildAll` stamps `generatedAt = new Date()` into `foods.v1.json` (`scripts/build-data.ts:173,183`).
- The matrix hashes that raw text (`scripts/build-matrix.ts:176`), and the app compares only that hash (`src/data/load.ts:34`).
- Observed: one `npm run data` changed the hash from `76c9123a…` (the manifest's value) to `948dee35…`. The only diff was the timestamp, and the app silently fell back to the full solve.
- `build:release` runs `npm run data`, so every release ships a dead matrix.
- The manifest has no reference, template, adapter or solver-option hashes, so a DRI change keeps the matrix "fresh".
- `solver: "highs-1.16.0"` is hard-coded (`:178`), while `package.json` pins `highs` at `^1.16.0`.
- **Fix:**
  - Hash the content without the timestamp.
  - Add `referenceHash`, `templatesHash`, `adaptersHash`, `optionsHash`, and the `highs` version read from its `package.json`, and compare all of them at load.
  - Add a CI check that the manifest matches the hashes of `public/data`.

**P0-2. The matrix QA gate is logged, not enforced.**
- `build-matrix.ts:190-196` only prints the count of variants with HEI < 80. It never checks MEDAS, template ±10 %, anti-collapse, or the 1 % reconstruction match.
- A "tombstone" is any variant with empty items (`:97`), so timeouts count as infeasible.
- The shipped matrix: 119 of 864 variants have HEI < 80, and 516 of 864 have `driMet=false` (all 432 `lean` and 84 `full`). It has zero tombstones.
- **Fix:** fail the build on any variant that violates §5.7, record tombstones only on solver status `Infeasible`, and emit a QA report.

**P0-3. The strict citation gate sees only `foods` and `reference`.**
- `strictCheck` (`build-data.ts:127-154`) never sees the alert rules. Those are TypeScript and cite unverified sources (`src/rules/alerts.ts:81-84`: `nih-ods-b12`, `nih-ods-iodine`, `nih-ods-omega3`).
- It also never sees matrix cells or template character rules.
- The gate fails today only because of the DRIs. Once those are verified, a release would pass while §7.3 is violated.
- **Fix:** export every rule's `citationIds` (or move rules to `data/rules/*.yaml` as specced) and gate them, along with the matrix, in `build:release`.

**P0-4. Time limits make results depend on the machine, and the label hides it.**
- Each stage gets `max(0.3, limit/stages)` seconds (`optimize.ts:390`), so with 8 stages the floor alone is 2.4 s.
- "Approximate" counts only time-outs in feasibility, protein or micros (`:509`).
- Probe, omnivore at 2,000 kcal:
  - `timeLimitSec=4`: 3.4 s, $27.43, status `optimal`.
  - `timeLimitSec=1`: 2.3 s, $42.12 (+54 %), still `optimal`. The cost stage hit `timeLimit`.
- The matrix solves with a 6 s wall clock across `cpus().length` parallel shards (`build-matrix.ts:92,139`), so its sets depend on CPU load.
- M3's target is under 500 ms on a phone. The worker gives each `plan()` 4 s, and one request runs about 6 plans (`worker.ts:29-43`).
- **Fix:**
  - Give the whole request one deadline.
  - Mark a plan approximate when the cost stage times out too.
  - Make builds use deterministic limits (`mip_max_nodes`, `threads: 1`, a fixed `random_seed`).

## P1

1. **Dense share rows dominate the model.**
   - Each `share_n_f` row (`optimize.ts:180-191`) and each `kshare`/`cshare` row (`:208-219`) lists every food.
   - Measured: 1,024 rows and 56,828 nonzeros. The 535 share rows hold 77 % of the nonzeros.
   - It scales as O(nutrients × foods²), so about 350k nonzeros at 250 foods.
   - **Fix:** add one row per nutrient, `T_n = Σ a_gn·x_g`. Each share row becomes `a_fn·x_f − 0.4·T_n ≤ sl` with 3 nonzeros.
2. **Scaling.**
   - Coefficients span 1.2e-5 to 2.6e3, and objective weights mix `100/E`, `200/budgetDay` and `0.002/ub`.
   - **Fix:** scale each nutrient row by `1/min_n` and normalize stage objectives, so lock-row tolerances mean the same thing in every stage.
3. **One provenance per DRI row.**
   - `weakestStatus` (`dri-nasem.ts:121`) taints a verified RDA with its UL's status.
   - 156 of the 192 recalled rows are recalled only because of the UL, and in 60 of them that UL is never applied.
   - **Fix:** split `DriRowZ` (`schema.ts:138-147`) into `minProvenance` and `ulProvenance`, and gate only the parts that are used.
4. **Nutrient schema gaps.**
   - The vitamin A UL needs retinol, but Kirby tracks only RAE. The folic acid UL needs folic acid, but Kirby tracks only DFE.
   - Neither UL is enforced; safety rests on caps (beef liver 4,970 µg RAE/100 g; fortified cereal 1,200 µg DFE/100 g, up to 112 g/day).
   - Iodine is absent, yet the `vegan.iodine` alert exists.
   - **Fix:** add `retinol_ug` (FDC 319) and `folic_acid_ug` (431) with their ULs, and an iodine-database adapter.
5. **Missing nutrients become 0.**
   - `fdc-sr-legacy.ts:125` writes 0, and `missing` is dropped from `FoodZ` (`schema.ts:92`).
   - 12 of 92 foods are affected, for example tempeh `fiber_g`=0 and edamame `satfat_g`=0.
   - **Fix:** keep `missing` on `Food` and fail the strict gate on a missing nutrient that has a target or UL, unless it is waived.
6. **Swapping an adapter still requires downstream changes.**
   - Reconciliation isn't implemented. `ingest.ts:43-49` concatenates records, and `build-data.ts:175` keeps the *last* one, while `sources.yaml:5-6` says first wins. No diff report is written.
   - `otherUsesFrom` is hard-wired to the DGA adapter id (`ingest.ts:55-58`), and its output is never read.
   - Prices and equivalents bypass adapters.
   - Edition text is hard-coded downstream (`build-data.ts:89`), and `patternId` is a DGA-2020 enum (`schema.ts:151`).
   - No test performs M1's "swap in a test adapter" check.
7. **Snapshot checksums are never verified.**
   - `readRawFiles` (`run.ts:129-131`) doesn't check files against `source.json`.
   - DRI has no `source.json`.
   - The DGA `source.json` promises a `--refresh` sha check that doesn't exist (`ingest.ts:32` throws).
   - The FDC `rawChecksum` covers only `food_nutrient.csv` (`fdc-sr-legacy.ts:82`).
8. **`build-matrix` is fragile.**
   - When one shard fails, the other children keep running and temporary files leak.
   - There is no retry or resume.
   - The budget is checked after writing (`:188` vs `:193`).
   - The build isn't wired into any npm script.
9. **The worker has no cancellation or coalescing.**
   - Slider drags queue whole pipelines.
   - `requestWhyNot` never resolves on error (`client.ts:79` drops the event).
   - `loadData("/")` (`worker.ts:26`) ignores `BASE_URL`.
10. **Supply chain.**
    - `npm audit` reports 22 issues: 2 critical (`vitest`/`tinypool`), 4 high (`vite`, `playwright`, `zod`).
    - The production `zod` issue (memory exhaustion on oversized collections) matters if user imports are validated.
    - Upgrade the dev toolchain and `zod`.

## P2

- A failed strict run still rewrites `data/canonical/*` (ingest runs before the gate, `build-all.ts:76-77`). Stage the output and move it into place after the gate passes.
- `CURATED_RETRIEVED` and `PRICE_OBSERVED` are constants (`build-data.ts:35-36`).
- When two DRI keys tie on specificity, `valueFor` resolves the tie by YAML order (`dri-nasem.ts:60`).
- The `loadHighs` singleton (`highs.ts:13-17`) is never reset after a WASM abort.
- The grid has drifted from the spec: 432 cells in 400-kcal steps (`build-matrix.ts:40`) against about 800 in 200-kcal steps. Dedup is low (840 sets for 864 variants).
- The schema adds `estimate` to `Provenance.status`, which the spec doesn't list. 206 estimate records pass the gate unbounded.
- No `engines` field or `.nvmrc`. All dependency ranges are carets (the lockfile v3 does have integrity hashes).
- The determinism test is soft (Jaccard ≥ 0.85, `adversarial.test.ts:126`).
- **Untested:** `ingest.ts` orchestration, the `runAdapter` failure path, the CSV parser, `refresh`, all of `build-matrix.ts`, the `load.ts` staleness check, worker errors, time-limit behaviour, and model size.

## Proposed CI (`.github/workflows/ci.yml`)

```yaml
on: [push, pull_request]
permissions: { contents: read }
jobs:
  static: npm ci; npm audit signatures; npm audit --omit=dev --audit-level=high; npm run lint; npx tsc --noEmit -p .
  data:   HTTPS_PROXY=http://0.0.0.0:9 npm run data            # proves offline
          node scripts/verify-snapshots.ts                       # sha256 vs source.json (new)
          git diff --exit-code data/canonical public/data        # determinism
          KIRBY_STRICT=1 npm run data || node scripts/strict-ratchet.ts  # ≤ baseline until M9, then hard
  unit:   npx vitest run ingest scripts
  engine: npx vitest run src/engine; node scripts/model-size.ts --max-nnz 80000   # timeout 15m
  matrix: node scripts/check-matrix.ts   # manifest == hashes, gzip ≤ 50 KB, QA gate
          # full rebuild on data/**, ingest/**, src/engine/** or nightly; deterministic limits; upload + cell diff
  e2e:    Playwright at 360 px (needs: static)
```

Pin actions by SHA, use `setup-node` with `.nvmrc` and the npm cache, add Dependabot for `npm` and `github-actions`, and require every job in branch protection.

## What's solid

- Snapshot-first, offline ingest. Canonical output is byte-for-byte deterministic (a re-run produced no diff) and diffs one record per line.
- Adapters own unit conversion (EPA+DHA g→mg, IU→µg as `derived`, DGA ranges and fractions). Locators are exact, and combined records take the weakest status of their parts.
- Zod validates at adapter output, at build output, and at app load.
- The DGA transcription QA tests (subgroups sum to totals) are excellent.
- For the data it covers, the strict gate fails for the right reasons (192 recalled DRI rows and the unverified `nasem-dri` citation) and writes nothing to `public/data`. Dangling citation ids always throw.
- Supplement-only ULs stay off food totals, and the known gaps are documented honestly in `ingest/README.md`.
- The engine always returns a plan (elastic feasibility plus lexicographic lock rows), and `model.dispose()` runs in `finally`.
- The matrix is 19.2 KB gzip, well under its 50 KB budget, and the full-solve fallback works.
