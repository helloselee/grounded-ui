import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { cva } from "class-variance-authority";
import * as React from "react";
import { cn } from "../../lib/cn.ts";
import { colorTransition, focusRing } from "../../lib/styles.ts";
import { useFieldSet } from "../field/field-set-context.ts";

export type RadioGroupSize = "sm" | "md" | "lg";

type Invalid = boolean | "true" | "false";

/** Set once on the group and read by every item, so one group can't mix sizes or flag only some items. */
interface RadioGroupContextValue {
  size: RadioGroupSize;
  invalid: boolean;
}

const RadioGroupContext = React.createContext<RadioGroupContextValue | null>(null);

/** The enclosing group's size, so a horizontal `Field` around a `RadioGroupItem` picks the matching label text. */
export const useRadioGroupSize = () => React.useContext(RadioGroupContext)?.size;

/** A disabled group can't be corrected, so it can't be flagged invalid (as Input). */
type RadioGroupState =
  { disabled?: false; "aria-invalid"?: Invalid } | { disabled: true; "aria-invalid"?: false | "false" };

export type RadioGroupProps = Omit<
  React.ComponentPropsWithRef<typeof RadioGroupPrimitive.Root>,
  "disabled" | "aria-invalid"
> &
  RadioGroupState & {
    /** Box 14 / 16 / 20 (`--radio-size-*`), dot 6 / 8 / 10 (`--radio-dot-*`) on every item. */
    size?: RadioGroupSize;
  };

const idList = (ids: string | undefined) => (ids ?? "").split(/\s+/).filter(Boolean);

/**
 * Pick exactly one of a few visible options. `role="radiogroup"`, one tab stop, arrow keys move focus and check,
 * Space checks, Enter does nothing (Radix). `size` and `aria-invalid` reach every item through context. Name it
 * with `aria-labelledby` pointing at the visible group label (the `FieldLegend`).
 *
 * Inside a `FieldSet`, props it doesn't set come from the set: `aria-labelledby` = the `FieldLegend` id (unless it
 * has an `aria-label`), `aria-describedby` = its own ids, then the `FieldDescription` and `FieldError` ids,
 * `aria-invalid` = the set shows a `FieldError`, and `disabled` = the set is disabled. Any other prop set on the group
 * wins. The group always takes the set's description and error, and the `<fieldset>` leaves them out of its own
 * `aria-describedby`, so they are read once.
 */
export function RadioGroup({ size = "md", disabled: disabledProp, className, ...props }: RadioGroupProps) {
  const set = useFieldSet();
  const disabled = disabledProp ?? set?.disabled;
  const invalidValue = props["aria-invalid"] ?? set?.invalid;
  const invalid = !disabled && (invalidValue === true || invalidValue === "true");
  const labelledBy = props["aria-labelledby"] ?? (props["aria-label"] ? undefined : set?.legendId);
  // The group's own ids first, then the set's description and error; registering moves those off the fieldset.
  const describedBy =
    [...new Set([...idList(props["aria-describedby"]), ...idList(set?.describedBy)])].join(" ") || undefined;
  const autoId = React.useId();
  const register = set?.register;
  React.useLayoutEffect(() => register?.("radiogroup", autoId), [register, autoId]);
  const ctx = React.useMemo(() => ({ size, invalid }), [size, invalid]);
  return (
    <RadioGroupContext value={ctx}>
      <RadioGroupPrimitive.Root
        data-slot="radio-group"
        data-size={size}
        data-invalid={invalid ? "" : undefined}
        disabled={disabled}
        className={cn(
          // Stack gap 8 (sm, md) / 12 (lg). orientation="horizontal" (2–3 short labels) wraps to the next line.
          "flex flex-col aria-[orientation=horizontal]:flex-row aria-[orientation=horizontal]:flex-wrap",
          size === "lg"
            ? "gap-12 aria-[orientation=horizontal]:gap-x-24"
            : "gap-8 aria-[orientation=horizontal]:gap-x-16",
          className,
        )}
        {...props}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
      />
    </RadioGroupContext>
  );
}

/**
 * Box states. Each rule is limited to its own state, so exactly one applies at a time:
 * unchecked surface + border/strong, hover border fg/muted · checked surface + primary-text border · error danger
 * border (the dot keeps its checked tokens) · disabled bg/subtle + border/default · focus ring for all.
 */
const radioItem = cva(
  cn(
    "group/radio peer inline-flex shrink-0 items-center justify-center rounded-full border",
    "border-border-strong bg-bg-surface",
    colorTransition,
    focusRing,
    "hover-enabled:data-[state=unchecked]:not-data-invalid:border-fg-muted",
    "enabled:not-data-invalid:data-[state=checked]:border-primary-text",
    "data-invalid:border-danger",
    "disabled:cursor-not-allowed disabled:border-border-default disabled:bg-bg-subtle",
  ),
  {
    variants: {
      size: {
        sm: "size-radio-sm",
        md: "size-radio-md",
        lg: "size-radio-lg",
      },
    },
    defaultVariants: { size: "md" },
  },
);

const dot: Record<RadioGroupSize, string> = {
  sm: "size-radio-dot-sm",
  md: "size-radio-dot-md",
  lg: "size-radio-dot-lg",
};

/** Radix reserves `""` for "nothing checked", so an item can't use it. */
type NonEmpty<V extends string> = V extends "" ? never : unknown;

export type RadioGroupItemProps<V extends string = string> = Omit<
  React.ComponentPropsWithRef<typeof RadioGroupPrimitive.Item>,
  "value" | "children" | "aria-invalid" | "required"
> & {
  /** Never `""`. */
  value: V & NonEmpty<V>;
  /** Set `aria-invalid` once on the `RadioGroup`; items read it from context. */
  "aria-invalid"?: never;
};

/**
 * One round box: `<button role="radio">` with `aria-checked`. The checked dot is a plain shape (a `<span>` inside
 * Radix's indicator), not an icon. Size and the invalid state come from the `RadioGroup`.
 */
export function RadioGroupItem<V extends string>({ className, ...props }: RadioGroupItemProps<V>) {
  const ctx = React.useContext(RadioGroupContext);
  if (!ctx) throw new Error("<RadioGroupItem> must be used inside <RadioGroup>.");
  const { size, invalid } = ctx;
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      data-size={size}
      data-invalid={invalid ? "" : undefined}
      className={cn(radioItem({ size }), className)}
      {...props}
    >
      <RadioGroupPrimitive.Indicator data-slot="radio-group-indicator" className="flex items-center justify-center">
        <span
          aria-hidden="true"
          data-slot="radio-group-dot"
          className={cn(
            dot[size],
            "rounded-full border border-primary-text bg-primary",
            colorTransition,
            "group-hover-enabled/radio:bg-primary-hover",
            "group-disabled/radio:border-fg-disabled group-disabled/radio:bg-fg-disabled",
          )}
        />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  );
}
