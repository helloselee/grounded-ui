import * as SelectPrimitive from "@radix-ui/react-select";
import { cva } from "class-variance-authority";
import { Check, ChevronDown } from "lucide-react";
import * as React from "react";
import { cn } from "../../lib/cn.ts";
import { controlBox, focusRing } from "../../lib/styles.ts";

export type SelectSize = "sm" | "md" | "lg";

type Invalid = boolean | "true" | "false";

/** What `Field` sets on its control, held by the root and applied to `SelectTrigger`. */
interface SelectContextValue {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: Invalid;
  disabled?: boolean;
  /** The trigger's size, so the items in the (portalled) list get the same height and text. */
  size: SelectSize;
  setSize: (size: SelectSize) => void;
}

const SelectContext = React.createContext<SelectContextValue | null>(null);

function useSelectContext(part: string) {
  const ctx = React.useContext(SelectContext);
  if (!ctx) throw new Error(`<${part}> must be used inside <Select>.`);
  return ctx;
}

/** A disabled Select can't be corrected, so it can't be flagged invalid (as Input). */
type SelectState =
  { disabled?: false; "aria-invalid"?: Invalid } | { disabled: true; "aria-invalid"?: false | "false" };

export type SelectProps = Omit<React.ComponentProps<typeof SelectPrimitive.Root>, "disabled"> &
  SelectState & {
    /** Forwarded to `SelectTrigger`, so Field's `<label for>` names the trigger. */
    id?: string;
    /** Forwarded to `SelectTrigger` (Field's help / error ids). */
    "aria-describedby"?: string;
  };

/**
 * Picks one value from a short, fixed list. Renders nothing itself: it holds the value and the open state. Accepts
 * `id`, `aria-describedby` and `aria-invalid` (set by Field) and passes them to `SelectTrigger`; a prop set directly
 * on the trigger wins.
 */
export function Select({
  id,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  disabled,
  ...props
}: SelectProps) {
  const [size, setSize] = React.useState<SelectSize>("md");
  const ctx = React.useMemo<SelectContextValue>(
    () => ({ id, "aria-describedby": describedBy, "aria-invalid": invalid, disabled, size, setSize }),
    [id, describedBy, invalid, disabled, size],
  );
  return (
    <SelectContext value={ctx}>
      <SelectPrimitive.Root disabled={disabled} {...props} />
    </SelectContext>
  );
}

const selectTrigger = cva(
  cn(
    controlBox,
    focusRing,
    "items-center justify-between text-start whitespace-nowrap",
    "data-placeholder:text-fg-muted data-disabled:data-placeholder:text-fg-disabled",
    // Open: border as hover; focus is inside the list, so no ring. Invalid keeps the danger border.
    "data-[state=open]:border-fg-muted data-invalid:data-[state=open]:border-danger",
  ),
  {
    variants: {
      size: {
        sm: "h-control-sm gap-6 px-8 text-body-sm",
        md: "h-control-md gap-8 px-12 text-body-md",
        lg: "h-control-lg gap-8 px-16 text-body-lg",
      },
    },
    defaultVariants: { size: "md" },
  },
);

export type SelectTriggerProps = Omit<
  React.ComponentPropsWithRef<typeof SelectPrimitive.Trigger>,
  "disabled" | "aria-invalid"
> & {
  /** Height 28 / 36 / 44 with body/sm · body/md · body/lg text, like Input. The list's items follow it. */
  size?: SelectSize;
  /** Danger border. Wins over the value Field passes through `Select`. Ignored while the Select is disabled. */
  "aria-invalid"?: Invalid;
};

