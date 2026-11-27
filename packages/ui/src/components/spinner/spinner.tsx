import { cva } from "class-variance-authority";
import type * as React from "react";
import { cn } from "../../lib/cn.ts";
import { useDeprecatedProp } from "../../lib/deprecated-prop.ts";

export type SpinnerSize = "sm" | "md" | "lg";
export type SpinnerVariant = "current" | "default" | "muted" | "primary" | "on-solid";
/** @deprecated Use `SpinnerVariant`. */
export type SpinnerTone = SpinnerVariant;

const spinnerVariants = cva(
  // One turn per --duration-shimmer / 2 (800ms), linear. Reduced motion: one turn per --duration-shimmer.
  "block shrink-0 animate-spin motion-reduce:[animation-duration:var(--duration-shimmer)]",
  {
    variants: {
      size: { sm: "size-icon-16", md: "size-icon-20", lg: "size-icon-24" },
      variant: {
        current: "",
        default: "text-fg-default",
        muted: "text-fg-muted",
        primary: "text-primary-text",
        "on-solid": "text-primary-foreground",
      },
    },
    defaultVariants: { size: "md", variant: "current" },
  },
);

export interface SpinnerProps extends Omit<React.ComponentPropsWithRef<"span">, "children"> {
  /** 16 / 20 / 24 (`--icon-16|20|24`). */
  size?: SpinnerSize;
  /** `current` inherits the parent's text color. Named variants are for spinners that stand alone. */
  variant?: SpinnerVariant;
  /** @deprecated Use `variant` (same values). Ignored when `variant` is set. Removed in the next major release. */
  tone?: SpinnerVariant;
  /** Visually hidden text announced by the `role="status"` wrapper. */
  label?: string;
  /** Set by parents such as Button: renders `aria-hidden` with no status role or label. */
  decorative?: boolean;
  /** Wait `--duration-base` before fading in, so very fast responses never flash a spinner. */
  delay?: boolean;
}

// 270° arc; ring width = 1/8 of the size (2 / 2.5 / 3px), i.e. a 75% inner radius.
const R = 10.5;
const CIRCUMFERENCE = 2 * Math.PI * R;

/**
 * A short wait of unknown length. A `role="status"` wrapper with visually hidden
 * `label` text, or `aria-hidden` when `decorative`. For measurable progress use Progress.
 */
export function Spinner({
  size = "md",
  variant,
  tone,
  label = "Loading",
  decorative = false,
  delay = false,
  className,
  ...props
}: SpinnerProps) {
  useDeprecatedProp(tone !== undefined, "Spinner", "tone", "variant");
  const resolvedVariant = variant ?? tone ?? "current";
  const svg = (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={spinnerVariants({ size, variant: resolvedVariant })}
    >
      <circle
        cx="12"
        cy="12"
        r={R}
        stroke="currentColor"
        strokeWidth="3"
        strokeDasharray={`${(CIRCUMFERENCE * 0.75).toFixed(2)} ${CIRCUMFERENCE.toFixed(2)}`}
      />
    </svg>
  );
  const wrapper = cn(
    "inline-flex shrink-0 animate-fade-in",
    delay && "[animation-delay:var(--duration-base)]",
    className,
  );
  if (decorative) {
    return (
      <span data-slot="spinner" aria-hidden="true" className={wrapper} {...props}>
        {svg}
      </span>
    );
  }
  return (
    <span data-slot="spinner" role="status" className={wrapper} {...props}>
      {svg}
      <span className="sr-only">{label}</span>
    </span>
  );
}
