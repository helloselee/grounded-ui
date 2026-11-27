import { cva } from "class-variance-authority";
import type * as React from "react";
import { cn } from "../../lib/cn.ts";

export type BadgeVariant = "neutral" | "primary" | "success" | "warning" | "danger" | "info";
/** Figma variant property `appearance`, the same name as in code (`style` would clash with React's inline-style prop). */
export type BadgeAppearance = "subtle" | "solid" | "outline";
export type BadgeSize = "sm" | "md";

const COLORS: Record<BadgeVariant, Partial<Record<BadgeAppearance, string>>> = {
  neutral: {
    subtle: "bg-bg-subtle text-fg-default",
    outline: "text-fg-default inset-ring inset-ring-border-default",
  },
  primary: {
    subtle: "bg-primary-subtle text-primary-text",
    solid: "bg-primary text-primary-foreground",
    outline: "text-primary-text inset-ring inset-ring-primary",
  },
  success: {
    subtle: "bg-success-subtle text-success-text",
    solid: "bg-success text-success-foreground",
    outline: "text-success-text inset-ring inset-ring-success-border",
  },
  warning: {
    subtle: "bg-warning-subtle text-warning-text",
    solid: "bg-warning text-warning-foreground",
    outline: "text-warning-text inset-ring inset-ring-warning-border",
  },
  danger: {
    subtle: "bg-danger-subtle text-danger-text",
    solid: "bg-danger text-danger-foreground",
    outline: "text-danger-text inset-ring inset-ring-danger-border",
  },
  info: {
    subtle: "bg-info-subtle text-info-text",
    solid: "bg-info text-info-foreground",
    outline: "text-info-text inset-ring inset-ring-info-border",
  },
};

export const badgeVariants = cva(
  // The outline border is an inset ring (inside, not part of the layout), so all appearances share one height.
  // `[&>svg]` sizes an svg placed directly in the badge (for example an icon before the text); the `leadingIcon` box
  // has the same rule for its own svg. An svg nested deeper keeps its own size.
  "inline-flex shrink-0 items-center gap-4 whitespace-nowrap rounded-full text-label-sm [&>svg]:size-icon-12 [&>svg]:shrink-0",
  {
    variants: {
      size: { sm: "px-6 py-2", md: "px-8 py-4" },
      variant: { neutral: "", primary: "", success: "", warning: "", danger: "", info: "" },
      appearance: { subtle: "", solid: "", outline: "" },
    },
    compoundVariants: (Object.keys(COLORS) as BadgeVariant[]).flatMap((variant) =>
      (Object.entries(COLORS[variant]) as [BadgeAppearance, string][]).map(([appearance, className]) => ({
        variant,
        appearance,
        className,
      })),
    ),
    defaultVariants: { size: "md", variant: "neutral", appearance: "subtle" },
  },
);

/** There is no neutral solid token, so `variant="neutral"` can't be `solid`. */
type BadgeColor =
  | {
      /** The colour role (the style axis). Default `neutral`. */
      variant?: "neutral";
      /** Fill treatment, Badge's one extra axis. Default `subtle`; no neutral `solid`. */
      appearance?: "subtle" | "outline";
    }
  | {
      /** The colour role (the style axis). Default `neutral`. */
      variant: Exclude<BadgeVariant, "neutral">;
      /** Fill treatment, Badge's one extra axis. Default `subtle`. */
      appearance?: BadgeAppearance;
    };

export type BadgeProps = Omit<React.ComponentPropsWithRef<"span">, "children"> &
  BadgeColor & {
    /** Height 20 / 24. */
    size?: BadgeSize;
    /** 12px icon in the text color. Decorative: the text names the state. */
    leadingIcon?: React.ReactNode;
    /** One or two words, sentence case. */
    children: React.ReactNode;
  };

/** A short, non-interactive status, category or count label. */
export function Badge({
  variant = "neutral",
  appearance = "subtle",
  size = "md",
  leadingIcon,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant, appearance, size }), className)}
      {...props}
    >
      {leadingIcon ? (
        // Sizes only the icon's own svg (a direct child of this box); an svg nested deeper keeps its own size.
        <span aria-hidden="true" data-slot="badge-icon" className="inline-flex [&>svg]:size-icon-12 [&>svg]:shrink-0">
          {leadingIcon}
        </span>
      ) : null}
      {children}
    </span>
  );
}
