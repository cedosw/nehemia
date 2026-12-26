import designTokens from "@repo/eslint-config/design-tokens";
import { defineConfig, globalIgnores } from "eslint/config";
import expoConfig from "eslint-config-expo/flat.js";

export default defineConfig([
  expoConfig,
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/ui/**"],
    plugins: { design: designTokens },
    rules: { "design/nur-farb-tokens": "error" },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { design: designTokens },
    rules: { "design/schriftskala": "error" },
  },
  globalIgnores([".expo/**", "dist/**"]),
]);
