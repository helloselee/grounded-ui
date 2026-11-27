import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Checkbox,
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Input,
  RadioGroup,
  RadioGroupItem,
  Switch,
} from "../src";

afterEach(cleanup);

const describedText = (el: Element) =>
  (el.getAttribute("aria-describedby") ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent);

/** Every element whose aria-describedby lists the id. */
const describing = (id: string) =>
  [...document.querySelectorAll("[aria-describedby]")].filter((el) =>
    (el.getAttribute("aria-describedby") ?? "").split(/\s+/).includes(id),
  );

describe("Field orientation=horizontal with a Checkbox", () => {
  it("control left, label right; label for, id, describedby (help), required, disabled", () => {
    render(
      <Field orientation="horizontal" label="I agree to the terms" required description="You can read them first.">
        <Checkbox id="terms" />
      </Field>,
    );
    const box = screen.getByRole("checkbox", { name: "I agree to the terms" });
    const field = box.closest("[data-slot=field]")!;
    expect(field.getAttribute("data-orientation")).toBe("horizontal");
    const [control, content] = [...field.children];
    expect(control!.contains(box)).toBe(true);
    expect(control!.className).toContain("h-lh");
    expect(content!.getAttribute("data-slot")).toBe("field-content");
    expect(content!.querySelector('label[for="terms"]')).toBeTruthy();
    // Help sits under the label, inside the same column (so it is indented to the label start).
    expect(content!.querySelector("#terms-help")?.textContent).toBe("You can read them first.");
    expect(box.getAttribute("aria-describedby")).toBe("terms-help");
    expect(box.getAttribute("aria-required")).toBe("true");
    expect(screen.getByText("*").getAttribute("aria-hidden")).toBe("true");
  });

  it("error replaces help, sets aria-invalid; FieldError has no role=alert", () => {
    render(
      <Field
        orientation="horizontal"
        label="I agree to the terms"
        description="Read them."
        errorMessage="Accept the terms."
      >
        <Checkbox id="terms" />
      </Field>,
    );
    const box = screen.getByRole("checkbox");
    expect(box.getAttribute("aria-invalid")).toBe("true");
    expect(box.getAttribute("aria-describedby")).toBe("terms-error");
    expect(document.getElementById("terms-help")).toBeNull();
    const error = document.getElementById("terms-error")!;
    expect(error.getAttribute("role")).toBeNull();
    expect(error.getAttribute("aria-live")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(error.className).toContain("text-danger-text");
  });

  it("clicking the label toggles the box; label is body text in the control's size", async () => {
    render(
      <Field orientation="horizontal" label="Remember me">
        <Checkbox size="lg" />
      </Field>,
    );
    await userEvent.click(screen.getByText("Remember me"));
    expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe("true");
    const label = screen.getByText("Remember me");
    expect(label.className).toContain("text-body-lg");
    expect(label.className).not.toContain("text-label-md");
    expect(label.closest("[data-slot=field]")!.className).toContain("gap-8");
  });

  it.each([
    ["sm", "gap-6", "text-body-sm"],
    ["md", "gap-8", "text-body-md"],
    ["lg", "gap-8", "text-body-lg"],
  ] as const)("%s control: gap %s, label %s", (size, gap, text) => {
    render(
      <Field orientation="horizontal" label="Label">
        <Switch size={size} />
      </Field>,
    );
    const field = screen.getByRole("switch").closest("[data-slot=field]")!;
    expect(field.className).toContain(gap);
    expect(screen.getByText("Label").className).toContain(text);
  });

  it("disabled: native disabled, label fg/muted, help fg/disabled", () => {
    render(
      <Field orientation="horizontal" label="SMS" description="Not on your plan." disabled>
        <Checkbox />
      </Field>,
    );
    expect(screen.getByRole("checkbox", { name: "SMS" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByText("SMS").className).toContain("text-fg-muted");
    expect(screen.getByText("Not on your plan.").className).toContain("text-fg-disabled");
  });
});

describe("Field orientation=horizontal with a RadioGroupItem", () => {
  it("wires id, label for, describedby and disabled; reads the group's size", () => {
    render(
      <RadioGroup aria-label="Shipping" size="sm">
        <Field orientation="horizontal" label="Pickup" description="Not available for this address." disabled>
          <RadioGroupItem value="pickup" id="pickup" />
        </Field>
        <Field orientation="horizontal" label="Standard">
          <RadioGroupItem value="standard" />
        </Field>
      </RadioGroup>,
    );
    const pickup = screen.getByRole("radio", { name: "Pickup" });
    expect(pickup.hasAttribute("disabled")).toBe(true);
    expect(describedText(pickup)).toEqual(["Not available for this address."]);
    expect(pickup.hasAttribute("aria-invalid")).toBe(false);
    expect(pickup.hasAttribute("required")).toBe(false);
    expect(screen.getByText("Pickup").className).toContain("text-body-sm");
    expect(pickup.closest("[data-slot=field]")!.className).toContain("gap-6");
    expect(screen.getByRole("radio", { name: "Standard" }).id).toMatch(/^field/);
  });

  it("rejects errorMessage and required on an item's Field", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    for (const extra of [{ errorMessage: "x" }, { required: true }])
      expect(() =>
        render(
          <RadioGroup aria-label="x">
            <Field orientation="horizontal" label="A" {...extra}>
              <RadioGroupItem value="a" />
            </Field>
          </RadioGroup>,
        ),
      ).toThrow(/no errorMessage or required/);
    vi.restoreAllMocks();
  });
});

describe("Field orientation=horizontal with a Switch", () => {
  it("wires id, label for and help; a failed-save error is described but sets no aria-invalid", async () => {
    const { rerender } = render(
      <Field orientation="horizontal" label="Email notifications" description="Replies and mentions, once a day.">
        <Switch id="email" />
      </Field>,
    );
    const sw = screen.getByRole("switch", { name: "Email notifications" });
    expect(describedText(sw)).toEqual(["Replies and mentions, once a day."]);
    await userEvent.click(screen.getByText("Email notifications"));
    expect(sw.getAttribute("aria-checked")).toBe("true");
    rerender(
      <Field
        orientation="horizontal"
        label="Email notifications"
        description="Replies and mentions, once a day."
        errorMessage="Couldn't turn on email notifications. Try again."
      >
        <Switch id="email" />
      </Field>,
    );
    expect(describedText(sw)).toEqual(["Couldn't turn on email notifications. Try again."]);
    expect(sw.hasAttribute("aria-invalid")).toBe(false);
    expect(sw.hasAttribute("data-invalid")).toBe(false);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("rejects required", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        <Field orientation="horizontal" label="A" required>
          <Switch />
        </Field>,
      ),
    ).toThrow(/can't be required/);
    vi.restoreAllMocks();
  });
});

describe("Field orientation checks", () => {
  it("rejects a text control in horizontal and a choice control in vertical", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        <Field orientation="horizontal" label="Name">
          <Input />
        </Field>,
      ),
    ).toThrow(/takes Checkbox, RadioGroupItem or Switch/);
    expect(() =>
      render(
        <Field label="Terms">
          <Checkbox />
        </Field>,
      ),
    ).toThrow(/needs orientation="horizontal"/);
    vi.restoreAllMocks();
  });

  it("vertical (default) is unchanged: label/md above the control, data-orientation=vertical", () => {
    render(
      <Field label="Full name" description="As shown on your ID.">
        <Input id="name" />
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Full name" });
    const field = input.closest("[data-slot=field]")!;
    expect(field.getAttribute("data-orientation")).toBe("vertical");
    expect(screen.getByText("Full name").className).toContain("text-label-md");
    expect(document.querySelector("[data-slot=field-help]")?.id).toBe("name-help");
  });

  it("types: labelAccessory is not allowed in horizontal", () => {
    const checks = () => (
      <>
        {/* @ts-expect-error labelAccessory is vertical only */}
        <Field orientation="horizontal" label="A" labelAccessory={<span />}>
          <Checkbox />
        </Field>
        {/* @ts-expect-error help needs the label prop (composition sets its own FieldDescription) */}
        <Field orientation="horizontal" description="x">
          <Switch />
        </Field>
      </>
    );
    expect(typeof checks).toBe("function");
  });
});

