import * as LabelPrimitive from "@radix-ui/react-label";
import * as React from "react";
import { cn } from "../../lib/cn.ts";
import { useDeprecatedProp } from "../../lib/deprecated-prop.ts";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { Input } from "../input/input.tsx";
import { RadioGroupItem, useRadioGroupSize } from "../radio-group/radio-group.tsx";
import { Select } from "../select/select.tsx";
import { Switch } from "../switch/switch.tsx";
import { Textarea } from "../textarea/textarea.tsx";
import { FieldSetContext, type FieldSetContextValue, type FieldSetPart, useFieldSet } from "./field-set-context.ts";

export type FieldOrientation = "vertical" | "horizontal";
type ControlSize = "sm" | "md" | "lg";

/** Mark whichever is rarer in the form; never both on one field. */
type FieldMark = { required?: boolean; optional?: false } | { required?: false; optional: true };
/** A disabled field can't be corrected, so it can't show an error. */
type FieldState =
  | {
      errorMessage?: string;
      /** @deprecated Use `errorMessage`. Ignored when `errorMessage` is set. Removed in the next major release. */
      error?: string;
      disabled?: false;
    }
  | { errorMessage?: undefined; error?: undefined; disabled: true };

/** What Field sets on its control. Select passes these on to its SelectTrigger, DatePicker puts them on its trigger. */
interface ControlProps {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  required?: boolean;
  disabled?: boolean;
  size?: ControlSize;
}

interface LabelledFieldBase {
  /** Visible label text. Every control needs a real `<label for>`. */
  label: string;
  /** Help text: below the control (vertical) or under the label (horizontal). Hidden while an error shows. */
  description?: string;
  /** @deprecated Use `description`. Ignored when `description` is set. Removed in the next major release. */
  help?: string;
  className?: string;
}

/** Label above, then the control, then description or error message. Controls: `Input`, `Textarea`, `Select`, `DatePicker`. */
type VerticalFieldProps = FieldMark &
  FieldState &
  LabelledFieldBase & {
    orientation?: "vertical";
    /**
     * Slot at the right end of the label row (label text left, slot pushed to the field's right edge) for a status
     * marker, usually a Badge ("Suggested", "Edited", "Beta"). Rendered outside `<label>`, so its text is not part of
     * the control's accessible name. Give a meaningful Badge an `id` and add it to the control's `aria-describedby`.
     */
    labelAccessory?: React.ReactNode;
    /**
     * Optional second item in the right-end slot, after `labelAccessory`: at most one small field-level action, usually an
     * IconButton `ghost / sm` (Regenerate, Copy) with a specific `aria-label` ("Regenerate company").
     */
    labelAccessoryAction?: React.ReactNode;
    /**
     * Exactly one control: `<Input>`, `<Textarea>`, `<Select>` (which forwards the wiring to its trigger) or
     * `<DatePicker>` (which puts it on its trigger button).
     */
    children: React.ReactElement<ControlProps>;
  };

/**
 * Control left, label right, description and error message under the label, indented to the label start. Controls:
 * `Checkbox`, `RadioGroupItem` (no `errorMessage` / `required`: they belong to the group) and `Switch` (no `required`; `errorMessage` only
 * shows a failed save and sets no `aria-invalid`).
 */
type HorizontalFieldProps = FieldMark &
  FieldState &
  LabelledFieldBase & {
    orientation: "horizontal";
    labelAccessory?: never;
    labelAccessoryAction?: never;
    /** Exactly one control: `<Checkbox>`, `<RadioGroupItem>` or `<Switch>`. */
    children: React.ReactElement<ControlProps>;
  };

/**
 * shadcn composition: no `label` prop; `FieldContent`, `FieldLabel`, `FieldDescription` and one control, laid out in
 * children order (the settings row: `FieldContent` first, `Switch` last). Set `htmlFor`, `id` and
 * `aria-describedby` yourself. `disabled` mutes the parts and is passed to the control.
 */
type ComposedFieldProps = {
  orientation?: FieldOrientation;
  label?: undefined;
  description?: never;
  errorMessage?: never;
  help?: never;
  error?: never;
  required?: never;
  optional?: never;
  labelAccessory?: never;
  labelAccessoryAction?: never;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
};

