import { cva } from "class-variance-authority";
import type * as React from "react";
import { cn } from "../../lib/cn.ts";
import { colorTransition, focusRing } from "../../lib/styles.ts";
import { Spinner } from "../spinner/spinner.tsx";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

/**
 * Variant colors shared by Button and IconButton.
 * Hover only applies to enabled, non-loading buttons. Disabled: bg/subtle (ghost stays transparent, secondary keeps
 * its border) and fg/disabled. No opacity.
 */
export const buttonVariantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-foreground hover-enabled:bg-primary-hover disabled:bg-bg-subtle disabled:text-fg-disabled",
  secondary:
    "border border-border-default bg-bg-surface text-fg-default hover-enabled:bg-bg-subtle disabled:bg-bg-subtle disabled:text-fg-disabled",
  ghost: "bg-transparent text-fg-default hover-enabled:bg-bg-subtle disabled:bg-transparent disabled:text-fg-disabled",
  danger:
    "bg-danger text-danger-foreground hover-enabled:bg-danger-hover disabled:bg-bg-subtle disabled:text-fg-disabled",
};

/**
 * Sizes only a direct child `<svg>` (16px unless it has its own `size-` class); an svg nested deeper keeps its own
 * size. On the button itself (an svg placed directly in it, as in `buttonVariants` on a link) and on the icon slots.
 */
const directSvg = "[&>svg]:pointer-events-none [&>svg]:shrink-0 [&>svg:not([class*='size-'])]:size-icon-16";

/** The `aria-hidden` box around `leadingIcon` / `trailingIcon` (and IconButton's `icon`). */
export const buttonIconSlot = cn("inline-flex", directSvg);

export const buttonBase = cn(
  "relative inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-md font-sans",
  colorTransition,
  focusRing,
  "disabled:cursor-not-allowed aria-busy:cursor-progress",
  directSvg,
);

export const buttonVariants = cva(buttonBase, {
  variants: {
    variant: buttonVariantClasses,
    size: {
      sm: "h-control-sm gap-6 px-12 text-label-md",
      md: "h-control-md gap-8 px-16 text-label-lg",
      lg: "h-control-lg gap-8 px-20 text-label-lg",
    },
  },
  defaultVariants: { variant: "primary", size: "md" },
});

export interface ButtonProps extends Omit<React.ComponentPropsWithRef<"button">, "children"> {
  /** The style axis: `primary` for the main action, at most one per view. Default `primary`. */
  variant?: ButtonVariant;
  /** Height 28 / 36 / 44 (`--control-height-sm|md|lg`). Default `md`. */
  size?: ButtonSize;
  /** Shows a Spinner in place of the leading icon; sets aria-busy + aria-disabled and ignores clicks. Focus stays. */
  loading?: boolean;
  /** Decorative 16px icon before the label (Figma `showLeadingIcon`). Replaced by the Spinner while `loading`. */
  leadingIcon?: React.ReactNode;
  /** Decorative 16px icon after the label (Figma `showTrailingIcon`). */
  trailingIcon?: React.ReactNode;
  /** A verb label ("Save changes"). Required: for icon-only actions use IconButton. */
  children: React.ReactNode;
}

/**
 * Triggers an action; use a link for navigation. A `<button type="button">` by default.
 * `className` and every other button prop go on the `<button>`.
 */
export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  leadingIcon,
  trailingIcon,
  className,
  children,
  type = "button",
  onClick,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      data-slot="button"
      data-variant={variant}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled}
      aria-busy={loading || undefined}
      aria-disabled={loading || props["aria-disabled"] || undefined}
      onClick={(event) => {
        if (loading) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
    >
      {loading ? (
        <Spinner size="sm" decorative />
      ) : leadingIcon ? (
        <span aria-hidden="true" className={buttonIconSlot}>
          {leadingIcon}
        </span>
      ) : null}
      {children}
      {trailingIcon ? (
        <span aria-hidden="true" className={buttonIconSlot}>
          {trailingIcon}
        </span>
      ) : null}
    </button>
  );
}
