import { cleanup, render, screen } from "@testing-library/react";
import { Search } from "lucide-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button, Card, EmptyState, Table, TableBody, TableHead, TableHeader, TableRow } from "../src";

afterEach(cleanup);

const slot = (name: string, root: ParentNode = document) => root.querySelector<HTMLElement>(`[data-slot=${name}]`);
const classes = (el: Element | null) => el!.className.split(" ");

describe("EmptyState", () => {
  it("md: padding-y 48 / x 24, text → action 24, icon → text 16; no fill, no border; a div, not a landmark", () => {
    render(
      <EmptyState
        title="No invoices yet"
        description="Invoices you create or import appear here."
        action={<Button size="sm">Create invoice</Button>}
      />,
    );
    const root = slot("empty-state")!;
    expect(root.tagName).toBe("DIV");
    expect(root.getAttribute("data-size")).toBe("md");
    expect(classes(root)).toEqual(expect.arrayContaining(["py-48", "px-24", "gap-24", "items-center", "text-center"]));
    expect(root.className).not.toMatch(/(^|\s)(bg-|border|rounded|shadow)/);
    expect(root.hasAttribute("role")).toBe(false);
    expect(classes(slot("empty-state-content"))).toContain("gap-16");
    expect(classes(slot("empty-state-text"))).toEqual(expect.arrayContaining(["w-full", "max-w-[400px]", "gap-4"]));
    expect(classes(slot("empty-state-action"))).toContain("gap-8");
    expect(classes(slot("empty-state-icon"))).toEqual(
      expect.arrayContaining(["size-48", "rounded-full", "bg-bg-subtle"]),
    );
    expect(screen.getByText("No invoices yet").className).toContain("text-heading-sm");
    expect(screen.getByText("No invoices yet").className).toContain("text-fg-default");
    expect(screen.getByText("Invoices you create or import appear here.").className).toContain("text-body-md");
    expect(screen.getByText("Invoices you create or import appear here.").className).toContain("text-fg-muted");
  });

  it("sm: padding-y 32 / x 16, text → action 16, icon → text 12, icon 40 / 20, title label/lg, max 320", () => {
    render(<EmptyState size="sm" title="No results found" description="Try a different search term." />);
    const root = slot("empty-state")!;
    expect(classes(root)).toEqual(expect.arrayContaining(["py-32", "px-16", "gap-16"]));
    expect(classes(slot("empty-state-content"))).toContain("gap-12");
    expect(classes(slot("empty-state-text"))).toContain("max-w-[320px]");
    expect(classes(slot("empty-state-icon"))).toContain("size-40");
    expect(classes(slot("empty-state-icon"))).toContain("[&>svg]:size-icon-20");
    expect(screen.getByText("No results found").className).toContain("text-label-lg");
    expect(screen.getByText("Try a different search term.").className).toContain("text-body-sm");
  });

  it("the default icon is a Lucide inbox element, decorative; icon swaps it and null removes the container", () => {
    const { rerender } = render(<EmptyState title="Nothing here yet" />);
    let svg = slot("empty-state-icon")!.querySelector("svg")!;
    expect(svg.getAttribute("class")).toContain("lucide-inbox");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(classes(slot("empty-state-icon"))).toEqual(
      expect.arrayContaining(["[&>svg]:size-icon-24", "text-fg-muted"]),
    );
    rerender(<EmptyState title="No results found" icon={<Search />} />);
    svg = slot("empty-state-icon")!.querySelector("svg")!;
    expect(svg.getAttribute("class")).toContain("lucide-search");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    rerender(<EmptyState title="Nothing here yet" icon={null} />);
    expect(slot("empty-state-icon")).toBeNull();
    expect(document.querySelector("svg")).toBeNull();
  });

  it("a passed element is made aria-hidden and sized by the container: icon/24 (md), icon/20 (sm)", () => {
    for (const [size, iconClass, other] of [
      ["md", "[&>svg]:size-icon-24", "[&>svg]:size-icon-20"],
      ["sm", "[&>svg]:size-icon-20", "[&>svg]:size-icon-24"],
    ] as const) {
      // An element with no aria-hidden of its own, and one that tries to opt out: both end up hidden.
      for (const icon of [<Search key="a" />, <Search key="b" aria-hidden={false} />]) {
        cleanup();
        render(<EmptyState size={size} title="No results found" icon={icon} />);
        const box = slot("empty-state-icon")!;
        const svg = box.querySelector("svg")!;
        expect(svg.parentElement, size).toBe(box);
        expect(svg.getAttribute("class"), size).toContain("lucide-search");
        expect(svg.getAttribute("aria-hidden"), size).toBe("true");
        expect(box.getAttribute("aria-hidden"), size).toBe("true");
        expect(classes(box), size).toEqual(expect.arrayContaining([iconClass, "text-fg-muted"]));
        expect(classes(box), size).not.toContain(other);
      }
    }
  });

  it("a Fragment icon renders inside the aria-hidden container without cloning, so React doesn't warn", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      render(
        <EmptyState
          title="No results found"
          icon={
            <>
              <Search />
            </>
          }
        />,
      );
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
    const box = slot("empty-state-icon")!;
    const svg = box.querySelector("svg")!;
    expect(svg.parentElement).toBe(box);
    expect(svg.getAttribute("class")).toContain("lucide-search");
    expect(box.getAttribute("aria-hidden")).toBe("true");
    expect(classes(box)).toContain("[&>svg]:size-icon-24");
  });

  it("only the direct child svg is sized: an svg nested inside the icon element is not", () => {
    // The CSS selectors Tailwind builds from the container's arbitrary variants (`[&>svg]:size-icon-24` →
    // `.\[\&\>svg\]\:size-icon-24>svg`; `_` is a descendant space), so the test checks which svgs they reach in the rendered DOM.
    const escape = (cls: string) => cls.replace(/[^a-zA-Z0-9_-]/g, (c) => `\\${c}`);
    const sizing = (box: Element) =>
      classes(box)
        .filter((cls) => /^\[&[^\]]*svg\]:size-/.test(cls))
        .map((cls) =>
          cls
            .slice(1, cls.indexOf("]:"))
            .replace("&", `.${escape(cls)}`)
            .replace(/_/g, " "),
        );

    render(<EmptyState title="Nothing here yet" icon={<Search />} />);
    const direct = slot("empty-state-icon")!;
    const directSvg = direct.querySelector("svg")!;
    expect(sizing(direct)).toEqual([`.${escape("[&>svg]:size-icon-24")}>svg`]);
    expect(sizing(direct).some((selector) => directSvg.matches(selector))).toBe(true);
    cleanup();

    render(
      <EmptyState
        title="Nothing here yet"
        icon={
          <span data-testid="wrapper">
            <svg data-testid="nested" viewBox="0 0 16 16" />
          </span>
        }
      />,
    );
    const box = slot("empty-state-icon")!;
    const nested = screen.getByTestId("nested");
    expect(nested.parentElement).toBe(screen.getByTestId("wrapper"));
    expect(screen.getByTestId("wrapper").parentElement).toBe(box);
    expect(sizing(box).length).toBeGreaterThan(0);
    expect(sizing(box).filter((selector) => nested.matches(selector))).toEqual([]);
    expect(nested.getAttribute("class")).toBeNull();
  });

  it("the title is text by default; headingLevel makes it a real heading", () => {
    const { rerender } = render(<EmptyState title="Nothing here yet" />);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByText("Nothing here yet").tagName).toBe("P");
    for (const level of [2, 3, 4] as const) {
      rerender(<EmptyState title="Nothing here yet" headingLevel={level} />);
      expect(screen.getByRole("heading", { name: "Nothing here yet", level })).toBeTruthy();
    }
  });

  it("the description and the action render only when set; the action is a real button", () => {
    const { rerender } = render(<EmptyState title="You're all caught up" />);
    expect(slot("empty-state-text")!.querySelectorAll("p")).toHaveLength(1);
    expect(slot("empty-state-action")).toBeNull();
    rerender(
      <EmptyState
        title="No members match these filters"
        action={
          <Button size="sm" variant="secondary">
            Clear filters
          </Button>
        }
      />,
    );
    const button = screen.getByRole("button", { name: "Clear filters" });
    expect(button.tagName).toBe("BUTTON");
    expect(slot("empty-state-action")!.contains(button)).toBe(true);
  });

  it("passes div props through and merges className", () => {
    render(<EmptyState title="Nothing here yet" id="empty" data-testid="empty" className="mt-16" />);
    const root = screen.getByTestId("empty");
    expect(root.id).toBe("empty");
    expect(classes(root)).toEqual(expect.arrayContaining(["mt-16", "py-48"]));
  });

  it("in a Table: the header cells stay, one row with one cell spanning every column; no hover on that row", () => {
    render(
      <Table aria-label="Invoices">
        <TableHeader>
          <TableRow>
            <TableHead>Invoice</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead align="right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <td colSpan={3}>
              <EmptyState title="No invoices yet" />
            </td>
          </TableRow>
        </TableBody>
      </Table>,
    );
    const table = screen.getByRole("table", { name: "Invoices" });
    expect(screen.getAllByRole("columnheader")).toHaveLength(3);
    const bodyRows = table.querySelectorAll("tbody > tr");
    expect(bodyRows).toHaveLength(1);
    const cells = bodyRows[0]!.querySelectorAll("td");
    expect(cells).toHaveLength(1);
    expect(cells[0]!.colSpan).toBe(3);
    expect(slot("empty-state", cells[0]!)).not.toBeNull();
    const body = slot("table-body")!;
    expect(body.className).toContain("[&>tr:not(:has([data-slot=empty-state])):hover]:bg-bg-subtle");
    expect(body.className).not.toContain("[&>tr:hover]");
  });

  it("in a Card: the content slot holds the EmptyState directly; the Card keeps its heading", () => {
    render(
      <Card title="Recent activity">
        <EmptyState title="No activity yet" />
      </Card>,
    );
    expect(screen.getByRole("heading", { name: "Recent activity", level: 2 })).toBeTruthy();
    expect(screen.getAllByRole("heading")).toHaveLength(1);
    expect(slot("card-content")!.firstElementChild!.getAttribute("data-slot")).toBe("empty-state");
  });
});
