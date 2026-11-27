# Changelog

## 1.0.0 (2026-12-01)

First public release.

- 23 components: AppShell, Badge, Button, Card, Checkbox, DatePicker (with Calendar), Dialog (with AlertDialog),
  EmptyState, Field, IconButton, Input, Page, Popover, Progress, RadioGroup, Select, Skeleton, SourceChip, Spinner,
  Switch, Table, Textarea and Toast.
- `@grounded-ui/ui/styles.css`: tokens, the Tailwind CSS v4 theme and the component styles in one import.
- Dark mode (`.dark` or `data-theme="dark"`) and rebranding (`data-brand`) through `@grounded-ui/tokens`.
- `cn` helper with `tailwind-merge` configured for the theme.
- Deprecated prop aliases kept for compatibility, with a development warning: Spinner `tone` (use `variant`),
  TableCell `errorText` (use `errorMessage`), Field `help` (use `description`) and `error` (use `errorMessage`).
  They will be removed in the next major release.
