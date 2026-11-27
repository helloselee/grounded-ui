import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Menu, PanelLeftClose, PanelLeftOpen, Search, X } from "lucide-react";
import * as React from "react";
import { cn } from "../../lib/cn.ts";
import { colorTransition, focusRing, overlayScrim } from "../../lib/styles.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Input, type InputProps } from "../input/input.tsx";

/** Tailwind's `lg` breakpoint (64rem = 1024px): the side nav is persistent from here up, a drawer below it. */
const DESKTOP_QUERY = "(min-width: 64rem)";

interface AppShellContextValue {
  /** True when the shell has a side nav, so the top bar's menu button opens the drawer below `lg`. */
  hasSideNav: boolean;
  closeNav: () => void;
  /** Gives the shell the top bar's `brand` for the drawer's top row (the top bar is usually wrapped by the app). */
  setTopBarBrand: (brand: React.ReactNode) => void;
}

const AppShellContext = React.createContext<AppShellContextValue | null>(null);

/**
 * Where an `AppSideNav` is rendered: in the shell's persistent column (`lg` and up), in the drawer (below `lg`), or on
 * its own (a docs page, a test).
 */
type NavPlacement = "column" | "drawer" | "standalone";

const NavPlacementContext = React.createContext<NavPlacement>("standalone");

export type AppSideNavVariant = "expanded" | "collapsed";

const NavVariantContext = React.createContext<AppSideNavVariant>("expanded");

export type AppShellProps = Omit<React.ComponentPropsWithRef<"div">, "children"> & {
  /** One `AppTopBar`. Required: every screen has the same top bar. */
  topBar: React.ReactElement;
  /** One `AppSideNav`. Persistent on the left from `lg` up; below `lg` a drawer opened by the top bar's menu button. */
  sideNav?: React.ReactElement;
  /** The page: one `PageContainer` with a `PageHeader` first. Rendered inside `<main>`. */
  children: React.ReactNode;
  /** The brand in the drawer's top row. Defaults to the `brand` of the `AppTopBar`. */
  navBrand?: React.ReactNode;
  /** The visually hidden name of the nav drawer. */
  navTitle?: string;
  /** The accessible name of the drawer's close button. */
  closeNavLabel?: string;
  /** The text of the skip link, the first tab stop on the page. */
  skipLinkLabel?: string;
};

/**
 * The root layout of every screen: a skip link, the top bar, the side nav and
 * `<main>` (the main column, bg/surface). Full height; the document scrolls, and the top bar and the side nav stay put.
 * Below `lg` the side nav moves into a modal drawer on the left (Radix Dialog), opened by the top bar's menu button.
 */
