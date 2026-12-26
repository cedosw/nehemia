import js from "@eslint/js";
import designTokens from "@repo/eslint-config/design-tokens";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

// Ohne die Basiskonfiguration aus @repo/eslint-config: deren only-warn macht aus Fehlern Warnungen.
export default defineConfig([
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: { "react-hooks": reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    files: ["src/**/*.{ts,tsx}", "stories/**/*.{ts,tsx}"],
    plugins: { design: designTokens },
    rules: { "design/nur-farb-tokens": "error" },
  },
  {
    files: ["src/**/*.{ts,tsx}", "stories/**/*.{ts,tsx}"],
    plugins: { design: designTokens },
    rules: { "design/schriftskala": "error" },
  },
  globalIgnores(["dist/**", "dist_keycloak/**", "public/keycloakify-dev-resources/**", "src/kc.gen.tsx"]),
]);
