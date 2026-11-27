import { ChevronLeft, ChevronRight } from "lucide-react";
import * as React from "react";
import {
  type ChevronProps,
  type DayButtonProps,
  type Modifiers,
  DayPicker,
  type DayPickerProps,
  type PropsBase,
  type PropsRange,
  type PropsRangeRequired,
  type PropsSingle,
  type PropsSingleRequired,
} from "react-day-picker";
import { cn } from "../../lib/cn.ts";
import { colorTransition, focusRing } from "../../lib/styles.ts";
import { iconButtonVariants } from "../icon-button/icon-button.tsx";

export type CalendarSize = "sm" | "md" | "lg";

/** A range as react-day-picker holds it; `to` is unset while only the start is picked. */
export type { DateRange } from "react-day-picker";

/**
 * react-day-picker props the library leaves out: more months, dropdown captions,
 * week numbers, locales and every styling escape are out of v1, because the tokens are fixed. `showOutsideDays` is
 * always on and `animate` always off. Values are calendar dates at local midnight, so the time-zone and date-library
 * options are out too, and `weekStartsOn` is narrowed to Sunday or Monday.
 */
type OmittedProps =
  | "mode"
  | "required"
  | "numberOfMonths"
  | "pagedNavigation"
  | "reverseMonths"
  | "captionLayout"
  | "reverseYears"
  | "navLayout"
  | "showWeekNumber"
  | "showOutsideDays"
  | "animate"
  | "locale"
  | "numerals"
  | "dateLib"
  | "timeZone"
  | "noonSafe"
  | "ISOWeek"
  | "broadcastCalendar"
  | "firstWeekContainsDate"
  | "useAdditionalWeekYearTokens"
  | "useAdditionalDayOfYearTokens"
  | "weekStartsOn"
  | "classNames"
  | "modifiersClassNames"
  | "styles"
  | "modifiersStyles"
  | "components"
  | "formatters"
  | "labels";

type CalendarBaseProps = Omit<PropsBase, OmittedProps> & {
  /** Day 32 / 36 / 44 (`calendar-day-size/sm|md|lg`) with body/sm · body/md · body/lg numbers. */
  size?: CalendarSize;
  /** `0` = Sunday (en-US, default) or `1` = Monday. */
  weekStartsOn?: 0 | 1;
};

/** One date. `required` keeps the selected day when it is clicked again (the Date picker always sets it). */
type CalendarSingleProps =
  (Omit<PropsSingle, "mode"> & { mode?: "single" }) | (Omit<PropsSingleRequired, "mode"> & { mode?: "single" });

/** A range: the first click sets the start, the second the end. */
type CalendarRangeProps = PropsRange | PropsRangeRequired;

export type CalendarProps = CalendarBaseProps & (CalendarSingleProps | CalendarRangeProps);

/** Per size: the day square and its text, the month label and the nav IconButton size. */
const SIZE: Record<CalendarSize, { day: string; text: string; caption: string; nav: "sm" | "md" }> = {
  sm: { day: "size-calendar-day-sm", text: "text-body-sm", caption: "text-label-md", nav: "sm" },
  md: { day: "size-calendar-day-md", text: "text-body-md", caption: "text-label-lg", nav: "sm" },
  lg: { day: "size-calendar-day-lg", text: "text-body-lg", caption: "text-label-lg", nav: "md" },
};

/**
 * Today, per size: the dot's distance above the fill's bottom edge (2 / 3 / 3px) and the number's lift (4 / 3 / 3px), so
 * a "1" with the dot doesn't read like "!". Fixed values, not tokens. The day button reads
 * them from its Calendar's `data-size`, not from any ancestor's.
 */
const TODAY_DOT = "bottom-[3px] [[data-slot=calendar][data-size=sm]_&]:bottom-2";
const TODAY_NUMBER = "-translate-y-[3px] [[data-slot=calendar][data-size=sm]_&]:-translate-y-4";

const HEIGHT: Record<CalendarSize, string> = {
  sm: "h-calendar-day-sm",
  md: "h-calendar-day-md",
  lg: "h-calendar-day-lg",
};

const WIDTH: Record<CalendarSize, string> = {
  sm: "w-calendar-day-sm",
  md: "w-calendar-day-md",
  lg: "w-calendar-day-lg",
};

const FULL_DATE = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

/**
 * The day button's name: react-day-picker's label ("Today, …", "…, selected") with a cardinal day number, "Monday,
 * November 2, 2026" rather than its "November 2nd": the visible "2" must be a word of the name (WCAG 2.5.3).
 */
function labelDayButton(date: Date, modifiers: Modifiers): string {
  let label = FULL_DATE.format(date);
  if (modifiers.today) label = `Today, ${label}`;
  if (modifiers.selected) label = `${label}, selected`;
  return label;
}

/**
 * A month grid for one date or a range (react-day-picker). One month, English, Sunday first (`weekStartsOn={1}` for
 * Monday), outside days shown. No outer padding: the Date picker's Popover (or the page) frames it. react-day-picker
 * gives the grid roles, day labels and keyboard (arrows, PageUp/PageDown, Home/End, Enter/Space).
 */