export type FieldProps = VerticalFieldProps | HorizontalFieldProps | ComposedFieldProps;

interface FieldContextValue {
  orientation: FieldOrientation;
  size: ControlSize;
  disabled: boolean;
}

const FieldContext = React.createContext<FieldContextValue | null>(null);

const TEXT_CONTROLS: unknown[] = [Input, Textarea, Select, DatePicker];
const CHOICE_CONTROLS: unknown[] = [Checkbox, RadioGroupItem, Switch];
/** Gap control → label, and the label text, per control size (horizontal). */
const ROW_GAP: Record<ControlSize, string> = { sm: "gap-6", md: "gap-8", lg: "gap-8" };
const BODY_TEXT: Record<ControlSize, string> = { sm: "text-body-sm", md: "text-body-md", lg: "text-body-lg" };

const controlName = (type: unknown) =>
  typeof type === "function" ? (type as { name?: string }).name || "component" : String(type);

function checkControl(orientation: FieldOrientation, type: unknown) {
  if (orientation === "horizontal" && TEXT_CONTROLS.includes(type))
    throw new Error(
      `<Field orientation="horizontal"> takes Checkbox, RadioGroupItem or Switch, not ${controlName(type)}.`,
    );
  if (orientation === "vertical" && CHOICE_CONTROLS.includes(type))
    throw new Error(`<Field> with a ${controlName(type)} needs orientation="horizontal".`);
}

/** The control's size: its own `size` prop, or the enclosing RadioGroup's size for a RadioGroupItem. */
function useControlSize(control: React.ReactElement<ControlProps> | undefined): ControlSize {
  const radioSize = useRadioGroupSize();
  if (!control) return "md";
  if (control.type === RadioGroupItem) return radioSize ?? "md";
  return control.props.size ?? "md";
}

const isFieldPart = (type: unknown) => type === FieldContent || type === FieldLabel || type === FieldDescription;

function labelMarks(required: boolean, optional: boolean) {
  return (
    <>
      {required ? (
        <span aria-hidden="true" className="ms-4 text-danger-text">
          *
        </span>
      ) : null}
      {optional ? (
        <>
          {" "}
          <span className="text-caption-md text-fg-muted">Optional</span>
        </>
      ) : null}
    </>
  );
}

/**
 * Label + one control + description or error message. Wires `id`/`for`, `aria-describedby` (the control's own ids,
 * then description or error message), `aria-invalid`, `required` and `disabled` onto the control, per control. Inside a
 * `FieldSet`, a disabled set disables the Field, and a set error flags a Checkbox invalid.
 */
export function Field(props: FieldProps) {
  return props.label === undefined ? <ComposedField {...props} /> : <LabelledField {...props} />;
}

function ComposedField({ orientation = "vertical", disabled: disabledProp, children, className }: ComposedFieldProps) {
  const set = useFieldSet();
  const disabled = !!disabledProp || !!set?.disabled;
  const items = React.Children.toArray(children);
  const control = items.find(
    (c): c is React.ReactElement<ControlProps> => React.isValidElement(c) && !isFieldPart(c.type),
  );
  if (control) checkControl(orientation, control.type);
  const size = useControlSize(control);
  const ctx = React.useMemo(() => ({ orientation, size, disabled }), [orientation, size, disabled]);
  const horizontal = orientation === "horizontal";
  return (
    <FieldContext value={ctx}>
      <div
        data-slot="field"
        data-orientation={orientation}
        data-disabled={disabled ? "" : undefined}
        className={cn(
          horizontal ? cn("flex items-start", ROW_GAP[size], BODY_TEXT[size]) : "flex flex-col gap-6",
          className,
        )}
      >
        {items.map((child) => {
          if (child !== control) return child;
          const el = disabled ? React.cloneElement(control, { disabled: true }) : control;
          // The control sits on the centre of the first line of the row's text (3px from the top at every size).
          return horizontal ? (
            <span key={control.key ?? "control"} data-slot="field-control" className="flex h-lh shrink-0 items-center">
              {el}
            </span>
          ) : (
            el
          );
        })}
      </div>
    </FieldContext>
  );
}

