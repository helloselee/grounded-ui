import { cva } from "class-variance-authority";
import type * as React from "react";
import { cn } from "../../lib/cn.ts";
import {
  type ButtonSize,
  type ButtonVariant,
  buttonBase,
  buttonIconSlot,
  buttonVariantClasses,
} from "../button/button.tsx";
import { Spinner } from "../spinner/spinner.tsx";

export const iconButtonVariants = cva(buttonBase, {
  variants: {
    variant: buttonVariantClasses,
    size: { sm: "size-control-sm", md: "size-control-md", lg: "size-control-lg" },
  },
  defaultVariants: { variant: "ghost", size: "md" },
});

/** An accessible name is required: `aria-label` or `aria-labelledby`. */
type AccessibleName =
  { "aria-label": string; "aria-labelledby"?: string } | { "aria-label"?: undefined; "aria-labelledby": string };

export type IconButtonProps = Omit<
  React.ComponentPropsWithRef<"button">,
  "children" | "aria-label" | "aria-labelledby"
> &
  AccessibleName & {
    /** The icon (16px at every size). Decorative: the name comes from aria-label. */
    icon: React.ReactNode;
    /** The same variants as Button. Default `ghost`. */
    variant?: ButtonVariant;
    /** Square 28 / 36 / 44 (`--control-height-sm|md|lg`). Default `md`. */
    size?: ButtonSize;
    /** The Spinner replaces the icon; aria-busy + aria-disabled; clicks ignored; focus stays. */
    loading?: boolean;
    children?: never;
  };

/**
 * A square button that shows only an icon. Same tokens and states as Button;
 * the accessible name comes from `aria-label` or `aria-labelledby`.
 */
export function IconButton({
  icon,
  variant = "ghost",
  size = "md",
  loading = false,
  disabled = false,
  className,
  type = "button",
  onClick,
  ...props
}: IconButtonProps) {
  return (
    <button
      {...props}
      type={type}
      data-slot="icon-button"
      data-variant={variant}
      className={cn(iconButtonVariants({ variant, size }), className)}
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
      ) : (
        <span aria-hidden="true" className={buttonIconSlot}>
          {icon}
        </span>
      )}
    </button>
  );
}
