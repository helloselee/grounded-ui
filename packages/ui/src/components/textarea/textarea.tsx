import { cva } from "class-variance-authority";
import * as React from "react";
import { cn } from "../../lib/cn.ts";
import { controlBox, controlElement } from "../../lib/styles.ts";

export type TextareaSize = "sm" | "md" | "lg";

/**
 * The box (border, padding, counter) is the field; the native textarea fills it.
 * Min-height comes from the component-size tokens: `--textarea-min-height-*` (64 / 80 / 96) without a counter and
 * `--textarea-min-height-counter-*` (74 / 82 / 98: two whole lines above the counter row) with one. `rows` replaces
 * the token. The `calc()` next to it is only a content floor, never a size source: whole `--textarea-lines` of text
 * plus the counter row, so text is never cut mid-line if a token, the font or `rows` asks for less.
 * The box (not the textarea) carries `resize: vertical`, so the grip sits in the field's bottom-right corner.
 */
const textareaBox = cva(
  cn(
    controlBox,
    "flex-col gap-4 py-(--textarea-py)",
    "min-h-[max(var(--textarea-min,0px),calc(var(--textarea-lines)*1lh+var(--textarea-counter,0px)+2*var(--textarea-py)+2*var(--border-width-1)))]",
  ),
  {
    variants: {
      size: {
        sm: "px-8 [--textarea-py:var(--space-6)] text-body-sm",
        md: "px-12 [--textarea-py:var(--space-8)] text-body-md",
        lg: "px-16 [--textarea-py:var(--space-12)] text-body-lg",
      },
      minHeight: {
        sm: "[--textarea-min:var(--textarea-min-height-sm)]",
        md: "[--textarea-min:var(--textarea-min-height-md)]",
        lg: "[--textarea-min:var(--textarea-min-height-lg)]",
        "counter-sm": "[--textarea-min:var(--textarea-min-height-counter-sm)]",
        "counter-md": "[--textarea-min:var(--textarea-min-height-counter-md)]",
        "counter-lg": "[--textarea-min:var(--textarea-min-height-counter-lg)]",
        none: "",
      },
      counter: {
        true: "[--textarea-counter:calc(var(--space-4)+var(--text-caption-md-line-height))]",
        false: "",
      },
      resizable: {
        true: "resize-y overflow-hidden",
        false: "",
      },
    },
  },
);

type TextareaState =
  | { disabled?: false; "aria-invalid"?: boolean | "true" | "false" }
  | { disabled: true; "aria-invalid"?: false | "false" };

/** Auto-grow and a user resize handle are mutually exclusive. */
type TextareaGrowth =
  | {
      /** Grow with the text (`true`), up to `maxRows` lines when given, then scroll. Default `false`. */
      autoGrow?: false;
      /** Show the vertical resize grip (Figma `showResizable`). Default `true`; not allowed with `autoGrow`. */
      resizable?: boolean;
    }
  | {
      /** Grow with the text (`true`), up to `maxRows` lines when given, then scroll. */
      autoGrow: true | { maxRows: number };
      /** No resize grip while the field auto-grows. */
      resizable?: false;
    };

export type TextareaProps = Omit<React.ComponentPropsWithRef<"textarea">, "disabled" | "aria-invalid" | "maxLength"> &
  TextareaState &
  TextareaGrowth & {
    /** Min-height 64 / 80 / 96 with body/sm · body/md · body/lg text. `rows` wins over the size's min-height. */
    size?: TextareaSize;
    /**
     * Shows a "count / max" counter. Soft limit by default: people can type or paste past it, and the product shows
     * a Field error. Set `hardLimit` to also apply the native maxlength (say so in the Field description).
     */
    maxLength?: number;
    /** Also set the native `maxlength`, so input stops at `maxLength`. Default `false` (soft limit). */
    hardLimit?: boolean;
    /** What the backend counts. Default: Unicode code points. */
    count?: (value: string) => number;
  };