/** The closed control: the value (or placeholder) and a fixed chevron. Disable it with `disabled` on `Select`. */
export function SelectTrigger({
  size = "md",
  className,
  children,
  id,
  "aria-describedby": describedBy,
  "aria-invalid": invalidProp,
  ...props
}: SelectTriggerProps) {
  const ctx = useSelectContext("SelectTrigger");
  const { setSize } = ctx;
  React.useLayoutEffect(() => setSize(size), [setSize, size]);
  const invalidValue = invalidProp ?? ctx["aria-invalid"];
  const invalid = !ctx.disabled && (invalidValue === true || invalidValue === "true");
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      data-invalid={invalid ? "" : undefined}
      id={id ?? ctx.id}
      aria-describedby={describedBy ?? ctx["aria-describedby"]}
      aria-invalid={invalid || undefined}
      className={cn(selectTrigger({ size }), className)}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDown
          aria-hidden="true"
          className="size-icon-16 shrink-0 text-fg-muted group-data-disabled/control:text-fg-disabled"
        />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

export type SelectValueProps = Omit<React.ComponentPropsWithRef<typeof SelectPrimitive.Value>, "style">;

/**
 * The chosen item's text, or `placeholder` (fg/muted) when there is no value. Truncates to one line with an ellipsis,
 * so the chevron never shrinks. Radix's Value drops `className` and `style`, so the truncation (and `className`) sit
 * on a wrapping span.
 */
export function SelectValue({ className, ...props }: SelectValueProps) {
  return (
    <span data-slot="select-value" className={cn("min-w-0 flex-1 truncate text-start", className)}>
      <SelectPrimitive.Value {...props} />
    </span>
  );
}

export type SelectContentProps = Omit<React.ComponentPropsWithRef<typeof SelectPrimitive.Content>, "position"> & {
  /** `"popper"` (decided): the list opens below the trigger and flips above only when there is no room. */
  position?: "popper" | "item-aligned";
};

/** `--space-4`, the gap between trigger and list (Radix needs a number). */
const SIDE_OFFSET = 4;
/** `--space-8`: a flipped, shifted or height-limited list keeps at least this far from the viewport edge (as Popover). */
const COLLISION_PADDING = 8;

/**
 * The list, in a portal. Surface bg, 1px border/default **and** `--shadow-md`, radius md, padding `--space-4`.
 * Min-width = the trigger width; max-height = the space available, longer lists scroll (with a visible scrollbar).
 * The list keeps `--space-8` from the viewport edge.
 */
export function SelectContent({
  className,
  children,
  position = "popper",
  side = "bottom",
  align = "start",
  sideOffset = SIDE_OFFSET,
  collisionPadding = COLLISION_PADDING,
  ...props
}: SelectContentProps) {
  const popper = position === "popper";
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        position={position}
        side={popper ? side : undefined}
        align={popper ? align : undefined}
        sideOffset={popper ? sideOffset : undefined}
        collisionPadding={popper ? collisionPadding : undefined}
        className={cn(
          "relative z-50 overflow-hidden rounded-md border border-border-default bg-bg-surface text-fg-default shadow-md",
          "animate-fade-in motion-reduce:animate-none",
          popper && "max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width)",
          className,
        )}
        {...props}
      >
        <SelectPrimitive.Viewport
          data-slot="select-viewport"
          // Radix hides the viewport's scrollbar; with no scroll buttons a long list needs one, so show it again.
          className="p-4 [scrollbar-width:thin]!"
        >
          {children}
        </SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

const selectItem = cva(
  cn(
    "relative flex w-full cursor-default select-none items-center gap-8 rounded-sm px-8 text-fg-default outline-none",
    // Highlighted (pointer or arrow keys): one neutral step darker than bg/subtle, no outline. Disabled is never highlighted.
    "data-highlighted:bg-bg-skeleton",
    "data-disabled:pointer-events-none data-disabled:text-fg-disabled",
  ),
  {
    variants: {
      size: {
        sm: "h-control-sm text-body-sm",
        md: "h-control-md text-body-md",
        lg: "h-control-lg text-body-lg",
      },
    },
    defaultVariants: { size: "md" },
  },
);

/** Radix reserves `""` to clear the value and show the placeholder, so an item can't use it. */
type NonEmpty<V extends string> = V extends "" ? never : unknown;

/** Typeahead needs text: plain-text children, or a `textValue` when the children are not a string. */
type SelectItemText = { children: string; textValue?: string } | { children: React.ReactNode; textValue: string };

export type SelectItemProps<V extends string = string> = Omit<
  React.ComponentPropsWithRef<typeof SelectPrimitive.Item>,
  "value" | "children" | "textValue"
> &
  SelectItemText & {
    /** Never `""`. */
    value: V & NonEmpty<V>;
  };

/**
 * One option. Height and text follow the trigger's size. The selected item shows a trailing 16px check; the check's
 * slot is always reserved, so every label truncates at the same point.
 */
export function SelectItem<V extends string>({ className, children, ...props }: SelectItemProps<V>) {
  const { size } = useSelectContext("SelectItem");
  return (
    <SelectPrimitive.Item data-slot="select-item" className={cn(selectItem({ size }), className)} {...props}>
      <span className="min-w-0 flex-1 truncate">
        <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      </span>
      <span className="flex size-icon-16 shrink-0 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <Check aria-hidden="true" className="size-icon-16" />
        </SelectPrimitive.ItemIndicator>
      </span>
    </SelectPrimitive.Item>
  );
}

export type SelectGroupProps = React.ComponentPropsWithRef<typeof SelectPrimitive.Group>;

/** Groups items under a `SelectLabel` heading (Radix `role="group"`). Separate groups with `SelectSeparator`. */
export function SelectGroup(props: SelectGroupProps) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />;
}

export type SelectLabelProps = React.ComponentPropsWithRef<typeof SelectPrimitive.Label>;

/** Group heading, not selectable: label/sm in fg/muted. */
export function SelectLabel({ className, ...props }: SelectLabelProps) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn("px-8 py-6 text-label-sm text-fg-muted", className)}
      {...props}
    />
  );
}

export type SelectSeparatorProps = React.ComponentPropsWithRef<typeof SelectPrimitive.Separator>;

/** 1px border/default line, margin-y `--space-4`. */
export function SelectSeparator({ className, ...props }: SelectSeparatorProps) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("-mx-4 my-4 h-px bg-border-default", className)}
      {...props}
    />
  );
}
