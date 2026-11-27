import * as SwitchPrimitive from "@radix-ui/react-switch";
import type * as React from "react";
import { cn } from "../../lib/cn.ts";
import { colorTransition, focusRing } from "../../lib/styles.ts";

export type SwitchSize = "sm" | "md" | "lg";

/**
 * Track W × H `--switch-width-*` × `--switch-height-*`, thumb `--switch-thumb-*`. The thumb is inset `--space-2`
 * from the track's outer edge (the 1px border plus 1px of padding), so it travels width − thumb − 2 × space/2:
 * 10 / 12 / 16. RTL mirrors the travel.
 */
const track: Record<SwitchSize, string> = {
  sm: "w-switch-width-sm h-switch-sm",
  md: "w-switch-width-md h-switch-md",
  lg: "w-switch-width-lg h-switch-lg",
};
const thumb: Record<SwitchSize, string> = {
  sm: "size-switch-thumb-sm data-[state=checked]:translate-x-[calc(var(--switch-width-sm)-var(--switch-thumb-sm)-2*var(--space-2))] rtl:data-[state=checked]:-translate-x-[calc(var(--switch-width-sm)-var(--switch-thumb-sm)-2*var(--space-2))]",
  md: "size-switch-thumb-md data-[state=checked]:translate-x-[calc(var(--switch-width-md)-var(--switch-thumb-md)-2*var(--space-2))] rtl:data-[state=checked]:-translate-x-[calc(var(--switch-width-md)-var(--switch-thumb-md)-2*var(--space-2))]",
  lg: "size-switch-thumb-lg data-[state=checked]:translate-x-[calc(var(--switch-width-lg)-var(--switch-thumb-lg)-2*var(--space-2))] rtl:data-[state=checked]:-translate-x-[calc(var(--switch-width-lg)-var(--switch-thumb-lg)-2*var(--space-2))]",
};

export type SwitchProps = Omit<
  React.ComponentPropsWithRef<typeof SwitchPrimitive.Root>,
  "children" | "required" | "aria-invalid"
> & {
  /** Track 24×14 / 28×16 / 36×20, thumb 10 / 12 / 16. The height equals the Checkbox box at every size. */
  size?: SwitchSize;
  /**
   * A Switch has no error state: it applies at once, so there is nothing to validate on submit. A failed save turns
   * it back and shows the reason next to it.
   */
  "aria-invalid"?: never;
  /** Not allowed: a choice that must be made before submit is a Checkbox. */
  required?: never;
};

/**
 * Turns one setting on or off at once: `<button type="button" role="switch">` with `aria-checked`. Space and Enter
 * toggle it; it never submits a form. Off: border/strong track, surface thumb at the start. On: primary track with a
 * primary-text border and a `switch-thumb-on` thumb at the end, as in Figma: white in light, the brand-dark contrast
 * colour in dark. On the default cyan that is 1.88:1 in light (below 3:1, so position, not thumb colour, carries the
 * state) and 10.02:1 in dark.
 */
export function Switch({ size = "md", className, ...props }: SwitchProps) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "group/switch peer inline-flex shrink-0 items-center rounded-full border",
        "p-[calc(var(--space-2)-var(--border-width-1))]",
        track[size],
        "border-border-strong bg-border-strong",
        colorTransition,
        focusRing,
        "hover-enabled:data-[state=unchecked]:border-fg-muted hover-enabled:data-[state=unchecked]:bg-fg-muted",
        "enabled:data-[state=checked]:border-primary-text enabled:data-[state=checked]:bg-primary",
        "hover-enabled:data-[state=checked]:bg-primary-hover",
        "disabled:cursor-not-allowed disabled:border-border-default disabled:bg-bg-subtle",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none block rounded-full bg-bg-surface",
          "group-enabled/switch:data-[state=checked]:bg-switch-thumb-on",
          "group-disabled/switch:bg-fg-disabled",
          "transition-[translate,background-color] duration-fast ease-standard motion-reduce:transition-none",
          thumb[size],
        )}
      />
    </SwitchPrimitive.Root>
  );
}
