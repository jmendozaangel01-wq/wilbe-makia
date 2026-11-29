import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Pin the workspace root explicitly — otherwise Next.js gets confused by an
  // unrelated package-lock.json living further up the user's home directory.
  outputFileTracingRoot: path.join(__dirname),
  // heic-convert loads libheif as WebAssembly at runtime; bundling it breaks
  // that load, so it is required from node_modules instead.
  serverExternalPackages: ["heic-convert"],
  experimental: {
    serverActions: {
      // Default is 1MB, too small for a payment receipt photo.
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
