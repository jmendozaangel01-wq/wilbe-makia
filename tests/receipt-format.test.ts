import { describe, expect, it, vi } from "vitest";
import { detectReceiptFormat, receiptKindFromPath } from "../lib/storage/receipt-format";
import { prepareReceipt } from "../lib/storage/prepare-receipt";

function bytes(...values: number[]): ArrayBuffer {
  const padded = new Uint8Array(Math.max(values.length, 16));
  padded.set(values);
  return padded.buffer;
}

function ascii(text: string): number[] {
  return Array.from(text, (c) => c.charCodeAt(0));
}

/** ISO-BMFF header: 4-byte box size, 'ftyp', then the major brand. */
function ftyp(brand: string): ArrayBuffer {
  return bytes(0, 0, 0, 0x18, ...ascii("ftyp"), ...ascii(brand), 0, 0, 0, 0);
}

describe("detectReceiptFormat", () => {
  it("detects JPEG, PNG and WebP as images", () => {
    expect(detectReceiptFormat(bytes(0xff, 0xd8, 0xff))).toEqual({ kind: "image", extension: "jpg", mimeType: "image/jpeg" });
    expect(detectReceiptFormat(bytes(0x89, 0x50, 0x4e, 0x47))).toEqual({ kind: "image", extension: "png", mimeType: "image/png" });
    expect(detectReceiptFormat(bytes(...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WEBP")))).toEqual({
      kind: "image",
      extension: "webp",
      mimeType: "image/webp",
    });
  });

  it("detects PDF by its %PDF- header", () => {
    expect(detectReceiptFormat(bytes(...ascii("%PDF-1.7")))).toEqual({ kind: "pdf", extension: "pdf", mimeType: "application/pdf" });
  });

  it.each(["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"])("detects HEIC/HEIF brand %s", (brand) => {
    expect(detectReceiptFormat(ftyp(brand))).toEqual({ kind: "heic", extension: "heic", mimeType: "image/heic" });
  });

  it("rejects other ISO-BMFF files such as MP4 and AVIF", () => {
    expect(detectReceiptFormat(ftyp("isom"))).toBeNull();
    expect(detectReceiptFormat(ftyp("avif"))).toBeNull();
  });

  it("rejects unknown content, GIF and files too short to identify", () => {
    expect(detectReceiptFormat(bytes(...ascii("GIF89a")))).toBeNull();
    expect(detectReceiptFormat(bytes(...ascii("<svg xmlns=")))).toBeNull();
    expect(detectReceiptFormat(new Uint8Array([0xff, 0xd8]).buffer)).toBeNull();
  });
});

describe("receiptKindFromPath", () => {
  it("treats .pdf paths as PDFs, case-insensitively", () => {
    expect(receiptKindFromPath("org/abc.pdf")).toBe("pdf");
    expect(receiptKindFromPath("org/abc.PDF")).toBe("pdf");
  });

  it("treats everything else as an image, including legacy paths", () => {
    expect(receiptKindFromPath("org/abc.jpg")).toBe("image");
    expect(receiptKindFromPath("legacy-receipt.png")).toBe("image");
    expect(receiptKindFromPath("no-extension")).toBe("image");
  });
});

describe("prepareReceipt", () => {
  it("passes images and PDFs through untouched with the detected type", async () => {
    const convert = vi.fn();
    const pdf = bytes(...ascii("%PDF-1.4"));

    const result = await prepareReceipt(pdf, convert);

    expect(result).toEqual({ ok: true, bytes: pdf, extension: "pdf", contentType: "application/pdf", kind: "pdf" });
    expect(convert).not.toHaveBeenCalled();
  });

  it("ignores the client-declared type and uses the detected one", async () => {
    const png = bytes(0x89, 0x50, 0x4e, 0x47);
    const result = await prepareReceipt(png, vi.fn());
    expect(result).toMatchObject({ ok: true, extension: "png", contentType: "image/png", kind: "image" });
  });

  it("converts HEIC to JPEG so every browser can display it", async () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]).buffer;
    const convert = vi.fn().mockResolvedValue(jpeg);
    const heic = ftyp("heic");

    const result = await prepareReceipt(heic, convert);

    expect(convert).toHaveBeenCalledWith(heic);
    expect(result).toEqual({ ok: true, bytes: jpeg, extension: "jpg", contentType: "image/jpeg", kind: "image" });
  });

  it("reports a conversion failure instead of storing an unreadable HEIC", async () => {
    const convert = vi.fn().mockRejectedValue(new Error("corrupt"));
    expect(await prepareReceipt(ftyp("heic"), convert)).toEqual({ ok: false, reason: "conversion_failed" });
  });

  it("rejects unsupported content", async () => {
    expect(await prepareReceipt(bytes(...ascii("GIF89a")), vi.fn())).toEqual({ ok: false, reason: "unsupported" });
  });
});