describe("Field composition (settings row)", () => {
  it("children in order: FieldContent first, Switch last at the row end; ids set by hand", () => {
    render(
      <Field orientation="horizontal">
        <FieldContent>
          <FieldLabel htmlFor="digest">Weekly digest</FieldLabel>
          <FieldDescription id="digest-help">A summary every Monday.</FieldDescription>
        </FieldContent>
        <Switch id="digest" aria-describedby="digest-help" />
      </Field>,
    );
    const sw = screen.getByRole("switch", { name: "Weekly digest" });
    expect(describedText(sw)).toEqual(["A summary every Monday."]);
    const field = sw.closest("[data-slot=field]")!;
    const [content, control] = [...field.children];
    expect(content!.getAttribute("data-slot")).toBe("field-content");
    expect(content!.className).toContain("flex-1");
    expect(control!.contains(sw)).toBe(true);
    expect(control!.className).toContain("h-lh");
    expect(screen.getByText("Weekly digest").className).toContain("text-body-md");
  });

  it("disabled mutes the parts and disables the control", () => {
    render(
      <Field orientation="horizontal" disabled>
        <FieldContent>
          <FieldLabel htmlFor="d">Weekly digest</FieldLabel>
          <FieldDescription>A summary every Monday.</FieldDescription>
        </FieldContent>
        <Switch id="d" />
      </Field>,
    );
    expect(screen.getByRole("switch").hasAttribute("disabled")).toBe(true);
    expect(screen.getByText("Weekly digest").className).toContain("text-fg-muted");
    expect(screen.getByText("A summary every Monday.").className).toContain("text-fg-disabled");
  });
});

