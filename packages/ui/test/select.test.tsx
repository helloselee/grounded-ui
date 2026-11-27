import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Field,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  type SelectProps,
  SelectSeparator,
  SelectTrigger,
  type SelectTriggerProps,
  SelectValue,
} from "../src";

afterEach(cleanup);

function Country({ trigger, ...props }: Partial<SelectProps> & { trigger?: Omit<SelectTriggerProps, "children"> }) {
  return (
    <Select {...(props as SelectProps)}>
      <SelectTrigger {...trigger}>
        <SelectValue placeholder="Choose a country" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Europe</SelectLabel>
          <SelectItem value="de">Germany</SelectItem>
          <SelectItem value="fr" disabled>
            France
          </SelectItem>
          <SelectItem value="nl">Netherlands</SelectItem>
        </SelectGroup>
        <SelectSeparator />
        <SelectItem value="jp">Japan</SelectItem>
      </SelectContent>
    </Select>
  );
}

/** While the list is open, Radix hides the rest of the page from assistive tech, so query hidden elements too. */
const trigger = () => screen.getByRole("combobox", { hidden: true });

describe("Select inside Field", () => {
  it("label for -> trigger; help id in aria-describedby; required on the trigger", () => {
    render(
      <Field label="Country" required description="Where the invoice is issued.">
        <Country />
      </Field>,
    );
    const t = screen.getByRole("combobox", { name: "Country" });
    expect(t.tagName).toBe("BUTTON");
    const help = screen.getByText("Where the invoice is issued.");
    expect(t.getAttribute("aria-describedby")).toBe(help.id);
    expect(t.getAttribute("aria-required")).toBe("true");
    expect(t.hasAttribute("aria-invalid")).toBe(false);
    expect(t.hasAttribute("data-invalid")).toBe(false);
  });

  it("error: aria-invalid + danger hook on the trigger, describedby points at the error only", () => {
    render(
      <Field label="Country" description="Where the invoice is issued." errorMessage="Choose a country.">
        <Country />
      </Field>,
    );
    const t = screen.getByRole("combobox", { name: "Country" });
    expect(t.getAttribute("aria-invalid")).toBe("true");
    expect(t.hasAttribute("data-invalid")).toBe(true);
    expect(t.getAttribute("aria-describedby")).toBe(screen.getByText("Choose a country.").id);
  });

  it("disabled: native disabled on the trigger, out of the tab order", async () => {
    render(
      <>
        <Field label="Country" disabled description="Locked.">
          <Country defaultValue="de" />
        </Field>
        <button type="button">Next</button>
      </>,
    );
    const t = screen.getByRole("combobox", { name: "Country" });
    expect(t.hasAttribute("disabled")).toBe(true);
    expect(t.hasAttribute("data-disabled")).toBe(true);
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Next" }));
  });

  it("a prop set directly on SelectTrigger wins over the value from Select / Field", () => {
    render(
      <Field label="Country" description="Help text." errorMessage="Choose a country.">
        <Country trigger={{ id: "own", "aria-describedby": "own-hint", "aria-invalid": false }} />
      </Field>,
    );
    const t = trigger();
    expect(t.id).toBe("own");
    expect(t.getAttribute("aria-describedby")).toBe("own-hint");
    expect(t.hasAttribute("aria-invalid")).toBe(false);
  });

  it("Select root forwards id / aria-describedby / aria-invalid without Field", () => {
    render(<Country id="c" aria-describedby="c-hint" aria-invalid />);
    const t = trigger();
    expect(t.id).toBe("c");
    expect(t.getAttribute("aria-describedby")).toBe("c-hint");
    expect(t.getAttribute("aria-invalid")).toBe("true");
  });
});

describe("Select keyboard (Radix)", () => {
  it.each([
    ["Enter", "{Enter}"],
    ["Space", " "],
    ["ArrowDown", "{ArrowDown}"],
  ])("%s opens the list from the focused trigger", async (_, key) => {
    const user = userEvent.setup();
    render(<Country aria-label="Country" />);
    trigger().focus();
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    await user.keyboard(key);
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("listbox")).toBeTruthy();
    expect(screen.getAllByRole("option")).toHaveLength(4);
  });

  it("arrows move the highlight and skip disabled items; Enter selects and closes; focus returns", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Country onValueChange={onValueChange} />);
    trigger().focus();
    await user.keyboard("{Enter}");
    const first = screen.getByRole("option", { name: "Germany" });
    expect(document.activeElement).toBe(first);
    expect(first.hasAttribute("data-highlighted")).toBe(true);
    await user.keyboard("{ArrowDown}");
    // France is disabled: skipped, never highlighted.
    expect(document.activeElement).toBe(screen.getByRole("option", { name: "Netherlands" }));
    expect(screen.getByRole("option", { name: "France" }).hasAttribute("data-highlighted")).toBe(false);
    expect(screen.getByRole("option", { name: "France" }).getAttribute("aria-disabled")).toBe("true");
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("nl");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(trigger().textContent).toContain("Netherlands");
    expect(document.activeElement).toBe(trigger());
  });

  it("Escape closes without changing the value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Country defaultValue="de" onValueChange={onValueChange} />);
    trigger().focus();
    await user.keyboard("{Enter}");
    // Opens on the selected item, which shows the check.
    const selected = screen.getByRole("option", { name: "Germany" });
    expect(document.activeElement).toBe(selected);
    expect(selected.getAttribute("aria-selected")).toBe("true");
    expect(selected.querySelector("svg[aria-hidden='true']")).not.toBeNull();
    await user.keyboard("{ArrowDown}{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger().textContent).toContain("Germany");
    expect(document.activeElement).toBe(trigger());
  });

  it("End / Home go to the last / first enabled item", async () => {
    const user = userEvent.setup();
    render(<Country />);
    trigger().focus();
    await user.keyboard("{Enter}{End}");
    expect(document.activeElement).toBe(screen.getByRole("option", { name: "Japan" }));
    await user.keyboard("{Home}");
    expect(document.activeElement).toBe(screen.getByRole("option", { name: "Germany" }));
  });

  it("pointer: an item is selected on release", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Country onValueChange={onValueChange} />);
    await user.click(trigger());
    await user.click(screen.getByRole("option", { name: "Japan" }));
    expect(onValueChange).toHaveBeenCalledWith("jp");
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});

