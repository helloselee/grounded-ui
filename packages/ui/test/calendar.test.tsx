import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Calendar, type CalendarSize } from "../src";

afterEach(cleanup);

// November 2026 starts on a Sunday (the Figma example month). Today = the 1st.
const NOV = new Date(2026, 10, 1);
const day = (d: number, month = 10) => new Date(2026, month, d);
const grid = () => screen.getByRole("grid");
/** The day button for a date in November (outside days of other months have other `data-day` values). */
const btn = (d: number) =>
  document.querySelector<HTMLButtonElement>(`button[data-day="2026-11-${String(d).padStart(2, "0")}"]`)!;
const fill = (d: number) => btn(d).querySelector("[data-slot=calendar-day-fill]")!;
const band = (d: number) => btn(d).querySelector("[data-slot=calendar-day-band]");
const dot = (d: number) => btn(d).querySelector("[data-slot=calendar-today-dot]");

describe("Calendar", () => {
  it("renders one month, English, Sunday first, with outside days and no outer padding", () => {
    render(<Calendar defaultMonth={NOV} today={NOV} />);
    expect(screen.getAllByRole("grid")).toHaveLength(1);
    expect(grid().getAttribute("aria-label")).toBe("November 2026");
    // react-day-picker hides the weekday row from assistive tech (each day button says its weekday).
    const headers = [...grid().querySelectorAll("th")];
    expect(headers.map((h) => h.textContent)).toEqual(["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]);
    expect(headers[0]!.getAttribute("aria-label")).toBe("Sunday");
    // Trailing outside days (Dec 1–5) are shown, muted.
    const outside = document.querySelector<HTMLButtonElement>('button[data-day="2026-12-01"]')!;
    expect(outside.hasAttribute("data-outside")).toBe(true);
    expect(outside.className).toContain("text-fg-muted");
    const root = document.querySelector("[data-slot=calendar]")!;
    expect(root.className).not.toMatch(/\bp-\d/);
  });

  it("weekStartsOn={1} puts Monday first", () => {
    render(<Calendar defaultMonth={NOV} weekStartsOn={1} />);
    expect(grid().querySelector("th")!.textContent).toBe("Mo");
    // Nov 1 2026 is a Sunday, so with Monday first the grid begins with Oct 26 (outside).
    expect(document.querySelector("button[data-day]")!.getAttribute("data-day")).toBe("2026-10-26");
  });

  it.each([
    ["sm", "size-calendar-day-sm", "text-body-sm", "text-label-md", "size-control-sm"],
    ["md", "size-calendar-day-md", "text-body-md", "text-label-lg", "size-control-sm"],
    ["lg", "size-calendar-day-lg", "text-body-lg", "text-label-lg", "size-control-md"],
  ] as [CalendarSize, string, string, string, string][])(
    "size %s: day %s, numbers %s, month %s, nav IconButton %s",
    (size, daySize, text, caption, nav) => {
      render(<Calendar size={size} defaultMonth={NOV} />);
      const root = document.querySelector("[data-slot=calendar]")!;
      expect(root.getAttribute("data-size")).toBe(size);
      expect(root.className).toContain(text);
      expect(btn(12).closest("td")!.className).toContain(daySize);
      expect(screen.getByText("November 2026").closest("div")!.className).toContain(caption);
      const prev = screen.getByRole("button", { name: /previous month/i });
      expect(prev.className).toContain(nav);
    },
  );

  it("nav: Lucide chevrons, aria-disabled at startMonth / endMonth", async () => {
    const onMonthChange = vi.fn();
    render(<Calendar defaultMonth={NOV} startMonth={NOV} endMonth={day(1, 11)} onMonthChange={onMonthChange} />);
    const prev = screen.getByRole("button", { name: /previous month/i });
    const next = screen.getByRole("button", { name: /next month/i });
    expect(prev.getAttribute("aria-disabled")).toBe("true");
    expect(prev.querySelector("svg.lucide-chevron-left")).not.toBeNull();
    expect(next.querySelector("svg.lucide-chevron-right")).not.toBeNull();
    await userEvent.click(next);
    expect(onMonthChange).toHaveBeenCalledWith(day(1, 11));
    expect(screen.getByRole("button", { name: /next month/i }).getAttribute("aria-disabled")).toBe("true");
  });

  it("single: selected day has a primary-text fill, a surface number, no edge, and exposes data-selected-single", async () => {
    function Single() {
      const [d, setD] = React.useState<Date | undefined>(day(12));
      return <Calendar defaultMonth={NOV} selected={d} onSelect={setD} />;
    }
    render(<Single />);
    expect(btn(12).hasAttribute("data-selected-single")).toBe(true);
    expect(fill(12).className).toContain("bg-primary-text");
    expect(fill(12).className).toContain("inset-calendar-day-fill");
    expect(fill(12).className).toContain("rounded-md");
    expect(btn(12).className).toContain("text-bg-surface");
    // Nothing on the button box: it stays the hit area.
    expect(btn(12).className).not.toMatch(/(^|\s)(bg-|border)/);
    expect(btn(12).closest("td")!.getAttribute("aria-selected")).toBe("true");
    await userEvent.click(btn(20));
    expect(btn(20).hasAttribute("data-selected-single")).toBe(true);
    expect(btn(12).hasAttribute("data-selected-single")).toBe(false);
  });

  it("single + required: clicking the selected day keeps it", async () => {
    const onSelect = vi.fn();
    render(<Calendar defaultMonth={NOV} mode="single" required selected={day(12)} onSelect={onSelect} />);
    await userEvent.click(btn(12));
    expect(onSelect).toHaveBeenCalledWith(day(12), day(12), expect.anything(), expect.anything());
  });

  it("today: fg/default semibold number, primary-text dot, no ring, no fill", () => {
    render(<Calendar defaultMonth={NOV} today={NOV} />);
    expect(btn(1).hasAttribute("data-today")).toBe(true);
    expect(btn(1).className).toContain("text-fg-default");
    expect(btn(1).className).not.toContain("text-primary-text");
    expect(btn(1).className).toContain("font-semibold");
    expect(btn(1).className).not.toContain("font-medium");
    expect(btn(1).className).not.toContain("inset-ring");
    expect(fill(1).className).not.toContain("bg-primary-text");
    expect(fill(1).className).toContain("group-hover/day:bg-bg-skeleton");
    expect(dot(1)!.className).toContain("size-calendar-today-dot");
    expect(dot(1)!.className).toContain("bg-primary-text");
    expect(dot(1)!.className).not.toContain("bg-current");
    expect(btn(1).getAttribute("aria-label")).toMatch(/^Today, /);
    // Other days: regular weight, no dot.
    expect(btn(2).className).toContain("text-fg-default");
    expect(btn(2).className).not.toContain("font-semibold");
    expect(dot(2)).toBeNull();
  });

  it.each([
    ["sm", "-translate-y-4", "bottom-2"],
    ["md", "-translate-y-[3px]", "bottom-[3px]"],
    ["lg", "-translate-y-[3px]", "bottom-[3px]"],
  ] as [CalendarSize, string, string][])(
    "today at %s: the number lifts %s and the dot sits at %s",
    (size, lift, dot3) => {
      render(<Calendar size={size} defaultMonth={NOV} today={NOV} />);
      const number = btn(1).querySelector(":scope > span:last-child")!;
      const onSm = (c: string) => `[[data-slot=calendar][data-size=sm]_&]:${c}`;
      // Both per-size values are in the class list; the Calendar's data-size picks one in CSS (measured in the e2e tests).
      expect(number.className).toContain(size === "sm" ? onSm(lift) : lift);
      expect(dot(1)!.className).toContain(size === "sm" ? onSm(dot3) : dot3);
      expect(btn(2).querySelector(":scope > span:last-child")!.className).not.toContain("translate");
    },
  );

  it("today as a selected day or range end: surface number and dot on the fill, still semibold", () => {
    render(<Calendar defaultMonth={NOV} today={NOV} selected={NOV} />);
    expect(btn(1).hasAttribute("data-selected-single")).toBe(true);
    expect(btn(1).className).toContain("text-bg-surface");
    expect(btn(1).className).toContain("font-semibold");
    expect(fill(1).className).toContain("bg-primary-text");
    expect(dot(1)!.className).toContain("bg-current");
    cleanup();
    render(<Calendar mode="range" defaultMonth={NOV} today={day(9)} selected={{ from: day(9), to: day(13) }} />);
    expect(btn(9).className).toContain("text-bg-surface");
    expect(btn(9).className).toContain("font-semibold");
    expect(dot(9)!.className).toContain("bg-current");
    cleanup();
    render(<Calendar mode="range" defaultMonth={NOV} today={day(13)} selected={{ from: day(9), to: day(13) }} />);
    expect(btn(13).className).toContain("text-bg-surface");
    expect(btn(13).className).toContain("font-semibold");
    expect(dot(13)!.className).toContain("bg-current");
  });

  it("today inside the range band: fg/default number, primary-text dot", () => {
    render(<Calendar mode="range" defaultMonth={NOV} today={day(11)} selected={{ from: day(9), to: day(13) }} />);
    expect(btn(11).hasAttribute("data-range-middle")).toBe(true);
    expect(btn(11).className).toContain("text-fg-default");
    expect(btn(11).className).not.toContain("text-primary-text");
    expect(btn(11).className).toContain("font-semibold");
    expect(fill(11).className).not.toContain("bg-primary-text");
    expect(dot(11)!.className).toContain("bg-primary-text");
  });

  it("disabled today: fg/disabled for the number and dot, no hover", () => {
    render(<Calendar defaultMonth={NOV} today={NOV} disabled={{ before: day(5) }} />);
    expect(btn(1).className).toContain("text-fg-disabled");
    expect(btn(1).className).not.toContain("text-primary-text");
    expect(dot(1)!.className).toContain("bg-current");
    expect(dot(1)!.className).not.toContain("bg-primary-text");
    expect(fill(1).className).not.toContain("group-hover/day:bg-bg-skeleton");
  });

  it("today as an outside day: fg/muted number and dot, still semibold, still marked as today", () => {
    render(<Calendar defaultMonth={NOV} today={day(1, 11)} />);
    const outside = document.querySelector<HTMLButtonElement>('button[data-day="2026-12-01"]')!;
    expect(outside.hasAttribute("data-outside")).toBe(true);
    expect(outside.hasAttribute("data-today")).toBe(true);
    expect(outside.getAttribute("aria-current")).toBe("date");
    expect(outside.className).toContain("text-fg-muted");
    expect(outside.className).not.toContain("text-primary-text");
    expect(outside.className).toContain("font-semibold");
    const outsideDot = outside.querySelector("[data-slot=calendar-today-dot]")!;
    expect(outsideDot.className).toContain("bg-current");
    expect(outsideDot.className).not.toContain("bg-primary-text");
    expect(outside.querySelector("[data-slot=calendar-day-fill]")!.className).toContain(
      "group-hover/day:bg-bg-skeleton",
    );
  });

  it("today as an outside day: a fill and disabled still win over outside", () => {
    const outside = () => document.querySelector<HTMLButtonElement>('button[data-day="2026-12-01"]')!;
    render(<Calendar defaultMonth={NOV} today={day(1, 11)} selected={day(1, 11)} />);
    expect(outside().className).toContain("text-bg-surface");
    expect(outside().className).toContain("font-semibold");
    expect(outside().querySelector("[data-slot=calendar-day-fill]")!.className).toContain("bg-primary-text");
    expect(outside().querySelector("[data-slot=calendar-today-dot]")!.className).toContain("bg-current");
    cleanup();
    render(
      <Calendar mode="range" defaultMonth={NOV} today={day(1, 11)} selected={{ from: day(25), to: day(1, 11) }} />,
    );
    expect(outside().hasAttribute("data-range-end")).toBe(true);
    expect(outside().className).toContain("text-bg-surface");
    expect(outside().querySelector("[data-slot=calendar-day-fill]")!.className).toContain("bg-primary-text");
    expect(outside().querySelector("[data-slot=calendar-today-dot]")!.className).toContain("bg-current");
    cleanup();
    render(<Calendar defaultMonth={NOV} today={day(1, 11)} disabled={day(1, 11)} />);
    expect(outside().className).toContain("text-fg-disabled");
    expect(outside().className).toContain("font-semibold");
    expect(outside().querySelector("[data-slot=calendar-today-dot]")!.className).toContain("bg-current");
  });

  it("today as an outside day inside a range band: fg/muted, not primary-text", () => {
    render(
      <Calendar mode="range" defaultMonth={NOV} today={day(1, 11)} selected={{ from: day(28), to: day(3, 11) }} />,
    );
    const outside = document.querySelector<HTMLButtonElement>('button[data-day="2026-12-01"]')!;
    expect(outside.hasAttribute("data-range-middle")).toBe(true);
    expect(outside.className).toContain("text-fg-muted");
    expect(outside.className).toContain("font-semibold");
    expect(outside.querySelector("[data-slot=calendar-today-dot]")!.className).toContain("bg-current");
  });

  it("selected and disabled: disabled wins but reads as selected, a bg/skeleton fill with no hover change", async () => {
    const onSelect = vi.fn();
    render(<Calendar defaultMonth={NOV} selected={day(12)} disabled={day(12)} onSelect={onSelect} />);
    expect(btn(12).disabled).toBe(true);
    expect(btn(12).hasAttribute("data-selected-single")).toBe(true);
    expect(btn(12).className).toContain("text-fg-disabled");
    expect(btn(12).className).toContain("cursor-not-allowed");
    expect(btn(12).className).not.toContain("text-bg-surface");
    expect(fill(12).className).toMatch(/(^|\s)bg-bg-skeleton(\s|$)/);
    expect(fill(12).className).toContain("inset-calendar-day-fill");
    expect(fill(12).className).not.toContain("bg-primary-text");
    expect(fill(12).className).not.toContain("group-hover/day:");
    // Still exposed as selected to assistive tech.
    expect(btn(12).closest("td")!.getAttribute("aria-selected")).toBe("true");
    expect(btn(12).getAttribute("aria-label")).toMatch(/, selected$/);
    await userEvent.click(btn(12));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("selected, disabled today: fg/disabled number and dot on the bg/skeleton fill, semibold", () => {
    render(<Calendar defaultMonth={NOV} today={NOV} selected={NOV} disabled={NOV} />);
    expect(btn(1).className).toContain("text-fg-disabled");
    expect(btn(1).className).toContain("font-semibold");
    expect(fill(1).className).toMatch(/(^|\s)bg-bg-skeleton(\s|$)/);
    expect(dot(1)!.className).toContain("bg-current");
  });

  it("range ends that are disabled: bg/skeleton fill and fg/disabled number, the band stays behind them", () => {
    render(
      <Calendar
        mode="range"
        defaultMonth={NOV}
        selected={{ from: day(9), to: day(13) }}
        disabled={[day(9), day(13)]}
      />,
    );
    for (const d of [9, 13]) {
      expect(btn(d).disabled).toBe(true);
      expect(btn(d).className).toContain("text-fg-disabled");
      expect(fill(d).className).toMatch(/(^|\s)bg-bg-skeleton(\s|$)/);
      expect(fill(d).className).not.toContain("bg-primary-text");
      expect(fill(d).className).not.toContain("group-hover/day:");
      expect(band(d)!.className).toContain("bg-primary-subtle");
    }
    expect(btn(9).hasAttribute("data-range-start")).toBe(true);
    expect(btn(13).hasAttribute("data-range-end")).toBe(true);
    // The enabled days between keep their normal look.
    expect(btn(11).className).toContain("text-fg-default");
  });

  it('aria-current="date" is on today\'s button only (react-day-picker 10 does not set it)', () => {
    render(<Calendar defaultMonth={NOV} today={NOV} selected={NOV} />);
    expect(btn(1).getAttribute("aria-current")).toBe("date");
    expect(document.querySelectorAll("[aria-current]")).toHaveLength(1);
  });

  it("range: both ends filled, a primary-subtle band as tall as the fill between, half a cell behind each end", () => {
    render(<Calendar mode="range" defaultMonth={NOV} selected={{ from: day(9), to: day(13) }} />);
    expect(btn(9).hasAttribute("data-range-start")).toBe(true);
    expect(btn(13).hasAttribute("data-range-end")).toBe(true);
    for (const d of [10, 11, 12]) {
      expect(btn(d).hasAttribute("data-range-middle")).toBe(true);
      expect(fill(d).className).not.toContain("bg-primary-text");
      expect(band(d)!.className).toContain("bg-primary-subtle");
      expect(band(d)!.className).toContain("inset-y-calendar-day-fill");
      expect(band(d)!.className).toMatch(/inset-s-0/);
      expect(band(d)!.className).toMatch(/inset-e-0/);
      expect(btn(d).closest("td")!.getAttribute("aria-selected")).toBe("true");
    }
    expect(fill(9).className).toContain("bg-primary-text");
    expect(fill(13).className).toContain("bg-primary-text");
    expect(band(9)!.className).toMatch(/inset-s-1\/2/);
    expect(band(9)!.className).toMatch(/inset-e-0/);
    expect(band(13)!.className).toMatch(/inset-s-0/);
    expect(band(13)!.className).toMatch(/inset-e-1\/2/);
    // The band is no longer the full-height cell background.
    expect(btn(10).closest("td")!.className).not.toContain("bg-primary-subtle");
    expect(band(14)).toBeNull();
    expect(grid().getAttribute("aria-multiselectable")).toBe("true");
  });

  it("a disabled day in the range middle keeps the band with an fg/disabled number and no fill", () => {
    render(<Calendar mode="range" defaultMonth={NOV} selected={{ from: day(9), to: day(13) }} disabled={day(11)} />);
    expect(btn(11).hasAttribute("data-range-middle")).toBe(true);
    expect(btn(11).className).toContain("text-fg-disabled");
    expect(band(11)!.className).toContain("bg-primary-subtle");
    expect(fill(11).className).not.toContain("bg-skeleton");
    expect(fill(11).className).not.toContain("bg-primary-text");
  });

  it("range middle: no hover fill on top of the band, including on today", () => {
    render(<Calendar mode="range" defaultMonth={NOV} today={day(11)} selected={{ from: day(9), to: day(13) }} />);
    for (const d of [10, 11, 12]) {
      expect(btn(d).hasAttribute("data-range-middle")).toBe(true);
      expect(fill(d).className).not.toContain("bg-skeleton");
    }
    // Days outside the range keep it.
    expect(fill(14).className).toContain("group-hover/day:bg-bg-skeleton");
  });

  it("a range end at a row edge keeps its inner-half band: a rounded 4px stub past the fill", () => {
    // Nov 14 is the last column of its row and Nov 22 the first of its row.
    render(<Calendar mode="range" defaultMonth={NOV} selected={{ from: day(14), to: day(22) }} />);
    expect(btn(14).closest("td")).toBe(btn(14).closest("tr")!.lastElementChild);
    expect(btn(22).closest("td")).toBe(btn(22).closest("tr")!.firstElementChild);
    expect(band(14)!.className).toContain("inset-s-1/2");
    expect(band(14)!.className).toContain("inset-e-0");
    expect(band(14)!.className).toContain("[td:last-child>button>&]:rounded-e-md");
    expect(band(22)!.className).toContain("inset-e-1/2");
    expect(band(22)!.className).toContain("inset-s-0");
    expect(band(22)!.className).toContain("[td:first-child>button>&]:rounded-s-md");
    expect(fill(14).className).toContain("bg-primary-text");
    expect(fill(22).className).toContain("bg-primary-text");
  });

  it("range of one day looks like selected (both ends, no middle)", () => {
    render(<Calendar mode="range" defaultMonth={NOV} selected={{ from: day(9), to: day(9) }} />);
    expect(btn(9).hasAttribute("data-range-start")).toBe(true);
    expect(btn(9).hasAttribute("data-range-end")).toBe(true);
    expect(document.querySelector("[data-range-middle]")).toBeNull();
    expect(document.querySelector("[data-slot=calendar-day-band]")).toBeNull();
  });

  it("range (react-day-picker): the first click makes a one-day range, the second sets the end", async () => {
    function Range() {
      const [r, setR] = React.useState<{ from: Date | undefined; to?: Date } | undefined>();
      return <Calendar mode="range" defaultMonth={NOV} selected={r} onSelect={setR} />;
    }
    render(<Range />);
    await userEvent.click(btn(9));
    expect(btn(9).hasAttribute("data-range-start")).toBe(true);
    expect(btn(9).hasAttribute("data-range-end")).toBe(true);
    await userEvent.click(btn(13));
    expect(btn(9).hasAttribute("data-range-start")).toBe(true);
    expect(btn(13).hasAttribute("data-range-end")).toBe(true);
  });

  it("disabled dates: fg/disabled, not clickable, announced unavailable", async () => {
    const onSelect = vi.fn();
    render(<Calendar defaultMonth={NOV} disabled={[{ before: day(5) }, { dayOfWeek: [0, 6] }]} onSelect={onSelect} />);
    expect(btn(3).disabled).toBe(true);
    expect(btn(3).className).toContain("text-fg-disabled");
    expect(btn(14).disabled).toBe(true); // Saturday
    expect(btn(10).disabled).toBe(false);
    await userEvent.click(btn(3));
    expect(onSelect).not.toHaveBeenCalled();
    expect(btn(3).closest("td")!.hasAttribute("data-disabled")).toBe(true);
    expect(fill(3).className).not.toContain("group-hover/day:bg-bg-skeleton");
  });

  it("hover fill is bg/skeleton on the inset layer; the focused day gets the ring above its neighbours", () => {
    render(<Calendar defaultMonth={NOV} />);
    expect(fill(10).className).toContain("group-hover/day:bg-bg-skeleton");
    expect(fill(10).className).toContain("inset-calendar-day-fill");
    expect(btn(10).className).toContain("focus-visible:outline-focus-ring");
    expect(btn(10).className).toContain("focus-visible:z-10");
  });

  it("keyboard (react-day-picker): one tab stop, arrows by day / week, PageDown by month, Home / End, Enter selects", async () => {
    const onSelect = vi.fn();
    render(<Calendar defaultMonth={NOV} selected={day(12)} onSelect={onSelect} />);
    // The selected day is the grid's one tab stop. (Focus on open, via autoFocus, is tested with DatePicker.)
    btn(12).focus();
    expect(document.activeElement).toBe(btn(12));
    const tabStops = [...document.querySelectorAll("[data-slot=calendar-day]")].filter(
      (b) => (b as HTMLElement).tabIndex === 0,
    );
    expect(tabStops).toHaveLength(1);
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(btn(13));
    await userEvent.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(btn(20));
    await userEvent.keyboard("{Home}");
    expect(document.activeElement).toBe(btn(15));
    await userEvent.keyboard("{End}");
    expect(document.activeElement).toBe(btn(21));
    await userEvent.keyboard("{Enter}");
    expect(onSelect).toHaveBeenLastCalledWith(day(21), day(21), expect.anything(), expect.anything());
    await userEvent.keyboard("{PageDown}");
    expect(document.activeElement?.getAttribute("data-day")).toBe("2026-12-21");
    expect(grid().getAttribute("aria-label")).toBe("December 2026");
  });

  it("day names use the plain day number, so the visible number is a word of the name (WCAG 2.5.3)", () => {
    render(<Calendar defaultMonth={NOV} today={NOV} selected={day(2)} />);
    expect(btn(1).getAttribute("aria-label")).toBe("Today, Sunday, November 1, 2026");
    expect(btn(2).getAttribute("aria-label")).toBe("Monday, November 2, 2026, selected");
    expect(btn(3).getAttribute("aria-label")).toBe("Tuesday, November 3, 2026");
  });
});