describe("FieldSet + FieldLegend", () => {
  function Channels({ error, disabled }: { error?: string; disabled?: boolean }) {
    return (
      <FieldSet disabled={disabled}>
        <FieldLegend>Notify me by</FieldLegend>
        <FieldDescription>We only send what you pick.</FieldDescription>
        <FieldGroup>
          <Field orientation="horizontal" label="Email">
            <Checkbox name="notify" value="email" />
          </Field>
          <Field orientation="horizontal" label="SMS" description="Costs extra.">
            <Checkbox name="notify" value="sms" />
          </Field>
        </FieldGroup>
        {error ? <FieldError>{error}</FieldError> : null}
      </FieldSet>
    );
  }

  it("a native fieldset named by its legend, described by its description (and error)", () => {
    const { rerender } = render(<Channels />);
    const group = screen.getByRole("group", { name: "Notify me by" });
    expect(group.tagName).toBe("FIELDSET");
    expect(describedText(group)).toEqual(["We only send what you pick."]);
    rerender(<Channels error="Pick at least one channel." />);
    expect(describedText(group)).toEqual(["We only send what you pick.", "Pick at least one channel."]);
    expect(screen.queryByRole("alert")).toBeNull();
    // The group error flags every box; each box keeps only its own help in its describedby.
    for (const name of ["Email", "SMS"])
      expect(screen.getByRole("checkbox", { name }).getAttribute("aria-invalid")).toBe("true");
    expect(describedText(screen.getByRole("checkbox", { name: "SMS" }))).toEqual(["Costs extra."]);
    rerender(<Channels />);
    expect(screen.getByRole("checkbox", { name: "Email" }).hasAttribute("aria-invalid")).toBe(false);
  });

  it("with no group-role element inside, the description and error are wired once, on the fieldset", () => {
    render(
      <FieldSet>
        <FieldLegend>Notify me by</FieldLegend>
        <FieldDescription id="notify-help">We only send what you pick.</FieldDescription>
        <FieldGroup>
          <Field orientation="horizontal" label="Email">
            <Checkbox name="notify" value="email" />
          </Field>
          <Field orientation="horizontal" label="SMS">
            <Checkbox name="notify" value="sms" />
          </Field>
        </FieldGroup>
        <FieldError id="notify-error">Pick at least one channel.</FieldError>
      </FieldSet>,
    );
    const fieldset = screen.getByRole("group", { name: "Notify me by" });
    for (const id of ["notify-help", "notify-error"]) {
      const els = describing(id);
      expect(els).toHaveLength(1);
      expect(els[0]).toBe(fieldset);
    }
  });

  it("disabled: native disabled on the fieldset, every Field disabled through context, legend muted", () => {
    render(<Channels disabled />);
    const group = screen.getByRole("group", { name: "Notify me by" });
    expect(group.hasAttribute("disabled")).toBe(true);
    for (const name of ["Email", "SMS"]) {
      const box = screen.getByRole("checkbox", { name });
      expect(box.hasAttribute("disabled")).toBe(true);
      expect(box.hasAttribute("data-disabled")).toBe(true);
    }
    expect(screen.getByText("Notify me by").className).toContain("text-fg-muted");
    expect(screen.getByText("We only send what you pick.").className).toContain("text-fg-disabled");
    expect(screen.getByText("Email").className).toContain("text-fg-muted");
  });

  it("legend variants: legend = label/lg, label = label/md", () => {
    render(
      <FieldSet>
        <FieldLegend>Outer</FieldLegend>
        <FieldSet>
          <FieldLegend variant="label">Inner</FieldLegend>
        </FieldSet>
      </FieldSet>,
    );
    expect(screen.getByText("Outer").className).toContain("text-label-lg");
    expect(screen.getByText("Inner").className).toContain("text-label-md");
  });

  it("FieldError: errors array (deduplicated, a list when several), nothing when empty", () => {
    const { container, rerender } = render(<FieldError errors={[]} />);
    expect(container.innerHTML).toBe("");
    rerender(<FieldError errors={[{ message: "Too short." }, { message: "Too short." }]} />);
    expect(container.textContent).toBe("Too short.");
    expect(container.querySelector("ul")).toBeNull();
    rerender(<FieldError errors={[{ message: "Too short." }, undefined, { message: "Use letters only." }]} />);
    expect([...container.querySelectorAll("li")].map((li) => li.textContent)).toEqual([
      "Too short.",
      "Use letters only.",
    ]);
    expect(container.firstElementChild!.getAttribute("role")).toBeNull();
  });
});

