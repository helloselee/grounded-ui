import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Badge, Button, buttonVariants, IconButton, Input, Toast, ToastProvider, ToastViewport } from "../src";

afterEach(cleanup);

// Tailwind turns an arbitrary variant such as `[&>svg]:size-icon-16` into the selector `.\[\&\>svg\]\:size-icon-16>svg`
// (`_` would be a descendant space). These tests rebuild those selectors from the rendered classes and check which
// svgs they reach, so an svg nested inside a child element of an icon slot keeps its own size.
const escape = (cls: string) => cls.replace(/[^a-zA-Z0-9_-]/g, (c) => `\\${c}`);

/**
 * The selectors built from every svg arbitrary variant on any element under `root`, once each: a class on two elements
 * (Badge's root and its icon box) is still one CSS rule.
 */
function svgSelectors(root: ParentNode) {
  const classes = [root, ...root.querySelectorAll("*")]
    .filter((el): el is Element => el instanceof Element)
    .flatMap((el) => (el.getAttribute("class") ?? "").split(/\s+/))
    .filter((cls) => cls.startsWith("[&") && cls.includes("svg"));
  return [...new Set(classes)].map((cls) =>
    cls
      .slice(1, cls.indexOf("]:"))
      .replace("&", `.${escape(cls)}`)
      .replace(/_/g, " "),
  );
}

const reached = (root: ParentNode, svg: Element) => svgSelectors(root).filter((selector) => svg.matches(selector));

const nestedIcon = (
  <span data-testid="wrapper">
    <svg data-testid="nested" viewBox="0 0 16 16" />
  </span>
);

