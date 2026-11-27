import * as React from "react";
import { cn } from "../../lib/cn.ts";

export type ProgressRole = "progressbar" | "meter";
export type ProgressSize = "md" | "sm";
export type ProgressVariant = "primary" | "success" | "warning" | "danger";

/**
 * `progressbar`: a task that moves toward done and then ends (a run, an upload). `meter`: a reading of how much of a
 * range or limit is used (seats, quota, storage); a reading has units, so `valueText` is required.
 */
type ProgressRoleProps =
  | {
      role: "progressbar";
      /** Visible value text and `aria-valuetext`. Default: the rounded percentage ("40%"). */
      valueText?: string;
    }
  | {
      role: "meter";
      /** Visible value text and `aria-valuetext`, in units: "6 of 8 seats, 75%". Required for a meter. */
      valueText: string;
    };

/**
 * `className` styles the root (layout: width, margins). Every other div prop (`ref`, `id`, `style`, `aria-*`,
 * `data-*`, handlers) goes on the track, the element with the role, so `aria-describedby` and test ids reach it.
 */
export type ProgressProps = Omit<React.ComponentPropsWithRef<"div">, "role" | "children"> &
  ProgressRoleProps & {
    /** The current amount. Clamped to 0…`max`. */
    value: number;
    /** The top of the range, greater than 0. `aria-valuemin` is always 0. */
    max?: number;
    /** Always the accessible name: the visible label, or `aria-label` when `showLabel` is off. */
    label: string;
    /** Show the label above the track. When off, the label becomes `aria-label`. */
    showLabel?: boolean;
    /** Show the value text at the end of the label row. */
    showValueText?: boolean;
    /** Track height 8 / 4 (`--progress-height-md|sm`). */
    size?: ProgressSize;
    /** The indicator's fill: a `-text` role, each at least 3:1 on `bg/track` and on the surface. */
    variant?: ProgressVariant;
  };

const trackHeight: Record<ProgressSize, string> = {
  md: "h-progress-md",
  sm: "h-progress-sm",
};

const indicatorFill: Record<ProgressVariant, string> = {
  primary: "bg-primary-text",
  success: "bg-success-text",
  warning: "bg-warning-text",
  danger: "bg-danger-text",
};

/**
 * The clamped value, the range, the fill percent and the value text ("40%" unless `valueText` is given). Shared with
 * `TableCell kind="progress"`, which shows the same text next to the bar, so the two never disagree.
 */
export function resolveProgress(value: number, max = 100, valueText?: string) {
  const range = max > 0 ? max : 0;
  const now = Math.min(Math.max(Number.isFinite(value) ? value : 0, 0), range);
  const percent = range > 0 ? (now / range) * 100 : 0;
  return { now, range, percent, text: valueText ?? `${Math.round(percent)}%` };
}

/**
 * Determinate progress or a measured amount within a known range. An optional
 * label row (label ←→ value text), 8 above a `bg/track` track whose indicator is `value / max` wide. `role` is on the
 * track, with `aria-valuenow|min|max|text`. Not a live region: announce milestones from the page's own status region.
 * `className` goes on the root; the rest of the div props go on the track (the role element).
 */
export function Progress({
  role,
  value,
  max = 100,
  label,
  showLabel = true,
  valueText,
  showValueText = true,
  size = "md",
  variant = "primary",
  className,
  ...props
}: ProgressProps) {
  const labelId = React.useId();
  const { now, range, percent, text } = resolveProgress(value, max, valueText);
  const rowShown = showLabel || showValueText;
  return (
    <div data-slot="progress" data-size={size} data-variant={variant} className={cn("w-full", className)}>
      {rowShown ? (
        <div className="mb-8 flex items-baseline justify-between gap-8">
          {showLabel ? (
            <span id={labelId} className="min-w-0 text-label-md text-fg-default">
              {label}
            </span>
          ) : null}
          {showValueText ? (
            // aria-valuetext already carries it, so it isn't read twice.
            <span aria-hidden="true" className="ms-auto shrink-0 text-body-sm text-fg-muted">
              {text}
            </span>
          ) : null}
        </div>
      ) : null}
      <div
        {...props}
        data-slot="progress-track"
        role={role}
        aria-labelledby={showLabel ? labelId : undefined}
        aria-label={showLabel ? undefined : label}
        aria-valuenow={now}
        aria-valuemin={0}
        aria-valuemax={range}
        aria-valuetext={text}
        className={cn("w-full overflow-hidden rounded-full bg-bg-track", trackHeight[size])}
      >
        <div
          data-slot="progress-indicator"
          className={cn(
            "h-full rounded-full transition-[width] duration-base ease-standard motion-reduce:transition-none",
            indicatorFill[variant],
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