describe("FieldSet + RadioGroup", () => {
  function Shipping({ error, disabled }: { error?: string; disabled?: boolean }) {
    return (
      <FieldSet disabled={disabled}>
        <FieldLegend id="shipping-legend">Shipping speed</FieldLegend>
        <FieldDescription id="shipping-help">Delivery times start when the order ships.</FieldDescription>
        <RadioGroup name="shipping" required>
          <Field orientation="horizontal" label="Standard">
            <RadioGroupItem value="standard" />
          </Field>
          <Field orientation="horizontal" label="Express" description="Order by 2 pm.">
            <RadioGroupItem value="express" />
          </Field>
        </RadioGroup>
        {error ? <FieldError id="shipping-error">{error}</FieldError> : null}
      </FieldSet>
    );
  }

  it("the radiogroup is named by the legend and described by the description and error through context", () => {
    const { rerender } = render(<Shipping />);
    const group = screen.getByRole("radiogroup", { name: "Shipping speed" });
    expect(group.getAttribute("aria-labelledby")).toBe("shipping-legend");
    expect(group.getAttribute("aria-describedby")).toBe("shipping-help");
    expect(group.hasAttribute("aria-invalid")).toBe(false);
    expect(group.getAttribute("aria-required")).toBe("true");
    rerender(<Shipping error="Choose a shipping speed." />);
    expect(group.getAttribute("aria-describedby")).toBe("shipping-help shipping-error");
    expect(group.getAttribute("aria-invalid")).toBe("true");
    for (const r of screen.getAllByRole("radio")) expect(r.hasAttribute("data-invalid")).toBe(true);
    // An item keeps only its own help.
    expect(describedText(screen.getByRole("radio", { name: "Express" }))).toEqual(["Order by 2 pm."]);
    // Read once: the fieldset leaves them to the radiogroup.
    expect(screen.getByRole("group", { name: "Shipping speed" }).hasAttribute("aria-describedby")).toBe(false);
  });

  it("the description and error ids are on exactly one element, the radiogroup, which is invalid on error", () => {
    const { rerender } = render(<Shipping />);
    const group = screen.getByRole("radiogroup", { name: "Shipping speed" });
    expect(describing("shipping-help")).toEqual([group]);
    rerender(<Shipping error="Choose a shipping speed." />);
    for (const id of ["shipping-help", "shipping-error"]) {
      const els = describing(id);
      expect(els).toHaveLength(1);
      expect(els[0]).toBe(group);
    }
    expect(group.getAttribute("aria-invalid")).toBe("true");
    rerender(<Shipping />);
    expect(describing("shipping-error")).toHaveLength(0);
    expect(describing("shipping-help")).toEqual([group]);
    expect(group.hasAttribute("aria-invalid")).toBe(false);
  });

  it("a RadioGroup with its own aria-describedby keeps it first, then takes the set's ids; the fieldset has none", () => {
    const set = (error?: string) => (
      <FieldSet>
        <FieldLegend>Legend</FieldLegend>
        <FieldDescription id="set-help">Set help.</FieldDescription>
        <span id="own-help">Own help.</span>
        <RadioGroup aria-describedby="own-help">
          <RadioGroupItem value="a" aria-label="A" />
        </RadioGroup>
        <FieldError id="set-error">{error}</FieldError>
      </FieldSet>
    );
    const { rerender } = render(set());
    const group = screen.getByRole("radiogroup");
    const fieldset = screen.getByRole("group", { name: "Legend" });
    expect(group.getAttribute("aria-describedby")).toBe("own-help set-help");
    expect(fieldset.hasAttribute("aria-describedby")).toBe(false);
    expect(group.hasAttribute("aria-invalid")).toBe(false);
    rerender(set("Choose one."));
    expect(group.getAttribute("aria-describedby")).toBe("own-help set-help set-error");
    expect(fieldset.hasAttribute("aria-describedby")).toBe(false);
    for (const id of ["own-help", "set-help", "set-error"]) expect(describing(id), id).toEqual([group]);
    // aria-invalid as before: the set's error makes the group invalid.
    expect(group.getAttribute("aria-invalid")).toBe("true");
  });

  it("own props on RadioGroup win over the set's", () => {
    render(
      <FieldSet>
        <FieldLegend>Legend</FieldLegend>
        <span id="own">Own label</span>
        <RadioGroup aria-labelledby="own" aria-describedby="">
          <RadioGroupItem value="a" aria-label="A" />
        </RadioGroup>
      </FieldSet>,
    );
    expect(screen.getByRole("radiogroup", { name: "Own label" })).toBeTruthy();
  });

  it("a disabled set disables the RadioGroup and takes it out of the tab order", async () => {
    render(
      <>
        <Shipping disabled />
        <button type="button">Next</button>
      </>,
    );
    for (const r of screen.getAllByRole("radio")) expect(r.hasAttribute("disabled")).toBe(true);
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Next" }));
  });

  it("keyboard is unchanged inside the set: one tab stop, arrows check", async () => {
    const user = userEvent.setup();
    render(<Shipping />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Standard" }));
    await user.keyboard(" ");
    expect(screen.getByRole("radio", { name: "Standard" }).getAttribute("aria-checked")).toBe("true");
  });
});

describe("Field keeps its vertical consumers working", () => {
  it("a Field inside a FieldSet still wires an Input", () => {
    render(
      <FieldSet>
        <FieldLegend>Billing</FieldLegend>
        <Field label="Company" description="As on the invoice.">
          <Input id="company" />
        </Field>
      </FieldSet>,
    );
    const input = screen.getByRole("textbox", { name: "Company" });
    expect(input.getAttribute("aria-describedby")).toBe("company-help");
    // A Field's own help is not the set's description.
    expect(screen.getByRole("group", { name: "Billing" }).hasAttribute("aria-describedby")).toBe(false);
  });

  it("React.StrictMode keeps the registrations consistent", () => {
    render(
      <React.StrictMode>
        <FieldSet>
          <FieldLegend id="l">Legend</FieldLegend>
          <FieldDescription id="d">Desc</FieldDescription>
          <RadioGroup>
            <RadioGroupItem value="a" aria-label="A" />
          </RadioGroup>
        </FieldSet>
      </React.StrictMode>,
    );
    expect(screen.getByRole("radiogroup").getAttribute("aria-labelledby")).toBe("l");
    expect(describing("d")).toEqual([screen.getByRole("radiogroup")]);
  });
});
