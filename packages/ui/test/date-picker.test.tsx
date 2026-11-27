import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { DatePicker, type DatePickerProps, type DatePickerRange, Field } from "../src";

// vitest.config.ts runs the tests in Asia/Seoul, east of UTC: local midnight is the previous day in UTC, so any
// toISOString() would show the wrong date.
beforeAll(() => {
  // Only Date is faked, so user-event's timers still run. Today = Sunday, Nov 1 2026.
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 10, 1, 10, 30) });
});
afterAll(() => {
  vi.useRealTimers();
});
afterEach(cleanup);

const day = (d: number, month = 10, year = 2026) => new Date(year, month, d);
/** While the panel is open, query hidden elements too. */
const trigger = () => screen.getByRole("combobox", { hidden: true });
const panel = () => screen.queryByRole("dialog");
/** A day button by ISO date. */
const dayBtn = (iso: string) => document.querySelector<HTMLButtonElement>(`button[data-day="${iso}"]`)!;
const hidden = (name: string) => document.querySelector<HTMLInputElement>(`input[type=hidden][name="${name}"]`);

describe("DatePicker trigger", () => {
  it("is a combobox button with the dialog popup wiring, Select-styled, trailing calendar icon", () => {
    render(<DatePicker aria-label="Due date" />);
    const t = screen.getByRole("combobox", { name: "Due date" });
    expect(t.tagName).toBe("BUTTON");
    expect(t.getAttribute("type")).toBe("button");
    expect(t.getAttribute("aria-haspopup")).toBe("dialog");
    expect(t.getAttribute("aria-expanded")).toBe("false");
    expect(t.getAttribute("data-slot")).toBe("date-picker-trigger");
    expect(t.className).toContain("h-control-md");
    expect(t.className).toContain("border-border-strong");
    expect(t.className).toContain("data-[state=open]:border-fg-muted");
    expect(t.textContent).toBe("Pick a date");
    expect(t.hasAttribute("data-placeholder")).toBe(true);
    const icon = t.querySelector("svg")!;
    expect(icon.classList.contains("lucide-calendar")).toBe(true);
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(t.lastElementChild).toBe(icon);
  });

  it.each([
    ["sm", "h-control-sm gap-6 px-8 text-body-sm"],
    ["md", "h-control-md gap-8 px-12 text-body-md"],
    ["lg", "h-control-lg gap-8 px-16 text-body-lg"],
  ] as const)("size %s matches SelectTrigger: %s", (size, classes) => {
    render(<DatePicker aria-label="Due date" size={size} />);
    for (const c of classes.split(" ")) expect(trigger().className).toContain(c);
    expect(trigger().getAttribute("data-size")).toBe(size);
  });

  it("placeholder defaults per mode and can be set", () => {
    render(
      <>
        <DatePicker aria-label="a" mode="range" />
        <DatePicker aria-label="b" placeholder="Any day" />
      </>,
    );
    expect(screen.getByRole("combobox", { name: "a" }).textContent).toBe("Pick a date range");
    expect(screen.getByRole("combobox", { name: "b" }).textContent).toBe("Any day");
  });

  it("shows the value as 'Nov 1, 2026' (en-US, short month)", () => {
    render(<DatePicker aria-label="Due date" defaultValue={day(1)} />);
    expect(trigger().textContent).toBe("Nov 1, 2026");
    expect(trigger().hasAttribute("data-placeholder")).toBe(false);
  });

  it.each([
    [{ from: day(1), to: day(8) }, "Nov 1 – 8, 2026"],
    [{ from: day(28), to: day(3, 11) }, "Nov 28 – Dec 3, 2026"],
    [{ from: day(28, 11), to: day(3, 0, 2027) }, "Dec 28, 2026 – Jan 3, 2027"],
    [{ from: day(9), to: day(9) }, "Nov 9, 2026"],
  ])("range %o shows %s", (value, text) => {
    render(<DatePicker aria-label="Period" mode="range" defaultValue={value} />);
    expect(trigger().textContent).toBe(text);
  });

  it("disabled: not focusable, disabled colours, can't open, no aria-invalid", async () => {
    render(<DatePicker aria-label="Due date" disabled defaultValue={day(1)} name="due" />);
    const t = trigger();
    expect((t as HTMLButtonElement).disabled).toBe(true);
    expect(t.hasAttribute("data-disabled")).toBe(true);
    expect(t.querySelector("svg")!.getAttribute("class")).toContain("group-data-disabled/control:text-fg-disabled");
    await userEvent.click(t);
    expect(panel()).toBeNull();
    expect(hidden("due")!.disabled).toBe(true);
  });

  it("invalid: danger border kept while open, aria-invalid on the trigger", async () => {
    render(<DatePicker aria-label="Due date" aria-invalid />);
    expect(trigger().getAttribute("aria-invalid")).toBe("true");
    expect(trigger().hasAttribute("data-invalid")).toBe(true);
    expect(trigger().className).toContain("data-invalid:data-[state=open]:border-danger");
  });
});

