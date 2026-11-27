import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { cva } from "class-variance-authority";
import { Check, Minus } from "lucide-react";
import type * as React from "react";
import { cn } from "../../lib/cn.ts";
import { colorTransition, focusRing } from "../../lib/styles.ts";

export type CheckboxSize = "sm" | "md" | "lg";

/**
 * Box states. Each border/fill rule is limited to its own state (enabled, invalid, checked),
 * so exactly one applies at a time and the result doesn't depend on CSS order:
 * unchecked surface + border/strong, hover border fg/muted · checked / indeterminate primary fill + primary-text
 * border + primary-foreground glyph, hover fill primary-hover · error danger border (fill and glyph keep their
 * checked tokens) · disabled bg/subtle + border/default + fg/disabled glyph, no primary fill · focus ring for all.
 */
const checkbox = cva(
  cn(
    "group/checkbox peer inline-flex shrink-0 items-center justify-center rounded-sm border",
    "border-border-strong bg-bg-surface text-primary-foreground",
    colorTransition,
    focusRing,
    "hover-enabled:data-[state=unchecked]:not-data-invalid:border-fg-muted",
    "enabled:not-data-invalid:data-[state=checked]:border-primary-text enabled:not-data-invalid:data-[state=indeterminate]:border-primary-text",
    "enabled:data-[state=checked]:bg-primary enabled:data-[state=indeterminate]:bg-primary",
    "hover-enabled:data-[state=checked]:bg-primary-hover hover-enabled:data-[state=indeterminate]:bg-primary-hover",
    "data-invalid:border-danger",
    "disabled:cursor-not-allowed disabled:border-border-default disabled:bg-bg-subtle disabled:text-fg-disabled",
  ),
  {
    variants: {
      size: {
        sm: "size-checkbox-sm",
        md: "size-checkbox-md",
        lg: "size-checkbox-lg",
      },
    },
    defaultVariants: { size: "md" },
  },
);

/** Glyph = box − 2: 12 / 14 / 18. */
const glyph: Record<CheckboxSize, string> = {
  sm: "size-checkbox-glyph-sm",
  md: "size-checkbox-glyph-md",
  lg: "size-checkbox-glyph-lg",
};

type Invalid = boolean | "true" | "false";

/** A disabled box can't be corrected, so it can't be flagged invalid (as Input). */
type CheckboxState =
  { disabled?: false; "aria-invalid"?: Invalid } | { disabled: true; "aria-invalid"?: false | "false" };

export type CheckboxProps = Omit<
  React.ComponentPropsWithRef<typeof CheckboxPrimitive.Root>,
  "disabled" | "aria-invalid" | "children"
> &
  CheckboxState & {
    /** Box 14 / 16 / 20 (`--checkbox-size-*`), glyph 12 / 14 / 18 (`--checkbox-glyph-*`). */
    size?: CheckboxSize;
  };

/**
 * The box only: `role="checkbox"` with `aria-checked` true / false / mixed. Its visible label is a `<label>` next to
 * it (`htmlFor`) or wrapping it. `checked="indeterminate"` is set by code; a click or Space makes it `true`.
 */
export function Checkbox({ size = "md", className, disabled, ...props }: CheckboxProps) {
  const invalid = !disabled && (props["aria-invalid"] === true || props["aria-invalid"] === "true");
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      data-size={size}
      data-invalid={invalid ? "" : undefined}
      disabled={disabled}
      className={cn(checkbox({ size }), className)}
      {...props}
    >
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" className="flex items-center justify-center">
        <Check aria-hidden="true" className={cn(glyph[size], "group-data-[state=indeterminate]/checkbox:hidden")} />
        <Minus
          aria-hidden="true"
          className={cn(glyph[size], "hidden group-data-[state=indeterminate]/checkbox:block")}
        />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}
