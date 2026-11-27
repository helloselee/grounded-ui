import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Switch, type SwitchProps, cn } from "../src";

afterEach(cleanup);

const sw = () => screen.getByRole("switch");
const thumbOf = (el: HTMLElement) => el.querySelector<HTMLElement>("[data-slot=switch-thumb]")!;

function Labelled(props: SwitchProps) {
  return (
    <>
      <Switch id="email-notify" {...props} />
      <label htmlFor="email-notify">Email notifications</label>
    </>
  );
}

describe("Switch role and state", () => {
  it('a <button type="button" role="switch"> with aria-checked; data-state on track and thumb', () => {
    const { rerender } = render(<Labelled checked={false} />);
    const el = screen.getByRole("switch", { name: "Email notifications" });
    expect(el.tagName).toBe("BUTTON");
    expect(el.getAttribute("type")).toBe("button");
    expect(el.getAttribute("aria-checked")).toBe("false");
    expect(el.dataset.state).toBe("unchecked");
    expect(thumbOf(el).dataset.state).toBe("unchecked");
    rerender(<Labelled checked />);
    expect(el.getAttribute("aria-checked")).toBe("true");
    expect(thumbOf(el).dataset.state).toBe("checked");
  });

  it("clicking the label toggles it", async () => {
    const onCheckedChange = vi.fn();
    render(<Labelled onCheckedChange={onCheckedChange} />);
    await userEvent.click(screen.getByText("Email notifications"));
    expect(sw().getAttribute("aria-checked")).toBe("true");
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
  });

  it("help text is linked with aria-describedby", () => {
    render(
      <>
        <Labelled aria-describedby="email-help" />
        <p id="email-help">Replies and mentions, once a day.</p>
      </>,
    );
    expect(sw().getAttribute("aria-describedby")).toBe("email-help");
  });
});

describe("Switch keyboard", () => {
  it("Space and Enter both toggle", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Labelled onCheckedChange={onCheckedChange} />);
    await user.tab();
    expect(document.activeElement).toBe(sw());
    await user.keyboard(" ");
    expect(sw().getAttribute("aria-checked")).toBe("true");
    await user.keyboard("{Enter}");
    expect(sw().getAttribute("aria-checked")).toBe("false");
    expect(onCheckedChange.mock.calls).toEqual([[true], [false]]);
  });

  it("Enter never submits a form; inside a form a hidden checkbox carries name and value", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    const { container } = render(
      <form onSubmit={onSubmit}>
        <Labelled name="digest" value="weekly" defaultChecked />
      </form>,
    );
    sw().focus();
    await user.keyboard("{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(sw().getAttribute("aria-checked")).toBe("false");
    const input = container.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    expect(input.name).toBe("digest");
    expect(input.value).toBe("weekly");
    expect(input.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("Switch disabled and states", () => {
  it("disabled: native disabled, out of the tab order, can't be toggled", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Labelled disabled defaultChecked />
        <button type="button">Next</button>
      </>,
    );
    expect(sw().hasAttribute("disabled")).toBe(true);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Next" }));
    await user.click(sw());
    expect(sw().getAttribute("aria-checked")).toBe("true");
    expect(sw().className).toContain("disabled:bg-bg-subtle");
    expect(sw().className).toContain("disabled:border-border-default");
    expect(thumbOf(sw()).className).toContain("group-disabled/switch:bg-fg-disabled");
  });

  it("track and thumb tokens: border/strong off, primary + primary-text on, dark thumb on", () => {
    render(<Labelled defaultChecked />);
    const cls = sw().className;
    for (const c of [
      "rounded-full",
      "border-border-strong",
      "bg-border-strong",
      "hover-enabled:data-[state=unchecked]:bg-fg-muted",
      "enabled:data-[state=checked]:bg-primary",
      "enabled:data-[state=checked]:border-primary-text",
      "hover-enabled:data-[state=checked]:bg-primary-hover",
      "focus-visible:outline-focus-ring",
      "motion-reduce:transition-none",
    ])
      expect(cls).toContain(c);
    const t = thumbOf(sw()).className;
    for (const c of ["rounded-full", "bg-bg-surface", "group-enabled/switch:data-[state=checked]:bg-switch-thumb-on"])
      expect(t).toContain(c);
    expect(t).toContain("motion-reduce:transition-none");
    // The checked thumb is switch-thumb-on only (not a hard-coded white or surface), no shadow, no icon.
    expect(t).not.toMatch(/data-\[state=checked\]:bg-(white|bg-surface)/);
    expect(t).not.toContain("shadow");
    expect(sw().querySelector("svg")).toBeNull();
  });

  it("has no error state: nothing sets aria-invalid or data-invalid", () => {
    render(<Labelled />);
    expect(sw().hasAttribute("aria-invalid")).toBe(false);
    expect(sw().hasAttribute("data-invalid")).toBe(false);
    expect(sw().className).not.toContain("danger");
  });
});

describe("Switch sizes", () => {
  it.each([
    ["sm", "w-switch-width-sm", "h-switch-sm", "size-switch-thumb-sm"],
    ["md", "w-switch-width-md", "h-switch-md", "size-switch-thumb-md"],
    ["lg", "w-switch-width-lg", "h-switch-lg", "size-switch-thumb-lg"],
  ] as const)("%s: track %s × %s, thumb %s, travel from the tokens", (size, w, h, t) => {
    render(<Labelled size={size} />);
    expect(sw().dataset.size).toBe(size);
    expect(sw().className).toContain(w);
    expect(sw().className).toContain(h);
    const thumb = thumbOf(sw()).className;
    expect(thumb).toContain(t);
    expect(thumb).toContain(
      `data-[state=checked]:translate-x-[calc(var(--switch-width-${size})-var(--switch-thumb-${size})-2*var(--space-2))]`,
    );
    expect(thumb).toContain(`rtl:data-[state=checked]:-translate-x-`);
  });

  it("defaults to md", () => {
    render(<Labelled />);
    expect(sw().className).toContain("w-switch-width-md");
  });

  it("cn resolves switch sizes as one group each", () => {
    expect(cn("w-switch-width-md", "w-switch-width-lg")).toBe("w-switch-width-lg");
    expect(cn("h-switch-md", "h-switch-sm")).toBe("h-switch-sm");
    expect(cn("size-switch-thumb-md", "size-switch-thumb-lg")).toBe("size-switch-thumb-lg");
  });
});

describe("Switch types", () => {
  it("offer no error state and no required", () => {
    const checks = () => (
      <>
        {/* @ts-expect-error a Switch has no error state */}
        <Switch aria-label="x" aria-invalid />
        {/* @ts-expect-error a required choice is a Checkbox */}
        <Switch aria-label="x" required />
        <Switch aria-label="x" disabled defaultChecked />
      </>
    );
    expect(typeof checks).toBe("function");
  });
});
