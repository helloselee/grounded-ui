# @grounded-ui/tokens

[![npm: @grounded-ui/tokens](https://img.shields.io/npm/v/@grounded-ui/tokens?label=%40grounded-ui%2Ftokens)](https://www.npmjs.com/package/@grounded-ui/tokens) [![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/helloselee/grounded-ui/blob/main/LICENSE)

Figma kit with the same tokens: [groundedui.com/kit](https://groundedui.com/kit/?src=npm)

Design tokens of [Grounded UI](https://groundedui.com): CSS custom properties, a Tailwind CSS v4 theme, a JSON list
and typed token names. Free and open source (MIT). The Geist and Geist Mono fonts are bundled (SIL OFL 1.1).

If you use [`@grounded-ui/ui`](https://www.npmjs.com/package/@grounded-ui/ui), you don't need to install or import
this package yourself: `@grounded-ui/ui/styles.css` imports it.

![The same settings card in the light and dark themes, side by side](https://raw.githubusercontent.com/helloselee/grounded-ui/main/docs/images/light-dark.png)

## Install

```sh
pnpm add @grounded-ui/tokens
# or
npm install @grounded-ui/tokens
```

## Usage

With Tailwind CSS v4:

```css
@import "tailwindcss";
@import "@grounded-ui/tokens/tokens.css";
@import "@grounded-ui/tokens/theme.css";
```

Without Tailwind:

```css
@import "@grounded-ui/tokens/tokens.css";
/* Optional: .text-body-md, .text-heading-sm … classes */
@import "@grounded-ui/tokens/typography-utilities.css";

.panel {
  background: var(--color-bg-surface);
  color: var(--color-fg-default);
  padding: var(--space-16);
  border: var(--border-width-1) solid var(--color-border-default);
  border-radius: var(--radius-md);
}
```

From JavaScript or TypeScript:

```ts
import { cssVar, cssVarRef, semanticColorTokens, type SemanticColorToken } from "@grounded-ui/tokens";

cssVar("color/bg/surface"); // "--color-bg-surface"
cssVarRef("color/primary"); // "var(--color-primary)"
const colors: readonly SemanticColorToken[] = semanticColorTokens;
```

### Themes

- Light semantics apply by default. Dark: `class="dark"` or `data-theme="dark"` on an ancestor. Light again inside
  a dark subtree: `class="light"` or `data-theme="light"`.
- Brand: `data-brand="<hue>"` on any element, one of `red`, `orange`, `amber`, `lime`, `green`, `teal`, `cyan`,
  `blue`, `violet`, `pink`. The default brand is cyan with the stone neutral scale.
- Custom brand: use your own `data-brand` value (for example `data-brand="acme"`) and set `--color-brand-1` …
  `--color-brand-12`, `--color-brand-contrast`, `--color-brand-dark-1` … `--color-brand-dark-12` and
  `--color-brand-dark-contrast` in a `[data-brand="acme"]` rule loaded after `tokens.css`. See
  [Custom brand color](https://github.com/helloselee/grounded-ui#custom-brand-color) in the main README.
- Components should use the semantic tokens (`color/bg/*`, `color/fg/*`, `color/border/*`, `color/primary*`,
  status colors) only; primitives (`color/cyan/9`, `color/neutral/2` …) are the scales they resolve to.

## Exports

| Entry                                          | Contents                                                                                        |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `@grounded-ui/tokens`                          | Token name lists and types, `cssVar`, `cssVarRef`, `componentSizeSpacingKey` (see below)        |
| `@grounded-ui/tokens/tokens.css`               | Every token as a CSS custom property, light/dark and brand selectors, `@font-face` for Geist    |
| `@grounded-ui/tokens/theme.css`                | Tailwind CSS v4 theme mapping utilities onto the tokens, plus the `dark:` variant               |
| `@grounded-ui/tokens/typography-utilities.css` | `.text-<style>` classes for apps without Tailwind                                               |
| `@grounded-ui/tokens/tokens.json`              | `[{ "name": "color/bg/surface", "cssVar": "--color-bg-surface", "collection": "semantic" }, …]` |

JavaScript exports of `@grounded-ui/tokens`:

| Export                                                                                                                                                            | What it is                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `semanticColorTokens`, `primitiveColorTokens`, `motionTokens`, `typographyTokens`, `dimensionTokens`, `componentSizeTokens`, `effectTokens`                       | Token names per collection (`readonly` tuples)                                          |
| `allTokens`                                                                                                                                                       | Every token name                                                                        |
| `cssVar(name)`, `cssVarRef(name)`                                                                                                                                 | `"--color-bg-surface"`, `"var(--color-bg-surface)"`                                     |
| `componentSizeSpacingKey(name)`                                                                                                                                   | The Tailwind spacing key of a component-size token (`checkbox-size/md` → `checkbox-md`) |
| Types `TokenName`, `CssVar`, `SemanticColorToken`, `PrimitiveColorToken`, `MotionToken`, `TypographyToken`, `DimensionToken`, `ComponentSizeToken`, `EffectToken` | Unions of the names above                                                               |

Token names map 1:1 to CSS variables: `color/bg/surface` ↔ `--color-bg-surface`, `space/12` ↔ `--space-12`.

## Tailwind utilities

`theme.css` removes Tailwind's default palette, spacing scale, radii, type scale, shadows and easings, so only
token-backed utilities exist (`bg-white`, `p-13` or `text-xl` produce nothing).

| Tokens                       | Utilities                                                                                                                                                                           |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Semantic colors              | `bg-bg-surface`, `text-fg-default`, `text-fg-muted`, `border-border-strong`, `bg-primary`, `text-primary-foreground`, `outline-focus-ring` …                                        |
| `space/*` (px names)         | `p-12`, `gap-8`, `mt-24` … (`p-12` = `--space-12` = 12px)                                                                                                                           |
| `control-height/*`, `icon/*` | `h-control-sm\|md\|lg`, `size-icon-12\|16\|20\|24`                                                                                                                                  |
| Component sizes              | `size-checkbox-md`, `w-switch-width-md`, `h-table-row-md`, `w-dialog-width-md`, `h-app-top-bar`, `max-w-page-container-max-width-default` …                                         |
| `radius/*`                   | `rounded-none\|sm\|md\|lg\|xl\|full`                                                                                                                                                |
| `shadow/*`                   | `shadow-sm`, `shadow-md` (color follows light/dark)                                                                                                                                 |
| Text styles                  | `text-body-md`, `text-label-lg`, `text-heading-sm`, `text-code-sm`, `text-numeric-md` … (size, line height, tracking, weight, and family / figures / case where the style has them) |
| Font                         | `font-sans`, `font-mono`, `font-regular\|medium\|semibold\|bold`                                                                                                                    |
| Motion                       | `ease-standard`, `duration-fast\|base\|slow\|shimmer`                                                                                                                               |
| Dark mode                    | `dark:` matches `.dark` and `[data-theme="dark"]` ancestors                                                                                                                         |

The theme also sets the page defaults: canvas background, `fg/default` text and `body/md` body text.

## Sources

The token values are maintained by hand in `src/css/` (`color.css`, `typography.css`, `dimension.css`,
`effects.css`) and the token names in `src/token-names.ts`. `pnpm build` composes them into `dist/` and copies the
fonts. A token added, renamed or removed in the CSS must change in `src/token-names.ts` too; the tests check that
`dist/tokens.json`, `dist/tokens.css`, `dist/theme.css` and the TypeScript exports agree.

## License

MIT, see `LICENSE`. The Grounded UI name and logo are not covered by the MIT License, see `NOTICE`. The bundled fonts (`dist/fonts/`) are licensed under the SIL Open Font License 1.1 (`dist/fonts/OFL.txt`). See
`LICENSES-third-party.md`.