describe("svg selectors reach only a direct child svg", () => {
  it("no component in this file uses a descendant svg selector", () => {
    render(
      <>
        <Button leadingIcon={<svg />} trailingIcon={<svg />}>
          Save
        </Button>
        <IconButton aria-label="Edit row" icon={<svg />} />
        <Badge leadingIcon={<svg />}>Verified</Badge>
        <Input aria-label="Search" leadingIcon={<svg />} trailing={<svg />} />
      </>,
    );
    const svgClasses = [...document.body.querySelectorAll("*")]
      .flatMap((el) => (el.getAttribute("class") ?? "").split(/\s+/))
      .filter((cls) => cls.startsWith("[&") && cls.includes("svg"));
    expect(svgClasses.length).toBeGreaterThan(0);
    expect(svgClasses.filter((cls) => !cls.startsWith("[&>svg"))).toEqual([]);
  });

  it("Button: leading and trailing icons are sized; an svg nested inside them is not", () => {
    render(
      <Button leadingIcon={<svg data-testid="lead" />} trailingIcon={<svg data-testid="trail" />}>
        Save
      </Button>,
    );
    const button = screen.getByRole("button");
    expect(reached(button, screen.getByTestId("lead"))).not.toEqual([]);
    expect(reached(button, screen.getByTestId("trail"))).not.toEqual([]);
    cleanup();

    render(<Button leadingIcon={nestedIcon}>Save</Button>);
    expect(reached(screen.getByRole("button"), screen.getByTestId("nested"))).toEqual([]);
  });

  it("buttonVariants: an svg placed directly in a link styled as a button is sized", () => {
    render(
      <a href="/sources/3" className={buttonVariants({ variant: "secondary", size: "sm" })}>
        Open
        <svg data-testid="direct" />
      </a>,
    );
    const link = screen.getByRole("link");
    const svg = screen.getByTestId("direct");
    expect(svg.parentElement).toBe(link);
    expect(reached(link, svg)).toContain(
      `.${escape("[&>svg:not([class*='size-'])]:size-icon-16")}>svg:not([class*='size-'])`,
    );
    expect(reached(link, svg)).toContain(`.${escape("[&>svg]:shrink-0")}>svg`);
  });

  it("IconButton: the icon is sized; an svg nested inside it is not", () => {
    render(<IconButton aria-label="Edit row" icon={<svg data-testid="icon" />} />);
    expect(reached(screen.getByRole("button"), screen.getByTestId("icon"))).not.toEqual([]);
    cleanup();

    render(<IconButton aria-label="Edit row" icon={nestedIcon} />);
    expect(reached(screen.getByRole("button"), screen.getByTestId("nested"))).toEqual([]);
  });

  it("Badge: the leading icon is sized to 12; an svg nested inside it is not", () => {
    const { container } = render(<Badge leadingIcon={<svg data-testid="icon" />}>Verified</Badge>);
    expect(reached(container, screen.getByTestId("icon"))).toEqual([
      `.${escape("[&>svg]:size-icon-12")}>svg`,
      `.${escape("[&>svg]:shrink-0")}>svg`,
    ]);
    cleanup();

    const nested = render(<Badge leadingIcon={nestedIcon}>Verified</Badge>);
    expect(reached(nested.container, screen.getByTestId("nested"))).toEqual([]);
  });

  it("Badge: an svg placed directly in the badge (before its text) is sized to 12 and does not shrink", () => {
    const { container } = render(
      <Badge>
        <svg data-testid="direct" viewBox="0 0 16 16" />
        Verified
      </Badge>,
    );
    const svg = screen.getByTestId("direct");
    expect(svg.parentElement).toBe(container.firstElementChild);
    expect(reached(container, svg)).toEqual([
      `.${escape("[&>svg]:size-icon-12")}>svg`,
      `.${escape("[&>svg]:shrink-0")}>svg`,
    ]);
  });

  it("Input: leading and trailing icons are sized; a nested svg (clear button, wrapped icon) is not", () => {
    const { container } = render(
      <Input aria-label="Search" leadingIcon={<svg data-testid="lead" />} trailing={<svg data-testid="trail" />} />,
    );
    expect(reached(container, screen.getByTestId("lead"))).toContain(`.${escape("[&>svg]:size-icon-16")}>svg`);
    expect(reached(container, screen.getByTestId("trail"))).toContain(`.${escape("[&>svg]:size-icon-16")}>svg`);
    cleanup();

    const nested = render(
      <Input
        aria-label="Search"
        leadingIcon={nestedIcon}
        trailing={<IconButton size="sm" aria-label="Clear" icon={<svg data-testid="clear" />} />}
      />,
    );
    expect(reached(nested.container, screen.getByTestId("nested"))).toEqual([]);
    // The clear button's icon is sized by the IconButton's own icon slot (its parent), not by the Input's slot.
    const trailingSlot = nested.container.querySelector("[data-slot=input] > span:last-child")!;
    const clear = screen.getByTestId("clear");
    expect(trailingSlot.contains(clear)).toBe(true);
    expect(clear.parentElement).not.toBe(trailingSlot);
    expect(clear.parentElement!.closest("[data-slot=icon-button]")).not.toBeNull();
  });

  it("Toast: the variant icon is sized to 20; the loading Spinner's nested svg keeps its own size", () => {
    const shown = (variant: "success" | "loading") =>
      render(
        <ToastProvider duration={Infinity}>
          <Toast title="Changes saved" variant={variant} />
          <ToastViewport />
        </ToastProvider>,
      );
    shown("success");
    let box = document.querySelector("[data-slot=toast-icon]")!;
    expect(box.className).toContain("[&>svg]:size-icon-20");
    expect(box.className).not.toContain("[&_svg]");
    expect(reached(box, box.querySelector(":scope > svg")!)).toEqual([`.${escape("[&>svg]:size-icon-20")}>svg`]);
    cleanup();

    shown("loading");
    box = document.querySelector("[data-slot=toast-icon]")!;
    const spinnerSvg = box.querySelector("[data-slot=spinner] svg")!;
    expect(spinnerSvg.parentElement!.parentElement).toBe(box);
    expect(reached(box, spinnerSvg)).toEqual([]);
    expect(spinnerSvg.getAttribute("class")).toContain("size-icon-20");
  });
});
