# Changelog

## 1.1.0 (2026-12-16)

No changes; version bump only, released in lockstep with `@grounded-ui/ui` 1.1.0.

## 1.0.1 (2026-12-01)

Documentation-only release. No code changes.

- README: images, badges and links to the Grounded UI Figma kit.
- `homepage` now points to [groundedui.com/kit](https://groundedui.com/kit/).

## 1.0.0 (2026-12-01)

First public release.

- `tokens.css`: color primitives and semantic tokens (light and dark), typography, dimension, component-size,
  motion and shadow tokens as CSS custom properties.
- `theme.css`: Tailwind CSS v4 theme that maps utilities onto the tokens and replaces Tailwind's default scales.
- `typography-utilities.css`: text-style classes for apps without Tailwind.
- `tokens.json` and typed token names (`semanticColorTokens`, `cssVar`, `cssVarRef` …).
- Ten brand hues through `data-brand`; dark mode through `.dark` or `data-theme="dark"`.
- Geist and Geist Mono variable fonts bundled in `dist/fonts` (SIL OFL 1.1).
