# Ingest pipeline

Every external dataset reaches the app through a **source adapter** (SPEC §3.4). Adapters read a committed snapshot
under `data/raw/<source>/<edition>/`, emit canonical records (`Canonical<T> = { record, provenance }`) validated with
Zod, and `scripts/build-data.ts` turns those into `public/data/foods.v1.json` and `public/data/reference.v1.json`.

```
data/raw/…  ──ingest/adapters/*──►  data/canonical/<kind>.json  ──scripts/build-data.ts──►  public/data/*.v1.json
                    ▲                                                   ▲
            data/sources.yaml                      data/foods.curated.yaml, data/citations.yaml
```

| Command | What it does |
|---|---|
| `npm run data` | `scripts/build-all.ts`: ingest from snapshots (offline), then build. Prints a warning count for recalled values / unverified citations. |
| `KIRBY_STRICT=1 npm run data` | Same, but fails on any `recalled` provenance or any referenced citation with `verified: false`. |
| `npm run data:ingest` | Adapters only → `data/canonical/`. |
| `npm run data:ingest -- --refresh <adapterId>` | Re-download that source, rewrite its snapshot (prints which files changed), then ingest. |
| `npm run prices:refresh` | Re-download the BLS average price, BLS CPI and USDA AMS retail snapshots, ingest, build, and write `data/.download/price-changes.md` (what moved). Run monthly by `.github/workflows/prices.yml`, which opens a pull request. Set `BLS_CONTACT_EMAIL` to send BLS a contact address in the User-Agent. |
| `npx vitest run ingest scripts` | Adapter and build tests (fixtures in `ingest/__fixtures__/`). |

## Active adapters

