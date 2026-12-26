import path from "node:path";
import type { NextConfig } from "next";
import { tokenColor } from "@repo/design-tokens/tokenColor";

const themeColor = tokenColor("background");

const nextConfig: NextConfig = {
  output: "standalone",
  env: { THEME_COLOR_LIGHT: themeColor.light, THEME_COLOR_DARK: themeColor.dark },
  outputFileTracingRoot: path.join(__dirname, "../.."),
  reactCompiler: true,
  allowedDevOrigins: ["devbox"],
  transpilePackages: ["@repo/api-client", "@repo/availability", "@repo/ui"],
};

export default nextConfig;