export function Calendar({ size = "md", weekStartsOn = 0, className, mode = "single", ...props }: CalendarProps) {
  const s = SIZE[size];
  const nav = cn(
    iconButtonVariants({ variant: "ghost", size: s.nav }),
    // react-day-picker marks the button at startMonth / endMonth with aria-disabled (it stays in the DOM).
    "aria-disabled:cursor-not-allowed aria-disabled:text-fg-disabled",
  );
  return (
    <DayPicker
      data-slot="calendar"
      data-size={size}
      showOutsideDays
      weekStartsOn={weekStartsOn}
      className={cn("relative w-fit text-fg-default", s.text, className)}
      classNames={{
        months: "relative flex flex-col",
        month: "flex flex-col gap-12",
        // Prev / next sit over the caption row, one at each end. They come first in the DOM: Tab = prev, next, grid.
        nav: cn("absolute inset-x-0 top-0 z-10 flex items-center justify-between", HEIGHT[size]),
        button_previous: nav,
        button_next: nav,
        month_caption: cn("flex items-center justify-center text-fg-default", HEIGHT[size], s.caption),
        // No gaps between weeks.
        month_grid: "border-collapse",
        weekday: cn("p-0 pb-4 text-center text-caption-md text-fg-muted", WIDTH[size]),
        // The cell only sizes the day: the button fills it and draws every layer inside it.
        day: cn("relative p-0 text-center", s.day),
        hidden: "invisible",
      }}
      components={{ Chevron: CalendarChevron, DayButton: CalendarDayButton }}
      labels={{ labelDayButton }}
      // CalendarProps is DayPickerProps narrowed (the limits above); `mode` is defaulted to "single" here.
      {...({ mode, ...props } as DayPickerProps)}
    />
  );
}

/** Lucide chevron-left / chevron-right, 16px, fg/muted. They flip in RTL. */
function CalendarChevron({ orientation, className }: ChevronProps) {
  const Icon = orientation === "left" ? ChevronLeft : ChevronRight;
  return (
    <Icon
      aria-hidden="true"
      className={cn("size-icon-16 shrink-0 text-fg-muted rtl:rotate-180 in-aria-disabled:text-fg-disabled", className)}
    />
  );
}

/**
 * One day (shadcn's `CalendarDayButton`): focuses itself when react-day-picker moves focus to it, and exposes
 * `data-selected-single`, `data-range-start|middle|end`, `data-today` and `data-outside` for styling and tests.
 *
 * The button is the whole cell (the hit area) and paints no background of its own. Inside it, back to front: the range
 * band, the fill inset `--calendar-day-fill-inset` with today's dot on it, and the number. So nothing but the focus ring
 * draws outside the cell. The number's colour is the button's. Today's dot is primary-text next to a default number
 * (plain, hover, range middle), and otherwise follows the number (`bg-current`).
 *
 * Precedence: disabled wins over selected (a neutral fill, so it still reads as selected), a fill over outside, and
 * outside over today (today keeps only its weight and dot). Hover never shows on a filled, disabled or range-middle day.
 */
function CalendarDayButton({ day, modifiers, className, children, ...props }: DayButtonProps) {
  const ref = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);
  const rangeStart = !!modifiers.range_start;
  const rangeEnd = !!modifiers.range_end;
  const rangeMiddle = !!modifiers.range_middle;
  const disabled = !!modifiers.disabled;
  const single = !!modifiers.selected && !rangeStart && !rangeEnd && !rangeMiddle;
  const filled = single || rangeStart || rangeEnd;
  // A one-day range has both ends and looks like selected: no band.
  const band = rangeMiddle || rangeStart !== rangeEnd;
  const defaultNumber = !disabled && !filled && !modifiers.outside;
  return (
    <button
      ref={ref}
      data-slot="calendar-day"
      data-day={day.isoDate}
      data-selected-single={single || undefined}
      data-range-start={rangeStart || undefined}
      data-range-middle={rangeMiddle || undefined}
      data-range-end={rangeEnd || undefined}
      data-today={modifiers.today || undefined}
      data-outside={modifiers.outside || undefined}
      aria-current={modifiers.today ? "date" : undefined}
      className={cn(
        "group/day relative flex size-full items-center justify-center rounded-md tabular-nums",
        colorTransition,
        focusRing,
        // Focused: the ring is drawn above the neighbouring days.
        "focus-visible:z-10",
        disabled
          ? "cursor-not-allowed text-fg-disabled"
          : filled
            ? "text-bg-surface"
            : modifiers.outside
              ? "text-fg-muted"
              : "text-fg-default",
        modifiers.today && "font-semibold",
        className,
      )}
      {...props}
    >
      {band && (
        <span
          aria-hidden="true"
          data-slot="calendar-day-band"
          className={cn(
            "absolute inset-y-calendar-day-fill bg-primary-subtle",
            // From the cell centre to the inner edge on an end; rounded where the row starts or stops. The `>` chain means
            // this day's own cell: the Calendar itself may sit inside a table.
            rangeStart ? "inset-s-1/2" : "inset-s-0 [td:first-child>button>&]:rounded-s-md",
            rangeEnd ? "inset-e-1/2" : "inset-e-0 [td:last-child>button>&]:rounded-e-md",
          )}
        />
      )}
      <span
        aria-hidden="true"
        data-slot="calendar-day-fill"
        className={cn(
          "absolute inset-calendar-day-fill rounded-md",
          colorTransition,
          filled
            ? disabled
              ? "bg-bg-skeleton"
              : "bg-primary-text"
            : !disabled && !rangeMiddle && "group-hover/day:bg-bg-skeleton",
        )}
      >
        {modifiers.today && (
          <span
            data-slot="calendar-today-dot"
            className={cn(
              "absolute inset-x-0 mx-auto size-calendar-today-dot rounded-full",
              defaultNumber ? "bg-primary-text" : "bg-current",
              TODAY_DOT,
            )}
          />
        )}
      </span>
      <span className={cn("relative", modifiers.today && TODAY_NUMBER)}>{children}</span>
    </button>
  );
}
