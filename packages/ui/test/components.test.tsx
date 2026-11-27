import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Badge,
  Button,
  Field,
  IconButton,
  Input,
  Skeleton,
  Spinner,
  Table,
  TableCaption,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  cn,
} from "../src";

afterEach(cleanup);

describe("cn", () => {
  it("keeps a type style and a text color together", () => {
    expect(cn("text-body-md text-fg-default", "text-fg-muted")).toBe("text-body-md text-fg-muted");
  });
  it("resolves theme spacing conflicts", () => {
    expect(cn("px-12", "px-16")).toBe("px-16");
  });
  it("knows every component-size utility, so a later one replaces an earlier one", () => {
    expect(cn("h-table-row-md", "h-table-row-sm")).toBe("h-table-row-sm");
    expect(cn("min-h-textarea-md", "min-h-textarea-counter-md")).toBe("min-h-textarea-counter-md");
    expect(cn("size-checkbox-sm", "size-checkbox-glyph-sm")).toBe("size-checkbox-glyph-sm");
  });
});

describe("Button", () => {
  it("defaults to type=button, primary, md", () => {
    render(<Button>Save changes</Button>);
    const b = screen.getByRole("button", { name: "Save changes" });
    expect(b.getAttribute("type")).toBe("button");
    expect(b.dataset.variant).toBe("primary");
    expect(b.className).toContain("h-control-md");
  });
  it("loading: aria-busy + aria-disabled, ignores clicks, stays focusable, spinner replaces the leading icon", async () => {
    const onClick = vi.fn();
    render(
      <Button loading leadingIcon={<svg data-testid="icon" />} onClick={onClick}>
        Save changes
      </Button>,
    );
    const b = screen.getByRole("button", { name: "Save changes" });
    expect(b.getAttribute("aria-busy")).toBe("true");
    expect(b.getAttribute("aria-disabled")).toBe("true");
    expect(b.hasAttribute("disabled")).toBe(false);
    expect(screen.queryByTestId("icon")).toBeNull();
    expect(b.querySelector('[data-slot="spinner"][aria-hidden="true"]')).not.toBeNull();
    await userEvent.click(b);
    expect(onClick).not.toHaveBeenCalled();
    b.focus();
    expect(document.activeElement).toBe(b);
  });
  it("disabled uses the native attribute", () => {
    render(<Button disabled>Save</Button>);
    expect(screen.getByRole("button").hasAttribute("disabled")).toBe(true);
  });
});

describe("IconButton", () => {
  it("is named by aria-label and hides the icon", () => {
    render(<IconButton aria-label="Edit row" icon={<svg />} />);
    const b = screen.getByRole("button", { name: "Edit row" });
    expect(b.dataset.variant).toBe("ghost");
    expect(b.querySelector('[aria-hidden="true"] svg')).not.toBeNull();
  });
});

describe("Spinner", () => {
  it("standalone: role=status with a hidden label", () => {
    render(<Spinner label="Loading report" />);
    expect(screen.getByRole("status").textContent).toBe("Loading report");
  });
  it("decorative: aria-hidden, no status", () => {
    const { container } = render(<Spinner decorative />);
    expect(screen.queryByRole("status")).toBeNull();
    expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
  });
  it("respects reduced motion by slowing to --duration-shimmer", () => {
    const { container } = render(<Spinner />);
    expect(container.querySelector("svg")?.getAttribute("class")).toContain(
      "motion-reduce:[animation-duration:var(--duration-shimmer)]",
    );
  });
});

describe("Skeleton", () => {
  it("is aria-hidden and uses the shimmer utility", () => {
    const { container } = render(<Skeleton shape="circle" size="lg" />);
    const el = container.firstElementChild!;
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(el.className).toContain("skeleton-shimmer");
    expect(el.className).toContain("size-control-lg");
  });
});

describe("Badge", () => {
  it("renders plain text with its variant classes", () => {
    render(
      <Badge variant="primary" size="sm">
        Suggested
      </Badge>,
    );
    const el = screen.getByText("Suggested");
    expect(el.className).toContain("bg-primary-subtle");
    expect(el.className).toContain("text-primary-text");
    expect(el.getAttribute("role")).toBeNull();
  });
});

