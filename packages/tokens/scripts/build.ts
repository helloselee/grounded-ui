/**
 * Composes the distributable files from the hand-maintained sources: the CSS in src/css/ and the token names
 * in src/token-names.ts.
 *   dist/tokens.css                  primitives + semantic light/dark + typography + dimension + motion + effects
 *   dist/theme.css                   Tailwind CSS v4 entry (@theme) mapping utilities onto the tokens
 *   dist/typography-utilities.css    `.text-body-md`-style classes for non-Tailwind consumers
 *   dist/tokens.json                 every token: name, CSS variable, collection
 *   dist/fonts/                      Geist + Geist Mono variable woff2 (from the `geist` package, OFL)
 */
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { componentSizeSpacingKey } from "../src/component-size.ts";
import {
  componentSizeTokens,
  dimensionTokens,
  effectTokens,
  motionTokens,
  primitiveColorTokens,
  semanticColorTokens,
  typographyTokens,
} from "../src/token-names.ts";

export const PKG = dirname(dirname(fileURLToPath(import.meta.url)));
const CSS = join(PKG, "src/css");
const DIST = join(PKG, "dist");

export interface TokenSet {
  /** Collection -> token names, in declaration order. */
  collections: Record<string, readonly string[]>;
  /** Token name -> CSS custom property (1:1: `color/bg/surface` -> `--color-bg-surface`). */
  cssVars: Record<string, string>;
}

/** Collections in the order dist/tokens.json lists them. */
export function tokenSet(): TokenSet {
  const collections: Record<string, readonly string[]> = {
    primitives: primitiveColorTokens,
    semantic: semanticColorTokens,
    motion: motionTokens,
    dimension: dimensionTokens,
    typography: typographyTokens,
    "component-size": componentSizeTokens,
    effect: effectTokens,
  };
  const cssVars = Object.fromEntries(
    Object.values(collections).flatMap((names) => names.map((name) => [name, `--${name.replaceAll("/", "-")}`])),
  );
  return { collections, cssVars };
}

const read = (file: string) => readFileSync(join(CSS, file), "utf8");

export const LIGHT_SELECTOR_IN = ":root, [data-brand] {";
export const LIGHT_SELECTOR_OUT = ':root, [data-brand], [data-theme="light"], .light {';
export const DARK_SELECTOR_IN = ".dark, .dark [data-brand], [data-brand].dark {";
export const DARK_SELECTOR_OUT =
  '.dark, .dark [data-brand], [data-brand].dark, [data-theme="dark"], [data-theme="dark"] [data-brand], [data-brand][data-theme="dark"] {';

function replaceOnce(src: string, from: string, to: string, what: string) {
  const parts = src.split(from);
  if (parts.length !== 2) throw new Error(`expected exactly one "${from}" in ${what}, found ${parts.length - 1}`);
  return parts.join(to);
}

/** color.css with dark semantics also bound to [data-theme="dark"]. */
export function composeColorCss(colorCss: string) {
  let css = replaceOnce(colorCss, LIGHT_SELECTOR_IN, LIGHT_SELECTOR_OUT, "color.css");
  css = replaceOnce(css, DARK_SELECTOR_IN, DARK_SELECTOR_OUT, "color.css");
  return css;
}

/** Splits src/css/typography.css into variables (+ @font-face) and utility classes. */
export function splitTypographyCss(typoCss: string) {
  const marker = "/* utility classes */";
  const i = typoCss.indexOf(marker);
  if (i < 0) throw new Error("typography.css: utility marker not found");
  const vars = typoCss.slice(0, i).trimEnd().replaceAll('url("fonts/', 'url("./fonts/');
  return { vars, utilities: typoCss.slice(i) };
}

export function composeTokensCss() {
  const typo = splitTypographyCss(read("typography.css"));
  return [
    "/* Grounded UI — tokens.css. Composed by packages/tokens/scripts/build.ts from src/css/; do not edit by hand. */",
    '/* Light semantics by default; dark under .dark and [data-theme="dark"]. Rebrand via [data-brand="<hue>"]. */',
    "",
    typo.vars,
    "",
    composeColorCss(read("color.css")).trimEnd(),
    "",
    read("dimension.css").trimEnd(),
    "",
    read("effects.css").trimEnd(),
    "",
  ].join("\n");
}

const slug = (name: string) => name.replaceAll("/", "-");

interface TextStyle {
  /** `body/md`, `numeric/md` … */
  name: string;
  /** `sans` or `mono`. */
  family: string;
  upperCase: boolean;
  tabularNums: boolean;
}

