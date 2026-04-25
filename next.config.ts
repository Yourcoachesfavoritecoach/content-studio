import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output ships only the files needed at runtime — small Docker image.
  output: "standalone",
  serverExternalPackages: ["@resvg/resvg-js", "satori", "heic-convert"],
};

export default nextConfig;
