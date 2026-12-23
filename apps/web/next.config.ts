import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../.."),
  reactCompiler: true,
  allowedDevOrigins: ["devbox"],
  transpilePackages: ["@repo/api-client", "@repo/availability"],
};

export default nextConfig;