describe("Input", () => {
  it("marks the box invalid and disabled from the native props", () => {
    const { container, rerender } = render(<Input aria-label="Email" aria-invalid />);
    expect(container.querySelector('[data-slot="input"]')?.hasAttribute("data-invalid")).toBe(true);
    rerender(<Input aria-label="Email" disabled />);
    expect(container.querySelector('[data-slot="input"]')?.hasAttribute("data-disabled")).toBe(true);
    expect(screen.getByRole("textbox").hasAttribute("disabled")).toBe(true);
  });
});

describe("Textarea", () => {
  it("links the counter through aria-describedby and counts soft-limit overflow", async () => {
    render(<Textarea id="note" aria-label="Note" maxLength={5} />);
    const t = screen.getByRole("textbox");
    expect(t.getAttribute("aria-describedby")).toBe("note-counter");
    expect(t.hasAttribute("maxlength")).toBe(false);
    await userEvent.type(t, "1234567");
    expect(document.getElementById("note-counter")?.textContent).toBe("7 / 5");
  });
});

describe("Textarea min-height", () => {
  it("binds min-height to --textarea-min-height-{size}; rows overrides it", () => {
    const { rerender } = render(<Textarea aria-label="Note" size="lg" />);
    const box = () => document.querySelector<HTMLElement>('[data-slot="textarea"]')!;
    expect(box().className).toContain("[--textarea-min:var(--textarea-min-height-lg)]");
    expect(box().className).toContain("min-h-[max(var(--textarea-min,0px),");
    expect(box().style.getPropertyValue("--textarea-lines")).toBe("1");
    expect(screen.getByRole("textbox").getAttribute("rows")).toBe("1");
    rerender(<Textarea aria-label="Note" size="lg" rows={6} />);
    expect(box().className).not.toMatch(/--textarea-min:/);
    expect(box().style.getPropertyValue("--textarea-lines")).toBe("6");
    expect(screen.getByRole("textbox").getAttribute("rows")).toBe("6");
  });
  it("with a counter, min-height comes from --textarea-min-height-counter-{size} (two lines above the counter)", () => {
    const { rerender } = render(<Textarea aria-label="Note" size="sm" maxLength={200} />);
    const box = document.querySelector<HTMLElement>('[data-slot="textarea"]')!;
    expect(box.className).toContain("[--textarea-min:var(--textarea-min-height-counter-sm)]");
    expect(box.className).not.toContain("[--textarea-min:var(--textarea-min-height-sm)]");
    for (const size of ["md", "lg"] as const) {
      rerender(<Textarea aria-label="Note" size={size} maxLength={200} />);
      expect(box.className).toContain(`[--textarea-min:var(--textarea-min-height-counter-${size})]`);
    }
    rerender(<Textarea aria-label="Note" size="sm" maxLength={200} />);
    expect(box.className).toContain("[--textarea-counter:calc(var(--space-4)+var(--text-caption-md-line-height))]");
    expect(box.style.getPropertyValue("--textarea-lines")).toBe("2");
    expect(screen.getByRole("textbox").className).toContain("min-h-[calc(var(--textarea-lines)*1lh)]");
  });
  it("the field box carries the resize grip, never the inner textarea", () => {
    const { rerender } = render(<Textarea aria-label="Note" maxLength={200} />);
    const box = () => document.querySelector('[data-slot="textarea"]')!;
    const textarea = () => screen.getByRole("textbox");
    expect(box().className).toMatch(/\bresize-y\b/);
    expect(textarea().className).toMatch(/\bresize-none\b/);
    rerender(<Textarea aria-label="Note" maxLength={200} resizable={false} />);
    expect(box().className).not.toMatch(/\bresize-y\b/);
    rerender(<Textarea aria-label="Note" autoGrow />);
    expect(box().className).not.toMatch(/\bresize-y\b/);
    expect(textarea().className).toMatch(/\bresize-none\b/);
  });
});

