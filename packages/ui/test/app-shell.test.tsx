import * as React from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AppShell,
  AppSideNav,
  AppSideNavItem,
  AppSideNavSection,
  type AppSideNavVariant,
  AppTopBar,
  PageContainer,
  PageHeader,
  cn,
} from "../src";

afterEach(cleanup);

const Icon = () => <svg data-testid="icon" />;

function Nav({
  variant,
  onVariantChange,
  showCollapseToggle,
  onProfile,
}: {
  variant?: AppSideNavVariant;
  onVariantChange?: (v: AppSideNavVariant) => void;
  showCollapseToggle?: boolean;
  onProfile?: React.MouseEventHandler<HTMLAnchorElement>;
}) {
  return (
    <AppSideNav variant={variant} onVariantChange={onVariantChange} showCollapseToggle={showCollapseToggle}>
      <AppSideNavItem href="/projects" icon={<Icon />} active>
        Projects
      </AppSideNavItem>
      <AppSideNavSection label="Settings">
        <AppSideNavItem href="/profile" icon={<Icon />} onClick={onProfile}>
          Profile
        </AppSideNavItem>
      </AppSideNavSection>
    </AppSideNav>
  );
}

function Shell({
  onProfile,
  withNav = true,
  onMenuClick,
  showMenuButton,
}: {
  onProfile?: React.MouseEventHandler<HTMLAnchorElement>;
  withNav?: boolean;
  onMenuClick?: () => void;
  showMenuButton?: boolean;
}) {
  const [variant, setVariant] = React.useState<AppSideNavVariant>("expanded");
  return (
    <AppShell
      topBar={
        <AppTopBar
          brand={<a href="/">Acme</a>}
          onMenuClick={onMenuClick}
          showMenuButton={showMenuButton}
          avatar={<button type="button" aria-label="Account menu" />}
        />
      }
      sideNav={withNav ? <Nav variant={variant} onVariantChange={setVariant} onProfile={onProfile} /> : undefined}
    >
      <PageContainer>
        <PageHeader title="Projects" />
      </PageContainer>
    </AppShell>
  );
}

