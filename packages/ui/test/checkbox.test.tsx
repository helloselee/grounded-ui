import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Checkbox, type CheckboxProps, cn } from "../src";

afterEach(cleanup);

const box = () => screen.getByRole("checkbox");

function Labelled(props: CheckboxProps) {
  return (
    <>
      <Checkbox id="terms" {...props} />
      <label htmlFor="terms">I agree to the terms</label>
    </>
  );
}

describe("Checkbox role and state", () => {
  it("role=checkbox with aria-checked false / true / mixed", () => {
    const { rerender } = render(<Checkbox aria-label="Terms" checked={false} />);
    expect(box().getAttribute("aria-checked")).toBe("false");
    expect(box().dataset.state).toBe("unchecked");
    rerender(<Checkbox aria-label="Terms" checked />);
    expect(box().getAttribute("aria-checked")).toBe("true");
    expect(box().dataset.state).toBe("checked");
    rerender(<Checkbox aria-label="Terms" checked="indeterminate" />);
    expect(box().getAttribute("aria-checked")).toBe("mixed");
    expect(box().dataset.state).toBe("indeterminate");
  });

  it("shows Check when checked and Minus when indeterminate (aria-hidden glyphs), nothing when unchecked", () => {
    const { rerender } = render(<Checkbox aria-label="Terms" />);
    expect(box().querySelector("svg")).toBeNull();
    rerender(<Checkbox aria-label="Terms" checked />);
    const [check, minus] = box().querySelectorAll("svg");
    expect(check!.getAttribute("aria-hidden")).toBe("true");
    expect(check!.getAttribute("class")).toContain("lucide-check");
    expect(check!.getAttribute("class")).toContain("group-data-[state=indeterminate]/checkbox:hidden");
    expect(minus!.getAttribute("class")).toContain("lucide-minus");
    expect(minus!.getAttribute("class")).toContain("hidden group-data-[state=indeterminate]/checkbox:block");
  });

  it("the linked label names it and toggles it", async () => {
    render(<Labelled />);
    const b = screen.getByRole("checkbox", { name: "I agree to the terms" });
    await userEvent.click(screen.getByText("I agree to the terms"));
    expect(b.getAttribute("aria-checked")).toBe("true");
  });
});

describe("Checkbox keyboard", () => {
  it("Space toggles; Enter does nothing", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Labelled onCheckedChange={onCheckedChange} />);
    await user.tab();
    expect(document.activeElement).toBe(box());
    await user.keyboard("{Enter}");
    expect(box().getAttribute("aria-checked")).toBe("false");
    expect(onCheckedChange).not.toHaveBeenCalled();
    await user.keyboard(" ");
    expect(box().getAttribute("aria-checked")).toBe("true");
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    await user.keyboard(" ");
    expect(box().getAttribute("aria-checked")).toBe("false");
  });

  it("Enter doesn't submit or toggle inside a form", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Labelled />
      </form>,
    );
    box().focus();
    await user.keyboard("{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(box().getAttribute("aria-checked")).toBe("false");
  });

  it("indeterminate -> checked on Space (and on click)", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Checkbox aria-label="All channels" defaultChecked="indeterminate" onCheckedChange={onCheckedChange} />);
    box().focus();
    await user.keyboard(" ");
    expect(box().getAttribute("aria-checked")).toBe("true");
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    cleanup();
    render(<Checkbox aria-label="All channels" defaultChecked="indeterminate" />);
    await user.click(box());
    expect(box().getAttribute("aria-checked")).toBe("true");
  });

  it("a controlled parent stays mixed until the code changes it", async () => {
    function Parent() {
      const [checked, setChecked] = React.useState<boolean | "indeterminate">("indeterminate");
      return <Checkbox aria-label="All channels" checked={checked} onCheckedChange={setChecked} />;
    }
    render(<Parent />);
    await userEvent.click(box());
    expect(box().getAttribute("aria-checked")).toBe("true");
  });
});

