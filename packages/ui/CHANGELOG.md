# Changelog

## 1.1.1 (2026-12-22)

No code changes; version bump only, released in lockstep with `@grounded-ui/tokens` 1.1.1.

- Picks up the softer `color/border/default` (`neutral/5`) from `@grounded-ui/tokens` 1.1.1 through the
  `--color-border-default` CSS variable.

## 1.1.0 (2026-12-16)

Feature release. No breaking changes.

- Added: the `colorTransition` and `focusRing` class-string helpers are now exported from the package root.
- Added: a new `@grounded-ui/ui/demos` entry with demo helpers for playgrounds and copy-in pattern demos: `DemoGroup`,
  `DemoStack`, `EXAMPLE_SCREENS`, `ExampleSideNav`, `ExampleTopBar` and the types `ExampleHref` and `ExampleScreen`
  (the example app's top bar and side nav, built on `AppTopBar` and `AppSideNav`).
- Added: Table cell kind `rich` (`<TableCell kind="rich">`) for block content laid out by your app's own styles: lists,
  badges, inline code, links and wrapped text are rendered as given, directly in the cell, top-aligned and wrapping.
  States `default` and `loading`.
- Added: Table scroll hint. While a wide table overflows, the scroll region (`[data-slot=table-container]`) carries the
  boolean attributes `data-overflow-start` / `data-overflow-end` for the edges that hide content and a decorative fade
  (`data-slot="table-scroll-hint-start"` / `-end`) shows at each of them. Measured after paint, so server markup is
  unchanged.

## 1.0.1 (2026-12-01)

Documentation-only release. No code changes.

- README: images, badges and links to the Grounded UI Figma kit.
- `homepage` now points to [groundedui.com/kit](https://groundedui.com/kit/).

## 1.0.0 (2026-12-01)

First public release.

- 23 components: AppShell, Badge, Button, Card, Checkbox, DatePicker (with Calendar), Dialog (with AlertDialog),
  EmptyState, Field, IconButton, Input, Page, Popover, Progress, RadioGroup, Select, Skeleton, SourceChip, Spinner,
  Switch, Table, Textarea and Toast.
- `@grounded-ui/ui/styles.css`: tokens, the Tailwind CSS v4 theme and the component styles in one import.
- Dark mode (`.dark` or `data-theme="dark"`) and rebranding (`data-brand`) through `@grounded-ui/tokens`.
- `cn` helper with `tailwind-merge` configured for the theme.
