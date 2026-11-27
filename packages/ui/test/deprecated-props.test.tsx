import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Field, Input, Spinner, Table, TableBody, TableCell, TableRow } from "../src";
import { resetDeprecationWarnings } from "../src/lib/deprecated-prop";

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  resetDeprecationWarnings();
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  warn.mockRestore();
});

const svgClass = (container: HTMLElement) => container.querySelector("svg")?.getAttribute("class") ?? "";

function cell(node: React.ReactNode) {
  return render(
    <Table>
      <TableBody>
        <TableRow>{node}</TableRow>
      </TableBody>
    </Table>,
  );
}

describe("Spinner: tone → variant", () => {
  it("variant sets the color; no warning", () => {
    const { container } = render(<Spinner variant="primary" />);
    expect(svgClass(container)).toContain("text-primary-text");
    expect(warn).not.toHaveBeenCalled();
  });
  it("deprecated tone still works and warns once per component", () => {
    const { container } = render(
      <>
        <Spinner tone="muted" />
        <Spinner tone="primary" />
      </>,
    );
    const [first, second] = container.querySelectorAll("svg");
    expect(first?.getAttribute("class")).toContain("text-fg-muted");
    expect(second?.getAttribute("class")).toContain("text-primary-text");
    render(<Spinner tone="default" />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("<Spinner> `tone` is deprecated: use `variant`"));
  });
  it("variant wins over tone", () => {
    const { container } = render(<Spinner variant="primary" tone="muted" />);
    expect(svgClass(container)).toContain("text-primary-text");
    expect(svgClass(container)).not.toContain("text-fg-muted");
  });
  it("defaults to current (no color class)", () => {
    const { container } = render(<Spinner />);
    expect(svgClass(container)).not.toMatch(/text-(fg|primary)/);
  });
});

describe("TableCell: errorText → errorMessage", () => {
  it("errorMessage is shown; no warning", () => {
    cell(<TableCell state="error" errorMessage="Not found" />);
    expect(screen.getByText("Not found")).toBeTruthy();
    expect(warn).not.toHaveBeenCalled();
  });
  it("deprecated errorText still works and warns once", () => {
    cell(
      <>
        <TableCell state="error" errorText="Unavailable" />
        <TableCell state="error" errorText="Unavailable" />
      </>,
    );
    expect(screen.getAllByText("Unavailable")).toHaveLength(2);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("<TableCell> `errorText` is deprecated: use `errorMessage`"),
    );
  });
  it("errorMessage wins over errorText", () => {
    cell(<TableCell state="error" errorMessage="Not found" errorText="Unavailable" />);
    expect(screen.getByText("Not found")).toBeTruthy();
    expect(screen.queryByText("Unavailable")).toBeNull();
  });
  it("defaults to Failed", () => {
    cell(<TableCell state="error" />);
    expect(screen.getByText("Failed")).toBeTruthy();
  });
});

describe("Field: help → description, error → errorMessage", () => {
  it("description and errorMessage are wired; no warning", () => {
    const { rerender } = render(
      <Field label="Email" description="We never share it.">
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText("Email");
    expect(input.getAttribute("aria-describedby")).toMatch(/-help$/);
    expect(screen.getByText("We never share it.")).toBeTruthy();
    rerender(
      <Field label="Email" description="We never share it." errorMessage="Enter an email.">
        <Input />
      </Field>,
    );
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toMatch(/-error$/);
    expect(screen.queryByText("We never share it.")).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });
  it("deprecated help and error still work and each warns once", () => {
    const { rerender } = render(
      <Field label="Email" help="We never share it.">
        <Input />
      </Field>,
    );
    expect(screen.getByText("We never share it.")).toBeTruthy();
    rerender(
      <Field label="Email" help="We never share it." error="Enter an email.">
        <Input />
      </Field>,
    );
    expect(screen.getByLabelText("Email").getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("Enter an email.")).toBeTruthy();
    render(
      <Field label="Name" help="As on your ID." error="Enter a name.">
        <Input />
      </Field>,
    );
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("<Field> `help` is deprecated: use `description`"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("<Field> `error` is deprecated: use `errorMessage`"));
  });
  it("deprecated help is wired into aria-describedby like description", () => {
    const { rerender } = render(
      <Field label="Email" help="We never share it.">
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText("Email");
    const helpText = screen.getByText("We never share it.");
    expect(helpText.id).toMatch(/-help$/);
    expect(input.getAttribute("aria-describedby")).toBe(helpText.id);
    expect(input.getAttribute("aria-invalid")).toBeNull();
    rerender(
      <Field label="Email" help="We never share it." errorMessage="Enter an email.">
        <Input />
      </Field>,
    );
    const errorText = screen.getByText("Enter an email.");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(errorText.id);
    rerender(
      <Field label="Email" help="We never share it.">
        <Input />
      </Field>,
    );
    expect(input.getAttribute("aria-describedby")).toBe(screen.getByText("We never share it.").id);
  });
  it("description wins over help, errorMessage over error", () => {
    const { rerender } = render(
      <Field label="Email" description="New help" help="Old help">
        <Input />
      </Field>,
    );
    expect(screen.getByText("New help")).toBeTruthy();
    expect(screen.queryByText("Old help")).toBeNull();
    rerender(
      <Field label="Email" errorMessage="New error" error="Old error">
        <Input />
      </Field>,
    );
    expect(screen.getByText("New error")).toBeTruthy();
    expect(screen.queryByText("Old error")).toBeNull();
  });
});
