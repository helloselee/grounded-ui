import * as React from "react";
import { renderToString } from "react-dom/server";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Badge, Table, TableBody, TableCell, TableRow } from "../src";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const renderCell = (cell: React.ReactNode) =>
  render(
    <Table>
      <TableBody>
        <TableRow>{cell}</TableRow>
      </TableBody>
    </Table>,
  );

describe("TableCell kind=rich", () => {
  it("renders its children as given, directly in the cell: no truncating span, no flex wrapper", () => {
    renderCell(
      <TableCell kind="rich">
        <ul>
          <li>Alex Kim</li>
          <li>Sam Rivera</li>
        </ul>
      </TableCell>,
    );
    const cell = screen.getByRole("cell");
    const list = screen.getByRole("list");
    expect(cell.dataset.kind).toBe("rich");
    expect(cell.dataset.state).toBe("default");
    expect(list.parentElement).toBe(cell);
    expect(cell.querySelector(".truncate")).toBeNull();
    expect(cell.querySelector(":scope > div")).toBeNull();
  });

  it("keeps inline children (a Badge, a link) direct children too", () => {
    renderCell(
      <TableCell kind="rich">
        <Badge variant="success">Done</Badge> <a href="https://acme.example">Notes</a>
      </TableCell>,
    );
    const cell = screen.getByRole("cell");
    expect(screen.getByText("Done").parentElement).toBe(cell);
    expect(screen.getByRole("link", { name: "Notes" }).parentElement).toBe(cell);
  });

  it("md: sits at the top of the row, wraps, and pads 12 (align-top py-12 whitespace-normal replace py-0 align-middle)", () => {
    renderCell(<TableCell kind="rich">Wrapped text</TableCell>);
    const classes = screen.getByRole("cell").className.split(" ");
    expect(classes).toEqual(expect.arrayContaining(["align-top", "py-12", "whitespace-normal", "h-table-row-md"]));
    expect(classes).not.toContain("py-0");
    expect(classes).not.toContain("align-middle");
    expect(classes).toContain("text-body-md");
  });

  it("sm: pads 8", () => {
    renderCell(
      <TableCell kind="rich" size="sm">
        Wrapped text
      </TableCell>,
    );
    const classes = screen.getByRole("cell").className.split(" ");
    expect(classes).toEqual(expect.arrayContaining(["align-top", "py-8", "whitespace-normal", "h-table-row-sm"]));
    expect(classes).not.toContain("py-12");
    expect(classes).not.toContain("py-0");
    expect(classes).toContain("text-body-sm");
  });

  it("rowHeader: a rich th scope=row keeps its children direct", () => {
    renderCell(
      <TableCell kind="rich" rowHeader>
        <p>Jo Park</p>
      </TableCell>,
    );
    const header = screen.getByRole("rowheader");
    expect(header.getAttribute("scope")).toBe("row");
    expect(screen.getByText("Jo Park").parentElement).toBe(header);
  });

  it("loading: one aria-hidden text-width Skeleton bar (120, 12 high in md, 8 in sm) in the usual wrapper, instead of the content", () => {
    const { unmount } = renderCell(
      <TableCell kind="rich" state="loading">
        hidden
      </TableCell>,
    );
    const cell = screen.getByRole("cell");
    expect(cell.textContent).toBe("");
    expect(cell.dataset.state).toBe("loading");
    const bar = cell.querySelector<HTMLElement>('[data-slot="skeleton"]')!;
    expect(bar.getAttribute("aria-hidden")).toBe("true");
    expect(bar.className.split(" ")).toEqual(expect.arrayContaining(["w-[7.5rem]", "h-12", "max-w-full"]));
    // A loading bar is one value-like thing, so it keeps the flex wrapper (the content is not "as given" here).
    expect(bar.parentElement).not.toBe(cell);
    expect(bar.parentElement?.parentElement).toBe(cell);
    unmount();

    renderCell(<TableCell kind="rich" size="sm" state="loading" />);
    expect(screen.getByRole("cell").querySelector('[data-slot="skeleton"]')?.className.split(" ")).toContain("h-8");
  });

  it.each(["md", "sm"] as const)(
    "%s loading: lays out like a loading text cell (no rich classes; same class list apart from data-kind)",
    (size) => {
      const { unmount } = renderCell(
        <TableCell kind="rich" size={size} state="loading">
          hidden
        </TableCell>,
      );
      const rich = screen.getByRole("cell");
      const richClasses = rich.className.split(" ");
      expect(rich.dataset.kind).toBe("rich");
      for (const richClass of ["align-top", "py-12", "py-8", "whitespace-normal"]) {
        expect(richClasses).not.toContain(richClass);
      }
      expect(richClasses).toEqual(expect.arrayContaining(["py-0", "align-middle", `h-table-row-${size}`]));
      const richBar = rich.querySelector<HTMLElement>('[data-slot="skeleton"]')!.className;
      unmount();

      renderCell(
        <TableCell kind="text" size={size} state="loading">
          hidden
        </TableCell>,
      );
      const text = screen.getByRole("cell");
      expect(text.dataset.kind).toBe("text");
      expect(rich.className).toBe(text.className);
      expect(richBar).toBe(text.querySelector<HTMLElement>('[data-slot="skeleton"]')!.className);
    },
  );

  it("default keeps the rich classes (the gate is the state, not the kind alone)", () => {
    renderCell(<TableCell kind="rich">One line</TableCell>);
    const classes = screen.getByRole("cell").className.split(" ");
    expect(classes).toEqual(expect.arrayContaining(["align-top", "py-12", "whitespace-normal"]));
    expect(classes).not.toContain("py-0");
    expect(classes).not.toContain("align-middle");
  });

  it("keeps the caller's className after the rich classes", () => {
    renderCell(
      <TableCell kind="rich" className="py-0">
        Sam Okafor
      </TableCell>,
    );
    const classes = screen.getByRole("cell").className.split(" ");
    expect(classes).toContain("py-0");
    expect(classes).not.toContain("py-12");
    expect(classes).toEqual(expect.arrayContaining(["align-top", "whitespace-normal"]));
  });

  it("types: rich has no error or edited state and no progress props", () => {
    // @ts-expect-error kind="rich" has no error state
    void (<TableCell kind="rich" state="error" />);
    // @ts-expect-error kind="rich" has no edited state
    void (<TableCell kind="rich" state="edited" />);
    // @ts-expect-error value is for progress cells only
    void (<TableCell kind="rich" value={1} />);
    // Compiles: default and loading, with any children.
    const cells = [
      <TableCell key="a" kind="rich">
        <ul />
      </TableCell>,
      <TableCell key="b" kind="rich" state="loading" />,
    ];
    expect(cells).toHaveLength(2);
  });
});