const codePoints = (value: string) => [...value].length;
const NEAR_LIMIT = 20;

type Zone = "ok" | "near" | "over";
const zoneOf = (remaining: number): Zone => (remaining < 0 ? "over" : remaining <= NEAR_LIMIT ? "near" : "ok");

/**
 * Multi-line text input. Label, help and error come from Field. `className` styles
 * the visible box; `ref`, `id`, `style` and the remaining props go to the native `<textarea>`.
 */
export function Textarea({
  size = "md",
  rows,
  maxLength,
  hardLimit = false,
  autoGrow = false,
  resizable = true,
  count = codePoints,
  className,
  disabled,
  value,
  defaultValue,
  onChange,
  id,
  ref,
  style,
  ...props
}: TextareaProps) {
  const innerRef = React.useRef<HTMLTextAreaElement | null>(null);
  const autoId = React.useId();
  const counterId = `${id ?? autoId}-counter`;
  const [uncontrolled, setUncontrolled] = React.useState(() => String(defaultValue ?? ""));
  const text = value !== undefined ? String(value) : uncontrolled;
  const length = count(text);
  const invalid = props["aria-invalid"] === true || props["aria-invalid"] === "true";

  const maxRows = typeof autoGrow === "object" ? autoGrow.maxRows : undefined;
  const fit = React.useCallback(() => {
    const el = innerRef.current;
    if (!el || !autoGrow) return;
    el.style.height = "auto";
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 0;
    const max = maxRows && lineHeight ? lineHeight * maxRows : Number.POSITIVE_INFINITY;
    el.style.height = `${Math.min(el.scrollHeight, max)}px`;
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
  }, [autoGrow, maxRows]);
  React.useLayoutEffect(fit, [fit, text]);

  const remaining = maxLength === undefined ? Number.POSITIVE_INFINITY : maxLength - length;
  const zone = zoneOf(remaining);
  const [lastZone, setLastZone] = React.useState<Zone>(zone);
  const [announcement, setAnnouncement] = React.useState("");
  if (zone !== lastZone) {
    setLastZone(zone);
    if (zone === "near") setAnnouncement(`${remaining} characters left`);
    else if (zone === "over") setAnnouncement(`${-remaining} characters over the limit`);
    else setAnnouncement("");
  }

  const describedBy =
    [props["aria-describedby"], maxLength !== undefined ? counterId : undefined].filter(Boolean).join(" ") || undefined;

  return (
    <div
      data-slot="textarea"
      data-invalid={invalid ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      className={cn(
        textareaBox({
          size,
          minHeight: rows ? "none" : maxLength !== undefined ? `counter-${size}` : size,
          counter: maxLength !== undefined,
          resizable: resizable && !autoGrow,
        }),
        className,
      )}
      style={{ "--textarea-lines": rows ?? (maxLength !== undefined ? 2 : 1) } as React.CSSProperties}
    >
      <textarea
        {...props}
        ref={(node) => {
          innerRef.current = node;
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
        }}
        id={id}
        data-slot="control"
        rows={rows ?? 1}
        disabled={disabled}
        value={value}
        defaultValue={defaultValue}
        maxLength={hardLimit ? maxLength : undefined}
        aria-describedby={describedBy}
        style={style}
        onChange={(event) => {
          if (value === undefined) setUncontrolled(event.target.value);
          onChange?.(event);
        }}
        className={cn(controlElement, "block min-h-[calc(var(--textarea-lines)*1lh)] w-full flex-auto resize-none")}
      />
      {maxLength !== undefined ? (
        <div className="flex justify-end">
          <span
            id={counterId}
            className="text-caption-md tabular-nums text-fg-muted group-data-disabled/control:text-fg-disabled"
          >
            {length} / {maxLength}
          </span>
        </div>
      ) : null}
      {maxLength !== undefined ? (
        <span className="sr-only" aria-live="polite">
          {announcement}
        </span>
      ) : null}
    </div>
  );
}
