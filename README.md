# Grounded UI

[![npm: @grounded-ui/ui](https://img.shields.io/npm/v/@grounded-ui/ui?label=%40grounded-ui%2Fui)](https://www.npmjs.com/package/@grounded-ui/ui) [![npm: @grounded-ui/tokens](https://img.shields.io/npm/v/@grounded-ui/tokens?label=%40grounded-ui%2Ftokens)](https://www.npmjs.com/package/@grounded-ui/tokens) [![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Designing in Figma? The same tokens and components are in the Grounded UI Figma kit: free [Lite](https://groundedui.com/lite) on Figma Community, and the full kit with agent guides at [groundedui.com/kit](https://groundedui.com/kit/?src=github).

Free, open-source React components and design tokens for product UIs. Grounded UI is built for **React 19** and
**Tailwind CSS v4** in the shadcn style (plain components, Tailwind classes, `className` to extend), on top of
[Radix UI](https://www.radix-ui.com) primitives for accessibility. It is MIT licensed.

![A settings screen built with Grounded UI components](https://raw.githubusercontent.com/helloselee/grounded-ui/main/docs/images/example.png)

Light and dark themes ship in the tokens; switch with `data-theme="dark"` (or `class="dark"`) on an ancestor.

![The same settings card in the light and dark themes, side by side](https://raw.githubusercontent.com/helloselee/grounded-ui/main/docs/images/light-dark.png)

| Package                                  | What it is                                                                    |
| ---------------------------------------- | ----------------------------------------------------------------------------- |
| [`@grounded-ui/ui`](packages/ui)         | 23 React components and the Tailwind CSS entry (`@grounded-ui/ui/styles.css`) |
| [`@grounded-ui/tokens`](packages/tokens) | Design tokens: CSS custom properties, a Tailwind v4 theme, typed token names  |

## Components

![Grounded UI: design system and free React components, shown in light and dark](https://raw.githubusercontent.com/helloselee/grounded-ui/main/docs/images/components.png)

| Component  | Exports                                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------------------------- |
| AppShell   | `AppShell`, `AppTopBar`, `AppSideNav`, `AppSideNavSection`, `AppSideNavItem`                                     |
| Badge      | `Badge`, `badgeVariants`                                                                                         |
| Button     | `Button`, `buttonVariants`                                                                                       |
| Card       | `Card`                                                                                                           |
| Checkbox   | `Checkbox`                                                                                                       |
| DatePicker | `DatePicker`, `Calendar`                                                                                         |
| Dialog     | `Dialog` and its parts, `AlertDialog` and its parts                                                              |
| EmptyState | `EmptyState`                                                                                                     |
| Field      | `Field`, `FieldSet`, `FieldLegend`, `FieldGroup`, `FieldContent`, `FieldLabel`, `FieldDescription`, `FieldError` |
| IconButton | `IconButton`, `iconButtonVariants`                                                                               |
| Input      | `Input`                                                                                                          |
| Page       | `PageContainer`, `PageHeader`                                                                                    |
| Popover    | `Popover` and its parts                                                                                          |
| Progress   | `Progress`                                                                                                       |
| RadioGroup | `RadioGroup`, `RadioGroupItem`                                                                                   |
| Select     | `Select` and its parts                                                                                           |
| Skeleton   | `Skeleton`                                                                                                       |
| SourceChip | `SourceChip`, `SourceChipGroup`                                                                                  |
| Spinner    | `Spinner`                                                                                                        |
| Switch     | `Switch`                                                                                                         |
| Table      | `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`, `TableCaption`                        |
| Textarea   | `Textarea`                                                                                                       |
| Toast      | `Toast`, `Toaster`, `ToastProvider`, `ToastViewport`, `useToast`                                                 |

`@grounded-ui/ui` also exports `cn`, a `clsx` + `tailwind-merge` helper that knows the Grounded UI theme, and the
shared `focusRing` and `colorTransition` class strings. `@grounded-ui/ui/demos` holds example helpers for playgrounds
and pattern demos (not production UI), see the [package README](packages/ui/README.md#demos).

## Install

```sh
pnpm add @grounded-ui/ui
# or
npm install @grounded-ui/ui
```

`@grounded-ui/tokens` comes with it as a dependency. Your app provides `react` and `react-dom` (19) and
Tailwind CSS v4.

## Tailwind CSS v4 setup

In your app's main CSS file, import Tailwind, then the Grounded UI styles:

```css
@import "tailwindcss";
@import "@grounded-ui/ui/styles.css";
```

`styles.css` brings in the tokens and the Tailwind theme, and tells Tailwind to scan the built components for their
class names. The theme replaces Tailwind's default palette, spacing, radii and type scale with the Grounded UI tokens,
so utilities use token names: `bg-bg-surface`, `text-fg-muted`, `p-12` (12px), `rounded-md`, `text-body-md`. See the
[tokens README](packages/tokens/README.md#tailwind-utilities) for the full naming.

## Dark mode and rebranding

Themes are switched with attributes or classes on any ancestor, usually `<html>`:

```html
<!-- Dark mode (class="dark" works too) with the violet brand (default cyan) -->
<html data-theme="dark" data-brand="violet">
  ...
</html>
```

- Light is the default; `data-theme="light"` or `.light` forces it inside a dark subtree.
- `data-brand` accepts `red`, `orange`, `amber`, `lime`, `green`, `teal`, `cyan`, `blue`, `violet` and `pink`. It can
  also be set on a single section of the page.
- Tailwind's `dark:` variant follows the same `.dark` / `data-theme="dark"` switch.

### Custom brand color

To use your own brand color instead of a preset, pick a `data-brand` value that isn't one of the presets and set
the brand scale for that value. Put the rule after the Grounded UI import. This example uses an indigo `acme` scale:

```css
@import "tailwindcss";
@import "@grounded-ui/ui/styles.css";

[data-brand="acme"] {
  /* light */
  --color-brand-1: #fcfdfe;
  --color-brand-2: #f8f9ff;
  --color-brand-3: #f0f3ff;
  --color-brand-4: #e7ecff;
  --color-brand-5: #dde4fe;
  --color-brand-6: #ced7fe;
  --color-brand-7: #b3c1ff;
  --color-brand-8: #7382ed;
  --color-brand-9: #5864d4;
  --color-brand-10: #4d56c6;
  --color-brand-11: #4c54c5;
  --color-brand-12: #20255b;
  --color-brand-contrast: #ffffff;
  /* dark */
  --color-brand-dark-1: #0e101a;
  --color-brand-dark-2: #141727;
  --color-brand-dark-3: #1a1e3e;
  --color-brand-dark-4: #1f2452;
  --color-brand-dark-5: #252b60;
  --color-brand-dark-6: #2c3370;
  --color-brand-dark-7: #384085;
  --color-brand-dark-8: #535fb3;
  --color-brand-dark-9: #545fcc;
  --color-brand-dark-10: #5b67da;
  --color-brand-dark-11: #9cacff;
  --color-brand-dark-12: #dbe2ff;
  --color-brand-dark-contrast: #ffffff;
}
```

```html
<html data-brand="acme" data-theme="dark">
  ...
</html>
```

- Set both scales in the same rule. `.dark` / `data-theme="dark"` picks the `-dark-` values, so dark mode needs no
  separate selector. This works whether `data-brand` is on `<html>` or on a single section.
- Order matters only on `<html>`: the default brand is set on `:root` with the same specificity, so a rule loaded
  before the Grounded UI styles loses there. Don't set the variables on a plain class such as `.acme`. The semantic
  colors are resolved on `:root` and on `[data-brand]` elements, so other elements inherit the colors already
  resolved there and ignore the change.
- The neutral scale stays the default stone. The presets also change `--color-neutral-*` and sometimes a status
  scale (for example, `green` moves success to teal). Override those as well if your brand needs it.
- The components use these steps: 9 for `primary` (solid fills and the outline badge's ring), 10 for `primary-hover`, 3 for `primary-subtle`, 11
  for `primary-text` (text, outlines, the focus ring and some small fills), and `contrast` for `primary-foreground`
  (text on step 9). The dark scale uses the same steps, and `brand-dark-contrast` is also the checked switch thumb.
  Steps 1, 2, 4–8 and 12 aren't used by the components, but they're part of the token set, so fill them in as an
  even light-to-dark ramp (dark-to-light for the dark scale).
- Check contrast against the surfaces they sit on. `contrast` on step 9 and step 11 on the canvas, surface and
  step 3 should each reach at least 4.5:1. The same applies to the dark values on the dark surfaces. A simple way to
  get a scale is to keep a preset's lightness and chroma for each step in OKLCH and change only the hue; the example
  above was made from `blue` this way. Then check contrast again.

## Example

```tsx
import { Button, Card, EmptyState, Field, Input } from "@grounded-ui/ui";

export function InviteTeammate() {
  return (
    <Card title="Invite a teammate" description="They get an email with a link to join Acme.">
      <form className="flex flex-col gap-16">
        <Field label="Work email" description="Use your acme.com address." required>
          <Input type="email" name="email" placeholder="jane@acme.com" />
        </Field>
        <Button type="submit">Send invite</Button>
      </form>
    </Card>
  );
}

export function NoInvoices() {
  return (
    <Card title="Invoices">
      <EmptyState
        title="No invoices yet"
        description="Invoices from Acme appear here after your first payment."
        action={
          <Button size="sm" variant="secondary">
            View plans
          </Button>
        }
      />
    </Card>
  );
}
```

`Field` wires the label, description and error message to its control (`id`, `aria-describedby`, `aria-invalid`).

## Tokens only

The tokens work without the components:

```sh
pnpm add @grounded-ui/tokens
```

```css
/* With Tailwind CSS v4 */
@import "tailwindcss";
@import "@grounded-ui/tokens/tokens.css";
@import "@grounded-ui/tokens/theme.css";
```

```css
/* Without Tailwind: plain CSS variables, plus optional .text-body-md-style classes */
@import "@grounded-ui/tokens/tokens.css";
@import "@grounded-ui/tokens/typography-utilities.css";

.panel {
  background: var(--color-bg-surface);
  color: var(--color-fg-default);
  padding: var(--space-16);
  border-radius: var(--radius-md);
}
```

```ts
import { cssVarRef, semanticColorTokens } from "@grounded-ui/tokens";

cssVarRef("color/primary"); // "var(--color-primary)"
```

`@grounded-ui/tokens/tokens.json` lists every token with its CSS variable and collection. See the
[tokens README](packages/tokens/README.md).

## Requirements

- React 19 and React DOM 19
- Tailwind CSS 4
- TypeScript 5.0 or later, if you use TypeScript
- Node.js 22 or later to develop this repository

## Grounded UI Kit

The paid [Grounded UI Kit](https://groundedui.com/kit/?src=github) adds the full Figma file that matches these components and
tokens, and the agent guides.

## Development

This repository is a pnpm workspace (Turborepo).

```sh
pnpm install
pnpm build         # build both packages
pnpm test          # script tests, unit tests (Vitest), then pack-check
pnpm lint          # ESLint
pnpm typecheck     # TypeScript
pnpm knip          # unused files, exports and dependencies
pnpm format        # Prettier (format:check to check only)
pnpm verify        # everything CI runs
```

`pnpm test` ends with `scripts/pack-check.mjs`, which packs both packages, checks the tarball contents, installs
the tarballs in a temporary project and imports and type-checks every entry.

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to report bugs and request features.

## License

[MIT](LICENSE), Copyright (c) 2026 XPND (엑스피엔디) / Seungeun Lee

### Name and logo

The MIT License covers the Grounded UI Core source code and the documentation in this repository only. It does not
license the name "Grounded UI", the Grounded UI logo, or other trademarks of XPND (엑스피엔디) or Seungeun Lee.

You may say that your project uses Grounded UI Core. You may not use the Grounded UI name or logo in a way that
suggests your project is official or endorsed, or as the name of a fork or competing product, without permission.
For that, email hello@groundedui.com. See [NOTICE](NOTICE).

### Fonts and third-party software

The bundled Geist and Geist Mono fonts (in `@grounded-ui/tokens`, `dist/fonts/`) are licensed under the SIL Open
Font License 1.1, not the MIT License. See [LICENSES-third-party.md](LICENSES-third-party.md) for all third-party
licenses.
