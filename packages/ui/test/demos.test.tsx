import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DemoGroup,
  DemoStack,
  EXAMPLE_SCREENS,
  type ExampleHref,
  type ExampleScreen,
  ExampleSideNav,
  ExampleTopBar,
} from "../src/demos.ts";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const SCREENS: ExampleScreen[] = ["home", "inbox", "profile", "notifications", "security", "members", "billing"];

describe("@grounded-ui/ui/demos", () => {
  it("exports exactly the demo helpers and the example app (types are erased)", async () => {
    const demos = await import("../src/demos.ts");
    expect(Object.keys(demos).sort()).toEqual([
      "DemoGroup",
      "DemoStack",
      "EXAMPLE_SCREENS",
      "ExampleSideNav",
      "ExampleTopBar",
    ]);
  });
});

describe("DemoGroup and DemoStack", () => {
  it("DemoGroup is a section with an h3 title and an optional description", () => {
    const { container, rerender } = render(
      <DemoGroup title="Sizes" description="sm, md and lg.">
        <button type="button">Child</button>
      </DemoGroup>,
    );
    const section = container.querySelector("section")!;
    expect(section).not.toBeNull();
    const heading = screen.getByRole("heading", { level: 3, name: "Sizes" });
    expect(section.contains(heading)).toBe(true);
    const description = screen.getByText("sm, md and lg.");
    expect(description.tagName).toBe("P");
    expect(description.className).toContain("text-fg-muted");
    expect(within(section).getByRole("button", { name: "Child" })).toBeTruthy();
    rerender(
      <DemoGroup title="Sizes">
        <button type="button">Child</button>
      </DemoGroup>,
    );
    expect(container.querySelector("p")).toBeNull();
  });

  it("DemoGroup and DemoStack take a className and render their children", () => {
    const { container } = render(
      <DemoStack className="gap-8">
        <DemoGroup title="A" className="p-16">
          one
        </DemoGroup>
        <DemoGroup title="B">two</DemoGroup>
      </DemoStack>,
    );
    const stack = container.firstElementChild as HTMLElement;
    expect(stack.tagName).toBe("DIV");
    // cn resolves the gap conflict in favour of the caller.
    expect(stack.className).toContain("gap-8");
    expect(stack.className).not.toContain("gap-40");
    expect(stack.querySelectorAll("section")).toHaveLength(2);
    expect(screen.getByRole("heading", { level: 3, name: "A" }).closest("section")!.className).toContain("p-16");
    expect(screen.getByText("one")).toBeTruthy();
    expect(screen.getByText("two")).toBeTruthy();
  });
});

describe("EXAMPLE_SCREENS", () => {
  it("lists the 7 screens of the example app, each with a label and an icon", () => {
    expect(Object.keys(EXAMPLE_SCREENS)).toEqual(SCREENS);
    expect(Object.fromEntries(SCREENS.map((s) => [s, EXAMPLE_SCREENS[s].label]))).toEqual({
      home: "Home",
      inbox: "Inbox",
      profile: "Profile",
      notifications: "Notifications",
      security: "Security",
      members: "Members",
      billing: "Billing",
    });
    for (const screenName of SCREENS) expect(EXAMPLE_SCREENS[screenName].icon, screenName).toBeTruthy();
  });
});