function LabelledField(props: VerticalFieldProps | HorizontalFieldProps) {
  const {
    label,
    required = false,
    optional = false,
    orientation = "vertical",
    labelAccessory,
    labelAccessoryAction,
    children,
    className,
  } = props;
  useDeprecatedProp(props.help !== undefined, "Field", "help", "description");
  useDeprecatedProp(props.error !== undefined, "Field", "error", "errorMessage");
  const description = props.description ?? props.help;
  const errorMessage = props.errorMessage ?? props.error;
  const set = useFieldSet();
  const disabled = !!props.disabled || !!set?.disabled;
  const child = React.Children.only(children);
  checkControl(orientation, child.type);
  const isRadio = child.type === RadioGroupItem;
  const isSwitch = child.type === Switch;
  if (isRadio && (errorMessage || required))
    throw new Error(
      "A RadioGroupItem's Field takes no errorMessage or required: set them on the RadioGroup / FieldSet.",
    );
  if (isSwitch && required) throw new Error("A Switch can't be required: a required choice is a Checkbox.");
  const size = useControlSize(child);
  const ctx = React.useMemo(() => ({ orientation, size, disabled }), [orientation, size, disabled]);

  const autoId = React.useId();
  const id = child.props.id ?? `field${autoId.replaceAll(":", "")}`;
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const showError = !disabled && errorMessage;

  const own = (child.props["aria-describedby"] ?? "").split(/\s+/).filter(Boolean);
  const describedBy = [
    ...new Set([
      ...own.filter((x) => !(showError && x === helpId)),
      ...(showError ? [errorId] : description ? [helpId] : []),
    ]),
  ].join(" ");

  // Per control: a RadioGroupItem takes only id, describedby and disabled; a Switch never gets
  // aria-invalid (it has no error state) or required. A Checkbox is also flagged by a FieldSet error.
  const invalid = showError || (child.type === Checkbox && set?.invalid) ? true : undefined;
  const control = React.cloneElement(child, {
    id,
    "aria-describedby": describedBy || undefined,
    ...(isRadio || isSwitch
      ? {}
      : {
          "aria-invalid": disabled ? undefined : (invalid ?? child.props["aria-invalid"]),
          required: required || child.props.required || undefined,
        }),
    disabled: disabled || child.props.disabled || undefined,
  });

  const message = showError ? (
    <FieldError id={errorId}>{errorMessage}</FieldError>
  ) : description ? (
    <FieldDescription id={helpId} data-slot="field-help">
      {description}
    </FieldDescription>
  ) : null;

  if (orientation === "horizontal") {
    return (
      <FieldContext value={ctx}>
        <div
          data-slot="field"
          data-orientation="horizontal"
          data-disabled={disabled ? "" : undefined}
          className={cn("flex items-start", ROW_GAP[size], BODY_TEXT[size], className)}
        >
          {/* Centred on the label's first line (3px from the top at every size), so long labels wrap under the text. */}
          <span data-slot="field-control" className="flex h-lh shrink-0 items-center">
            {control}
          </span>
          <FieldContent>
            <FieldLabel htmlFor={id}>
              {label}
              {labelMarks(required, optional)}
            </FieldLabel>
            {message}
          </FieldContent>
        </div>
      </FieldContext>
    );
  }

  return (
    <FieldContext value={ctx}>
      <div
        data-slot="field"
        data-orientation="vertical"
        data-disabled={disabled ? "" : undefined}
        className={cn("flex flex-col gap-6", className)}
      >
        <div data-slot="field-header" className="flex flex-wrap items-center justify-between gap-4">
          <FieldLabel htmlFor={id}>
            {label}
            {labelMarks(required, optional)}
          </FieldLabel>
          {labelAccessory || labelAccessoryAction ? (
            <div data-slot="field-label-accessory" className="ms-auto inline-flex shrink-0 items-center gap-4">
              {labelAccessory}
              {labelAccessoryAction}
            </div>
          ) : null}
        </div>
        {control}
        {message}
      </div>
    </FieldContext>
  );
}