describe("DatePicker inside Field", () => {
  it("label names the trigger; help id, required and the date as its text", () => {
    render(
      <Field label="Due date" required description="We remind the assignee a day before.">
        <DatePicker defaultValue={day(12)} />
      </Field>,
    );
    const t = screen.getByRole("combobox", { name: "Due date" });
    expect(t.textContent).toBe("Nov 12, 2026");
    const help = screen.getByText("We remind the assignee a day before.");
    expect(t.getAttribute("aria-describedby")).toBe(help.id);
    expect(t.getAttribute("aria-required")).toBe("true");
    expect(t.hasAttribute("aria-invalid")).toBe(false);
  });

  it("error: aria-invalid and the error id on the trigger", () => {
    render(
      <Field label="Due date" errorMessage="Pick a due date.">
        <DatePicker />
      </Field>,
    );
    const t = screen.getByRole("combobox", { name: "Due date" });
    expect(t.getAttribute("aria-invalid")).toBe("true");
    expect(t.getAttribute("aria-describedby")).toBe(screen.getByText("Pick a due date.").id);
  });

  it("disabled Field disables the trigger", () => {
    render(
      <Field label="Due date" disabled>
        <DatePicker />
      </Field>,
    );
    expect((screen.getByRole("combobox", { name: "Due date" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("is rejected in a horizontal Field (a runtime check, as for Select)", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        <Field orientation="horizontal" label="Due date">
          <DatePicker />
        </Field>,
      ),
    ).toThrow(/takes Checkbox, RadioGroupItem or Switch, not DatePicker/);
    vi.mocked(console.error).mockRestore();
  });
});

describe("DatePicker open / close", () => {
  it("click opens a named dialog, start-aligned; aria-expanded; Esc closes and returns focus", async () => {
    render(<DatePicker aria-label="Due date" />);
    await userEvent.click(trigger());
    const dialog = screen.getByRole("dialog", { name: "Choose date" });
    expect(dialog.getAttribute("data-width")).toBe("auto");
    expect(dialog.getAttribute("data-align")).toBe("start");
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    expect(trigger().getAttribute("aria-controls")).toBe(dialog.id);
    await userEvent.keyboard("{Escape}");
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it("range panel is named 'Choose dates'", async () => {
    render(<DatePicker aria-label="Period" mode="range" />);
    await userEvent.click(trigger());
    expect(screen.getByRole("dialog", { name: "Choose dates" })).toBeTruthy();
  });

  it.each(["{Enter}", " ", "{ArrowDown}", "{ArrowUp}"])("%s on the trigger opens the panel", async (key) => {
    render(<DatePicker aria-label="Due date" />);
    trigger().focus();
    await userEvent.keyboard(key);
    expect(panel()).not.toBeNull();
  });

  it("opening focuses the selected date and shows its month", async () => {
    render(<DatePicker aria-label="Due date" defaultValue={day(12, 0, 2027)} />);
    await userEvent.click(trigger());
    expect(document.activeElement).toBe(dayBtn("2027-01-12"));
    expect(screen.getByRole("grid", { hidden: true }).getAttribute("aria-label")).toBe("January 2027");
  });

  it("opening without a value focuses today", async () => {
    render(<DatePicker aria-label="Due date" />);
    await userEvent.click(trigger());
    expect(document.activeElement).toBe(dayBtn("2026-11-01"));
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^Today, /);
    expect(document.activeElement?.getAttribute("aria-current")).toBe("date");
  });

  it("Tab past the grid closes the panel and focuses the trigger", async () => {
    render(<DatePicker aria-label="Due date" />);
    await userEvent.click(trigger());
    await userEvent.tab();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it("Shift+Tab before the first stop (previous month) closes the panel and focuses the trigger", async () => {
    render(<DatePicker aria-label="Due date" />);
    await userEvent.click(trigger());
    screen.getByRole("button", { name: /previous month/i, hidden: true }).focus();
    await userEvent.tab({ shift: true });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it("onOpenChange reports open and close (validate on close)", async () => {
    const onOpenChange = vi.fn();
    render(<DatePicker aria-label="Due date" onOpenChange={onOpenChange} />);
    await userEvent.click(trigger());
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });
});

describe("DatePicker single", () => {
  it("picking a day commits, closes, returns focus and fills the hidden input with the local date", async () => {
    const onValueChange = vi.fn();
    render(<DatePicker aria-label="Due date" name="due" onValueChange={onValueChange} />);
    expect(hidden("due")!.value).toBe("");
    await userEvent.click(trigger());
    await userEvent.click(dayBtn("2026-11-09"));
    expect(onValueChange).toHaveBeenCalledWith(day(9));
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger());
    expect(trigger().textContent).toBe("Nov 9, 2026");
    // Local midnight in Seoul is 15:00 the day before in UTC; the value is still the 9th.
    expect(new Date(2026, 0, 1).getTimezoneOffset()).toBe(-540);
    expect(day(9).toISOString().slice(0, 10)).toBe("2026-11-08");
    expect(hidden("due")!.value).toBe("2026-11-09");
  });

  it("keyboard pick: arrow + Enter", async () => {
    render(<DatePicker aria-label="Due date" name="due" />);
    trigger().focus();
    await userEvent.keyboard("{ArrowDown}");
    await userEvent.keyboard("{ArrowRight}{ArrowDown}{Enter}");
    expect(hidden("due")!.value).toBe("2026-11-09");
    expect(document.activeElement).toBe(trigger());
  });

  it("picking the selected day again keeps it (required) and doesn't fire onValueChange", async () => {
    const onValueChange = vi.fn();
    render(<DatePicker aria-label="Due date" defaultValue={day(12)} onValueChange={onValueChange} name="due" />);
    await userEvent.click(trigger());
    await userEvent.click(dayBtn("2026-11-12"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(panel()).toBeNull();
    expect(hidden("due")!.value).toBe("2026-11-12");
  });

  it("controlled: shows value, reports the change", async () => {
    function Controlled() {
      const [due, setDue] = React.useState<Date | undefined>(day(3));
      return <DatePicker aria-label="Due date" value={due} onValueChange={setDue} />;
    }
    render(<Controlled />);
    expect(trigger().textContent).toBe("Nov 3, 2026");
    await userEvent.click(trigger());
    await userEvent.click(dayBtn("2026-11-20"));
    expect(trigger().textContent).toBe("Nov 20, 2026");
  });

  it("disabledDates can't be picked; startMonth / endMonth limit the nav", async () => {
    render(
      <DatePicker aria-label="Due date" disabledDates={{ before: day(5) }} startMonth={day(1)} endMonth={day(1, 11)} />,
    );
    await userEvent.click(trigger());
    expect(dayBtn("2026-11-03").disabled).toBe(true);
    expect(screen.getByRole("button", { name: /previous month/i, hidden: true }).getAttribute("aria-disabled")).toBe(
      "true",
    );
  });

  it("weekStartsOn={1} reaches the Calendar", async () => {
    render(<DatePicker aria-label="Due date" weekStartsOn={1} />);
    await userEvent.click(trigger());
    expect(screen.getByRole("grid", { hidden: true }).querySelector("th")!.textContent).toBe("Mo");
  });
});

describe("DatePicker range", () => {
  function Period(props: Partial<Extract<DatePickerProps, { mode: "range" }>>) {
    return <DatePicker aria-label="Period" mode="range" name="period" {...props} />;
  }

  it("commits on the second pick, as one ISO 8601 interval", async () => {
    const onValueChange = vi.fn<(r: DatePickerRange) => void>();
    render(<Period onValueChange={onValueChange} />);
    await userEvent.click(trigger());
    await userEvent.click(dayBtn("2026-11-09"));
    expect(panel()).not.toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger().textContent).toBe("Pick a date range");
    expect(dayBtn("2026-11-09").hasAttribute("data-selected-single")).toBe(true);
    await userEvent.click(dayBtn("2026-11-13"));
    expect(onValueChange).toHaveBeenCalledWith({ from: day(9), to: day(13) });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger());
    expect(trigger().textContent).toBe("Nov 9 – 13, 2026");
    expect(hidden("period")!.value).toBe("2026-11-09/2026-11-13");
  });

  it("an earlier second pick becomes the start", async () => {
    render(<Period />);
    await userEvent.click(trigger());
    await userEvent.click(dayBtn("2026-11-13"));
    await userEvent.click(dayBtn("2026-11-09"));
    expect(hidden("period")!.value).toBe("2026-11-09/2026-11-13");
  });

  it("the same day twice is a one-day range", async () => {
    render(<Period />);
    await userEvent.click(trigger());
    await userEvent.click(dayBtn("2026-11-09"));
    await userEvent.click(dayBtn("2026-11-09"));
    expect(hidden("period")!.value).toBe("2026-11-09/2026-11-09");
    expect(trigger().textContent).toBe("Nov 9, 2026");
  });

  it("closing after only a start reverts to the previous value", async () => {
    const onValueChange = vi.fn();
    render(<Period defaultValue={{ from: day(2), to: day(4) }} onValueChange={onValueChange} />);
    await userEvent.click(trigger());
    // The current range is shown, and focus is on its start.
    expect(document.activeElement).toBe(dayBtn("2026-11-02"));
    expect(dayBtn("2026-11-03").hasAttribute("data-range-middle")).toBe(true);
    await userEvent.click(dayBtn("2026-11-20"));
    expect(dayBtn("2026-11-03").hasAttribute("data-range-middle")).toBe(false);
    await userEvent.keyboard("{Escape}");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger().textContent).toBe("Nov 2 – 4, 2026");
    expect(hidden("period")!.value).toBe("2026-11-02/2026-11-04");
    // Reopening starts again from the committed range.
    await userEvent.click(trigger());
    expect(dayBtn("2026-11-03").hasAttribute("data-range-middle")).toBe(true);
  });

  it("re-picking the same range doesn't fire onValueChange", async () => {
    const onValueChange = vi.fn();
    render(<Period defaultValue={{ from: day(2), to: day(4) }} onValueChange={onValueChange} />);
    await userEvent.click(trigger());
    await userEvent.click(dayBtn("2026-11-02"));
    await userEvent.click(dayBtn("2026-11-04"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(panel()).toBeNull();
  });

  it("controlled value without `to` shows the placeholder and no form value", () => {
    render(<Period value={{ from: day(2) }} />);
    expect(trigger().textContent).toBe("Pick a date range");
    expect(hidden("period")!.value).toBe("");
  });
});

describe("DatePicker without a name", () => {
  it("renders no hidden input", () => {
    render(<DatePicker aria-label="Due date" defaultValue={day(1)} />);
    expect(document.querySelector("input[type=hidden]")).toBeNull();
  });

  it("rerenders a controlled value change from outside", () => {
    const { rerender } = render(<DatePicker aria-label="Due date" value={day(1)} name="due" />);
    act(() => rerender(<DatePicker aria-label="Due date" value={day(2)} name="due" />));
    expect(hidden("due")!.value).toBe("2026-11-02");
  });
});
