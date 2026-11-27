import { cva } from "class-variance-authority";
import { Calendar as CalendarIcon } from "lucide-react";
import * as React from "react";
import type { DateRange, Matcher } from "react-day-picker";
import { cn } from "../../lib/cn.ts";
import { controlBox, focusRing } from "../../lib/styles.ts";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover.tsx";
import { Calendar } from "./calendar.tsx";
import { formatDate, formatDateRange, isSameDay, isSameRange, toDateValue, toRangeValue } from "./date-format.ts";

export type DatePickerSize = "sm" | "md" | "lg";

/** A committed range: both ends are set (`from` = `to` for a one-day range). */
export interface DatePickerRange {
  from: Date;
  to: Date;
}

type Invalid = boolean | "true" | "false";

/** A disabled Date picker can't be corrected, so it can't be flagged invalid (as Select). */
type DatePickerState =
  { disabled?: false; "aria-invalid"?: Invalid } | { disabled: true; "aria-invalid"?: false | "false" };

type DatePickerSingle = {
  mode?: "single";
  /** The chosen date (local midnight), or `undefined` for the placeholder. */
  value?: Date | undefined;
  defaultValue?: Date | undefined;
  /** Fires when a different day is picked. Picking the selected day again keeps it and doesn't fire. */
  onValueChange?: (value: Date) => void;
};

type DatePickerRangeMode = {
  mode: "range";
  /** The chosen range. A range without `to` shows the placeholder. */
  value?: DateRange | undefined;
  defaultValue?: DateRange | undefined;
  /** Fires on commit only: the second pick after opening, when the range differs from the current one. */
  onValueChange?: (value: DatePickerRange) => void;
};

interface DatePickerBaseProps {
  /** Trigger height 28 / 36 / 44 (as Select); the panel's Calendar uses the same size. */
  size?: DatePickerSize;
  /** Shown while there is no value. Default "Pick a date" / "Pick a date range". */
  placeholder?: string;
  /** Days that can't be picked: react-day-picker matchers (dates, ranges, `{ before }`, `{ after }`, `{ dayOfWeek }`). */
  disabledDates?: Matcher | Matcher[];
  /** The first month the Calendar can show (the previous-month button is disabled there). */
  startMonth?: Date;
  /** The last month the Calendar can show. */
  endMonth?: Date;
  /** `0` = Sunday (default, en-US) or `1` = Monday. */
  weekStartsOn?: 0 | 1;
  /** Form field name: a hidden input with `YYYY-MM-DD`, or `YYYY-MM-DD/YYYY-MM-DD` for a range (local dates). */
  name?: string;
  /** Fires when the panel opens or closes, e.g. to validate on close without a value. */
  onOpenChange?: (open: boolean) => void;
  /** Set by Field: `<label for>` names the trigger. */
  id?: string;
  /** Set by Field: help / error ids, on the trigger. */
  "aria-describedby"?: string;
  /** Names the trigger when there is no Field label. */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** Set by Field (`aria-required` on the trigger; Field shows the `*`). */
  required?: boolean;
  /** Classes for the trigger (e.g. its width; it is `w-full` by default). */
  className?: string;
  /** The trigger button (e.g. to focus it). */
  ref?: React.Ref<HTMLButtonElement>;
  /** On the trigger. Runs before ArrowDown / ArrowUp open the panel; it only sees keys while the panel is closed. */
  onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement>;
}

export type DatePickerProps = DatePickerBaseProps & DatePickerState & (DatePickerSingle | DatePickerRangeMode);

