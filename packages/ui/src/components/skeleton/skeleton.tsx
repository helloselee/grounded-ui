import { cva } from "class-variance-authority";
import type * as React from "react";
import { cn } from "../../lib/cn.ts";

export type SkeletonShape = "text" | "circle" | "rect";
export type SkeletonSize = "sm" | "md" | "lg";
export type SkeletonWidth = "full" | "75%" | "50%";

const skeletonVariants = cva("block shrink-0 skeleton-shimmer", {
  variants: {
    shape: { text: "rounded-sm", circle: "rounded-full", rect: "w-full rounded-md" },
    size: { sm: "", md: "", lg: "" },
    width: { full: "", "75%": "", "50%": "" },
  },
  compoundVariants: [
    { shape: "text", size: "sm", className: "h-8" },
    { shape: "text", size: "md", className: "h-12" },
    { shape: "text", size: "lg", className: "h-16" },
    { shape: "text", width: "full", className: "w-full" },
    { shape: "text", width: "75%", className: "w-3/4" },
    { shape: "text", width: "50%", className: "w-1/2" },
    { shape: "circle", size: "sm", className: "size-control-sm" },
    { shape: "circle", size: "md", className: "size-control-md" },
    { shape: "circle", size: "lg", className: "size-control-lg" },
    { shape: "rect", size: "sm", className: "h-control-sm" },
    { shape: "rect", size: "md", className: "h-control-md" },
    { shape: "rect", size: "lg", className: "h-control-lg" },
  ],
  defaultVariants: { shape: "text", size: "md", width: "full" },
});

/** Only `shape="text"` has 75% and 50% widths. */
type SkeletonShapeProps = { shape?: "text"; width?: SkeletonWidth } | { shape: "circle" | "rect"; width?: "full" };

export type SkeletonProps = Omit<React.ComponentPropsWithRef<"div">, "children"> &
  SkeletonShapeProps & {
    /** text: bar 8 / 12 / 16 · circle: 28 / 36 / 44 · rect: height 28 / 36 / 44. */
    size?: SkeletonSize;
  };

/**
 * Decorative placeholder (always aria-hidden, never focusable). Put aria-busy and a text label on the loading
 * region, not on the skeleton.
 */
export function Skeleton({ shape = "text", size = "md", width = "full", className, ...props }: SkeletonProps) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn(skeletonVariants({ shape, size, width }), className)}
      {...props}
    />
  );
}
