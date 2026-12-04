/** The solver on the main thread, for eat as you go's small LPs (SPEC §5.19): milliseconds each, no worker needed. */
import wasmUrl from "highs/runtime?url";
import { loadHighs } from "../engine/highs";

export const ensureSolver = () => loadHighs({ locateFile: () => wasmUrl });
