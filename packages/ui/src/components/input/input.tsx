import { cva } from "class-variance-authority";
import type * as React from "react";
import { cn } from "../../lib/cn.ts";
import { controlBox, controlElement } from "../../lib/styles.ts";

export type InputSize = "sm" | "md" | "lg";

const inputBox = cva(cn(controlBox, "items-center"), {
  variants: {
    size: {
      sm: "h-control-sm gap-6 px-8 text-body-sm",
      md: "h-control-md gap-8 px-12 text-body-md",
      lg: "h-control-lg gap-8 px-16 text-body-lg",
    },
  },
  defaultVariants: { size: "md" },
});

/** Sizes only a direct child svg: an svg nested deeper (a clear IconButton, a Spinner) keeps its own size. */
const slot =
  "inline-flex shrink-0 items-center text-fg-muted group-data-disabled/control:text-fg-disabled [&>svg]:size-icon-16 [&>svg]:shrink-0";

/** A disabled field can't be corrected, so it can't be flagged invalid. */
type InputState =
  | { disabled?: false; "aria-invalid"?: boolean | "true" | "false" }
  | { disabled: true; "aria-invalid"?: false | "false" };

export type InputProps = Omit<React.ComponentPropsWithRef<"input">, "size" | "disabled" | "aria-invalid"> &
  InputState & {
    /** Height 28 / 36 / 44 with body/sm · body/md · body/lg text. */
    size?: InputSize;
    /** Decorative 16px icon before the value. */
    leadingIcon?: React.ReactNode;
    /** Slot after the value: an icon, unit, clear button or Spinner. */
    trailing?: React.ReactNode;
  };

/**
 * Single-line text input. Label, help and error come from Field. `className` styles the visible box; the remaining
 * props go to the native `<input>`.
 */
export function Input({ size = "md", leadingIcon, trailing, className, disabled, ...props }: InputProps) {
  const invalid = props["aria-invalid"] === true || props["aria-invalid"] === "true";
  return (
    <div
      data-slot="input"
      data-invalid={invalid ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      className={cn(inputBox({ size }), className)}
    >
      {leadingIcon ? (
        <span aria-hidden="true" className={slot}>
          {leadingIcon}
        </span>
      ) : null}
      <input data-slot="control" disabled={disabled} className={cn(controlElement, "h-full")} {...props} />
      {trailing ? <span className={slot}>{trailing}</span> : null}
    </div>
  );
}
