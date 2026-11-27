/**
 * Shared class strings. Focus is a 2px `--color-focus-ring` outline (`--border-width-2`) offset by 2px; with the
 * control's `--radius-md` the outer edge has the `--radius-lg` curve. An outline (not a box-shadow ring) keeps the
 * gap transparent, so it shows the real page background in light and dark.
 */
export const focusRing =
  "focus-visible:outline-solid focus-visible:outline-(length:--border-width-2) focus-visible:outline-offset-(--space-2) focus-visible:outline-focus-ring";

/** Same ring, drawn on a control box when its inner `[data-slot=control]` element has keyboard focus. */
const focusRingWithin =
  "has-[[data-slot=control]:focus-visible]:outline-solid has-[[data-slot=control]:focus-visible]:outline-(length:--border-width-2) has-[[data-slot=control]:focus-visible]:outline-offset-(--space-2) has-[[data-slot=control]:focus-visible]:outline-focus-ring";

export const colorTransition = "transition-colors duration-fast ease-standard motion-reduce:transition-none";

/**
 * Input / Textarea box. States:
 * default surface + border/strong · hover border fg/muted · focus ring · error border danger (kept on hover/focus) ·
 * disabled bg/subtle + border/default + fg/disabled.
 */
export const controlBox = [
  "group/control flex w-full rounded-md border border-border-strong bg-bg-surface text-fg-default",
  colorTransition,
  "hover:border-fg-muted",
  focusRingWithin,
  "data-invalid:border-danger data-invalid:hover:border-danger",
  "data-disabled:cursor-not-allowed data-disabled:border-border-default data-disabled:bg-bg-subtle data-disabled:text-fg-disabled data-disabled:hover:border-border-default",
].join(" ");

/** The native element inside a control box. */
export const controlElement =
  "min-w-0 flex-1 bg-transparent text-inherit outline-none placeholder:text-fg-muted disabled:cursor-not-allowed group-data-disabled/control:placeholder:text-fg-disabled";

/**
 * The scrim behind Dialog and AlertDialog. Fades in only: no exit animation.
 */
export const overlayScrim = "fixed inset-0 z-50 bg-bg-overlay animate-fade-in motion-reduce:animate-none";

/**
 * The panel shared by Dialog and AlertDialog: `PopoverContent`'s surface, border, radius and `--shadow-md`, centred.
 * The size's width token is capped by the viewport (16px inset below `sm`, 32px from `sm` up), so a size only shrinks
 * and never grows. Header and footer stay fixed; only `DialogBody` scrolls.
 */
export const dialogSurface = [
  "fixed top-1/2 left-1/2 z-50 flex -translate-1/2 flex-col",
  "max-h-[calc(100dvh-2*var(--space-16))] max-w-[calc(100%-2*var(--space-16))]",
  "sm:max-h-[calc(100dvh-2*var(--space-32))] sm:max-w-[calc(100%-2*var(--space-32))]",
  "rounded-md border border-border-default bg-bg-surface text-body-md text-fg-default shadow-md outline-none",
  "animate-fade-in motion-reduce:animate-none",
].join(" ");

/**
 * `pt-24 px-24`, `max-sm:pt-16 max-sm:px-16` below `sm`. `pb-16` only while the body overflows: its padding scrolls
 * away, and the title mustn't touch the divider.
 */
export const dialogHeader =
  "flex shrink-0 flex-col gap-4 px-24 pt-24 max-sm:pt-16 max-sm:px-16 has-[+[data-slot=dialog-body][data-overflow]]:pb-16";

export const dialogTitle = "text-heading-sm text-fg-default";

export const dialogDescription = "text-body-md text-fg-muted";

/**
 * Shared by `DialogFooter` and `AlertDialogFooter`: `pt-0 px-24 pb-24`, `max-sm:px-16 max-sm:pb-16` below `sm`, as the
 * header and body. `pt-16` directly after a header (a body brings its own bottom padding) and after an overflowing body, whose
 * padding scrolls away: buttons mustn't touch the divider. The direction comes from `dialogFooterLayout`.
 */
export const dialogFooter = [
  "flex shrink-0 gap-8 pt-0 px-24 pb-24 max-sm:px-16 max-sm:pb-16",
  "[[data-slot=dialog-header]+&]:pt-16 [[data-slot=alert-dialog-header]+&]:pt-16",
  "[[data-slot=dialog-body][data-overflow]+&]:pt-16",
].join(" ");

export type DialogFooterLayout = "inline" | "stacked" | "responsive";

/**
 * `inline`: a wrapping row aligned to the end, buttons hug their label. `stacked`: a column of full-width buttons in
 * DOM order (never `column-reverse`), so the primary is at the bottom and the visual order equals the focus order.
 * `responsive`: the `stacked` classes behind `max-sm:` and the `inline` classes behind `sm:`, so it switches in CSS
 * alone (no JS media query, no hydration flash) and each state renders exactly as that layout. Tailwind only sees
 * literal class names, so the prefixed strings are written out; a unit test keeps them equal to the two above.
 */
export const dialogFooterLayout: Record<DialogFooterLayout, string> = {
  inline: "flex-row flex-wrap items-center justify-end *:shrink-0",
  stacked: "flex-col *:w-full",
  responsive: "max-sm:flex-col max-sm:*:w-full sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:*:shrink-0",
};
