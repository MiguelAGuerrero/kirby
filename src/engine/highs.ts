/**
 * HiGHS loader shared by Node (tests, build scripts) and the browser worker.
 * In the browser, pass `locateFile` so the bundler-resolved wasm URL is used.
 */
import highsLoader, { type Highs, type InitOptions } from "highs";

let instance: Promise<Highs> | null = null;

export function loadHighs(options?: InitOptions): Promise<Highs> {
  if (!instance) instance = highsLoader(options);
  return instance;
}

export type { Highs };
