import "server-only";
import convert from "heic-convert";
import type { HeicToJpeg } from "./prepare-receipt";

// heic-convert decodes with libheif compiled to WebAssembly, so it runs on any
// Node host without native binaries. Quality 0.85 keeps a phone photo of a
// receipt legible at a fraction of the 0.92 default's size.
export const heicToJpeg: HeicToJpeg = async (heic) => {
  const jpeg = await convert({ buffer: new Uint8Array(heic), format: "JPEG", quality: 0.85 });
  return jpeg.buffer.slice(jpeg.byteOffset, jpeg.byteOffset + jpeg.byteLength) as ArrayBuffer;
};