| Kind | Adapter id | Snapshot | Notes |
|---|---|---|---|
| nutrients (+ portions) | `usda.fdc.sr-legacy.2018-04` | `data/raw/fdc-sr-legacy/2018-04/*.csv`, `source.json` | Filtered to curated fdcIds and Kirby-tracked nutrients; `source.json` holds the upstream zip sha256. `--refresh` downloads the zip to `data/.download/` (gitignored), unzips with fflate, re-filters. EPA (629) + DHA (621) g → `epa_dha_mg`; retinol (319) → `retinol_ug`; folic acid (431) → `folic_acid_ug`. `sr_legacy_food.csv` gives each food's SR NDB number (`record.ndbNumber`). Absent nutrients → 0 and are listed in `record.missing` and the provenance locator; `iodine_ug` is not in SR Legacy (0, never "missing"). |
| pattern-table | `usda.dga.2020-2025.food-patterns` | `data/raw/dga-2020-2025/appendix3.yaml` | Hand transcription of Tables A3-2/A3-4/A3-5, cells exactly as printed. All mapping (ranges → midpoint, eggs, legumes, nuts/soy split) is in the adapter. |
| dri | `nasem.dri.summary` | `data/raw/dri-nasem/summary/dri.yaml`, `data/raw/nasem-appj/2019/tables.json` | Every value is read from NASEM (2019) Appendix J, the official DRI summary tables (`data/raw/nasem-appj/2019/`: the NAP HTML, its sha256, and `tables.json` parsed from it by `ingest/lib/nasem-appj.ts`). Each part names its Appendix J table and column; the adapter checks every group's value against the printed cell, refuses a group Appendix J gives a number for but the YAML leaves out, and checks RDA/AI against the printed asterisk. Unit conversions (copper µg → mg, phosphorus/choline UL g → mg) make that part `derived`. Supplement/fortificant-only ULs become `ulNote` with no applied `ul`; the vitamin A and folate ULs are applied to `retinol_ug` and `folic_acid_ug` instead. Child groups (`c4_8`, `m/f9_13`, `m/f14_18`) are never matched by `all` or `m*`/`f*` and must be named; a part with adult values but a missing child group fails the build. |
| iodine | `usda.iodine` | `data/raw/usda-iodine/release-4/{iodine_per_100g,footnotes}.csv`, `source.json` | USDA/FDA/ODS-NIH Iodine Database Release 4.0 (2024), per 100 g sheet, cells as printed (`ingest/lib/xlsx.ts` reads the xlsx on `--refresh`). One record per database food (SR NDB numbers, Foundation ids, iodate-dough-conditioner flag, footnotes). `data/iodine-map.yaml` maps each curated food by NDB number (`verified`) or by description (`estimate`), or leaves it unmapped with a reason (iodine 0); the build sets `per100g.iodine_ug` from it and refuses an NDB claim the data doesn't back. |
| storage | `fsis.foodkeeper` | `data/raw/fsis-foodkeeper/v128-mirror/foodkeeper.json`, `source.json` | FSIS FoodKeeper v128 (2018) from a GitHub mirror; the official file returned 403, so records are `derived` and citation `fsis-foodkeeper` is unverified. One record per product with pantry/fridge/freezer min/max days (DOP_ "from date of purchase" field preferred; week 7, month 30, year 365, hour 1/24 days). "Not Recommended", "Package use-by date", "When Ripe", "Indefinitely" become kinds with no day count; an unknown metric fails the ingest. `data/foodkeeper-map.yaml` maps each curated food to a product and storage location; the build sets `perishability` from it (`shelfDays` = min at that location, `freezable`, `freezerDays`), and refuses a map that misses a food, names a wrong product, or overrides a printed day count. |
| prices | `usda.ers.fv-prices.2023` | `data/raw/ers-fv-prices/2023/{fruit,vegetables}.csv`, `source.json` | USDA ERS Fruit and Vegetable Prices, 2023 averages per pound. `data/price-map.yaml` maps a food to a product and a CPI series; the build restates the price in current dollars (price × CPI latest month ÷ CPI 2023 annual average). |
| bls-prices | `bls.average-prices` | `data/raw/bls-average-prices/latest/{prices,items}.tsv`, `source.json` | BLS Average Price Data, US city average (`APU0000…`), last 3 calendar years of `ap.data.3.Food`. One record per item: latest published month, the quantity priced (grams when it is a weight), up to 13 months of history, and `stale` when that month is over 6 months behind the newest in the snapshot. `data/price-map.yaml` maps a food to an item code; count and volume items (`per doz.`, `per gal.`) need the food's equal purchase unit. |
| ams-retail | `usda.ams.retail-features` | `data/raw/ams-retail/latest/rows.tsv`, `source.json` | USDA AMS Market News weekly grocery feature reports (dairy 2995, chicken 2756, turkey 2867, beef 3228) through the MARS API: national, conventional rows of the last 8 weeks. One record per item and pack: the store-weighted mean of the weekly advertised averages. These are sale prices, so slightly low. Refresh needs `MARS_API_KEY` (basic-auth username). |
| cpi | `bls.cpi.food` | `data/raw/bls-cpi/latest/{cpi,items}.tsv`, `source.json` | BLS CPI-U food and beverage series, US city average, not seasonally adjusted (`CUUR0000…`), from 2023: latest month and printed annual averages (period M13). |

`data/canonical/price-history.json` is written by the build, not an adapter: one row per food, month and source for
every default price shipped. A rebuild replaces the rows it recomputes and keeps older months.

## Adding or swapping an adapter

1. **Snapshot first.** Put the raw file(s) under `data/raw/<source>/<edition>/` with a `source.json`
   (`url`, `sha256`, `retrievedAt`). Large upstream files stay in `data/.download/`; commit only what the adapter reads
   (filtered CSVs, or a YAML transcription whose cells are copied exactly as printed, with table/page for each row).
2. **Write a fixture and a test** in `ingest/__fixtures__/<source>/` and `ingest/adapters/<id>.test.ts`
   (parse → normalize → schema-valid, unit conversions, provenance status/locator). Run `npx vitest run ingest/adapters/<id>`.
