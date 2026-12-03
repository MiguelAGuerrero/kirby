/**
 * Reads the text in a photo on the device (Tesseract, WebAssembly). The photo never leaves the phone. The reader's
 * files come from Kirby's own ocr/ folder (see vite.config.ts) the first time it is used, and are cached after that.
 * Only ever loaded with a dynamic import(), so none of it is in the app's first download.
 */
import { createWorker, type Worker } from "tesseract.js";

/** Long side the photo is scaled to: large enough for small label print, small enough to read in a few seconds. */
const TARGET_PX = 2000;

let worker: Promise<Worker> | null = null;

function getWorker(): Promise<Worker> {
  if (!worker) {
    const dir = new URL(`${import.meta.env.BASE_URL}ocr/`, window.location.href).href;
    worker = createWorker("eng", 1, { workerPath: `${dir}worker.min.js`, corePath: dir, langPath: dir, gzip: true }).catch((e) => {
      worker = null; // let the next photo try again (e.g. back online)
      throw e;
    });
  }
  return worker;
}

/** The photo as a grey canvas at a size the reader handles well. Small photos are enlarged: label print needs the pixels. */
async function prepare(file: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(3, TARGET_PX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.filter = "grayscale(1) contrast(1.25)";
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

/** The text in a photo, as lines. Throws when the reader can't be loaded or the file isn't an image. */
export async function readText(file: Blob): Promise<string> {
  const canvas = await prepare(file);
  const w = await getWorker();
  const { data } = await w.recognize(canvas);
  return data.text;
}