export type FieldContentProps = React.ComponentProps<"div">;

/** Label + description (+ error) beside a control. Takes the free width, so a control after it sits at the row end. */
export function FieldContent({ className, ...props }: FieldContentProps) {
  return <div data-slot="field-content" className={cn("flex min-w-0 flex-1 flex-col gap-6", className)} {...props} />;
}

export type FieldLabelProps = React.ComponentPropsWithRef<typeof LabelPrimitive.Root>;

/**
 * A `<label>`. In a vertical Field it is `label/md`; beside a choice control (horizontal) it is body text in the
 * control's size (`body/sm|md|lg`), like shadcn's `font-normal` option label. Muted while the Field is disabled.
 */
export function FieldLabel({ className, ...props }: FieldLabelProps) {
  const field = React.useContext(FieldContext);
  const set = useFieldSet();
  const disabled = field?.disabled ?? set?.disabled ?? false;
  return (
    <LabelPrimitive.Root
      data-slot="field-label"
      className={cn(
        field?.orientation === "horizontal" ? BODY_TEXT[field.size] : "text-label-md",
        disabled ? "text-fg-muted" : "text-fg-default",
        className,
      )}
      {...props}
    />
  );
}

/** Register a FieldSet part's id while it renders. */
function useRegister(set: FieldSetContextValue | null, part: FieldSetPart, id: string, active: boolean) {
  const register = set?.register;
  React.useLayoutEffect(() => (register && active ? register(part, id) : undefined), [register, part, id, active]);
}

export type FieldDescriptionProps = React.ComponentProps<"p">;

/**
 * Help text: `caption/md`, `fg/muted` (`fg/disabled` while disabled). Directly in a `FieldSet` (not inside a Field)
 * it is the group help: its id goes into the `aria-describedby` of the set's RadioGroup, or of the `<fieldset>` when
 * the set has no RadioGroup.
 */
export function FieldDescription({ id: idProp, className, ...props }: FieldDescriptionProps) {
  const field = React.useContext(FieldContext);
  const set = useFieldSet();
  const autoId = React.useId();
  const id = idProp ?? `field-description${autoId.replaceAll(":", "")}`;
  useRegister(set, "description", id, !field);
  const disabled = field?.disabled ?? set?.disabled ?? false;
  return (
    <p
      id={id}
      data-slot="field-description"
      className={cn("text-caption-md", disabled ? "text-fg-disabled" : "text-fg-muted", className)}
      {...props}
    />
  );
}

export type FieldErrorProps = Omit<React.ComponentProps<"div">, "role"> & {
  /** Messages, e.g. from a form library. Duplicates are dropped; two or more render as a list. */
  errors?: ({ message?: string } | undefined)[];
};

/**
 * Error text: `caption/md`, `danger-text`. Renders nothing without content. **No `role="alert"`** (unlike shadcn):
 * it is linked with `aria-describedby` and shown on submit, when focus moves to the first invalid control, so an
 * alert would announce it twice. Directly in a `FieldSet` it is the group error: its id goes into the
 * `aria-describedby` of the set's RadioGroup (or of the `<fieldset>` when there is none), and the set's Checkboxes /
 * RadioGroup are flagged invalid.
 */
export function FieldError({ id: idProp, errors, children, className, ...props }: FieldErrorProps) {
  const field = React.useContext(FieldContext);
  const set = useFieldSet();
  const autoId = React.useId();
  const id = idProp ?? `field-error${autoId.replaceAll(":", "")}`;
  const messages = [...new Set((errors ?? []).map((e) => e?.message).filter((m): m is string => !!m))];
  const content =
    children ??
    (messages.length > 1 ? (
      <ul className="ms-16 flex list-disc flex-col gap-4">
        {messages.map((m) => (
          <li key={m}>{m}</li>
        ))}
      </ul>
    ) : (
      messages[0]
    ));
  const hasContent = content !== undefined && content !== null && content !== false && content !== "";
  useRegister(set, "error", id, !field && hasContent);
  if (!hasContent) return null;
  return (
    <div id={id} data-slot="field-error" className={cn("text-caption-md text-danger-text", className)} {...props}>
      {content}
    </div>
  );
}