3. **Implement** `ingest/adapters/<id>.ts` exporting a `SourceAdapter<Raw, T>` (`ingest/types.ts`):
   `parse(files)` is format-specific; `normalize(raw)` does ALL unit and id conversion and stamps `Provenance`
   (`verified` = read from a source opened by a person/agent; `derived` = computed from verified values;
   `estimate` = curated judgement; `recalled` = from memory, blocks strict builds). Use the kind's schema as
   `recordSchema` (`PatternTableRowZ`, `DriRowZ`, `ingest/canonical.ts` for the rest).
4. **Register** it in `ingest/registry.ts`, then point `data/sources.yaml` → `active.<kind>.adapters` at the new id
   (list several for precedence; first record per entity wins). Add the provenance `sourceId` → citation id under
   `sourceCitations`, and the citation itself in `data/citations.yaml` (verified only after opening it).
5. `npm run data` and diff `data/canonical/<kind>.json` (one record per line) against the previous adapter's output.

Example: moving templates to DGA 2025–2030 means a new `usda.dga.2025-2030.*` adapter (with documented
servings → cup/oz-eq factors, each with its own provenance) and one line in `data/sources.yaml`.

## Conventions and known gaps

- `refusePct`, caps, purchase units and added sugars are curated (`kirby.curation`, status `estimate`), and so are the
  prices of the 40 foods `data/price-map.yaml` leaves unmapped (`kirby.price-estimate`). Those estimates are
  indexed to a BLS CPI-U category series from October 2026 (`cpi:` on the map entry), so each refresh moves them. FDC's SR Legacy CSV has no
  refuse field (it was in SR28 `FOOD_DES`).
- BLS answers 403 to anonymous automated clients (curl's default User-Agent); a descriptive client name is accepted.
  The rolling BLS snapshots live under `latest/`, so `git log` on them is the edition history.
- Food-group equivalents (`kirby.equivalents`) are DGA quantity-equivalent definitions × FDC portion weights
  (`derived`) or use a curated factor such as a cooking yield (`estimate`). Beans/peas/lentils count only in `legumes`.
  `red_processed_meat` is a tracking subset of `meat_poultry` (same oz-eq on both; no DGA row). US-style and
  Mediterranean-style tables combine "Meats, Poultry, Eggs", so their `meat_poultry` rows include eggs; foods carry
  eggs in `eggs`, and the engine should credit `eggs` to `meat_poultry` for templates without an `eggs` row.
- US-style/Mediterranean "Nuts, Seeds, Soy Products" is split into `nuts_seeds`/`soy` using Table A3-4's soy:nuts ratio
  at the same calorie level (`derived`). Vegetarian `legumes` = vegetable-subgroup cup-eq + protein-subgroup oz-eq / 4
  (Table A3-4 footnote d; that row's header prints "cup eq/wk" but it only sums to the protein total as oz-eq).
- "Limit on calories for other uses" has no slot in `PatternTableRowZ`; it is written to
  `data/canonical/pattern-other-uses.json`.
- `DriRowZ` has one provenance per row, so a row with a verified RDA and a derived UL is `derived` as a whole; the
  locator lists each part's status.
- The vitamin A UL (3,000 µg adults) applies to preformed vitamin A only; Kirby's `vit_a_ug` is RAE, so on `vit_a_ug` it
  is a `ulNote` (not applied) and it is enforced as the `ul` of `retinol_ug` (FDC 319). Likewise the folate UL applies to
  folic acid only: `ulNote` on `folate_ug` (DFE), `ul` on `folic_acid_ug` (FDC 431). Both rows have no minimum.
- Iodine: SR Legacy has none; 52 of 95 foods have a value from the iodine database (`data/iodine-map.yaml`), the rest are
  0. Many database foods are cooked while Kirby's are raw or dry; no yield conversion is applied, so those stay unmapped.
