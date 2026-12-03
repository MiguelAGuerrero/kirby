/**
 * The ZXing (WebAssembly) BarcodeDetector ponyfill, for browsers without a usable native one (every iPhone, Firefox).
 * Only ever loaded with a dynamic import() from ./barcode.ts, so it and the decoder land in their own lazy chunk.
 *
 * The library fetches its .wasm from the jsDelivr CDN by default. Kirby works offline and makes no third-party
 * requests for code, so the file is bundled by Vite (and precached by the service worker) and the library is pointed
 * at that URL with its documented `prepareZXingModule({ overrides: { locateFile } })` hook.
 */
import { BarcodeDetector, prepareZXingModule } from "barcode-detector/ponyfill";
import wasmUrl from "zxing-wasm/reader/zxing_reader.wasm?url";

prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) => (path.endsWith(".wasm") ? wasmUrl : prefix + path),
  },
});

export { BarcodeDetector };
