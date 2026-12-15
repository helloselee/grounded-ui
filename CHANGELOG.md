# Changelog

All notable changes to Grounded UI are documented here. Each package also has its own `CHANGELOG.md`. The project
follows [Semantic Versioning](https://semver.org).

## 1.1.0 (2026-12-15)

Feature release: new exports, a demos entry and two Table additions in `@grounded-ui/ui`. No breaking changes.

- `@grounded-ui/ui` 1.1.0:
  - Added: the `colorTransition` and `focusRing` class-string helpers are now exported from the package root.
  - Added: a new `@grounded-ui/ui/demos` entry with demo helpers for playgrounds and copy-in pattern demos:
    `DemoGroup`, `DemoStack`, `EXAMPLE_SCREENS`, `ExampleSideNav`, `ExampleTopBar` and the types `ExampleHref` and
    `ExampleScreen` (the example app's top bar and side nav, built on `AppTopBar` and `AppSideNav`).
  - Added: Table cell kind `rich` (`<TableCell kind="rich">`) for block content laid out by your app's own styles:
    lists, badges, inline code, links and wrapped text are rendered as given, directly in the cell, top-aligned and
    wrapping. States `default` and `loading`.
  - Added: Table scroll hint. While a wide table overflows, the scroll region (`[data-slot=table-container]`) carries
    the boolean attributes `data-overflow-start` / `data-overflow-end` for the edges that hide content and a
    decorative fade (`data-slot="table-scroll-hint-start"` / `-end`) shows at each of them. Measured after paint, so
    server markup is unchanged.
- `@grounded-ui/tokens` 1.1.0: no changes; version bump only, released in lockstep with `@grounded-ui/ui`.

## 1.0.1 (2026-12-01)

Documentation-only release, so the npm package pages show the new READMEs. No code changes.

- `@grounded-ui/ui` 1.0.1 and `@grounded-ui/tokens` 1.0.1: READMEs with images, badges and links to the Grounded UI
  Figma kit.
- The `homepage` field of both packages now points to [groundedui.com/kit](https://groundedui.com/kit/).

## 1.0.0 (2026-12-01)

First public release of Grounded UI, free and open source under the MIT License.

- `@grounded-ui/ui` 1.0.0: 23 React 19 components for Tailwind CSS v4, built on Radix UI, and the
  `@grounded-ui/ui/styles.css` entry.
- `@grounded-ui/tokens` 1.0.0: design tokens as CSS custom properties, a Tailwind CSS v4 theme, `tokens.json` and
  typed token names, with light/dark themes, ten brand hues and the bundled Geist fonts.
