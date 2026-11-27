// RuleTester cases for scripts/eslint-relative-import-extension.mjs. Run with `pnpm test:scripts` (part of `pnpm test`).
import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";
import { relativeImportExtension } from "./eslint-relative-import-extension.mjs";

// RuleTester runs its cases through the describe/it it is given; use node:test's.
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tseslint.parser, ecmaVersion: "latest", sourceType: "module" },
});

ruleTester.run("relative-import-extension", relativeImportExtension, {
  valid: [
    'import { Button } from "./button.tsx";',
    'export * from "../index.ts";',
    'import React from "react";',
    'import data from "./data.json" with { type: "json" };',
    'const data = import("./data.json", { with: { type: "json" } });',
    "const m = import(`./icons/${name}.tsx`);",
    // A spread in the import attributes has no key: it must not crash the rule.
    'const data = import("./data.ts", { with: { ...opts } });',
    'const data = import("./data.json", { with: { ...opts, type: "json" } });',
    'import type { Data } from "./data.json";',
  ],
  invalid: [
    {
      code: 'import { Button } from "./button";',
      errors: [{ messageId: "missing" }],
    },
    {
      code: 'import { Button } from "./button.js";',
      errors: [{ messageId: "emitted" }],
    },
    {
      code: 'import "./styles.css";',
      errors: [{ messageId: "css" }],
    },
    {
      code: 'import data from "./data.json";',
      errors: [{ messageId: "json" }],
    },
    {
      code: 'const data = import("./data.json");',
      errors: [{ messageId: "json" }],
    },
    {
      code: 'const data = import("./data.json", { with: { ...opts } });',
      errors: [{ messageId: "json" }],
    },
    {
      // No placeholders: reported, and the fix writes the same specifier as a plain string literal.
      code: "const m = import(`./button.tsx`);",
      output: 'const m = import("./button.tsx");',
      errors: [{ messageId: "template", data: { value: "./button.tsx" } }],
    },
    {
      code: "const m = import(`./button`);",
      output: 'const m = import("./button");',
      errors: [{ messageId: "template" }],
    },
    {
      code: "const m = import(`./icons/${name}`);",
      errors: [{ messageId: "missing" }],
    },
  ],
});
