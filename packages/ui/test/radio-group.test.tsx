import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RadioGroup, RadioGroupItem, type RadioGroupProps, cn } from "../src";

afterEach(cleanup);

const radio = (name: string) => screen.getByRole("radio", { name });
const group = () => screen.getByRole("radiogroup");

const SPEEDS = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "pickup", label: "Pickup" },
] as const;

/** A labelled group with a visible legend-like label (aria-labelledby). */
function Speeds({ disabledItem, ...props }: RadioGroupProps & { disabledItem?: string }) {
  return (
    <>
      <span id="speed-label">Shipping speed</span>
      <RadioGroup aria-labelledby="speed-label" {...props}>
        {SPEEDS.map((s) => (
          <div key={s.value}>
            <RadioGroupItem id={`speed-${s.value}`} value={s.value} disabled={s.value === disabledItem} />
            <label htmlFor={`speed-${s.value}`}>{s.label}</label>
          </div>
        ))}
      </RadioGroup>
      <button type="button">Next</button>
    </>
  );
}

describe("RadioGroup roles and state", () => {
  it("role=radiogroup named by aria-labelledby; items role=radio with aria-checked", () => {
    render(<Speeds defaultValue="express" />);
    expect(screen.getByRole("radiogroup", { name: "Shipping speed" })).toBeTruthy();
    expect(radio("Standard").getAttribute("aria-checked")).toBe("false");
    expect(radio("Express").getAttribute("aria-checked")).toBe("true");
    expect(radio("Express").dataset.state).toBe("checked");
    expect(radio("Standard").dataset.state).toBe("unchecked");
  });

  it("the checked dot is an aria-hidden <span>, not an icon, and only renders when checked", () => {
    render(<Speeds defaultValue="express" />);
    expect(radio("Standard").querySelector("[data-slot=radio-group-dot]")).toBeNull();
    const dot = radio("Express").querySelector("[data-slot=radio-group-dot]")!;
    expect(dot.tagName).toBe("SPAN");
    expect(dot.getAttribute("aria-hidden")).toBe("true");
    expect(radio("Express").querySelector("svg")).toBeNull();
    for (const c of ["rounded-full", "bg-primary", "border-primary-text", "group-hover-enabled/radio:bg-primary-hover"])
      expect(dot.getAttribute("class")).toContain(c);
  });

  it("clicking a label checks its item; clicking the checked item keeps it checked", async () => {
    const onValueChange = vi.fn();
    render(<Speeds onValueChange={onValueChange} />);
    await userEvent.click(screen.getByText("Express"));
    expect(radio("Express").getAttribute("aria-checked")).toBe("true");
    expect(onValueChange).toHaveBeenLastCalledWith("express");
    await userEvent.click(radio("Express"));
    expect(radio("Express").getAttribute("aria-checked")).toBe("true");
  });
});

/**
 * Radix moves roving focus in a timeout and checks the item on focus only while the arrow key is still down. A real
 * keyup comes long after that timeout; user-event's comes at once, so hold the key over one tick.
 */
async function arrow(user: ReturnType<typeof userEvent.setup>, key: string) {
  await user.keyboard(`{${key}>}`);
  await new Promise((r) => setTimeout(r, 0));
  await user.keyboard(`{/${key}}`);
}

describe("RadioGroup keyboard (Radix roving focus)", () => {
  it("one tab stop: Tab enters on the checked item, the next Tab leaves the group", async () => {
    const user = userEvent.setup();
    render(<Speeds defaultValue="express" />);
    await user.tab();
    expect(document.activeElement).toBe(radio("Express"));
    expect(radio("Standard").tabIndex).toBe(-1);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Next" }));
  });

  it("with nothing checked, Tab enters on the first enabled item", async () => {
    const user = userEvent.setup();
    render(<Speeds />);
    await user.tab();
    expect(document.activeElement).toBe(radio("Standard"));
  });

  it("arrow keys move focus and check, wrap, and skip disabled items", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Speeds defaultValue="standard" disabledItem="express" onValueChange={onValueChange} />);
    await user.tab();
    await arrow(user, "ArrowDown");
    expect(document.activeElement).toBe(radio("Pickup"));
    expect(radio("Pickup").getAttribute("aria-checked")).toBe("true");
    expect(onValueChange).toHaveBeenLastCalledWith("pickup");
    await arrow(user, "ArrowDown"); // wraps to the first
    expect(document.activeElement).toBe(radio("Standard"));
    expect(radio("Standard").getAttribute("aria-checked")).toBe("true");
    await arrow(user, "ArrowUp");
    expect(document.activeElement).toBe(radio("Pickup"));
    await arrow(user, "ArrowLeft");
    expect(document.activeElement).toBe(radio("Standard"));
    await arrow(user, "ArrowRight");
    expect(document.activeElement).toBe(radio("Pickup"));
  });

  it('orientation="vertical": only Up / Down move', async () => {
    const user = userEvent.setup();
    render(<Speeds defaultValue="standard" orientation="vertical" />);
    await user.tab();
    await arrow(user, "ArrowRight");
    expect(document.activeElement).toBe(radio("Standard"));
    await arrow(user, "ArrowDown");
    expect(document.activeElement).toBe(radio("Express"));
  });

  it("Space checks the focused item; Enter does nothing and doesn't submit", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Speeds />
      </form>,
    );
    await user.tab();
    expect(document.activeElement).toBe(radio("Standard"));
    await user.keyboard("{Enter}");
    expect(radio("Standard").getAttribute("aria-checked")).toBe("false");
    expect(onSubmit).not.toHaveBeenCalled();
    await user.keyboard(" ");
    expect(radio("Standard").getAttribute("aria-checked")).toBe("true");
  });
});

