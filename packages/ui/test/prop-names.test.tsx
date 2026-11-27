import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Field, Input, Spinner, Table, TableBody, TableCell, TableRow } from "../src";
import type * as UI from "../src";

afterEach(cleanup);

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

describe("Spinner variant", () => {
  it("variant sets the color", () => {
    const { container } = render(<Spinner variant="primary" />);
    expect(svgClass(container)).toContain("text-primary-text");
  });
  it("defaults to current (no color class)", () => {
    const { container } = render(<Spinner />);
    expect(svgClass(container)).not.toMatch(/text-(fg|primary)/);
  });
});

describe("TableCell errorMessage", () => {
  it("errorMessage is shown in the error state", () => {
    cell(<TableCell state="error" errorMessage="Not found" />);
    expect(screen.getByText("Not found")).toBeTruthy();
  });
  it("defaults to Failed", () => {
    cell(<TableCell state="error" />);
    expect(screen.getByText("Failed")).toBeTruthy();
  });
});

describe("Field description and errorMessage", () => {
  it("description is wired; errorMessage replaces it and sets aria-invalid", () => {
    const { rerender } = render(
      <Field label="Email" description="We never share it.">
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText("Email");
    const description = screen.getByText("We never share it.");
    expect(description.id).toMatch(/-help$/);
    expect(input.getAttribute("aria-describedby")).toBe(description.id);
    expect(input.getAttribute("aria-invalid")).toBeNull();
    rerender(
      <Field label="Email" description="We never share it." errorMessage="Enter an email.">
        <Input />
      </Field>,
    );
    const error = screen.getByText("Enter an email.");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(error.id);
    expect(screen.queryByText("We never share it.")).toBeNull();
  });
});

describe("types: only the current prop names are accepted", () => {
  it("rejects tone, errorText, help and error", () => {
    const checks = () => (
      <>
        {/* @ts-expect-error use variant */}
        <Spinner tone="muted" />
        <Table>
          <TableBody>
            <TableRow>
              {/* @ts-expect-error use errorMessage */}
              <TableCell state="error" errorText="Unavailable" />
            </TableRow>
          </TableBody>
        </Table>
        {/* @ts-expect-error use description */}
        <Field label="Email" help="We never share it.">
          <Input />
        </Field>
        {/* @ts-expect-error use errorMessage */}
        <Field label="Email" error="Enter an email.">
          <Input />
        </Field>
      </>
    );
    expect(typeof checks).toBe("function");
  });
  it("SpinnerTone is not exported", () => {
    // @ts-expect-error use SpinnerVariant
    const variant: UI.SpinnerTone = "muted";
    expect(variant).toBe("muted");
  });
});