const trigger = cva(
  cn(
    controlBox,
    focusRing,
    "items-center justify-between text-start whitespace-nowrap",
    "data-placeholder:text-fg-muted data-disabled:data-placeholder:text-fg-disabled",
    // Open: border as hover; focus is in the grid, so no ring. Invalid keeps the danger border.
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

/** The committed value as a complete range, or `undefined`. */
function completeRange(value: DateRange | undefined): DatePickerRange | undefined {
  return value?.from && value.to ? { from: value.from, to: value.to } : undefined;
}

/** Controlled when `value` is passed (even `undefined`), otherwise holds its own value. */
function useValue<T>(controlled: boolean, value: T | undefined, defaultValue: T | undefined) {
  const [own, setOwn] = React.useState(defaultValue);
  return [controlled ? value : own, setOwn] as const;
}

/**
 * A form control for one date or a range: a Select-styled `role="combobox"` button that shows the date and opens a
 * Popover with a Calendar. Takes Field's `id`, `aria-describedby`, `aria-invalid`,
 * `required` and `disabled` on its trigger. Single mode closes on the pick; range mode commits and closes on the
 * second pick after opening, and closing earlier reverts. Opening focuses the selected date, else today.
 */
export function DatePicker(props: DatePickerProps) {
  const {
    size = "md",
    placeholder,
    disabledDates,
    startMonth,
    endMonth,
    weekStartsOn = 0,
    name,
    onOpenChange,
    id,
    "aria-describedby": describedBy,
    "aria-label": ariaLabel,
    "aria-labelledby": labelledBy,
    "aria-invalid": invalidProp,
    required,
    disabled = false,
    className,
    ref,
    onKeyDown,
  } = props;
  const range = props.mode === "range";
  const controlled = "value" in props;
  const [single, setSingle] = useValue<Date>(
    controlled && !range,
    range ? undefined : props.value,
    range ? undefined : props.defaultValue,
  );
  const [rangeValue, setRange] = useValue<DateRange>(
    controlled && range,
    range ? props.value : undefined,
    range ? props.defaultValue : undefined,
  );
  const committedRange = completeRange(rangeValue);

  const [open, setOpen] = React.useState(false);
  // Radix sets these on the trigger too; set here so the combobox's required ARIA is visible in the markup and types.
  const contentId = `date-picker${React.useId().replaceAll(":", "")}-content`;
  // Range mode: the selection while the panel is open. It starts as the committed range (shown, and focused), and
  // `resetOnSelect` makes the first pick start a new range.
  const [draft, setDraft] = React.useState<DateRange | undefined>(undefined);

  const changeOpen = (next: boolean) => {
    setOpen(next);
    setDraft(next ? committedRange : undefined);
    onOpenChange?.(next);
  };

  const pickSingle = (date: Date) => {
    if (range) return;
    if (!single || !isSameDay(single, date)) {
      setSingle(date);
      props.onValueChange?.(date);
    }
    changeOpen(false);
  };

  const pickRange = (next: DateRange) => {
    if (!range) return;
    const done = completeRange(next);
    if (!done) {
      setDraft(next);
      return;
    }
    if (!committedRange || !isSameRange(committedRange, done)) {
      setRange(done);
      props.onValueChange?.(done);
    }
    changeOpen(false);
  };

  const invalid = !disabled && (invalidProp === true || invalidProp === "true");
  const text = range ? committedRange && formatDateRange(committedRange) : single && formatDate(single);
  const formValue = range ? committedRange && toRangeValue(committedRange) : single && toDateValue(single);
  const shownMonth = range ? committedRange?.from : single;

  const contentRef = React.useRef<HTMLDivElement>(null);
  // Tab past the last stop (or Shift+Tab before the first) closes the panel and returns focus to the trigger, so focus
  // doesn't fall to the end of the page, where the portalled panel sits.
  const onContentKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab" || !contentRef.current) return;
    const stops = [...contentRef.current.querySelectorAll<HTMLElement>("button:not([disabled])")].filter(
      (el) => el.tabIndex >= 0,
    );
    const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
    if (document.activeElement === edge) {
      event.preventDefault();
      changeOpen(false);
    }
  };

  const calendarProps = {
    size,
    autoFocus: true,
    disabled: disabledDates,
    startMonth,
    endMonth,
    weekStartsOn,
    defaultMonth: shownMonth,
  };

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger asChild>
        <button
          ref={ref}
          type="button"
          role="combobox"
          data-slot="date-picker-trigger"
          data-size={size}
          data-placeholder={text ? undefined : ""}
          data-invalid={invalid ? "" : undefined}
          data-disabled={disabled ? "" : undefined}
          id={id}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          aria-required={required || undefined}
          aria-expanded={open}
          aria-controls={open ? contentId : undefined}
          disabled={disabled}
          className={cn(trigger({ size }), className)}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.defaultPrevented) return;
            // ArrowDown and ArrowUp open, as on Select (Enter and Space click the button).
            if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !open) {
              event.preventDefault();
              changeOpen(true);
            }
          }}
        >
          <span data-slot="date-picker-value" className="min-w-0 flex-1 truncate text-start">
            {text ?? placeholder ?? (range ? "Pick a date range" : "Pick a date")}
          </span>
          <CalendarIcon
            aria-hidden="true"
            className="size-icon-16 shrink-0 text-fg-muted group-data-disabled/control:text-fg-disabled"
          />
        </button>
      </PopoverTrigger>
      {name ? <input type="hidden" name={name} value={formValue ?? ""} disabled={disabled} /> : null}
      <PopoverContent
        ref={contentRef}
        id={contentId}
        width="auto"
        align="start"
        aria-label={range ? "Choose dates" : "Choose date"}
        // Radix would focus the previous-month button; the Calendar focuses the selected day, else today.
        onOpenAutoFocus={(event) => event.preventDefault()}
        onKeyDown={onContentKeyDown}
      >
        {range ? (
          <Calendar {...calendarProps} mode="range" required resetOnSelect selected={draft} onSelect={pickRange} />
        ) : (
          <Calendar {...calendarProps} mode="single" required selected={single} onSelect={pickSingle} />
        )}
      </PopoverContent>
    </Popover>
  );
}
