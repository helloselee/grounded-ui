import * as React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Progress } from "../src";

afterEach(cleanup);

describe("Progress", () => {
  it("progressbar: the role and every aria-value* on the track, named by the visible label", () => {
    render(
      <Progress role="progressbar" value={2} max={5} label="Overall progress" valueText="2 of 5 steps done, 40%" />,
    );
    const bar = screen.getByRole("progressbar", { name: "Overall progress" });
    expect(bar.dataset.slot).toBe("progress-track");
    expect(bar.getAttribute("aria-valuenow")).toBe("2");
    expect(bar.getAttribute("aria-valuemin")).toBe("0");
    expect(bar.getAttribute("aria-valuemax")).toBe("5");
    expect(bar.getAttribute("aria-valuetext")).toBe("2 of 5 steps done, 40%");
    const label = screen.getByText("Overall progress");
    expect(bar.getAttribute("aria-labelledby")).toBe(label.id);
    expect(bar.hasAttribute("aria-label")).toBe(false);
    // The outer div carries no role: only the track does.
    expect(document.querySelector("[data-slot=progress]")!.hasAttribute("role")).toBe(false);
    expect(bar.querySelector<HTMLElement>("[data-slot=progress-indicator]")!.style.width).toBe("40%");
  });

  it("className stays on the root; the other div props (aria-*, data-*, id, ref) go on the role element", () => {
    const ref = React.createRef<HTMLDivElement>();
    render(
      <>
        <p id="seats-hint">Seats renew on the 1st.</p>
        <Progress
          ref={ref}
          role="meter"
          value={6}
          max={8}
          label="Seats"
          valueText="6 of 8 seats, 75%"
          className="mt-16"
          id="seats-meter"
          aria-describedby="seats-hint"
          data-testid="seats"
        />
      </>,
    );
    const root = document.querySelector<HTMLElement>("[data-slot=progress]")!;
    const meter = screen.getByRole("meter", { name: "Seats" });
    expect(root.className).toContain("mt-16");
    expect(meter.className).not.toContain("mt-16");
    expect(screen.getByTestId("seats")).toBe(meter);
    expect(meter.id).toBe("seats-meter");
    expect(meter.getAttribute("aria-describedby")).toBe("seats-hint");
    expect(ref.current).toBe(meter);
    for (const attr of ["id", "aria-describedby", "data-testid"]) expect(root.hasAttribute(attr)).toBe(false);
    // The component's own slot and ARIA values win over spread props.
    expect(meter.dataset.slot).toBe("progress-track");
    expect(meter.getAttribute("aria-valuenow")).toBe("6");
  });

  it("meter: role meter with its valueText", () => {
    render(<Progress role="meter" value={6} max={8} label="Seats" valueText="6 of 8 seats, 75%" />);
    const meter = screen.getByRole("meter", { name: "Seats" });
    expect(meter.getAttribute("aria-valuenow")).toBe("6");
    expect(meter.getAttribute("aria-valuemax")).toBe("8");
    expect(meter.getAttribute("aria-valuetext")).toBe("6 of 8 seats, 75%");
    expect(meter.querySelector<HTMLElement>("[data-slot=progress-indicator]")!.style.width).toBe("75%");
  });

  it("clamps value to 0…max, for aria-valuenow and the indicator width", () => {
    render(
      <>
        <Progress role="progressbar" value={140} label="Over" />
        <Progress role="progressbar" value={-3} label="Under" />
        <Progress role="meter" value={12} max={10} label="Storage" valueText="12 of 10 GB, over limit" />
      </>,
    );
    const over = screen.getByRole("progressbar", { name: "Over" });
    expect(over.getAttribute("aria-valuenow")).toBe("100");
    expect(over.querySelector<HTMLElement>("[data-slot=progress-indicator]")!.style.width).toBe("100%");
    const under = screen.getByRole("progressbar", { name: "Under" });
    expect(under.getAttribute("aria-valuenow")).toBe("0");
    expect(under.querySelector<HTMLElement>("[data-slot=progress-indicator]")!.style.width).toBe("0%");
    expect(screen.getByRole("meter", { name: "Storage" }).getAttribute("aria-valuenow")).toBe("10");
  });

  it("defaults: max 100, valueText the rounded percentage, md, primary", () => {
    render(<Progress role="progressbar" value={2} max={3} label="Import" />);
    const bar = screen.getByRole("progressbar", { name: "Import" });
    expect(bar.getAttribute("aria-valuetext")).toBe("67%");
    expect(screen.getByText("67%")).toBeTruthy();
    expect(bar.className).toContain("h-progress-md");
    expect(bar.className).toContain("bg-bg-track");
    expect(bar.querySelector("[data-slot=progress-indicator]")!.className).toContain("bg-primary-text");
    cleanup();
    render(<Progress role="progressbar" value={30} label="Default max" />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuemax")).toBe("100");
  });

  it("the visible value text is aria-hidden (aria-valuetext carries it)", () => {
    render(<Progress role="meter" value={72} label="API calls" valueText="72%" />);
    expect(screen.getByText("72%").getAttribute("aria-hidden")).toBe("true");
  });

  it("showLabel off: the label becomes aria-label and the row shows only the value text", () => {
    render(<Progress role="meter" value={3.1} max={10} label="Storage" showLabel={false} valueText="3.1 of 10 GB" />);
    const meter = screen.getByRole("meter", { name: "Storage" });
    expect(meter.getAttribute("aria-label")).toBe("Storage");
    expect(meter.hasAttribute("aria-labelledby")).toBe(false);
    expect(screen.queryByText("Storage")).toBeNull();
    expect(screen.getByText("3.1 of 10 GB")).toBeTruthy();
  });

  it("showValueText off hides the value text; both off leave the track alone", () => {
    const { rerender } = render(<Progress role="progressbar" value={40} label="Run" showValueText={false} />);
    expect(screen.queryByText("40%")).toBeNull();
    expect(screen.getByText("Run")).toBeTruthy();
    rerender(<Progress role="progressbar" value={40} label="Run" showLabel={false} showValueText={false} />);
    expect(document.querySelector("[data-slot=progress]")!.children).toHaveLength(1);
    expect(screen.getByRole("progressbar", { name: "Run" })).toBeTruthy();
  });

  it("size sm and the variant fills use the tokens", () => {
    render(
      <>
        {(["primary", "success", "warning", "danger"] as const).map((variant) => (
          <Progress key={variant} role="progressbar" value={1} label={variant} variant={variant} size="sm" />
        ))}
      </>,
    );
    for (const variant of ["primary", "success", "warning", "danger"]) {
      const track = screen.getByRole("progressbar", { name: variant });
      expect(track.className).toContain("h-progress-sm");
      expect(track.querySelector("[data-slot=progress-indicator]")!.className).toContain(`bg-${variant}-text`);
    }
  });

  it("is not a live region, and the indicator transition is off under reduced motion", () => {
    render(<Progress role="progressbar" value={1} label="Run" />);
    const root = document.querySelector("[data-slot=progress]")!;
    expect(root.querySelector("[aria-live], [role=status]")).toBeNull();
    const indicator = root.querySelector("[data-slot=progress-indicator]")!;
    expect(indicator.className).toContain("duration-base");
    expect(indicator.className).toContain("motion-reduce:transition-none");
  });

  it("types: role is required, and a meter needs valueText", () => {
    // @ts-expect-error role is required: there is no default.
    void (<Progress value={1} label="Run" />);
    // @ts-expect-error a meter is a reading, so it needs valueText in units.
    void (<Progress role="meter" value={6} max={8} label="Seats" />);
    // A progressbar may use the default percentage.
    void (<Progress role="progressbar" value={1} label="Run" />);
    expect(true).toBe(true);
  });
});
