import { detectReceiptFormat, type ReceiptKind } from "./receipt-format";

export type HeicToJpeg = (heic: ArrayBuffer) => Promise<ArrayBuffer>;

export type PreparedReceipt =
  | { ok: true; bytes: ArrayBuffer; extension: string; contentType: string; kind: ReceiptKind }
  | { ok: false; reason: "unsupported" | "conversion_failed" };

/**
 * Turns uploaded receipt bytes into what gets stored. Images and PDFs pass
 * through with their detected extension and type. HEIC is converted to JPEG,
 * because only Safari can display HEIC and the admin needs to see the receipt.
 */
export async function prepareReceipt(buffer: ArrayBuffer, convertHeic: HeicToJpeg): Promise<PreparedReceipt> {
  const format = detectReceiptFormat(buffer);
  if (!format) return { ok: false, reason: "unsupported" };

  if (format.kind !== "heic") {
    return { ok: true, bytes: buffer, extension: format.extension, contentType: format.mimeType, kind: format.kind };
  }

  try {
    const jpeg = await convertHeic(buffer);
    return { ok: true, bytes: jpeg, extension: "jpg", contentType: "image/jpeg", kind: "image" };
  } catch {
    return { ok: false, reason: "conversion_failed" };
  }
}