describe("AppShell", () => {
  it("renders a skip link, the banner, one main nav and main, in that order", () => {
    render(<Shell />);
    const skip = screen.getByRole("link", { name: "Skip to content" });
    const banner = screen.getByRole("banner");
    const nav = screen.getByRole("navigation", { name: "Main" });
    const main = screen.getByRole("main");
    expect(skip.compareDocumentPosition(banner) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(banner.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(nav.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(main).getByRole("heading", { level: 1, name: "Projects" })).toBeTruthy();
    // The persistent column is hidden below lg; the drawer isn't mounted until it opens.
    expect(nav.closest("[data-slot=app-shell-side-nav]")?.className).toMatch(/\bhidden\b.*\blg:block\b/);
    expect(main.className).toContain("bg-bg-surface");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("the skip link moves focus to main without changing the URL", async () => {
    const before = location.href;
    render(<Shell />);
    await userEvent.click(screen.getByRole("link", { name: "Skip to content" }));
    expect(document.activeElement).toBe(screen.getByRole("main"));
    expect(location.href).toBe(before);
  });

  it("the menu button opens the nav in a named drawer with the brand and a close button; Esc closes it", async () => {
    const onMenuClick = vi.fn();
    render(<Shell onMenuClick={onMenuClick} />);
    const menu = screen.getByRole("button", { name: "Open navigation" });
    expect(menu.getAttribute("aria-expanded")).toBe("false");
    expect(menu.className).toContain("lg:hidden");
    await userEvent.click(menu);
    expect(onMenuClick).toHaveBeenCalledOnce();
    const drawer = screen.getByRole("dialog", { name: "Navigation" });
    expect(menu.getAttribute("aria-expanded")).toBe("true");
    expect(drawer.className).toContain("w-app-side-nav-width-expanded");
    const header = drawer.querySelector("[data-slot=app-shell-drawer-header]")!;
    expect(header.className).toContain("h-app-top-bar");
    expect(within(drawer).getByRole("link", { name: "Acme" })).toBeTruthy();
    expect(within(drawer).getByRole("button", { name: "Close navigation" })).toBeTruthy();
    const nav = within(drawer).getByRole("navigation", { name: "Main" });
    // No collapse toggle in the drawer, and it is always expanded.
    expect(nav.dataset.variant).toBe("expanded");
    expect(within(drawer).queryByRole("button", { name: "Collapse navigation" })).toBeNull();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(menu);
  });

  it("a nav link in the drawer runs its onClick and closes the drawer", async () => {
    const onProfile = vi.fn((e: React.MouseEvent) => e.preventDefault());
    render(<Shell onProfile={onProfile} />);
    await userEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    const drawer = screen.getByRole("dialog", { name: "Navigation" });
    await userEvent.click(within(drawer).getByRole("link", { name: "Profile" }));
    expect(onProfile).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("the close button closes the drawer", async () => {
    render(<Shell />);
    await userEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    await userEvent.click(screen.getByRole("button", { name: "Close navigation" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("has no menu button without a side nav, or outside an AppShell without onMenuClick", () => {
    render(<Shell withNav={false} />);
    expect(screen.queryByRole("button", { name: "Open navigation" })).toBeNull();
    cleanup();
    render(<AppTopBar brand="Acme" />);
    expect(screen.getByRole("banner").textContent).toBe("Acme");
    expect(screen.queryByRole("button")).toBeNull();
    cleanup();
    render(<AppTopBar brand="Acme" showMenuButton />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("showMenuButton defaults to false: the button is there below lg whatever the prop, from lg up only with it", () => {
    render(<Shell />);
    expect(screen.getByRole("button", { name: "Open navigation" }).className).toContain("lg:hidden");
    cleanup();
    render(<Shell showMenuButton={false} />);
    expect(screen.getByRole("button", { name: "Open navigation" }).className).toContain("lg:hidden");
    cleanup();
    render(<Shell showMenuButton />);
    expect(screen.getByRole("button", { name: "Open navigation" }).className).not.toContain("lg:hidden");
    cleanup();
    // Outside an AppShell, onMenuClick alone renders it, with or without the prop.
    render(<AppTopBar brand="Acme" showMenuButton={false} onMenuClick={() => {}} />);
    expect(screen.getByRole("button", { name: "Open navigation" }).className).toContain("lg:hidden");
  });

  it("from lg up the menu button calls onMenuClick but doesn't open the drawer", async () => {
    const matchMedia = vi.fn((query: string) => ({
      matches: query === "(min-width: 64rem)",
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    vi.stubGlobal("matchMedia", matchMedia);
    try {
      const onMenuClick = vi.fn();
      render(<Shell showMenuButton onMenuClick={onMenuClick} />);
      await userEvent.click(screen.getByRole("button", { name: "Open navigation" }));
      expect(onMenuClick).toHaveBeenCalledOnce();
      expect(screen.queryByRole("dialog")).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("AppTopBar", () => {
  it("is h-app-top-bar, sticky at z-40, with 16 padding at every width", () => {
    render(<Shell />);
    const bar = screen.getByRole("banner");
    expect(bar.className).toMatch(/\bsticky\b.*\btop-0\b.*\bz-40\b.*\bh-app-top-bar\b/);
    expect(bar.className).toContain("px-16");
    expect(bar.className).not.toMatch(/\bsm:px-/);
  });

  it("search: the Grounded UI Input capped at the search width token from sm, a Search IconButton below sm", async () => {
    const onSearchClick = vi.fn();
    render(
      <AppTopBar
        brand="Acme"
        showSearch
        searchProps={{ placeholder: "Search projects" }}
        onSearchClick={onSearchClick}
      />,
    );
    const field = screen.getByRole("searchbox", { name: "Search" });
    expect(field.getAttribute("placeholder")).toBe("Search projects");
    const slot = field.closest("[data-slot=app-top-bar-search]")!;
    expect(slot.className).toMatch(/\bhidden\b.*\bflex-1\b.*\bmax-w-app-top-bar-search-width-max\b.*\bsm:block\b/);
    const button = screen.getByRole("button", { name: "Search" });
    expect(button.className).toContain("sm:hidden");
    expect(button.closest("[data-slot=app-top-bar-actions]")).toBeTruthy();
    await userEvent.click(button);
    expect(onSearchClick).toHaveBeenCalledOnce();
    cleanup();
    render(<AppTopBar brand="Acme" />);
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("actions and the avatar slot are on the right, after a spacer", () => {
    render(
      <AppTopBar
        brand="Acme"
        actions={<button type="button">Help</button>}
        avatar={<button type="button" aria-label="Account menu" />}
      />,
    );
    const slots = [...screen.getByRole("banner").children].map((el) => (el as HTMLElement).dataset.slot);
    expect(slots).toEqual(["app-top-bar-brand", "app-top-bar-spacer", "app-top-bar-actions", "app-top-bar-avatar"]);
    expect(screen.getByRole("button", { name: "Account menu" })).toBeTruthy();
  });

  it("showActions and showAvatar hide their slots; the Search button stays with showSearch", () => {
    render(
      <AppTopBar
        brand="Acme"
        showSearch
        showActions={false}
        actions={<button type="button">Help</button>}
        showAvatar={false}
        avatar={<button type="button" aria-label="Account menu" />}
      />,
    );
    expect(screen.queryByRole("button", { name: "Help" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Account menu" })).toBeNull();
    expect(document.querySelector("[data-slot=app-top-bar-avatar]")).toBeNull();
    const actions = document.querySelector("[data-slot=app-top-bar-actions]")!;
    expect(within(actions as HTMLElement).getByRole("button", { name: "Search" })).toBeTruthy();
    cleanup();
    render(<AppTopBar brand="Acme" showActions={false} actions={<button type="button">Help</button>} />);
    expect(document.querySelector("[data-slot=app-top-bar-actions]")).toBeNull();
  });

  it("showActions and showAvatar default to true but render nothing without their slot", () => {
    render(<AppTopBar brand="Acme" showActions showAvatar />);
    const slots = [...screen.getByRole("banner").children].map((el) => (el as HTMLElement).dataset.slot);
    expect(slots).toEqual(["app-top-bar-brand", "app-top-bar-spacer"]);
  });
});

describe("AppSideNav", () => {
  it("marks only the active item with aria-current=page; a section label names its list", () => {
    render(<Shell />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: "Projects" }).getAttribute("aria-current")).toBe("page");
    expect(within(nav).getByRole("link", { name: "Profile" }).hasAttribute("aria-current")).toBe(false);
    const section = within(nav).getByRole("list", { name: "Settings" });
    expect(within(section).getByRole("link", { name: "Profile" })).toBeTruthy();
  });

  it("items are links; the icon is decorative and the label names the link", () => {
    render(
      <AppSideNav label="Docs">
        <AppSideNavItem href="/a" icon={<Icon />}>
          Guides
        </AppSideNavItem>
      </AppSideNav>,
    );
    expect(screen.getByTestId("icon").parentElement!.getAttribute("aria-hidden")).toBe("true");
    const link = screen.getByRole("link", { name: "Guides" });
    expect(link.tagName).toBe("A");
    expect(link.textContent).toBe("Guides");
    expect(link.className).toMatch(/\bh-control-md\b.*\bpx-12\b/);
    expect(screen.getByRole("navigation", { name: "Docs" })).toBeTruthy();
  });

  it("expanded is w-app-side-nav-width-expanded; the toggle collapses it to the rail and back", async () => {
    render(<Shell />);
    const column = document.querySelector("[data-slot=app-shell-side-nav]")!;
    const nav = within(column as HTMLElement).getByRole("navigation", { name: "Main" });
    expect(nav.className).toMatch(/\bw-app-side-nav-width-expanded\b/);
    expect(nav.className).toMatch(/\bsticky\b.*\btop-app-top-bar\b/);
    await userEvent.click(within(nav).getByRole("button", { name: "Collapse navigation" }));
    expect(nav.dataset.variant).toBe("collapsed");
    expect(nav.className).toMatch(/\bw-app-side-nav-width-collapsed\b/);
    // In the rail the label is the link's accessible name (aria-label) and mouse tooltip; the section label stays as
    // the list's name.
    const profile = within(nav).getByRole("link", { name: "Profile" });
    expect(profile.getAttribute("aria-label")).toBe("Profile");
    expect(profile.getAttribute("title")).toBe("Profile");
    expect(profile.textContent).toBe("");
    expect(within(nav).getByRole("list", { name: "Settings" })).toBeTruthy();
    // A decorative border/default divider stands where the section label would be.
    const dividers = nav.querySelectorAll("[data-slot=app-side-nav-section-divider]");
    expect(dividers).toHaveLength(1);
    const divider = dividers[0]!;
    expect(divider.getAttribute("aria-hidden")).toBe("true");
    expect(divider.className).toMatch(/\bh-px\b/);
    expect(divider.className).toMatch(/\bbg-border-default\b/);
    expect(divider.nextElementSibling).toBe(within(nav).getByRole("list", { name: "Settings" }));
    expect(within(nav).queryByRole("separator")).toBeNull();
    await userEvent.click(within(nav).getByRole("button", { name: "Expand navigation" }));
    expect(nav.dataset.variant).toBe("expanded");
    expect(within(nav).getByRole("link", { name: "Profile" }).hasAttribute("title")).toBe(false);
    expect(within(nav).getByRole("link", { name: "Profile" }).hasAttribute("aria-label")).toBe(false);
    expect(nav.querySelector("[data-slot=app-side-nav-section-divider]")).toBeNull();
  });

  it("the toggle's aria-expanded is true while expanded and false in the rail", async () => {
    render(<Nav />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    const collapse = within(nav).getByRole("button", { name: "Collapse navigation" });
    expect(collapse.getAttribute("aria-expanded")).toBe("true");
    await userEvent.click(collapse);
    expect(nav.dataset.variant).toBe("collapsed");
    const expand = within(nav).getByRole("button", { name: "Expand navigation" });
    expect(expand.getAttribute("aria-expanded")).toBe("false");
    await userEvent.click(expand);
    expect(within(nav).getByRole("button", { name: "Collapse navigation" }).getAttribute("aria-expanded")).toBe("true");
    cleanup();
    // Controlled: the attribute follows the variant prop.
    render(<Nav variant="collapsed" />);
    expect(screen.getByRole("button", { name: "Expand navigation" }).getAttribute("aria-expanded")).toBe("false");
  });

  it("rail: an unlabelled section gets no divider", () => {
    render(
      <AppSideNav defaultVariant="collapsed">
        <AppSideNavItem href="/a" icon={<Icon />}>
          A
        </AppSideNavItem>
        <AppSideNavSection>
          <AppSideNavItem href="/b" icon={<Icon />}>
            B
          </AppSideNavItem>
        </AppSideNavSection>
      </AppSideNav>,
    );
    expect(document.querySelector("[data-slot=app-side-nav-section-divider]")).toBeNull();
  });

  it("listLabel names an unlabelled section's list without showing any text, in both variants", () => {
    for (const variant of ["expanded", "collapsed"] as const) {
      render(
        <AppSideNav variant={variant}>
          <AppSideNavSection listLabel="Primary">
            <AppSideNavItem href="/a" icon={<Icon />}>
              A
            </AppSideNavItem>
          </AppSideNavSection>
          <AppSideNavSection label="Settings" listLabel="Ignored">
            <AppSideNavItem href="/b" icon={<Icon />}>
              B
            </AppSideNavItem>
          </AppSideNavSection>
        </AppSideNav>,
      );
      const nav = screen.getByRole("navigation", { name: "Main" });
      const list = within(nav).getByRole("list", { name: "Primary" });
      expect(within(list).getByRole("link", { name: "A" })).toBeTruthy();
      expect(within(nav).queryByText("Primary")).toBeNull();
      // A visible label wins.
      expect(within(nav).getByRole("list", { name: "Settings" })).toBeTruthy();
      expect(within(nav).queryByRole("list", { name: "Ignored" })).toBeNull();
      // Only the labelled section draws a rail divider.
      expect(nav.querySelectorAll("[data-slot=app-side-nav-section-divider]")).toHaveLength(
        variant === "collapsed" ? 1 : 0,
      );
      cleanup();
    }
  });

  it("uncontrolled: starts at defaultVariant and the toggle switches it, calling onVariantChange", async () => {
    const onVariantChange = vi.fn();
    render(
      <AppSideNav defaultVariant="collapsed" onVariantChange={onVariantChange}>
        <AppSideNavItem href="/projects" icon={<Icon />}>
          Projects
        </AppSideNavItem>
      </AppSideNav>,
    );
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav.dataset.variant).toBe("collapsed");
    await userEvent.click(screen.getByRole("button", { name: "Expand navigation" }));
    expect(nav.dataset.variant).toBe("expanded");
    expect(onVariantChange).toHaveBeenLastCalledWith("expanded");
    await userEvent.click(screen.getByRole("button", { name: "Collapse navigation" }));
    expect(nav.dataset.variant).toBe("collapsed");
    expect(onVariantChange).toHaveBeenLastCalledWith("collapsed");
  });

  it("uncontrolled without any handler: expanded by default, and the toggle still works", async () => {
    render(<Nav />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav.dataset.variant).toBe("expanded");
    await userEvent.click(screen.getByRole("button", { name: "Collapse navigation" }));
    expect(nav.dataset.variant).toBe("collapsed");
  });

  it("controlled: variant wins; the toggle only asks for the change", async () => {
    const onVariantChange = vi.fn();
    render(<Nav variant="expanded" onVariantChange={onVariantChange} />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    await userEvent.click(screen.getByRole("button", { name: "Collapse navigation" }));
    expect(onVariantChange).toHaveBeenCalledWith("collapsed");
    expect(nav.dataset.variant).toBe("expanded");
  });

  it("showCollapseToggle={false} hides the toggle", () => {
    render(<Nav showCollapseToggle={false} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.querySelector("[data-slot=app-side-nav-footer]")).toBeNull();
  });
});

describe("PageContainer", () => {
  it("default: start-aligned 1040 content box, padding 16 / 24 from sm / 32 from lg", () => {
    render(<PageContainer>content</PageContainer>);
    const el = screen.getByText("content").closest("[data-slot=page-container]")!;
    expect(el.getAttribute("data-width")).toBe("default");
    for (const c of ["px-16", "sm:px-24", "lg:px-32", "pt-24", "pb-32", "sm:pt-32", "sm:pb-48"])
      expect(el.className.split(" ")).toContain(c);
    const content = screen.getByText("content");
    expect(content.className).toBe("max-w-page-container-max-width-default");
    expect(content.className).not.toContain("mx-auto");
  });

  it("narrow: start-aligned 720 content box", () => {
    render(<PageContainer width="narrow">content</PageContainer>);
    expect(screen.getByText("content").className).toBe("max-w-page-container-max-width-narrow");
  });
});

describe("PageHeader", () => {
  it("title is the h1; description, actions and back are optional; 24 below the header", () => {
    render(
      <PageHeader
        title="Settings"
        description="Manage your profile."
        showActions
        actions={<button type="button">New project</button>}
        showBack
        backHref="/projects"
        backLabel="Projects"
      />,
    );
    const h1 = screen.getByRole("heading", { level: 1, name: "Settings" });
    expect(h1.className).toContain("text-heading-lg");
    expect(screen.getByText("Manage your profile.").className).toContain("text-fg-muted");
    expect(screen.getByRole("button", { name: "New project" }).parentElement!.dataset.slot).toBe("page-header-actions");
    const back = screen.getByRole("link", { name: "Projects" });
    expect(back.getAttribute("href")).toBe("/projects");
    expect(back.className).toMatch(/\btext-label-md\b.*\btext-fg-muted\b/);
    expect(back.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(h1.closest("[data-slot=page-header]")!.className).toContain("mb-24");
    cleanup();
    const { container } = render(<PageHeader title="Projects" />);
    expect(container.querySelector("p")).toBeNull();
    expect(container.querySelector("a")).toBeNull();
    expect(container.querySelector("[data-slot=page-header-actions]")).toBeNull();
  });

  it("showActions and showBack default to false, showDescription to true", () => {
    render(
      <PageHeader
        title="Settings"
        description="Manage your profile."
        actions={<button type="button">New project</button>}
        backHref="/projects"
      />,
    );
    expect(screen.getByText("Manage your profile.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "New project" })).toBeNull();
    expect(document.querySelector("[data-slot=page-header-actions]")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("showDescription, showActions and showBack hide their parts; the back label defaults to Back", () => {
    const parts = {
      description: "Manage your profile.",
      actions: <button type="button">New project</button>,
      backHref: "/projects",
    };
    const { rerender } = render(<PageHeader title="Settings" {...parts} showActions showBack />);
    expect(screen.getByRole("link", { name: "Back" }).getAttribute("href")).toBe("/projects");
    expect(screen.getByRole("button", { name: "New project" })).toBeTruthy();
    rerender(<PageHeader title="Settings" {...parts} showDescription={false} showActions={false} showBack={false} />);
    expect(screen.queryByText("Manage your profile.")).toBeNull();
    expect(screen.queryByRole("button", { name: "New project" })).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Settings" })).toBeTruthy();
  });

  it("showBack without backHref renders no link", () => {
    render(<PageHeader title="Settings" showBack backLabel="Projects" />);
    expect(screen.queryByRole("link")).toBeNull();
  });
});

describe("cn and the layout tokens", () => {
  it("knows the shell and page size utilities", () => {
    expect(cn("max-w-page-container-max-width-default", "max-w-page-container-max-width-narrow")).toBe(
      "max-w-page-container-max-width-narrow",
    );
    expect(cn("h-app-top-bar", "h-control-md")).toBe("h-control-md");
    expect(cn("w-app-side-nav-width-expanded", "w-app-side-nav-width-collapsed")).toBe(
      "w-app-side-nav-width-collapsed",
    );
    expect(cn("max-w-app-top-bar-search-width-max", "max-w-page-container-max-width-narrow")).toBe(
      "max-w-page-container-max-width-narrow",
    );
  });
});
