/** All known adapters, by id. data/sources.yaml chooses which are active. */
import { dgaPatternsAdapter } from "./adapters/dga-2020-2025-patterns";
import { driAdapter } from "./adapters/dri-nasem";
import { fdcSrLegacyAdapterFor } from "./adapters/fdc-sr-legacy";
import { foodkeeperAdapter } from "./adapters/fsis-foodkeeper";
import { iodineAdapter } from "./adapters/usda-iodine";
import { ersPricesAdapter } from "./adapters/ers-fv-prices";
import { blsAveragePricesAdapter } from "./adapters/bls-average-prices";
import { amsRetailAdapter } from "./adapters/ams-retail";
import { blsCpiAdapter } from "./adapters/bls-cpi";
import type { SourceAdapter } from "./types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyAdapter = SourceAdapter<any, any>;

export const ADAPTERS: Record<string, (root: string) => AnyAdapter> = {
  "usda.fdc.sr-legacy.2018-04": (root) => fdcSrLegacyAdapterFor(root),
  "usda.dga.2020-2025.food-patterns": () => dgaPatternsAdapter,
  "nasem.dri.summary": () => driAdapter,
  "fsis.foodkeeper": () => foodkeeperAdapter,
  "usda.iodine": () => iodineAdapter,
  "usda.ers.fv-prices.2023": () => ersPricesAdapter,
  "bls.average-prices": () => blsAveragePricesAdapter,
  "bls.cpi.food": () => blsCpiAdapter,
  "usda.ams.retail-features": () => amsRetailAdapter,
};

export function getAdapter(id: string, root: string): AnyAdapter {
  const make = ADAPTERS[id];
  if (!make) throw new Error(`Unknown adapter "${id}". Known: ${Object.keys(ADAPTERS).join(", ")}`);
  return make(root);
}
