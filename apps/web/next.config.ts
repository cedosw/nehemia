import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  allowedDevOrigins: ["devbox"],
  transpilePackages: ["@repo/api-client", "@repo/availability"],
};

export default nextConfig;