describe("ExampleTopBar", () => {
  it("is a banner with the Acme brand link to the home screen, help, notifications and the account menu", () => {
    render(<ExampleTopBar />);
    const bar = screen.getByRole("banner");
    const brand = within(bar).getByRole("link", { name: "Acme" });
    expect(brand.getAttribute("href")).toBe("#/app/home");
    expect(brand.className).toContain("focus-visible:outline-focus-ring");
    expect(within(bar).getByRole("button", { name: "Help" })).toBeTruthy();
    expect(within(bar).getByRole("button", { name: "Notifications" })).toBeTruthy();
    expect(within(bar).getByRole("button", { name: "Account menu" })).toBeTruthy();
    expect(
      within(bar).getByRole("button", { name: "Account menu" }).closest("[data-slot=app-top-bar-avatar]"),
    ).not.toBeNull();
  });

  it("href decides where the brand link points", () => {
    const href: ExampleHref = (screenName) => `/x/${screenName}`;
    render(<ExampleTopBar href={href} />);
    expect(screen.getByRole("link", { name: "Acme" }).getAttribute("href")).toBe("/x/home");
  });

  it("shows the search field from sm and a Search button below sm that opens the search dialog", async () => {
    // The example's search dialog has no footer close button, which DialogContent warns about in development.
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const user = userEvent.setup();
    render(<ExampleTopBar />);
    expect(
      screen.getByRole("searchbox", { name: "Search" }).closest("[data-slot=app-top-bar-search]")!.className,
    ).toContain("sm:block");
    const button = screen.getByRole("button", { name: "Search" });
    expect(button.className).toContain("sm:hidden");
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(button);
    const dialog = screen.getByRole("dialog", { name: "Search" });
    expect(within(dialog).getByRole("heading", { level: 2, name: "Search" })).toBeTruthy();
    const field = within(dialog).getByRole("searchbox", { name: "Search" });
    expect(field.getAttribute("placeholder")).toBe("Search");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("passes other AppTopBar props through", () => {
    render(<ExampleTopBar showActions={false} showAvatar={false} />);
    expect(screen.queryByRole("button", { name: "Help" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Account menu" })).toBeNull();
    expect(screen.getByRole("link", { name: "Acme" })).toBeTruthy();
  });
});

describe("ExampleSideNav", () => {
  const href: ExampleHref = (screenName) => `/app/${screenName}`;

  it("is the Main nav with a link per screen, the active one marked aria-current=page", () => {
    render(<ExampleSideNav active="inbox" href={href} />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    for (const screenName of SCREENS) {
      const link = within(nav).getByRole("link", { name: EXAMPLE_SCREENS[screenName].label });
      expect(link.getAttribute("href"), screenName).toBe(`/app/${screenName}`);
      if (screenName === "inbox") expect(link.getAttribute("aria-current")).toBe("page");
      else expect(link.hasAttribute("aria-current"), screenName).toBe(false);
    }
    expect(within(nav).getAllByRole("link")).toHaveLength(SCREENS.length);
  });

  it("points at #/app/<screen> by default and takes a label for the nav", () => {
    render(<ExampleSideNav active="home" label="Example" />);
    const nav = screen.getByRole("navigation", { name: "Example" });
    expect(within(nav).getByRole("link", { name: "Billing" }).getAttribute("href")).toBe("#/app/billing");
    expect(screen.queryByRole("navigation", { name: "Main" })).toBeNull();
  });

  it("Home and Inbox are in an unlabelled first section named Main; the rest in the Settings section", () => {
    render(<ExampleSideNav active="security" href={href} />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    const main = within(nav).getByRole("list", { name: "Main" });
    expect(
      within(main)
        .getAllByRole("link")
        .map((a) => a.textContent),
    ).toEqual(["Home", "Inbox"]);
    expect(within(nav).queryByText("Main")).toBeNull();
    const settings = within(nav).getByRole("list", { name: "Settings" });
    expect(
      within(settings)
        .getAllByRole("link")
        .map((a) => a.textContent),
    ).toEqual(["Profile", "Notifications", "Security", "Members", "Billing"]);
    expect(within(settings).getByRole("link", { name: "Security" }).getAttribute("aria-current")).toBe("page");
  });

  it("starts expanded and keeps the collapse choice across mounts", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<ExampleSideNav active="home" />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav.dataset.variant).toBe("expanded");
    await user.click(within(nav).getByRole("button", { name: "Collapse navigation" }));
    expect(nav.dataset.variant).toBe("collapsed");
    unmount();
    render(<ExampleSideNav active="inbox" />);
    const next = screen.getByRole("navigation", { name: "Main" });
    expect(next.dataset.variant).toBe("collapsed");
    // Restore the module state for the other tests.
    await user.click(within(next).getByRole("button", { name: "Expand navigation" }));
    expect(next.dataset.variant).toBe("expanded");
  });
});