/** The text styles declared in src/css/typography.css, in order, read from their utility classes. */
export function readTextStyles(typoCss: string): TextStyle[] {
  return [...typoCss.matchAll(/^\.text-([a-z0-9-]+) \{([^}]*)\}$/gm)].map(([, cls, body]) => {
    const composite = typoCss.match(new RegExp(`^\\s*--text-${cls}: [^;]* var\\(--font-family-([a-z]+)\\);`, "m"));
    if (!composite) throw new Error(`typography.css: no --text-${cls} composite with a font family`);
    const name = typographyTokens.find((n) => n.startsWith("text/") && slug(n) === `text-${cls}-size`);
    if (!name) throw new Error(`typography.css: .text-${cls} has no text/<style>/size token`);
    return {
      name: name.split("/").slice(1, -1).join("/"),
      family: composite[1]!,
      upperCase: body!.includes("text-transform: uppercase;"),
      tabularNums: body!.includes("font-variant-numeric: tabular-nums;"),
    };
  });
}

/**
 * Tailwind's `text-*` theme keys only carry size, line-height, letter-spacing and weight. The rest of a text
 * style (a non-default family such as Geist Mono, tabular figures, upper case) goes into a same-named
 * `@utility`, which Tailwind emits next to the theme-driven one, so `text-numeric-md` is the whole style.
 */
export function textStyleUtilities(styles: TextStyle[]) {
  const L: string[] = [];
  for (const s of styles) {
    const decls: string[] = [];
    if (s.family !== "sans") decls.push(`  font-family: var(--font-family-${s.family});`);
    if (s.tabularNums) decls.push("  font-variant-numeric: tabular-nums;");
    if (s.upperCase) decls.push("  text-transform: uppercase;");
    if (decls.length) L.push(`@utility text-${slug(s.name)} {`, ...decls, "}");
  }
  if (L.length) L.unshift("/* text-style properties the text-* theme keys can't carry (family, figures, case) */");
  return L.length ? [...L, ""] : L;
}