export type FieldGroupProps = React.ComponentProps<"div">;

/** Stacks Fields: gap `--space-8`, or `--space-12` when the controls are `lg`. */
export function FieldGroup({ className, ...props }: FieldGroupProps) {
  return (
    <div
      data-slot="field-group"
      className={cn("flex flex-col gap-8 has-[[data-size=lg]]:gap-12", className)}
      {...props}
    />
  );
}

export type FieldSetProps = React.ComponentProps<"fieldset">;

/**
 * A native `<fieldset>` that groups related Fields: `FieldLegend`, `FieldDescription`, the stack (`FieldGroup` or
 * `RadioGroup`), then `FieldError`. Gives its contents the legend id, its description and error ids, `disabled` and
 * the invalid state through context. The description and error ids are wired once, on the element with the group
 * role: a `RadioGroup` inside takes them (and `aria-invalid`), so the `<fieldset>` doesn't; with no RadioGroup (e.g.
 * a group of Checkboxes) they go in the `<fieldset>`'s own `aria-describedby`.
 */
export function FieldSet({
  disabled = false,
  className,
  "aria-describedby": describedByProp,
  ...props
}: FieldSetProps) {
  const [parts, setParts] = React.useState<{ part: FieldSetPart; id: string }[]>([]);
  const register = React.useCallback((part: FieldSetPart, id: string) => {
    setParts((p) => [...p, { part, id }]);
    return () => setParts((p) => p.filter((x) => !(x.part === part && x.id === id)));
  }, []);
  const ids = (part: FieldSetPart) => parts.filter((p) => p.part === part).map((p) => p.id);
  const legendId = ids("legend")[0];
  const described = [...ids("description"), ...ids("error")].join(" ") || undefined;
  // Described once: by the radiogroup when one takes the ids, else by the fieldset (e.g. a group of Checkboxes).
  const describesItself = ids("radiogroup").length === 0;
  const invalid = !disabled && ids("error").length > 0;
  const ctx = React.useMemo<FieldSetContextValue>(
    () => ({ disabled, invalid, legendId, describedBy: described, register }),
    [disabled, invalid, legendId, described, register],
  );
  const describedBy = [describedByProp, describesItself ? described : undefined].filter(Boolean).join(" ") || undefined;
  return (
    <FieldSetContext value={ctx}>
      <fieldset
        data-slot="field-set"
        data-disabled={disabled ? "" : undefined}
        data-invalid={invalid ? "" : undefined}
        disabled={disabled}
        aria-describedby={describedBy}
        className={cn(
          // Reset, then legend → description 4, description (or legend) → stack 12, stack → error 8.
          "m-0 flex min-w-0 flex-col border-0 p-0",
          "[&>legend]:mb-12 [&>legend:has(+[data-slot=field-description])]:mb-4",
          "[&>[data-slot=field-description]]:mb-12 [&>[data-slot=field-error]]:mt-8",
          className,
        )}
        {...props}
      />
    </FieldSetContext>
  );
}

export type FieldLegendProps = React.ComponentProps<"legend"> & {
  /** `legend` = `label/lg` (default); `label` = `label/md`, for a set nested in another set. */
  variant?: "legend" | "label";
};

/** The set's visible name (native `<legend>`). Its id also names a RadioGroup in the set (`aria-labelledby`). */
export function FieldLegend({ id: idProp, variant = "legend", className, ...props }: FieldLegendProps) {
  const set = useFieldSet();
  const autoId = React.useId();
  const id = idProp ?? `field-legend${autoId.replaceAll(":", "")}`;
  useRegister(set, "legend", id, true);
  return (
    <legend
      id={id}
      data-slot="field-legend"
      data-variant={variant}
      className={cn(
        "p-0",
        variant === "label" ? "text-label-md" : "text-label-lg",
        set?.disabled ? "text-fg-muted" : "text-fg-default",
        className,
      )}
      {...props}
    />
  );
}
