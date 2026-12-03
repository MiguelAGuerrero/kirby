import { afterEach, describe, expect, it, vi } from "vitest";
import { normalizeBarcode } from "./barcode";

describe("normalizeBarcode", () => {
  it("accepts UPC-A and keeps it at 12 digits", () => {
    expect(normalizeBarcode("737628064502")).toBe("737628064502");
    expect(normalizeBarcode("016000275287")).toBe("016000275287");
  });
  it("tolerates spaces and dashes", () => {
    expect(normalizeBarcode(" 0 16000-27528 7 ")).toBe("016000275287");
  });
  it("accepts EAN-13, and writes a UPC-A given as EAN-13 (leading 0) as 12 digits", () => {
    expect(normalizeBarcode("3017620422003")).toBe("3017620422003");
    expect(normalizeBarcode("0737628064502")).toBe("737628064502");
  });
  it("accepts EAN-8", () => {
    expect(normalizeBarcode("96385074")).toBe("96385074");
  });
  it("expands an 8-digit code that is only valid as UPC-E to its UPC-A", () => {
    expect(normalizeBarcode("04252614")).toBe("042100005264");
  });
  it("rejects wrong check digits", () => {
    expect(normalizeBarcode("737628064503")).toBeNull();
    expect(normalizeBarcode("3017620422004")).toBeNull();
    expect(normalizeBarcode("96385075")).toBeNull();
    expect(normalizeBarcode("04252615")).toBeNull();
  });
  it("rejects other lengths, letters and empty input", () => {
    for (const bad of ["", "123", "12345678901", "12345678901234", "73762806450a", "7376.28064502"]) expect(normalizeBarcode(bad)).toBeNull();
  });
});

describe("startScanner", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules(); // the module remembers which detector it chose
  });
  /** A fresh copy of the module, so each test picks its detector anew. */
  const load = () => import("./barcode");

  const fakeVideo = () =>
    ({ readyState: 4, videoWidth: 640, srcObject: null, playsInline: false, muted: false, play: () => Promise.resolve() }) as unknown as HTMLVideoElement;

  it("throws ScanError 'unsupported' when there is no camera API", async () => {
    vi.stubGlobal("navigator", {});
    const { startScanner } = await load();
    await expect(startScanner(fakeVideo(), () => undefined)).rejects.toMatchObject({ name: "ScanError", kind: "unsupported" });
  });

  it("maps a refused permission to 'denied' and a missing camera to 'no-camera'", async () => {
    class NativeDetector {
      static getSupportedFormats = async () => ["ean_13", "ean_8", "upc_a", "upc_e"];
      detect = async () => [];
    }
    vi.stubGlobal("BarcodeDetector", NativeDetector);
    const { startScanner, ScanError } = await load();
    const fail = (name: string) => ({ mediaDevices: { getUserMedia: () => Promise.reject(Object.assign(new Error(name), { name })) } });
    vi.stubGlobal("navigator", fail("NotAllowedError"));
    const denied = await startScanner(fakeVideo(), () => undefined).catch((e: unknown) => e);
    expect(denied).toBeInstanceOf(ScanError);
    expect((denied as InstanceType<typeof ScanError>).kind).toBe("denied");
    vi.stubGlobal("navigator", fail("NotFoundError"));
    await expect(startScanner(fakeVideo(), () => undefined)).rejects.toMatchObject({ kind: "no-camera" });
  });

  it("uses the native detector, reports each valid code once, and stop() ends the tracks and the loop", async () => {
    const frames = [["737628064502"], ["0737628064502", "999"], ["3017620422003"], ["737628064502"]];
    let detects = 0;
    let formats: string[] | undefined;
    class NativeDetector {
      static getSupportedFormats = async () => ["qr_code", "ean_13", "ean_8", "upc_a", "upc_e"];
      constructor(o?: { formats?: string[] }) {
        formats = o?.formats;
      }
      detect = async () => (frames[detects++] ?? []).map((rawValue) => ({ rawValue }));
    }
    vi.stubGlobal("BarcodeDetector", NativeDetector);
    const track = { stop: vi.fn(), getCapabilities: () => ({ torch: true }), applyConstraints: vi.fn(async () => undefined) };
    const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
    const getUserMedia = vi.fn(async () => stream);
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });

    const { startScanner } = await load();
    const video = fakeVideo();
    const codes: string[] = [];
    const scanner = await startScanner(video, (c) => codes.push(c));
    expect(getUserMedia).toHaveBeenCalledWith(expect.objectContaining({ audio: false, video: expect.objectContaining({ facingMode: { ideal: "environment" } }) }));
    expect(formats).toEqual(["ean_13", "ean_8", "upc_a", "upc_e"]);
    expect(video.srcObject).toBe(stream);
    expect(scanner.torch).toBe(true);
    await scanner.setTorch(true);
    expect(track.applyConstraints).toHaveBeenCalledWith({ advanced: [{ torch: true }] });

    await vi.waitFor(() => expect(detects).toBeGreaterThanOrEqual(4), { timeout: 5000 });
    expect(codes).toEqual(["737628064502", "3017620422003"]);

    scanner.stop();
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(video.srcObject).toBeNull();
    const after = detects;
    await new Promise((r) => setTimeout(r, 450));
    expect(detects).toBe(after);
  });
});