/** Tailwind CSS v4 theme. See README.md, "Tailwind utilities", for the naming. */
export function composeThemeCss(set: TokenSet) {
  const c = set.collections;
  const sem = c.semantic ?? [];
  const dim = c.dimension ?? [];
  const componentSize = c["component-size"] ?? [];
  const effects = c.effect ?? [];
  const typo = c.typography ?? [];
  const textStyles = [
    ...new Set(typo.filter((n) => n.startsWith("text/")).map((n) => n.split("/").slice(1, -1).join("/"))),
  ];
  const weights = typo.filter((n) => n.startsWith("font/weight/")).map((n) => n.split("/")[2]!);
  const typoCss = read("typography.css");
  const weightOf = (style: string) => {
    const m = typoCss.match(new RegExp(`--text-${slug(style)}-weight: var\\(--font-weight-([a-z]+)\\);`));
    if (!m) throw new Error(`no weight for ${style}`);
    return m[1]!;
  };

  const L: string[] = [
    "/* Grounded UI — Tailwind CSS v4 theme. Composed by packages/tokens/scripts/build.ts; do not edit by hand. */",
    '/* Usage: @import "tailwindcss"; @import "@grounded-ui/tokens/tokens.css"; @import "@grounded-ui/tokens/theme.css"; */',
    "/* Only semantic tokens become utilities. Tailwind's default palette, spacing scale, radii and type scale are removed. */",
    "",
    '@custom-variant dark (&:where(.dark, .dark *, [data-theme="dark"], [data-theme="dark"] *));',
    "",
    "@theme inline reference {",
    "  --color-*: initial;",
    "  --spacing-*: initial;",
    "  --radius-*: initial;",
    "  --text-*: initial;",
    "  --font-*: initial;",
    "  --font-weight-*: initial;",
    "  --tracking-*: initial;",
    "  --leading-*: initial;",
    "  --shadow-*: initial;",
    "  --inset-shadow-*: initial;",
    "  --drop-shadow-*: initial;",
    "  --ease-*: initial;",
    "  --animate-*: initial;",
    "",
    "  /* color: bg-bg-surface, text-fg-default, border-border-strong, bg-primary, outline-focus-ring … */",
  ];
  for (const n of sem) L.push(`  --${slug(n)}: var(${set.cssVars[n]});`);
  L.push("", "  /* spacing: p-12, gap-8 (= --space-*, px names); h-control-md, size-icon-16 */");
  for (const n of dim.filter((x) => x.startsWith("space/")))
    L.push(`  --spacing-${n.split("/")[1]}: var(${set.cssVars[n]});`);
  for (const n of dim.filter((x) => x.startsWith("control-height/")))
    L.push(`  --spacing-control-${n.split("/")[1]}: var(${set.cssVars[n]});`);
  for (const n of dim.filter((x) => x.startsWith("icon/")))
    L.push(`  --spacing-icon-${n.split("/")[1]}: var(${set.cssVars[n]});`);
  L.push(
    "",
    "  /* component-size (src/component-size.ts): size-checkbox-md, size-checkbox-glyph-md, size-radio-md,",
    "     size-radio-dot-md, w-switch-width-md, h-switch-md, size-switch-thumb-md, min-h-textarea-md,",
    "     min-h-textarea-counter-md, h-table-row-md, w-popover-width-md, w-dialog-width-md, w-toast-width-md,",
    "     h-app-top-bar, max-w-app-top-bar-search-width-max, w-app-side-nav-width-expanded,",
    "     max-w-page-container-max-width-default, size-calendar-day-md, inset-calendar-day-fill,",
    "     size-calendar-today-dot */",
  );
  for (const n of componentSize) L.push(`  --spacing-${componentSizeSpacingKey(n)}: var(${set.cssVars[n]});`);
  L.push("", "  /* radius: rounded-none|sm|md|lg|xl|full */");
  for (const n of dim.filter((x) => x.startsWith("radius/")))
    L.push(`  --radius-${n.split("/")[1]}: var(${set.cssVars[n]});`);
  // Inline values (not var(--shadow-md)): `inline` puts var(--color-shadow) into the utility itself, so it resolves on
  // the element and follows light/dark; Tailwind can also swap the colour for shadow-* colour utilities.
  L.push(
    "",
    "  /* shadow: shadow-sm, shadow-md (colour --color-shadow, light/dark). Overlays keep their 1px border. */",
  );
  const effectsCss = read("effects.css");
  for (const n of effects.filter((x) => x.startsWith("shadow/"))) {
    const v = set.cssVars[n]!;
    const m = effectsCss.match(new RegExp(`^\\s*${v}: ([^;]+);`, "m"));
    if (!m) throw new Error(`effects.css: no value for ${v}`);
    L.push(`  --shadow-${n.split("/")[1]}: ${m[1]};`);
  }
  L.push("", "  /* type: text-body-md, text-label-lg, text-heading-sm … (size, line-height, tracking, weight) */");
  for (const s of textStyles) {
    const v = slug(s);
    L.push(
      `  --text-${v}: var(--text-${v}-size);`,
      `  --text-${v}--line-height: var(--text-${v}-line-height);`,
      `  --text-${v}--letter-spacing: var(--text-${v}-tracking);`,
      `  --text-${v}--font-weight: var(--font-weight-${weightOf(s)});`,
    );
  }
  L.push("", "  /* font: font-sans, font-mono, font-regular|medium|semibold|bold */");
  L.push("  --font-sans: var(--font-family-sans);", "  --font-mono: var(--font-family-mono);");
  for (const w of weights) L.push(`  --font-weight-${w}: var(--font-weight-${w});`);
  L.push("", "  /* motion: ease-standard (durations: duration-fast|base|slow|shimmer utilities below) */");
  L.push("  --ease-standard: var(--easing-standard);");
  L.push("}", "");
  L.push(
    "@theme {",
    "  --default-font-family: var(--font-family-sans);",
    "  --default-mono-font-family: var(--font-family-mono);",
    "  --default-transition-duration: var(--duration-fast);",
    "  --default-transition-timing-function: var(--easing-standard);",
    "}",
    "",
  );
  L.push(...textStyleUtilities(readTextStyles(typoCss)));
  for (const n of c.motion ?? []) {
    if (!n.startsWith("duration/")) continue;
    L.push(
      `@utility duration-${n.split("/")[1]} {`,
      `  --tw-duration: var(${set.cssVars[n]});`,
      `  transition-duration: var(${set.cssVars[n]});`,
      "}",
    );
  }
  L.push(
    "",
    "/* Defaults: canvas background, fg/default text, body/md (14/22) body text. */",
    "@layer base {",
    "  html {",
    "    background-color: var(--color-bg-canvas);",
    "    color: var(--color-fg-default);",
    "  }",
    "  body {",
    "    font: var(--text-body-md);",
    "    letter-spacing: var(--text-body-md-tracking);",
    "  }",
    "}",
    "",
  );
  return L.join("\n");
}

/** `geist` doesn't export package.json, so locate it through the workspace node_modules link. */
const GEIST = join(PKG, "node_modules/geist");

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const set = tokenSet();
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(join(DIST, "fonts"), { recursive: true });
  writeFileSync(join(DIST, "tokens.css"), composeTokensCss());
  writeFileSync(join(DIST, "theme.css"), composeThemeCss(set));
  writeFileSync(
    join(DIST, "typography-utilities.css"),
    "/* Grounded UI — typography utility classes (from src/css/typography.css). */\n" +
      splitTypographyCss(read("typography.css")).utilities,
  );
  const json = Object.entries(set.collections).flatMap(([collection, names]) =>
    names.map((name) => ({ name, cssVar: set.cssVars[name], collection })),
  );
  writeFileSync(join(DIST, "tokens.json"), JSON.stringify(json, null, 2) + "\n");
  const fonts = join(GEIST, "dist/fonts");
  copyFileSync(join(fonts, "geist-sans/Geist-Variable.woff2"), join(DIST, "fonts/Geist-Variable.woff2"));
  copyFileSync(join(fonts, "geist-mono/GeistMono-Variable.woff2"), join(DIST, "fonts/GeistMono-Variable.woff2"));
  copyFileSync(join(GEIST, "LICENSE.txt"), join(DIST, "fonts/OFL.txt"));
  console.log(`tokens built: ${json.length} tokens`);
}