describe("Select sizes and states", () => {
  it.each([
    ["sm", "h-control-sm", "text-body-sm", "px-8"],
    ["md", "h-control-md", "text-body-md", "px-12"],
    ["lg", "h-control-lg", "text-body-lg", "px-16"],
  ] as const)("%s: trigger and items share the control height and text", async (size, height, text, px) => {
    const user = userEvent.setup();
    render(<Country trigger={{ size }} />);
    const t = trigger();
    expect(t.dataset.size).toBe(size);
    expect(t.className).toContain(height);
    expect(t.className).toContain(text);
    expect(t.className).toContain(px);
    t.focus();
    await user.keyboard("{Enter}");
    const option = screen.getByRole("option", { name: "Germany" });
    expect(option.className).toContain(height);
    expect(option.className).toContain(text);
  });

  it("the value truncates to one line inside a wrapper (Radix's Value drops className)", () => {
    render(<Country defaultValue="nl" />);
    const value = trigger().querySelector<HTMLElement>("[data-slot=select-value]")!;
    expect(value.className).toContain("truncate");
    expect(value.className).toContain("min-w-0");
    expect(value.textContent).toBe("Netherlands");
  });

  it("defaults to md with the placeholder (fg/muted) and the chevron (aria-hidden)", () => {
    render(<Country />);
    const t = trigger();
    expect(t.dataset.size).toBe("md");
    expect(t.hasAttribute("data-placeholder")).toBe(true);
    expect(t.className).toContain("data-placeholder:text-fg-muted");
    expect(t.textContent).toContain("Choose a country");
    expect(t.querySelector("svg[aria-hidden='true']")).not.toBeNull();
  });

  it("uses the Input control box: border/strong, hover fg/muted, danger when invalid, open = hover border", () => {
    render(<Country aria-invalid />);
    const cls = trigger().className;
    for (const c of [
      "border-border-strong",
      "bg-bg-surface",
      "hover:border-fg-muted",
      "data-invalid:border-danger",
      "data-[state=open]:border-fg-muted",
      "data-invalid:data-[state=open]:border-danger",
      "focus-visible:outline-focus-ring",
      "data-disabled:bg-bg-subtle",
    ])
      expect(cls).toContain(c);
  });

  it("disabled wins over an invalid trigger prop (a disabled field can't be corrected)", () => {
    render(<Country disabled trigger={{ "aria-invalid": true }} />);
    expect(trigger().hasAttribute("aria-invalid")).toBe(false);
    expect(trigger().hasAttribute("data-invalid")).toBe(false);
  });

  it("content: popper below the trigger, border + shadow-md, highlight in bg/skeleton", async () => {
    const user = userEvent.setup();
    render(<Country />);
    trigger().focus();
    await user.keyboard("{Enter}");
    const listbox = screen.getByRole("listbox");
    const content = listbox.closest<HTMLElement>("[data-slot=select-content]")!;
    expect(content.dataset.side).toBe("bottom");
    expect(content.dataset.align).toBe("start");
    for (const c of [
      "border-border-default",
      "bg-bg-surface",
      "shadow-md",
      "rounded-md",
      "min-w-(--radix-select-trigger-width)",
      "max-h-(--radix-select-content-available-height)",
      "animate-fade-in",
      "motion-reduce:animate-none",
    ])
      expect(content.className).toContain(c);
    expect(within(listbox).getByText("Europe").className).toContain("text-label-sm");
    expect(screen.getByRole("option", { name: "Germany" }).className).toContain("data-highlighted:bg-bg-skeleton");
  });

  it("inside a form, the hidden native select carries name and required", () => {
    const { container } = render(
      <form>
        <Country name="country" required defaultValue="jp" />
      </form>,
    );
    const native = container.querySelector("select")!;
    expect(native.getAttribute("name")).toBe("country");
    expect(native.required).toBe(true);
    expect(native.value).toBe("jp");
  });

  it("typeahead on the closed trigger changes the value without opening", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Country onValueChange={onValueChange} />);
    trigger().focus();
    await user.keyboard("j");
    expect(onValueChange).toHaveBeenCalledWith("jp");
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});

describe("Select types", () => {
  it("reject invalid combinations", () => {
    // These only need to compile (or fail to); nothing is rendered.
    const checks = () => (
      <>
        {/* @ts-expect-error a disabled Select can't be invalid */}
        <Select disabled aria-invalid />
        <Select>
          <SelectContent>
            {/* @ts-expect-error "" is reserved by Radix for "no value" */}
            <SelectItem value="">None</SelectItem>
            {/* @ts-expect-error non-text children need a textValue for typeahead */}
            <SelectItem value="de">
              <b>Germany</b>
            </SelectItem>
            <SelectItem value="fr" textValue="France">
              <b>France</b>
            </SelectItem>
          </SelectContent>
        </Select>
      </>
    );
    expect(typeof checks).toBe("function");
  });
});
