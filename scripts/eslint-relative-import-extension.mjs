// The `local/relative-import-extension` ESLint rule, used by eslint.config.mjs and tested in
// eslint-relative-import-extension.test.mjs (run by `pnpm test`).
//
// Relative imports in the published packages must name the source file's extension (`./button.tsx`, not
// `./button`). tsc's `rewriteRelativeImportExtensions` turns them into `.js` in dist, which Node ESM and
// TypeScript `node16`/`nodenext` consumers need; an extensionless specifier would ship as is and break them
// (scripts/pack-check.mjs verifies the packed result). A `.json` import must carry `with { type: "json" }`
// (Node ESM refuses it otherwise), and CSS can't be imported from JavaScript at all in Node: ship it through the
// package's CSS entries instead.
const RELATIVE = /^\.{1,2}(\/|$)/;
const SOURCE = /\.tsx?$/;
const EMITTED = /\.[cm]?jsx?$/;
const isJsonType = (attributes) =>
  attributes.some(
    // A spread (`with: { ...opts }`) has no key: skip it.
    (attribute) =>
      attribute.key != null &&
      (attribute.key.name ?? attribute.key.value) === "type" &&
      (attribute.value?.value ?? attribute.value?.quasis?.[0]?.value.cooked) === "json",
  );
export const relativeImportExtension = {
  meta: {
    type: "problem",
    fixable: "code",
    docs: { description: "Require a .ts/.tsx extension on relative import and export specifiers." },
    messages: {
      missing:
        "Relative specifier '{{value}}' has no file extension. Name the source file (e.g. './button.tsx'); " +
        "tsc rewrites it to .js in dist, which Node ESM and moduleResolution node16/nodenext need.",
      emitted:
        "Relative specifier '{{value}}' names an emitted file. Name the .ts/.tsx source instead (e.g. " +
        "'./button.tsx'); tsc rewrites it to .js in dist.",
      json: "Relative JSON import '{{value}}' needs `with { type: \"json\" }`; Node ESM refuses it without one.",
      css:
        "Relative CSS import '{{value}}': Node can't import CSS from JavaScript. Ship the CSS through the " +
        "package's CSS entries (styles.css) instead.",
      template:
        "Dynamic import specifier `{{value}}` is a template literal with no placeholders. Use a plain string " +
        "literal ('{{value}}') instead (autofixable).",
      other:
        "Relative specifier '{{value}}' doesn't name a .ts/.tsx source file. Name the source file (e.g. " +
        "'./button.tsx'); tsc rewrites it to .js in dist.",
    },
    schema: [],
  },
  create(context) {
    // `attributes` is undefined where a specifier can't carry import attributes (type imports, `import()` types).
    const check = (source, attributes) => {
      let value;
      if (source?.type === "Literal" && typeof source.value === "string") value = source.value;
      // A template literal: only its start says whether it is relative, only its end names the extension.
      else if (source?.type === "TemplateLiteral") {
        // No placeholders: a plain string in disguise, which path checks on the built output don't see.
        if (!source.expressions.length) {
          const text = source.quasis[0].value.cooked ?? "";
          if (RELATIVE.test(text))
            context.report({
              node: source,
              messageId: "template",
              data: { value: text },
              // Same string, written as a literal; the next lint pass checks its extension.
              fix: (fixer) => fixer.replaceText(source, JSON.stringify(text)),
            });
          return;
        }
        const head = source.quasis[0].value.cooked ?? "";
        const tail = source.quasis.at(-1).value.cooked ?? "";
        value = `${head}\${…}${tail}`;
      } else return;
      if (!RELATIVE.test(value) || SOURCE.test(value)) return;
      let messageId = "other";
      if (value.endsWith(".json")) {
        if (attributes === undefined || isJsonType(attributes)) return;
        messageId = "json";
      } else if (value.endsWith(".css")) messageId = "css";
      else if (EMITTED.test(value)) messageId = "emitted";
      else if (!/\.[^./]+$/.test(value)) messageId = "missing";
      context.report({ node: source, messageId, data: { value } });
    };
    const declaration = (node) =>
      check(
        node.source,
        node.importKind === "type" || node.exportKind === "type" ? undefined : (node.attributes ?? []),
      );
    // import("./x.json", { with: { type: "json" } })
    const expressionAttributes = (options) => {
      const withProperty =
        options?.type === "ObjectExpression"
          ? options.properties.find((property) => (property.key?.name ?? property.key?.value) === "with")
          : undefined;
      return withProperty?.value.type === "ObjectExpression" ? withProperty.value.properties : [];
    };
    return {
      ImportDeclaration: declaration,
      ExportNamedDeclaration: declaration,
      ExportAllDeclaration: declaration,
      ImportExpression: (node) => check(node.source, expressionAttributes(node.options)),
      TSImportType: (node) => check(node.argument?.type === "TSLiteralType" ? node.argument.literal : node.source),
    };
  },
};