export function AppShell({
  topBar,
  sideNav,
  children,
  navBrand,
  navTitle = "Navigation",
  closeNavLabel = "Close navigation",
  skipLinkLabel = "Skip to content",
  className,
  ...props
}: AppShellProps) {
  const [navOpen, setNavOpen] = React.useState(false);
  const mainId = React.useId();
  const mainRef = React.useRef<HTMLElement>(null);
  const [topBarBrand, setTopBarBrand] = React.useState<React.ReactNode>(null);

  // The drawer only exists below `lg`: close it when the window grows past the breakpoint.
  React.useEffect(() => {
    if (!navOpen || typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => {
      if (query.matches) setNavOpen(false);
    };
    onChange();
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [navOpen]);

  const context = React.useMemo<AppShellContextValue>(
    () => ({ hasSideNav: sideNav !== undefined, closeNav: () => setNavOpen(false), setTopBarBrand }),
    [sideNav],
  );

  return (
    <AppShellContext value={context}>
      <DialogPrimitive.Root open={navOpen} onOpenChange={setNavOpen}>
        <div
          data-slot="app-shell"
          className={cn("flex min-h-dvh flex-col bg-bg-surface text-body-md text-fg-default", className)}
          {...props}
        >
          <a
            href={`#${mainId}`}
            data-slot="app-shell-skip-link"
            // Focus main without touching the URL: hash routers would read the fragment as a route.
            onClick={(event) => {
              event.preventDefault();
              mainRef.current?.focus();
            }}
            className={cn(
              "sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:start-8 focus-visible:top-8 focus-visible:z-50",
              "focus-visible:rounded-md focus-visible:bg-bg-surface focus-visible:px-12 focus-visible:py-8",
              "focus-visible:text-label-lg focus-visible:text-fg-default focus-visible:shadow-md",
              focusRing,
            )}
          >
            {skipLinkLabel}
          </a>
          {topBar}
          <div className="flex flex-1">
            {sideNav ? (
              <div data-slot="app-shell-side-nav" className="hidden shrink-0 lg:block">
                <NavPlacementContext value="column">{sideNav}</NavPlacementContext>
              </div>
            ) : null}
            <main
              id={mainId}
              ref={mainRef}
              tabIndex={-1}
              data-slot="app-shell-main"
              className="min-w-0 flex-1 bg-bg-surface outline-none"
            >
              {children}
            </main>
          </div>
        </div>
        {sideNav ? (
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay data-slot="app-shell-drawer-overlay" aria-hidden="true" className={overlayScrim} />
            <DialogPrimitive.Content
              data-slot="app-shell-drawer"
              aria-describedby={undefined}
              className={cn(
                "fixed inset-y-0 start-0 z-50 flex w-app-side-nav-width-expanded flex-col",
                "border-e border-border-default bg-bg-subtle text-body-md text-fg-default shadow-md outline-none",
                "animate-fade-in motion-reduce:animate-none",
              )}
            >
              <DialogPrimitive.Title className="sr-only">{navTitle}</DialogPrimitive.Title>
              <div
                data-slot="app-shell-drawer-header"
                className="flex h-app-top-bar shrink-0 items-center justify-between gap-8 px-16"
              >
                <div className="flex max-h-control-md min-w-0 items-center text-heading-sm text-fg-default">
                  {navBrand ?? topBarBrand}
                </div>
                <DialogPrimitive.Close asChild>
                  <IconButton aria-label={closeNavLabel} icon={<X />} />
                </DialogPrimitive.Close>
              </div>
              <div className="min-h-0 flex-1">
                <NavPlacementContext value="drawer">{sideNav}</NavPlacementContext>
              </div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        ) : null}
      </DialogPrimitive.Root>
    </AppShellContext>
  );
}

export type AppTopBarProps = Omit<React.ComponentPropsWithRef<"header">, "children"> & {
  /** The product logo or wordmark, a link to the home screen. At most `--control-height-md` tall. */
  brand: React.ReactNode;
  /**
   * Show the menu button from `lg` up. Below `lg` it always shows, whatever this is, because it opens the nav drawer.
   * It is only rendered inside an `AppShell` with a `sideNav` (or with `onMenuClick` outside one).
   */
  showMenuButton?: boolean;
  /**
   * Called when the menu button is clicked. Inside an `AppShell` the drawer opens as well below `lg`; from `lg` up (with
   * `showMenuButton`) only this is called, since the side nav is already on screen.
   */
  onMenuClick?: React.MouseEventHandler<HTMLButtonElement>;
  /** Show the search field: the Grounded UI `Input` with a search icon, filling up to `--app-top-bar-search-width-max`. */
  showSearch?: boolean;
  /** Props of the search `Input`: `value`, `onChange`, `placeholder`… */
  searchProps?: InputProps;
  /** Below `sm` the search field is replaced by a Search IconButton in the actions; it calls this. */
  onSearchClick?: React.MouseEventHandler<HTMLButtonElement>;
  /** Show the `actions`. Rendered only when `actions` is set too. */
  showActions?: boolean;
  /** App-wide actions on the right: `IconButton` ghost md (help, notifications). */
  actions?: React.ReactNode;
  /** Show the `avatar` slot. Rendered only when `avatar` is set too. */
  showAvatar?: boolean;
  /** The account menu trigger, last on the right: a 36×36 button named "Account menu". A slot, not a Grounded UI component. */
  avatar?: React.ReactNode;
  /** The accessible name of the menu button. */
  menuLabel?: string;
  /** The accessible name of the search field and of the search button below `sm`. */
  searchLabel?: string;
};

/**
 * The bar at the top of every screen: `--app-top-bar-height` tall (border included), full width, sticky, a `<header>`
 * (the banner landmark). Left to right: menu button (below `lg`, and from `lg` up with `showMenuButton`), brand, search, a spacer, actions, avatar.
 */
export function AppTopBar({
  brand,
  showMenuButton = false,
  onMenuClick,
  showSearch = false,
  searchProps,
  onSearchClick,
  showActions = true,
  actions,
  showAvatar = true,
  avatar,
  menuLabel = "Open navigation",
  searchLabel = "Search",
  className,
  ...props
}: AppTopBarProps) {
  const shell = React.use(AppShellContext);
  // Hand the brand to the shell for the drawer's top row.
  const setTopBarBrand = shell?.setTopBarBrand;
  React.useLayoutEffect(() => {
    setTopBarBrand?.(brand);
  }, [setTopBarBrand, brand]);
  const hasActions = showActions && Boolean(actions);
  const menuButton = (
    <IconButton
      data-slot="app-top-bar-menu"
      aria-label={menuLabel}
      icon={<Menu />}
      // Always there below `lg` (it opens the drawer); from `lg` up only with `showMenuButton`.
      className={showMenuButton ? undefined : "lg:hidden"}
      onClick={(event) => {
        onMenuClick?.(event);
        // From `lg` up the side nav is a persistent column and the drawer doesn't exist: don't open it.
        if (shell?.hasSideNav && typeof window.matchMedia === "function" && window.matchMedia(DESKTOP_QUERY).matches) {
          event.preventDefault();
        }
      }}
    />
  );
  return (
    <header
      data-slot="app-top-bar"
      className={cn(
        "sticky top-0 z-40 flex h-app-top-bar w-full shrink-0 items-center gap-8 border-b border-border-default bg-bg-surface px-16",
        className,
      )}
      {...props}
    >
      {shell?.hasSideNav ? (
        <DialogPrimitive.Trigger asChild>{menuButton}</DialogPrimitive.Trigger>
      ) : onMenuClick ? (
        menuButton
      ) : null}
      <div
        data-slot="app-top-bar-brand"
        className="flex max-h-control-md min-w-0 items-center text-heading-sm text-fg-default"
      >
        {brand}
      </div>
      {showSearch ? (
        <div
          data-slot="app-top-bar-search"
          className="ms-16 hidden min-w-0 flex-1 max-w-app-top-bar-search-width-max sm:block"
        >
          <Input
            type="search"
            aria-label={searchLabel}
            placeholder={searchLabel}
            leadingIcon={<Search />}
            {...searchProps}
          />
        </div>
      ) : null}
      <div data-slot="app-top-bar-spacer" className="flex-1" />
      {showSearch || hasActions ? (
        <div data-slot="app-top-bar-actions" className="flex shrink-0 items-center gap-8">
          {showSearch ? (
            <IconButton aria-label={searchLabel} icon={<Search />} className="sm:hidden" onClick={onSearchClick} />
          ) : null}
          {hasActions ? actions : null}
        </div>
      ) : null}
      {showAvatar && avatar ? (
        <div data-slot="app-top-bar-avatar" className="flex shrink-0 items-center">
          {avatar}
        </div>
      ) : null}
    </header>
  );
}

export type AppSideNavProps = Omit<React.ComponentPropsWithRef<"nav">, "aria-label" | "aria-labelledby"> & {
  /** The navigation landmark's name. */
  label?: string;
  /**
   * `expanded` (240, icon and label) or `collapsed` (the 64 icon rail), controlled. Leave it unset for an uncontrolled
   * nav that starts at `defaultVariant`. The drawer is always expanded.
   */
  variant?: AppSideNavVariant;
  /** The starting variant of an uncontrolled nav. */
  defaultVariant?: AppSideNavVariant;
  /** Called by the collapse toggle with the new variant (controlled and uncontrolled). */
  onVariantChange?: (variant: AppSideNavVariant) => void;
  /**
   * Show the collapse toggle at the bottom of the nav. Never shown in the drawer. A controlled nav needs
   * `onVariantChange` as well, or the toggle can't change anything.
   */
  showCollapseToggle?: boolean;
  /** The toggle's accessible name while expanded. */
  collapseLabel?: string;
  /** The toggle's accessible name while collapsed. */
  expandLabel?: string;
  /** `AppSideNavItem`s and `AppSideNavSection`s. */
  children: React.ReactNode;
};

/**
 * The app-level navigation between product areas: a `<nav>` landmark with one list, on bg/subtle. In the shell's
 * column it is sticky under the top bar, as tall as the rest of the window, and scrolls on its own. The item icons sit
 * 24 from the nav's edge in both variants, so they don't move when it collapses.
 */
export function AppSideNav({
  label = "Main",
  variant: variantProp,
  defaultVariant = "expanded",
  onVariantChange,
  showCollapseToggle = true,
  collapseLabel = "Collapse navigation",
  expandLabel = "Expand navigation",
  className,
  children,
  ...props
}: AppSideNavProps) {
  const placement = React.use(NavPlacementContext);
  const [uncontrolledVariant, setUncontrolledVariant] = React.useState(defaultVariant);
  const variant = variantProp ?? uncontrolledVariant;
  const current: AppSideNavVariant = placement === "drawer" ? "expanded" : variant;
  const collapsed = current === "collapsed";
  return (
    <NavVariantContext value={current}>
      <nav
        data-slot="app-side-nav"
        data-variant={current}
        aria-label={label}
        className={cn(
          "relative flex flex-col bg-bg-subtle",
          placement === "drawer"
            ? "h-full"
            : [
                collapsed ? "w-app-side-nav-width-collapsed" : "w-app-side-nav-width-expanded",
                // The 1px end border is drawn over the nav's last pixel, so it doesn't push the centred rail items.
                "after:pointer-events-none after:absolute after:inset-y-0 after:end-0 after:w-px after:bg-border-default",
              ],
          placement === "column" && "sticky top-app-top-bar h-[calc(100dvh-var(--app-top-bar-height))]",
          className,
        )}
        {...props}
      >
        <ul className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-12 [scrollbar-width:thin]">{children}</ul>
        {showCollapseToggle && placement !== "drawer" ? (
          <div data-slot="app-side-nav-footer" className="flex shrink-0 px-12 pb-12">
            <IconButton
              size="sm"
              // 12 padding + 6 puts the 16 icon of the 28 button at x 24, in line with the item icons.
              className="ms-6"
              aria-label={collapsed ? expandLabel : collapseLabel}
              aria-expanded={!collapsed}
              icon={collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
              onClick={() => {
                const next = collapsed ? "expanded" : "collapsed";
                if (variantProp === undefined) setUncontrolledVariant(next);
                onVariantChange?.(next);
              }}
            />
          </div>
        ) : null}
      </nav>
    </NavVariantContext>
  );
}

export type AppSideNavSectionProps = Omit<React.ComponentPropsWithRef<"li">, "children"> & {
  /**
   * A short label above the group ("Settings") in caption/overline. It names the nested list. In the rail it is
   * visually hidden (it still names the list) and a 1px divider takes its place.
   */
  label?: string;
  /**
   * The nested list's accessible name when the section has no visible `label` (Figma `showLabel` off), so every
   * section's list is named. Not shown, in either variant. Ignored when `label` is set.
   */
  listLabel?: string;
  /** `AppSideNavItem`s. */
  children: React.ReactNode;
};

/**
 * A group of items. Sections are `--space-16` from what comes before and after them, in both variants. In the rail a
 * labelled section starts with a decorative 1px border/default divider where the label would be, 16 from the items on
 * either side of it.
 */
export function AppSideNavSection({ label, listLabel, className, children, ...props }: AppSideNavSectionProps) {
  const id = React.useId();
  const collapsed = React.use(NavVariantContext) === "collapsed";
  return (
    <li
      data-slot="app-side-nav-section"
      // 12 + the list's gap of 4 = 16 between a section and its neighbours.
      className={cn(
        "flex flex-col gap-4 not-first:mt-12 [&+*]:mt-12",
        // A divider at the very top of the rail would separate nothing.
        "[&:first-child>[data-slot=app-side-nav-section-divider]]:hidden",
        className,
      )}
      {...props}
    >
      {label ? (
        <span
          id={id}
          className={cn("text-caption-overline text-fg-muted", collapsed ? "sr-only" : "flex h-16 items-center px-12")}
        >
          {label}
        </span>
      ) : null}
      {label && collapsed ? (
        // Decorative: the nested list keeps its name from the hidden label, so the divider adds nothing to announce.
        // 36 wide like the items; 12 + the gap of 4 = 16 to the first item, as the section's 16 above it.
        <span
          aria-hidden="true"
          data-slot="app-side-nav-section-divider"
          className="mx-auto mb-12 h-px w-control-md shrink-0 bg-border-default"
        />
      ) : null}
      <ul
        aria-labelledby={label ? id : undefined}
        aria-label={label ? undefined : listLabel}
        className="flex flex-col gap-4"
      >
        {children}
      </ul>
    </li>
  );
}

export type AppSideNavItemProps = Omit<React.ComponentPropsWithRef<"a">, "children" | "aria-current"> & {
  /** The destination's route. Required: every item is a link. */
  href: string;
  /** A 16px Lucide icon. Decorative while the label shows; in the rail the label names the link. */
  icon: React.ReactNode;
  /** The destination's name, one or two words. */
  children: string;
  /** The current screen: sets `aria-current="page"`. Exactly one item per nav. */
  active?: boolean;
};

/**
 * One destination: a link (not a Button), `--control-height-md` tall, radius md. Expanded: icon and label, padding 12,
 * gap 8. Collapsed: a 36×36 icon with the label as its accessible name (`aria-label`); `title` is only a mouse
 * tooltip, as browsers don't show it on keyboard focus (a Tooltip is a follow-up). Active: bg/surface with a 1px
 * border/default edge. In the drawer a click also closes the drawer.
 */
export function AppSideNavItem({
  href,
  icon,
  children,
  active = false,
  className,
  onClick,
  ...props
}: AppSideNavItemProps) {
  const shell = React.use(AppShellContext);
  const collapsed = React.use(NavVariantContext) === "collapsed";
  return (
    <li data-slot="app-side-nav-item" className={cn("flex", collapsed && "justify-center")}>
      <a
        href={href}
        aria-current={active ? "page" : undefined}
        aria-label={collapsed ? children : undefined}
        title={collapsed ? children : undefined}
        className={cn(
          "group/item flex h-control-md items-center rounded-md text-label-lg text-fg-default",
          collapsed ? "w-control-md justify-center" : "min-w-0 flex-1 gap-8 px-12",
          colorTransition,
          focusRing,
          // An inset ring, not a border, so the active item's icon doesn't move by a pixel.
          active ? "bg-bg-surface inset-ring inset-ring-border-default" : "hover:bg-bg-surface",
          className,
        )}
        onClick={(event) => {
          onClick?.(event);
          shell?.closeNav();
        }}
        {...props}
      >
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 *:size-icon-16",
            active ? "text-fg-default" : "text-fg-muted group-hover/item:text-fg-default",
            colorTransition,
          )}
        >
          {icon}
        </span>
        {collapsed ? null : <span className="truncate">{children}</span>}
      </a>
    </li>
  );
}