/**
 * A host's prose styles (your app's styles, or a documentation page's) commonly style a list whose parent is a plain
 * `div`, `section` or `aside` without a `data-slot` (a wrapper block), and leave a list that belongs to a component
 * alone. So a list inside a rich cell must sit directly under the `td` / `th`, never under a plain wrapper.
 */
describe("Table keeps a rich cell's list out of plain wrappers", () => {
  const offenders = () =>
    Array.from(document.body.querySelectorAll<HTMLElement>("ul, ol"))
      .filter((list) => {
        const parent = list.parentElement;
        if (!parent || !["DIV", "SECTION", "ASIDE"].includes(parent.tagName)) return false;
        return !parent.hasAttribute("data-slot");
      })
      .map((list) => `${list.parentElement!.tagName.toLowerCase()} > ${list.tagName.toLowerCase()}`);

  it("a rich TableCell holding a list: the list's parent is the td", () => {
    renderCell(
      <TableCell kind="rich">
        <ul>
          <li>Priya Nair</li>
        </ul>
      </TableCell>,
    );
    expect(offenders()).toEqual([]);
    expect(screen.getByRole("list").parentElement?.tagName).toBe("TD");
  });
});

describe("Table scroll hint", () => {
  type Metrics = { scrollWidth: number; clientWidth: number; scrollLeft: number };

  const renderTable = () =>
    render(
      <Table aria-label="Invoices">
        <TableBody>
          <TableRow>
            <TableCell>INV-0144</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );

  /** jsdom lays nothing out, so the scroll metrics are set by hand (configurable, so a later test can change them). */
  const setMetrics = (el: HTMLElement, metrics: Metrics) => {
    for (const [key, value] of Object.entries(metrics)) {
      Object.defineProperty(el, key, { configurable: true, value });
    }
  };
  const scrollTo = (el: HTMLElement, metrics: Metrics) => {
    setMetrics(el, metrics);
    fireEvent.scroll(el);
  };
  const edges = (el: HTMLElement) => ({
    start: el.hasAttribute("data-overflow-start"),
    end: el.hasAttribute("data-overflow-end"),
  });

  class FakeResizeObserver {
    static instances: FakeResizeObserver[] = [];
    observed: Element[] = [];
    disconnect = vi.fn();
    constructor(private readonly callback: ResizeObserverCallback) {
      FakeResizeObserver.instances.push(this);
    }
    observe(el: Element) {
      this.observed.push(el);
    }
    unobserve() {}
    fire() {
      this.callback([], this as unknown as ResizeObserver);
    }
  }
  const stubResizeObserver = () => {
    FakeResizeObserver.instances = [];
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  };

  it("renders two decorative fades after the table, inside the scroll region", () => {
    renderTable();
    const region = screen.getByRole("region", { name: "Invoices" });
    const children = Array.from(region.children).map((el) => el.getAttribute("data-slot"));
    expect(children).toEqual(["table", "table-scroll-hint-start", "table-scroll-hint-end"]);
    for (const slot of ["table-scroll-hint-start", "table-scroll-hint-end"]) {
      const hint = region.querySelector<HTMLElement>(`[data-slot=${slot}]`)!;
      expect(hint.getAttribute("aria-hidden")).toBe("true");
      expect(hint.hasAttribute("tabindex")).toBe(false);
      expect(hint.textContent).toBe("");
      const classes = hint.className.split(" ");
      expect(classes).toEqual(
        expect.arrayContaining([
          "pointer-events-none",
          "select-none",
          "sticky",
          "col-start-1",
          "row-start-1",
          "w-32",
          "from-bg-surface",
          "to-transparent",
          "opacity-0",
          "transition-opacity",
          "duration-fast",
          "ease-standard",
          "motion-reduce:transition-none",
        ]),
      );
    }
    const start = region.querySelector<HTMLElement>("[data-slot=table-scroll-hint-start]")!.className.split(" ");
    expect(start).toEqual(
      expect.arrayContaining([
        "start-0",
        "justify-self-start",
        "bg-linear-to-r",
        "rtl:bg-linear-to-l",
        "[[data-overflow-start]>&]:opacity-100",
      ]),
    );
    expect(start).not.toContain("[[data-overflow-end]>&]:opacity-100");
    const end = region.querySelector<HTMLElement>("[data-slot=table-scroll-hint-end]")!.className.split(" ");
    expect(end).toEqual(
      expect.arrayContaining([
        "end-0",
        "justify-self-end",
        "bg-linear-to-l",
        "rtl:bg-linear-to-r",
        "[[data-overflow-end]>&]:opacity-100",
      ]),
    );
    expect(end).not.toContain("[[data-overflow-start]>&]:opacity-100");
  });

  it("the region stays the scroll element and tab stop, on one auto grid track as wide as the table, and the table its first child", () => {
    renderTable();
    const region = screen.getByRole("region", { name: "Invoices" });
    expect(region.dataset.slot).toBe("table-container");
    expect(region.dataset.variant).toBe("outline");
    expect(region.getAttribute("tabindex")).toBe("0");
    const classes = region.className.split(" ");
    expect(classes).toEqual(
      expect.arrayContaining([
        "relative",
        "grid",
        "grid-cols-[auto]",
        "overflow-x-auto",
        "w-full",
        "focus-visible:-outline-offset-2",
        "rounded-md",
      ]),
    );
    // A fixed 100% minimum would pin the track at the container's width and let the table overflow its own track,
    // so the sticky fades would drift away with it.
    expect(classes.some((c) => c.startsWith("grid-cols-[minmax"))).toBe(false);
    const table = region.firstElementChild as HTMLElement;
    expect(table.tagName).toBe("TABLE");
    expect(table.className.split(" ")).toEqual(expect.arrayContaining(["col-start-1", "row-start-1", "w-full"]));
  });

  it("the fades step in by space/2 on every side only while the region shows keyboard focus, so the inset ring is never covered", () => {
    renderTable();
    const region = screen.getByRole("region", { name: "Invoices" });
    const focused = "[[data-slot=table-container]:focus-visible>&]";
    const start = region.querySelector<HTMLElement>("[data-slot=table-scroll-hint-start]")!.className.split(" ");
    const end = region.querySelector<HTMLElement>("[data-slot=table-scroll-hint-end]")!.className.split(" ");
    expect(start).toEqual(expect.arrayContaining([`${focused}:my-2`, `${focused}:start-2`]));
    expect(end).toEqual(expect.arrayContaining([`${focused}:my-2`, `${focused}:end-2`]));
    // At rest the fades reach the frame: no unconditional margin, and the only unconditional insets are the sticky
    // `start-0` / `end-0` that pin each fade to its edge.
    for (const classes of [start, end]) {
      expect(classes.filter((c) => /^m[xyse]?-/.test(c))).toEqual([]);
    }
    expect(start.filter((c) => /^(start|end|inset)-/.test(c))).toEqual(["start-0"]);
    expect(end.filter((c) => /^(start|end|inset)-/.test(c))).toEqual(["end-0"]);
    // The ring itself is unchanged: the region's own focus classes, drawn inside the frame.
    expect(region.className.split(" ")).toEqual(
      expect.arrayContaining(["focus-visible:outline-focus-ring", "focus-visible:-outline-offset-2"]),
    );
  });

  it("server markup carries no overflow marks and no layout is read in render", () => {
    const html = renderToString(
      <Table aria-label="Invoices">
        <TableBody>
          <TableRow>
            <TableCell>INV-0144</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    // As attributes (the hints' class names mention `[data-overflow-*]` in their selectors, which is fine; the
    // server escapes the `>&` that follows).
    expect(html).not.toMatch(/\sdata-overflow-(start|end)[\s=>]/);
    expect(html).toContain("[[data-overflow-end]");
    expect(html).toContain('data-slot="table-scroll-hint-start"');
    expect(html).toContain('data-slot="table-scroll-hint-end"');
    expect(html.indexOf("</table>")).toBeLessThan(html.indexOf('data-slot="table-scroll-hint-start"'));
  });

  it("marks no edge when the table fits (and none in jsdom, where nothing has a width)", () => {
    renderTable();
    const region = screen.getByRole("region", { name: "Invoices" });
    expect(edges(region)).toEqual({ start: false, end: false });
    scrollTo(region, { scrollWidth: 600, clientWidth: 600, scrollLeft: 0 });
    expect(edges(region)).toEqual({ start: false, end: false });
    // Sub-pixel rounding is not an overflow.
    scrollTo(region, { scrollWidth: 601, clientWidth: 600, scrollLeft: 0 });
    expect(edges(region)).toEqual({ start: false, end: false });
  });

  it("marks the end at the start of the scroll, both in the middle, the start at the end", () => {
    renderTable();
    const region = screen.getByRole("region", { name: "Invoices" });
    scrollTo(region, { scrollWidth: 900, clientWidth: 600, scrollLeft: 0 });
    expect(edges(region)).toEqual({ start: false, end: true });
    scrollTo(region, { scrollWidth: 900, clientWidth: 600, scrollLeft: 150 });
    expect(edges(region)).toEqual({ start: true, end: true });
    scrollTo(region, { scrollWidth: 900, clientWidth: 600, scrollLeft: 300 });
    expect(edges(region)).toEqual({ start: true, end: false });
    // Within a pixel of an edge counts as that edge.
    scrollTo(region, { scrollWidth: 900, clientWidth: 600, scrollLeft: 299.5 });
    expect(edges(region)).toEqual({ start: true, end: false });
    scrollTo(region, { scrollWidth: 900, clientWidth: 600, scrollLeft: 0.5 });
    expect(edges(region)).toEqual({ start: false, end: true });
  });

  it('the marks are boolean attributes: an empty value when set, absent otherwise (never "true")', () => {
    renderTable();
    const region = screen.getByRole("region", { name: "Invoices" });
    expect(region.getAttribute("data-overflow-start")).toBeNull();
    expect(region.getAttribute("data-overflow-end")).toBeNull();
    scrollTo(region, { scrollWidth: 900, clientWidth: 600, scrollLeft: 150 });
    expect(region.getAttribute("data-overflow-start")).toBe("");
    expect(region.getAttribute("data-overflow-end")).toBe("");
    expect(region.outerHTML).toMatch(/\sdata-overflow-start=""/);
    expect(region.outerHTML).not.toMatch(/data-overflow-(start|end)="true"/);
    // Presence selectors, as the fades' `[[data-overflow-*]>&]` variants and the e2e tests use them.
    expect(region.matches("[data-overflow-start][data-overflow-end]")).toBe(true);
    scrollTo(region, { scrollWidth: 900, clientWidth: 600, scrollLeft: 0 });
    expect(region.getAttribute("data-overflow-start")).toBeNull();
    expect(region.getAttribute("data-overflow-end")).toBe("");
    expect(region.matches("[data-overflow-start]")).toBe(false);
  });

  it("RTL: a negative scrollLeft reads the same (start = the edge scrolled away from)", () => {
    renderTable();
    const region = screen.getByRole("region", { name: "Invoices" });
    scrollTo(region, { scrollWidth: 900, clientWidth: 600, scrollLeft: -0 });
    expect(edges(region)).toEqual({ start: false, end: true });
    scrollTo(region, { scrollWidth: 900, clientWidth: 600, scrollLeft: -150 });
    expect(edges(region)).toEqual({ start: true, end: true });
    scrollTo(region, { scrollWidth: 900, clientWidth: 600, scrollLeft: -300 });
    expect(edges(region)).toEqual({ start: true, end: false });
  });

  it("drops both marks when the table stops overflowing", () => {
    renderTable();
    const region = screen.getByRole("region", { name: "Invoices" });
    scrollTo(region, { scrollWidth: 900, clientWidth: 600, scrollLeft: 150 });
    expect(edges(region)).toEqual({ start: true, end: true });
    scrollTo(region, { scrollWidth: 900, clientWidth: 900, scrollLeft: 0 });
    expect(edges(region)).toEqual({ start: false, end: false });
  });

  it("re-measures when the region or the table is resized", () => {
    stubResizeObserver();
    renderTable();
    const region = screen.getByRole("region", { name: "Invoices" });
    const [observer] = FakeResizeObserver.instances;
    expect(observer).toBeDefined();
    expect(observer!.observed).toEqual([region, region.querySelector("table")]);
    setMetrics(region, { scrollWidth: 900, clientWidth: 600, scrollLeft: 0 });
    expect(edges(region)).toEqual({ start: false, end: false });
    act(() => observer!.fire());
    expect(edges(region)).toEqual({ start: false, end: true });
  });

  it("without ResizeObserver, re-measures on window resize", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderTable();
    const region = screen.getByRole("region", { name: "Invoices" });
    expect(add).toHaveBeenCalledWith("resize", expect.any(Function));
    setMetrics(region, { scrollWidth: 900, clientWidth: 600, scrollLeft: 0 });
    fireEvent(window, new Event("resize"));
    expect(edges(region)).toEqual({ start: false, end: true });
    unmount();
    expect(remove).toHaveBeenCalledWith("resize", expect.any(Function));
  });

  it("listens to scroll passively; unmount disconnects the observer and removes the scroll listener", () => {
    stubResizeObserver();
    const add = vi.spyOn(HTMLElement.prototype, "addEventListener");
    const { unmount } = renderTable();
    const region = screen.getByRole("region", { name: "Invoices" });
    // React itself listens to `scroll` on the root (capturing, not passive): only the region's own listener counts.
    const index = add.mock.calls.findIndex(([type], i) => type === "scroll" && add.mock.instances[i] === region);
    expect(index).toBeGreaterThanOrEqual(0);
    const scrollCall = add.mock.calls[index]!;
    expect(scrollCall[2]).toEqual({ passive: true });
    const remove = vi.spyOn(region, "removeEventListener");
    const [observer] = FakeResizeObserver.instances;
    expect(FakeResizeObserver.instances).toHaveLength(1);
    unmount();
    expect(observer!.disconnect).toHaveBeenCalledOnce();
    expect(remove).toHaveBeenCalledWith("scroll", scrollCall[1]);
    add.mockRestore();
  });

  it("a plain table has no frame but the same fades, from the surface it sits on", () => {
    render(
      <Table variant="plain" aria-label="Plain">
        <TableBody>
          <TableRow>
            <TableCell>Jane Cooper</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    const region = screen.getByRole("region", { name: "Plain" });
    expect(region.dataset.variant).toBe("plain");
    expect(region.className.split(" ")).not.toContain("rounded-md");
    expect(region.querySelectorAll("[data-slot^=table-scroll-hint]")).toHaveLength(2);
    expect(region.querySelector("[data-slot=table-scroll-hint-end]")?.className.split(" ")).toContain(
      "from-bg-surface",
    );
  });

  it("keeps a focusable, named region: keyboard scrolling is unchanged", () => {
    renderTable();
    const region = screen.getByRole("region", { name: "Invoices" });
    scrollTo(region, { scrollWidth: 900, clientWidth: 600, scrollLeft: 150 });
    region.focus();
    expect(document.activeElement).toBe(region);
    expect(region.className).toContain("focus-visible:outline-focus-ring");
    // The fades carry no interactive semantics, so the region has nothing else to announce.
    expect(screen.getByRole("region", { name: "Invoices" }).textContent).toBe("INV-0144");
  });
});
