import { detectImageFormat } from "./image-signature";

export type ReceiptKind = "image" | "pdf";

export type ReceiptFormat =
  | { kind: "image"; extension: "jpg" | "png" | "webp"; mimeType: "image/jpeg" | "image/png" | "image/webp" }
  | { kind: "pdf"; extension: "pdf"; mimeType: "application/pdf" }
  | { kind: "heic"; extension: "heic"; mimeType: "image/heic" };

// Major brands of HEIF still images (iPhone photos are 'heic'). AVIF also uses
// the ISO-BMFF container but its own 'avif' brand, so it is not matched here.
const HEIF_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"]);

/**
 * Identifies a payment receipt from its leading bytes. Like detectImageFormat,
 * the client-supplied MIME type and filename are never trusted.
 */
export function detectReceiptFormat(buffer: ArrayBuffer): ReceiptFormat | null {
  const image = detectImageFormat(buffer);
  if (image) return { kind: "image", ...image };

  const bytes = new Uint8Array(buffer);
  if (bytes.length < 12) return null;

  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));

  if (ascii(0, 5) === "%PDF-") {
    return { kind: "pdf", extension: "pdf", mimeType: "application/pdf" };
  }

  if (ascii(4, 8) === "ftyp" && HEIF_BRANDS.has(ascii(8, 12))) {
    return { kind: "heic", extension: "heic", mimeType: "image/heic" };
  }

  return null;
}

/**
 * How the admin panel should display a stored receipt. HEIC is converted to
 * JPEG on upload, so only PDFs need different handling; legacy paths with any
 * other extension are images.
 */
export function receiptKindFromPath(path: string): ReceiptKind {
  return path.toLowerCase().endsWith(".pdf") ? "pdf" : "image";
}