describe("Checkbox disabled, invalid, required", () => {
  it("disabled: native disabled, out of the tab order, can't be toggled", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Checkbox aria-label="SMS" disabled defaultChecked />
        <button type="button">Next</button>
      </>,
    );
    expect(box().hasAttribute("disabled")).toBe(true);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Next" }));
    await user.click(box());
    expect(box().getAttribute("aria-checked")).toBe("true");
    expect(box().className).toContain("disabled:bg-bg-subtle");
    expect(box().className).toContain("disabled:text-fg-disabled");
  });

  it("aria-invalid: danger border hook, error described", () => {
    render(
      <>
        <Checkbox aria-label="Terms" aria-invalid aria-describedby="terms-error" />
        <p id="terms-error">Accept the terms to continue.</p>
      </>,
    );
    expect(box().getAttribute("aria-invalid")).toBe("true");
    expect(box().hasAttribute("data-invalid")).toBe(true);
    expect(box().className).toContain("data-invalid:border-danger");
    expect(box().getAttribute("aria-describedby")).toBe("terms-error");
  });

  it("required sets aria-required; inside a form a hidden native checkbox carries name/value/required", () => {
    const { container } = render(
      <form>
        <Checkbox aria-label="Email" name="notify" value="email" required defaultChecked />
      </form>,
    );
    expect(box().getAttribute("aria-required")).toBe("true");
    const input = container.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    expect(input.name).toBe("notify");
    expect(input.value).toBe("email");
    expect(input.required).toBe(true);
    expect(input.checked).toBe(true);
    expect(input.getAttribute("aria-hidden")).toBe("true");
  });

  it("checked tokens: primary fill, primary-text border, primary-foreground glyph, hover primary-hover", () => {
    render(<Checkbox aria-label="Terms" defaultChecked />);
    const cls = box().className;
    for (const c of [
      "border-border-strong",
      "bg-bg-surface",
      "text-primary-foreground",
      "enabled:data-[state=checked]:bg-primary",
      "enabled:not-data-invalid:data-[state=checked]:border-primary-text",
      "hover-enabled:data-[state=checked]:bg-primary-hover",
      "hover-enabled:data-[state=unchecked]:not-data-invalid:border-fg-muted",
      "enabled:data-[state=indeterminate]:bg-primary",
      "focus-visible:outline-focus-ring",
      "rounded-sm",
    ])
      expect(cls).toContain(c);
  });
});

describe("Checkbox sizes", () => {
  it.each([
    ["sm", "size-checkbox-sm", "size-checkbox-glyph-sm"],
    ["md", "size-checkbox-md", "size-checkbox-glyph-md"],
    ["lg", "size-checkbox-lg", "size-checkbox-glyph-lg"],
  ] as const)("%s: box %s, glyph %s", (size, boxClass, glyphClass) => {
    render(<Checkbox aria-label="Terms" size={size} defaultChecked />);
    expect(box().dataset.size).toBe(size);
    expect(box().className).toContain(boxClass);
    for (const svg of box().querySelectorAll("svg")) expect(svg.getAttribute("class")).toContain(glyphClass);
  });

  it("defaults to md (16px box, 14px glyph)", () => {
    render(<Checkbox aria-label="Terms" />);
    expect(box().dataset.size).toBe("md");
    expect(box().className).toContain("size-checkbox-md");
  });

  it("cn resolves checkbox sizes as one group", () => {
    expect(cn("size-checkbox-md", "size-checkbox-lg")).toBe("size-checkbox-lg");
  });
});

describe("Checkbox types", () => {
  it("reject disabled + aria-invalid", () => {
    const checks = () => (
      <>
        {/* @ts-expect-error a disabled box can't be invalid */}
        <Checkbox aria-label="x" disabled aria-invalid />
        <Checkbox aria-label="x" disabled aria-invalid={false} />
      </>
    );
    expect(typeof checks).toBe("function");
  });
});
