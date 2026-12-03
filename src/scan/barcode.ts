/**
 * Barcode scanning for product (retail) codes. Decoding happens on the device: the native BarcodeDetector where the
 * browser has one with the product formats (Android Chrome), otherwise a ZXing WebAssembly ponyfill that is loaded
 * on demand from Kirby's own files (see ./ponyfill.ts). Camera frames never leave the device.
 */

const PRODUCT_FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e"] as const;
/** Time between detection attempts (~5 per second). */
const DETECT_INTERVAL_MS = 200;

/** True when the last digit is the GS1 mod-10 check digit of the digits before it. */
function hasValidCheckDigit(digits: string): boolean {
  let sum = 0;
  for (let i = digits.length - 2, weight = 3; i >= 0; i--, weight = 4 - weight) sum += Number(digits[i]) * weight;
  return (10 - (sum % 10)) % 10 === Number(digits[digits.length - 1]);
}

/** Expands a zero-suppressed 8-digit UPC-E code (number system 0 or 1) to its 12-digit UPC-A form; null when it isn't one. */
function expandUpcE(digits: string): string | null {
  if (!/^[01]\d{7}$/.test(digits)) return null;
  const ns = digits[0]!, m = digits.slice(1, 7), check = digits[7]!;
  const last = m[5]!;
  let body: string;
  if (last <= "2") body = `${m.slice(0, 2)}${last}0000${m.slice(2, 5)}`;
  else if (last === "3") body = `${m.slice(0, 3)}00000${m.slice(3, 5)}`;
  else if (last === "4") body = `${m.slice(0, 4)}00000${m[4]}`;
  else body = `${m.slice(0, 5)}0000${last}`;
  return `${ns}${body}${check}`;
}

/**
 * Digits only; accepts UPC-A (12), EAN-13 (13), EAN-8 (8) and UPC-E (8). Validates the check digit.
 * Returns canonical digits or null. Tolerates spaces and dashes in the input.
 *
 * Canonical form: one product always gets one string, whichever decoder read it.
 * - UPC-A stays 12 digits. A 13-digit code with a leading 0 is the same UPC-A written as EAN-13, so the 0 is dropped.
 * - An 8-digit code with a valid EAN-8 check digit is returned as is.
 * - An 8-digit code that is only valid as UPC-E is expanded to the 12-digit UPC-A it stands for.
 */
export function normalizeBarcode(text: string): string | null {
  const digits = text.replace(/[\s-]/g, "");
  if (!/^\d+$/.test(digits)) return null;
  if (digits.length === 12) return hasValidCheckDigit(digits) ? digits : null;
  if (digits.length === 13) {
    if (!hasValidCheckDigit(digits)) return null;
    return digits.startsWith("0") ? digits.slice(1) : digits;
  }
  if (digits.length === 8) {
    if (hasValidCheckDigit(digits)) return digits;
    const upcA = expandUpcE(digits);
    return upcA && hasValidCheckDigit(upcA) ? upcA : null;
  }
  return null;
}

export type ScanErrorKind = "denied" | "no-camera" | "unsupported";

export class ScanError extends Error {
  kind: ScanErrorKind;
  constructor(kind: ScanErrorKind, message?: string) {
    super(message ?? kind);
    this.name = "ScanError";
    this.kind = kind;
  }
}

export interface Scanner {
  stop(): void;
  /** true when the device camera exposes a torch */
  torch: boolean;
  setTorch(on: boolean): Promise<void>;
}

/** The part of the Barcode Detection API this module uses; the native class and the ponyfill both fit it. */
interface Detector {
  detect(image: HTMLVideoElement): Promise<Array<{ rawValue: string }>>;
}
interface DetectorClass {
  new (options?: { formats?: string[] }): Detector;
  getSupportedFormats(): Promise<readonly string[]>;
}

let detectorClass: Promise<DetectorClass> | null = null;

/** The native BarcodeDetector when it reads all the product formats, otherwise the lazily loaded ponyfill. */
function loadDetectorClass(): Promise<DetectorClass> {
  detectorClass ??= (async () => {
    const native = (globalThis as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
    if (native) {
      try {
        const supported = await native.getSupportedFormats();
        if (PRODUCT_FORMATS.every((f) => supported.includes(f))) return native;
      } catch {
        // fall through to the ponyfill
      }
    }
    const { BarcodeDetector } = await import("./ponyfill");
    return BarcodeDetector as unknown as DetectorClass;
  })();
  // A failed load (e.g. offline before the chunk was cached) must be retried on the next scan, not remembered.
  detectorClass.catch(() => (detectorClass = null));
  return detectorClass;
}

function cameraError(e: unknown): ScanError {
  const name = e instanceof Error ? e.name : "";
  const message = e instanceof Error ? e.message : String(e);
  if (name === "NotAllowedError" || name === "SecurityError") return new ScanError("denied", message);
  if (name === "NotFoundError" || name === "OverconstrainedError" || name === "NotReadableError" || name === "AbortError")
    return new ScanError("no-camera", message);
  return new ScanError("unsupported", message);
}

/**
 * Opens the rear camera into `video`, runs a detect loop (~5 per second; EAN-13, EAN-8, UPC-A, UPC-E) and calls
 * onCode once per distinct valid code (normalized with normalizeBarcode). Throws ScanError:
 * "denied" (permission refused), "no-camera" (none found or it can't be opened), "unsupported" (no camera API,
 * insecure page, or the decoder could not be loaded). stop() stops every camera track and the loop.
 */
export async function startScanner(video: HTMLVideoElement, onCode: (code: string) => void): Promise<Scanner> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia)
    throw new ScanError("unsupported", "This browser cannot open the camera here.");

  // Start fetching the decoder while the permission prompt is up.
  const detectorLoading = loadDetectorClass();
  detectorLoading.catch(() => undefined);

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
    });
  } catch (e) {
    throw cameraError(e);
  }

  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    stopped = true;
    if (timer !== undefined) clearTimeout(timer);
    for (const t of stream.getTracks()) t.stop();
    if (video.srcObject === stream) video.srcObject = null;
  };

  let detector: Detector;
  try {
    const Cls = await detectorLoading;
    detector = new Cls({ formats: [...PRODUCT_FORMATS] });
    video.playsInline = true; // iOS: stay in the page instead of going full screen
    video.muted = true;
    video.srcObject = stream;
    await video.play();
  } catch (e) {
    stop();
    throw e instanceof ScanError ? e : new ScanError("unsupported", e instanceof Error ? e.message : String(e));
  }

  const seen = new Set<string>();
  const tick = async () => {
    if (stopped) return;
    if (video.readyState >= 2 && video.videoWidth > 0) {
      try {
        for (const { rawValue } of await detector.detect(video)) {
          const code = normalizeBarcode(rawValue);
          if (stopped) return;
          if (code && !seen.has(code)) {
            seen.add(code);
            onCode(code);
          }
        }
      } catch {
        // A frame that fails to decode (e.g. the video is between states) is skipped; the next one is tried.
      }
    }
    if (!stopped) timer = setTimeout(tick, DETECT_INTERVAL_MS);
  };
  timer = setTimeout(tick, 0);

  const track = stream.getVideoTracks()[0];
  const capabilities = (track?.getCapabilities?.() ?? {}) as { torch?: boolean };
  return {
    stop,
    torch: capabilities.torch === true,
    async setTorch(on: boolean) {
      if (!track || stopped) return;
      await track.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] });
    },
  };
}
