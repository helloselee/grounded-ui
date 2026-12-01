# @grounded-ui/ui

[![npm: @grounded-ui/ui](https://img.shields.io/npm/v/@grounded-ui/ui?label=%40grounded-ui%2Fui)](https://www.npmjs.com/package/@grounded-ui/ui) [![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/helloselee/grounded-ui/blob/main/LICENSE)

Figma kit with the same tokens: [groundedui.com/kit](https://groundedui.com/kit/?src=npm)

React components of [Grounded UI](https://groundedui.com): React 19 + Tailwind CSS v4, shadcn-style, built on
Radix UI. Free and open source (MIT).

![A settings screen built with Grounded UI components](https://raw.githubusercontent.com/helloselee/grounded-ui/main/docs/images/example.png)

## Install

```sh
pnpm add @grounded-ui/ui
# or
npm install @grounded-ui/ui
```

[`@grounded-ui/tokens`](https://www.npmjs.com/package/@grounded-ui/tokens) is installed with it. Your app provides
`react` and `react-dom` 19 and Tailwind CSS 4.

## Usage

App CSS:

```css
@import "tailwindcss";
@import "@grounded-ui/ui/styles.css";
```

Components:

```tsx
import { Button, Field, Input } from "@grounded-ui/ui";

export function CompanyName() {
  return (
    <form className="flex flex-col gap-16">
      <Field label="Company name" description="Shown on invoices." required>
        <Input name="company" defaultValue="Acme" />
      </Field>
      <Button type="submit">Save changes</Button>
    </form>
  );
}
```

Dark mode: `class="dark"` or `data-theme="dark"` on an ancestor. Rebrand: `data-brand="violet"` (also `red`,
`orange`, `amber`, `lime`, `green`, `teal`, `cyan`, `blue`, `pink`; default cyan).

## Exports

| Entry                        | Contents                                                                            |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| `@grounded-ui/ui`            | The components below, their prop types, `cn`                                        |
| `@grounded-ui/ui/styles.css` | Tokens, the Tailwind v4 theme and the component styles; makes Tailwind scan `dist/` |

| Component   | Exports                                                                                                                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AppShell    | `AppShell`, `AppTopBar`, `AppSideNav`, `AppSideNavSection`, `AppSideNavItem`                                                                                                                |
| Badge       | `Badge`, `badgeVariants`                                                                                                                                                                    |
| Button      | `Button`, `buttonVariants`                                                                                                                                                                  |
| Card        | `Card`                                                                                                                                                                                      |
| Checkbox    | `Checkbox`                                                                                                                                                                                  |
| DatePicker  | `DatePicker`, `Calendar`                                                                                                                                                                    |
| Dialog      | `Dialog`, `DialogTrigger`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogBody`, `DialogFooter`, `DialogClose`                                                 |
| AlertDialog | `AlertDialog`, `AlertDialogTrigger`, `AlertDialogContent`, `AlertDialogHeader`, `AlertDialogTitle`, `AlertDialogDescription`, `AlertDialogFooter`, `AlertDialogAction`, `AlertDialogCancel` |
| EmptyState  | `EmptyState`                                                                                                                                                                                |
| Field       | `Field`, `FieldSet`, `FieldLegend`, `FieldGroup`, `FieldContent`, `FieldLabel`, `FieldDescription`, `FieldError`                                                                            |
| IconButton  | `IconButton`, `iconButtonVariants`                                                                                                                                                          |
| Input       | `Input`                                                                                                                                                                                     |
| Page        | `PageContainer`, `PageHeader`                                                                                                                                                               |
| Popover     | `Popover`, `PopoverTrigger`, `PopoverAnchor`, `PopoverContent`, `PopoverHeader`, `PopoverTitle`, `PopoverDescription`, `PopoverClose`                                                       |
| Progress    | `Progress`                                                                                                                                                                                  |
| RadioGroup  | `RadioGroup`, `RadioGroupItem`                                                                                                                                                              |
| Select      | `Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectGroup`, `SelectLabel`, `SelectItem`, `SelectSeparator`                                                                    |
| Skeleton    | `Skeleton`                                                                                                                                                                                  |
| SourceChip  | `SourceChip`, `SourceChipGroup`                                                                                                                                                             |
| Spinner     | `Spinner`                                                                                                                                                                                   |
| Switch      | `Switch`                                                                                                                                                                                    |
| Table       | `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`, `TableCaption`                                                                                                   |
| Textarea    | `Textarea`                                                                                                                                                                                  |
| Toast       | `Toast`, `Toaster`, `ToastProvider`, `ToastViewport`, `useToast`                                                                                                                            |

Every component also exports its `…Props` type and its size / variant types (for example `ButtonProps`,
`ButtonSize`, `ButtonVariant`).

## Requirements

React 19, Tailwind CSS 4, and TypeScript 5.0 or later if you use TypeScript.

## License

MIT, see `LICENSE`. The Grounded UI name and logo are not covered by the MIT License, see `NOTICE`. The licenses of the dependencies and of the bundled
fonts (SIL OFL 1.1, shipped in `@grounded-ui/tokens`) are listed in `LICENSES-third-party.md`.