describe("Field", () => {
  it("wires label, help, required", () => {
    render(
      <Field label="Full name" required description="As shown on your ID.">
        <Input id="name" />
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Full name" });
    expect(input.id).toBe("name");
    expect(input.hasAttribute("required")).toBe(true);
    expect(input.getAttribute("aria-describedby")).toBe("name-help");
    expect(document.getElementById("name-help")?.textContent).toBe("As shown on your ID.");
    expect(screen.getByText("*").getAttribute("aria-hidden")).toBe("true");
  });
  it("error replaces help and sets aria-invalid", () => {
    render(
      <Field label="Email" description="We never share it." errorMessage="Enter an email.">
        <Input id="email" />
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe("email-error");
    expect(document.getElementById("email-help")).toBeNull();
  });
  it("Optional is part of the accessible name", () => {
    render(
      <Field label="Delivery note" optional>
        <Textarea />
      </Field>,
    );
    expect(screen.getByRole("textbox", { name: "Delivery note Optional" })).toBeTruthy();
  });
  it("labelAccessory sits at the right end of the label row, outside <label>, and keeps the control's own ids first", () => {
    render(
      <Field
        label="Invoice number"
        description="From invoice.pdf"
        labelAccessory={
          <Badge id="invoice-status" variant="primary" size="sm">
            Suggested
          </Badge>
        }
      >
        <Input id="invoice" aria-describedby="invoice-status" />
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Invoice number" });
    expect(input.getAttribute("aria-describedby")).toBe("invoice-status invoice-help");
    const label = document.querySelector('label[for="invoice"]')!;
    const accessory = document.querySelector('[data-slot="field-label-accessory"]')!;
    expect(label.contains(accessory)).toBe(false);
    expect(label.nextElementSibling).toBe(accessory);
  });
  it("label row: label on the left, accessory then action pushed to the right end", () => {
    render(
      <Field
        label="Company"
        required
        labelAccessory={
          <Badge id="company-status" variant="primary" size="sm">
            Suggested
          </Badge>
        }
        labelAccessoryAction={<IconButton variant="ghost" size="sm" aria-label="Regenerate company" icon={<svg />} />}
      >
        <Input id="company" />
      </Field>,
    );
    const row = document.querySelector('[data-slot="field-header"]')!;
    const label = row.querySelector('label[for="company"]')!;
    const slot = row.querySelector('[data-slot="field-label-accessory"]')!;
    // Row layout: a flex row that spreads label and slot to opposite ends.
    expect(row.className.split(/\s+/)).toEqual(expect.arrayContaining(["flex", "justify-between"]));
    // Exactly two children, in order: label first, slot last; the slot pushes itself to the right edge.
    expect([...row.children]).toEqual([label, slot]);
    expect(slot.className.split(/\s+/)).toContain("ms-auto");
    expect(label.compareDocumentPosition(slot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // a11y: label still names the control; the action is a real, specifically named button outside <label>.
    const action = screen.getByRole("button", { name: "Regenerate company" });
    expect(action.tagName).toBe("BUTTON");
    expect(slot.contains(action)).toBe(true);
    expect(label.contains(action)).toBe(false);
    expect(screen.getByRole("textbox", { name: "Company" }).id).toBe("company");
  });
  it("labelAccessoryAction follows the accessory in the label row and is not part of the label", () => {
    render(
      <Field
        label="Company"
        labelAccessory={
          <Badge id="company-status" variant="primary" size="sm">
            Suggested
          </Badge>
        }
        labelAccessoryAction={<IconButton variant="ghost" size="sm" aria-label="Regenerate company" icon={<svg />} />}
      >
        <Input id="company" />
      </Field>,
    );
    const slot = document.querySelector('[data-slot="field-label-accessory"]')!;
    const action = screen.getByRole("button", { name: "Regenerate company" });
    expect(slot.lastElementChild).toBe(action);
    expect(slot.firstElementChild?.textContent).toBe("Suggested");
    expect(screen.getByRole("textbox", { name: "Company" })).toBeTruthy();
  });
  it("labelAccessoryAction alone still renders the slot", () => {
    render(
      <Field label="API key" labelAccessoryAction={<IconButton size="sm" aria-label="Copy API key" icon={<svg />} />}>
        <Input />
      </Field>,
    );
    expect(document.querySelector('[data-slot="field-label-accessory"]')?.textContent).toBe("");
    expect(screen.getByRole("button", { name: "Copy API key" })).toBeTruthy();
  });
  it("disabled passes the native attribute", () => {
    render(
      <Field label="Customer ID" disabled>
        <Input />
      </Field>,
    );
    expect(screen.getByRole("textbox", { name: "Customer ID" }).hasAttribute("disabled")).toBe(true);
  });
});

describe("Table", () => {
  const renderTable = (head: React.ReactNode, row?: React.ReactNode) =>
    render(
      <Table>
        <TableHeader>
          <TableRow>{head}</TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>{row}</TableRow>
        </TableBody>
      </Table>,
    );

  it("TableHead: sortable column is a named button with a hidden icon; aria-sort only when sorted", async () => {
    const onSort = vi.fn();
    renderTable(
      <>
        <TableHead sort="none" onSort={onSort}>
          Customer
        </TableHead>
        <TableHead align="right" sort="desc" onSort={() => {}}>
          Amount
        </TableHead>
        <TableHead>Status</TableHead>
      </>,
    );
    const [customer, amount, status] = screen.getAllByRole("columnheader");
    expect(customer!.getAttribute("scope")).toBe("col");
    expect(customer!.hasAttribute("aria-sort")).toBe(false);
    expect(amount!.getAttribute("aria-sort")).toBe("descending");
    expect(amount!.className).toContain("text-right");
    expect(status!.querySelector("button")).toBeNull();
    const button = screen.getByRole("button", { name: "Customer" });
    expect(button.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    // Right-aligned: the icon comes before the label (DOM and visual order); left-aligned: after it.
    const amountButton = screen.getByRole("button", { name: "Amount" });
    expect([...amountButton.children].map((el) => el.tagName.toLowerCase())).toEqual(["svg", "span"]);
    expect(amountButton.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect([...button.children].map((el) => el.tagName.toLowerCase())).toEqual(["span", "svg"]);
    await userEvent.click(button);
    expect(onSort).toHaveBeenCalledOnce();
  });

  it("TableHead and TableCell heights come from --table-row-height-* (h-table-row-*)", () => {
    renderTable(<TableHead size="sm">Invoice</TableHead>, <TableCell size="sm">INV-0141</TableCell>);
    expect(screen.getByRole("columnheader").className).toContain("h-table-row-sm");
    expect(screen.getByRole("cell").className).toContain("h-table-row-sm");
  });

  it("TableCell error: Failed text and a retry IconButton named by retryLabel; retrying sets aria-busy", async () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <table>
        <tbody>
          <tr>
            <TableCell kind="numeric" state="error" onRetry={onRetry} retryLabel="Retry loading amount for INV-0144" />
          </tr>
        </tbody>
      </table>,
    );
    expect(screen.getByText("Failed").className).toContain("text-danger-text");
    await userEvent.click(screen.getByRole("button", { name: "Retry loading amount for INV-0144" }));
    expect(onRetry).toHaveBeenCalledOnce();
    rerender(
      <table>
        <tbody>
          <tr>
            <TableCell
              kind="numeric"
              state="error"
              onRetry={onRetry}
              retryLabel="Retry loading amount for INV-0144"
              retrying
            />
          </tr>
        </tbody>
      </table>,
    );
    expect(screen.getByRole("cell").getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("button", { name: "Retry loading amount for INV-0144" }).getAttribute("aria-busy")).toBe(
      "true",
    );
  });

  it("TableCell retry: when the value loads, focus moves from the retry button to the cell, not to <body>", async () => {
    const cell = (state: "error" | "default") => (
      <table>
        <tbody>
          <tr>
            <TableCell kind="numeric" state={state} onRetry={() => {}} retryLabel="Retry loading amount for INV-0144">
              980.00
            </TableCell>
          </tr>
        </tbody>
      </table>
    );
    const { rerender } = render(cell("error"));
    await userEvent.click(screen.getByRole("button", { name: "Retry loading amount for INV-0144" }));
    rerender(cell("default"));
    expect(document.activeElement).toBe(screen.getByRole("cell"));
    expect(screen.getByRole("cell").tabIndex).toBe(-1);
    expect(screen.getByRole("cell").className).toContain("focus-visible:outline-focus-ring");
  });

  it("TableCell retry: does not take focus back once the person has moved on", async () => {
    const cell = (state: "error" | "default") => (
      <>
        <table>
          <tbody>
            <tr>
              <TableCell kind="numeric" state={state} onRetry={() => {}} retryLabel="Retry loading amount for INV-0144">
                980.00
              </TableCell>
            </tr>
          </tbody>
        </table>
        <button type="button">Elsewhere</button>
      </>
    );
    const { rerender } = render(cell("error"));
    await userEvent.click(screen.getByRole("button", { name: "Retry loading amount for INV-0144" }));
    await userEvent.click(screen.getByRole("button", { name: "Elsewhere" }));
    await Promise.resolve();
    rerender(cell("default"));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Elsewhere" }));
  });

  it("TableCell edited: badge after text, before numbers", () => {
    renderTable(
      null,
      <>
        <TableCell state="edited">Acme Corp. GmbH</TableCell>
        <TableCell kind="numeric" state="edited">
          1,250.00
        </TableCell>
      </>,
    );
    const [text, numeric] = screen.getAllByRole("cell");
    expect(text!.textContent).toBe("Acme Corp. GmbHEdited");
    expect(numeric!.textContent).toBe("Edited1,250.00");
    expect(numeric!.className).toContain("tabular-nums");
  });

  it("TableCell loading: one aria-hidden Skeleton bar instead of the value", () => {
    renderTable(null, <TableCell state="loading">hidden</TableCell>);
    const cell = screen.getByRole("cell");
    expect(cell.textContent).toBe("");
    expect(cell.querySelector('[data-slot="skeleton"]')?.getAttribute("aria-hidden")).toBe("true");
  });

  it("TableCell progress: a Progress sm bar named by ariaLabel; the value text is the rounded percent of value / max", () => {
    renderTable(null, <TableCell kind="progress" value={2} max={3} ariaLabel="Approval progress for INV-0144" />);
    const bar = screen.getByRole("progressbar", { name: "Approval progress for INV-0144" });
    expect(bar.getAttribute("aria-valuenow")).toBe("2");
    expect(bar.getAttribute("aria-valuemax")).toBe("3");
    expect(bar.getAttribute("aria-valuetext")).toBe("67%");
    expect(bar.closest("[data-slot=progress]")!.getAttribute("data-size")).toBe("sm");
    const cell = screen.getByRole("cell");
    expect(cell.dataset.kind).toBe("progress");
    // Progress's own label row is hidden; the cell shows the value text once, to the right, aria-hidden.
    const text = cell.querySelector<HTMLElement>("[data-slot=table-cell-progress-value]")!;
    expect(text.textContent).toBe("67%");
    expect(text.getAttribute("aria-hidden")).toBe("true");
    expect(text.className).toContain("tabular-nums");
    expect(cell.textContent).toBe("67%");
  });

  it("TableCell progress: the value text has a fixed minimum width (min-w-[4ch] text-right tabular-nums) for 100% and 7% alike", () => {
    render(
      <table>
        <tbody>
          <tr>
            <TableCell kind="progress" value={100} ariaLabel="Import progress for Ledger export" />
          </tr>
          <tr>
            <TableCell kind="progress" value={7} ariaLabel="Import progress for Receipts inbox" />
          </tr>
        </tbody>
      </table>,
    );
    const texts = Array.from(document.querySelectorAll<HTMLElement>("[data-slot=table-cell-progress-value]"));
    expect(texts.map((t) => t.textContent)).toEqual(["100%", "7%"]);
    for (const t of texts) {
      expect(t.className.split(" ")).toEqual(expect.arrayContaining(["min-w-[4ch]", "text-right", "tabular-nums"]));
    }
    // Same box classes on both rows, so the bars (flex-1 beside the text) get the same width.
    expect(texts[0]!.className).toBe(texts[1]!.className);
  });

  it("TableCell progress: max defaults to 100, and the computed text follows value", () => {
    const { rerender } = render(
      <table>
        <tbody>
          <tr>
            <TableCell kind="progress" value={40} ariaLabel="Approval progress" />
          </tr>
        </tbody>
      </table>,
    );
    const bar = screen.getByRole("progressbar", { name: "Approval progress" });
    expect(bar.getAttribute("aria-valuemax")).toBe("100");
    expect(bar.getAttribute("aria-valuetext")).toBe("40%");
    rerender(
      <table>
        <tbody>
          <tr>
            <TableCell kind="progress" value={75} ariaLabel="Approval progress" />
          </tr>
        </tbody>
      </table>,
    );
    expect(bar.getAttribute("aria-valuetext")).toBe("75%");
    expect(screen.getByRole("cell").textContent).toBe("75%");
  });

  it("TableCell progress: a custom valueText is shown and is the aria-valuetext", () => {
    renderTable(
      null,
      <TableCell kind="progress" value={3} max={4} valueText="3 of 4" ariaLabel="Approvals for INV-0144" />,
    );
    const bar = screen.getByRole("progressbar", { name: "Approvals for INV-0144" });
    expect(bar.getAttribute("aria-valuetext")).toBe("3 of 4");
    expect(screen.getByRole("cell").textContent).toBe("3 of 4");
  });

  it("TableCell progress loading: one aria-hidden Skeleton bar, no progressbar", () => {
    renderTable(null, <TableCell kind="progress" state="loading" ariaLabel="Approval progress" />);
    const cell = screen.getByRole("cell");
    expect(cell.textContent).toBe("");
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(cell.querySelector('[data-slot="skeleton"]')?.getAttribute("aria-hidden")).toBe("true");
  });

  it.each(["md", "sm"] as const)(
    "TableCell progress loading at size %s: a full-width 12px Skeleton bar (h-12)",
    (size) => {
      renderTable(null, <TableCell kind="progress" state="loading" size={size} ariaLabel="Approval progress" />);
      const bar = screen.getByRole("cell").querySelector<HTMLElement>('[data-slot="skeleton"]')!;
      expect(bar.className).toContain("h-12");
      expect(bar.className).not.toContain("h-8");
      expect(bar.className).toContain("w-full");
    },
  );

  it("TableCell text loading keeps Skeleton sm (8px) in sm rows", () => {
    renderTable(null, <TableCell state="loading" size="sm" />);
    expect(screen.getByRole("cell").querySelector<HTMLElement>('[data-slot="skeleton"]')!.className).toContain("h-8");
  });

  it("rowHeader renders th scope=row", () => {
    renderTable(null, <TableCell rowHeader>INV-0141</TableCell>);
    expect(screen.getByRole("rowheader", { name: "INV-0141" }).getAttribute("scope")).toBe("row");
  });

  it("types accept a loading progress cell without value", () => {
    // Compiles: value is optional only when kind is progress and state is loading.
    const cell = <TableCell kind="progress" state="loading" ariaLabel="Approval progress" />;
    expect(cell.props.state).toBe("loading");
    expect("value" in cell.props).toBe(false);
  });

  it("types reject the combinations Table does not support", () => {
    // @ts-expect-error badge has no edited state
    void (<TableCell kind="badge" state="edited" />);
    // @ts-expect-error actions are static: no loading state
    void (<TableCell kind="actions" state="loading" />);
    // @ts-expect-error progress has no error state
    void (<TableCell kind="progress" state="error" value={1} ariaLabel="Approval progress" />);
    // @ts-expect-error progress has no edited state
    void (<TableCell kind="progress" state="edited" value={1} ariaLabel="Approval progress" />);
    // @ts-expect-error progress needs a value (default state, implicit)
    void (<TableCell kind="progress" ariaLabel="Approval progress" />);
    // @ts-expect-error progress needs a value (default state, explicit)
    void (<TableCell kind="progress" state="default" ariaLabel="Approval progress" />);
    // @ts-expect-error ariaLabel stays required in the loading state, so callers don't have to change props when the state changes
    void (<TableCell kind="progress" state="loading" />);
    // @ts-expect-error progress needs an accessible name for its bar
    void (<TableCell kind="progress" value={1} />);
    // @ts-expect-error value is for progress cells only
    void (<TableCell kind="numeric" value={1} />);
    // @ts-expect-error a progress cell renders its own content
    void (<TableCell kind="progress" value={1} ariaLabel="Approval" children="40%" />);
    // @ts-expect-error onRetry needs a retryLabel
    void (<TableCell state="error" onRetry={() => {}} />);
    // @ts-expect-error a sortable header needs onSort
    void (<TableHead sort="asc">Amount</TableHead>);
  });
});

describe("Table scroll region", () => {
  const body = (
    <TableBody>
      <TableRow>
        <TableCell>INV-0144</TableCell>
      </TableRow>
    </TableBody>
  );

  it("is a keyboard-reachable region, named 'Table' by default", async () => {
    render(<Table>{body}</Table>);
    const region = screen.getByRole("region", { name: "Table" });
    expect(region.dataset.slot).toBe("table-container");
    expect(region.getAttribute("tabindex")).toBe("0");
    expect(region.className).toContain("overflow-x-auto");
    expect(region.className).toContain("focus-visible:outline-solid");
    await userEvent.tab();
    expect(document.activeElement).toBe(region);
  });

  it("is named by the TableCaption, and follows it when the caption goes away", () => {
    const { rerender } = render(
      <Table>
        <TableCaption>Invoices sent in November</TableCaption>
        {body}
      </Table>,
    );
    const region = screen.getByRole("region", { name: "Invoices sent in November" });
    const caption = screen.getByText("Invoices sent in November");
    expect(region.getAttribute("aria-labelledby")).toBe(caption.id);
    expect(region.hasAttribute("aria-label")).toBe(false);
    rerender(<Table>{body}</Table>);
    expect(screen.getByRole("region", { name: "Table" })).toBe(region);
  });

  it("keeps a caption's own id", () => {
    render(
      <Table>
        <TableCaption id="invoice-caption">Invoices</TableCaption>
        {body}
      </Table>,
    );
    expect(screen.getByRole("region", { name: "Invoices" }).getAttribute("aria-labelledby")).toBe("invoice-caption");
  });

  it("aria-label and aria-labelledby name both the region and the table, ahead of the caption", () => {
    render(
      <>
        <h2 id="members-heading">Members</h2>
        <Table aria-label="Invoices">
          <TableCaption>Caption text</TableCaption>
          {body}
        </Table>
        <Table aria-labelledby="members-heading">{body}</Table>
      </>,
    );
    expect(screen.getByRole("region", { name: "Invoices" })).toBeTruthy();
    expect(screen.getByRole("table", { name: "Invoices" })).toBeTruthy();
    const members = screen.getByRole("region", { name: "Members" });
    expect(members.getAttribute("aria-labelledby")).toBe("members-heading");
    expect(screen.getByRole("table", { name: "Members" })).toBeTruthy();
  });
});

describe("Table variant (the container's frame)", () => {
  const body = (
    <TableBody>
      <TableRow>
        <TableCell>INV-0144</TableCell>
      </TableRow>
    </TableBody>
  );

  it("defaults to outline: border/default 1px, radius/md and a bg/surface fill on the scroll region, data-variant set", () => {
    render(<Table aria-label="Invoices">{body}</Table>);
    const region = screen.getByRole("region", { name: "Invoices" });
    expect(region.dataset.variant).toBe("outline");
    expect(region.className).toContain("rounded-md");
    expect(region.className).toContain("border-border-default");
    expect(region.className).toMatch(/(^| )border( |$)/);
    expect(region.className).toContain("bg-bg-surface");
    // Corners clip because the region already scrolls; the focus ring stays inset.
    expect(region.className).toContain("overflow-x-auto");
    expect(region.className).toContain("focus-visible:-outline-offset-2");
  });

  it("plain has no frame and no fill", () => {
    render(
      <Table aria-label="Invoices" variant="plain">
        {body}
      </Table>,
    );
    const region = screen.getByRole("region", { name: "Invoices" });
    expect(region.dataset.variant).toBe("plain");
    expect(region.className).not.toContain("rounded-md");
    expect(region.className).not.toContain("border-border-default");
    expect(region.className).not.toMatch(/(^|[\s:])bg-/);
  });

  it("keeps the last-row rule on the body and drops the header divider when the body is empty", () => {
    render(<Table aria-label="Invoices">{body}</Table>);
    expect(screen.getByRole("region", { name: "Invoices" }).className).toContain(
      "[&:has(tbody:empty)_thead_th]:border-0",
    );
    expect(document.querySelector("[data-slot=table-body]")!.className).toContain("[&>tr:last-child>*]:border-0");
  });

  it("pads the caption inside the outline frame by size; a plain caption keeps its own edges", () => {
    render(
      <>
        <Table>
          <TableCaption>Outline md</TableCaption>
          {body}
        </Table>
        <Table>
          <TableCaption size="sm">Outline sm</TableCaption>
          {body}
        </Table>
        <Table variant="plain">
          <TableCaption>Plain</TableCaption>
          {body}
        </Table>
      </>,
    );
    expect(screen.getByText("Outline md").className).toContain("px-12 pb-12");
    expect(screen.getByText("Outline sm").className).toContain("px-8 pb-8");
    expect(screen.getByText("Plain").className).not.toMatch(/px-|pb-/);
  });
});