describe("RadioGroup disabled, invalid, required, forms", () => {
  it("disabled group: every item disabled, out of the tab order", async () => {
    const user = userEvent.setup();
    render(<Speeds disabled defaultValue="standard" />);
    for (const s of SPEEDS) expect(radio(s.label).hasAttribute("disabled")).toBe(true);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Next" }));
    const dot = radio("Standard").querySelector("[data-slot=radio-group-dot]")!;
    expect(dot.getAttribute("class")).toContain("group-disabled/radio:bg-fg-disabled");
    expect(radio("Standard").className).toContain("disabled:bg-bg-subtle");
    expect(radio("Standard").className).toContain("disabled:border-border-default");
  });

  it("a disabled item stays visible and is announced as unavailable", () => {
    render(<Speeds disabledItem="pickup" />);
    expect(radio("Pickup").hasAttribute("disabled")).toBe(true);
    expect(radio("Express").hasAttribute("disabled")).toBe(false);
  });

  it("aria-invalid lives on the group and reaches every item through context", () => {
    render(
      <>
        <Speeds aria-invalid aria-describedby="speed-error" />
        <p id="speed-error">Choose a shipping speed.</p>
      </>,
    );
    expect(group().getAttribute("aria-invalid")).toBe("true");
    expect(group().getAttribute("aria-describedby")).toBe("speed-error");
    for (const s of SPEEDS) {
      expect(radio(s.label).hasAttribute("data-invalid")).toBe(true);
      expect(radio(s.label).hasAttribute("aria-invalid")).toBe(false);
      expect(radio(s.label).className).toContain("data-invalid:border-danger");
    }
  });

  it("aria-invalid={false} sets nothing", () => {
    render(<Speeds aria-invalid={false} />);
    expect(group().hasAttribute("aria-invalid")).toBe(false);
    expect(radio("Standard").hasAttribute("data-invalid")).toBe(false);
  });

  it("required sets aria-required; inside a form hidden native radios carry name, value and required", () => {
    const { container } = render(
      <form>
        <Speeds name="shipping" required defaultValue="express" />
      </form>,
    );
    expect(group().getAttribute("aria-required")).toBe("true");
    const inputs = [...container.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    expect(inputs.map((i) => i.value)).toEqual(["standard", "express", "pickup"]);
    for (const i of inputs) {
      expect(i.name).toBe("shipping");
      expect(i.required).toBe(true);
      expect(i.getAttribute("aria-hidden")).toBe("true");
    }
    expect(inputs.find((i) => i.checked)?.value).toBe("express");
  });

  it("state tokens: surface + border/strong, hover fg/muted, checked primary-text border, focus ring", () => {
    render(<Speeds defaultValue="express" />);
    const cls = radio("Express").className;
    for (const c of [
      "rounded-full",
      "border-border-strong",
      "bg-bg-surface",
      "hover-enabled:data-[state=unchecked]:not-data-invalid:border-fg-muted",
      "enabled:not-data-invalid:data-[state=checked]:border-primary-text",
      "focus-visible:outline-focus-ring",
      "transition-colors",
      "motion-reduce:transition-none",
    ])
      expect(cls).toContain(c);
    // The checked box keeps bg/surface (the dot carries the primary fill, not the box).
    expect(cls).not.toMatch(/(^|\s)(enabled:)?data-\[state=checked\]:bg-primary/);
  });
});

describe("RadioGroup sizes", () => {
  it.each([
    ["sm", "size-radio-sm", "size-radio-dot-sm", "gap-8"],
    ["md", "size-radio-md", "size-radio-dot-md", "gap-8"],
    ["lg", "size-radio-lg", "size-radio-dot-lg", "gap-12"],
  ] as const)("%s: box %s, dot %s, stack %s", (size, boxClass, dotClass, gapClass) => {
    render(<Speeds size={size} defaultValue="standard" />);
    expect(group().dataset.size).toBe(size);
    expect(group().className).toContain(gapClass);
    for (const s of SPEEDS) {
      expect(radio(s.label).dataset.size).toBe(size);
      expect(radio(s.label).className).toContain(boxClass);
    }
    expect(radio("Standard").querySelector("[data-slot=radio-group-dot]")!.getAttribute("class")).toContain(dotClass);
  });

  it("defaults to md", () => {
    render(<Speeds />);
    expect(radio("Standard").className).toContain("size-radio-md");
  });

  it("cn resolves radio sizes as one group", () => {
    expect(cn("size-radio-md", "size-radio-lg")).toBe("size-radio-lg");
    expect(cn("size-radio-dot-md", "size-radio-dot-sm")).toBe("size-radio-dot-sm");
  });

  it("an item outside a RadioGroup throws", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<RadioGroupItem value="x" aria-label="x" />)).toThrow(/inside <RadioGroup>/);
    vi.restoreAllMocks();
  });
});

describe("RadioGroup types", () => {
  it("reject disabled + aria-invalid, value='' and per-item size / invalid", () => {
    const checks = () => (
      <>
        {/* @ts-expect-error a disabled group can't be invalid */}
        <RadioGroup aria-label="x" disabled aria-invalid />
        <RadioGroup aria-label="x" disabled aria-invalid={false} />
        <RadioGroup aria-label="x">
          {/* @ts-expect-error Radix reserves "" for "nothing checked" */}
          <RadioGroupItem value="" />
          {/* @ts-expect-error size is set once on the group */}
          <RadioGroupItem value="a" size="lg" />
          {/* @ts-expect-error aria-invalid is set once on the group */}
          <RadioGroupItem value="b" aria-invalid />
          {/* @ts-expect-error required belongs to the group */}
          <RadioGroupItem value="c" required />
        </RadioGroup>
      </>
    );
    expect(typeof checks).toBe("function");
  });
});
