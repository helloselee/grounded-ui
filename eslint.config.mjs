import js from "@eslint/js";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";
import { relativeImportExtension } from "./scripts/eslint-relative-import-extension.mjs";

export default tseslint.config(
  {
    ignores: ["**/node_modules/**", "**/dist/**", "**/.turbo/**", "**/coverage/**"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
  {
    files: ["packages/*/src/**/*.{ts,tsx}", "packages/*/scripts/**/*.ts"],
    plugins: { local: { rules: { "relative-import-extension": relativeImportExtension } } },
    rules: { "local/relative-import-extension": "error" },
  },
  {
    files: ["**/*.tsx"],
    ...jsxA11y.flatConfigs.recommended,
  },
  {
    files: ["**/scripts/**", "**/*.config.{js,ts,mjs}", "**/test/**"],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: ["packages/*/src/**", "packages/*/test/**"],
    languageOptions: { globals: { ...globals.browser } },
  },
);
