import { Bell, CircleHelp, CreditCard, House, Inbox, Lock, Search, User, UserRound, Users } from "lucide-react";
import * as React from "react";
import {
  AppSideNav,
  AppSideNavItem,
  AppSideNavSection,
  type AppSideNavVariant,
  AppTopBar,
  type AppTopBarProps,
} from "../components/app-shell/app-shell.tsx";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from "../components/dialog/dialog.tsx";
import { IconButton } from "../components/icon-button/icon-button.tsx";
import { Input } from "../components/input/input.tsx";
import { focusRing } from "../lib/styles.ts";

/**
 * The screens of the example app that demos built on the shell share. Home and Inbox are the nav's first section,
 * which shows no label; the rest are its Settings section, one route per item.
 */
export type ExampleScreen = "home" | "inbox" | "profile" | "notifications" | "security" | "members" | "billing";

export const EXAMPLE_SCREENS: Record<ExampleScreen, { label: string; icon: React.ReactNode }> = {
  home: { label: "Home", icon: <House /> },
  inbox: { label: "Inbox", icon: <Inbox /> },
  profile: { label: "Profile", icon: <UserRound /> },
  notifications: { label: "Notifications", icon: <Bell /> },
  security: { label: "Security", icon: <Lock /> },
  members: { label: "Members", icon: <Users /> },
  billing: { label: "Billing", icon: <CreditCard /> },
};

const MAIN: ExampleScreen[] = ["home", "inbox"];
/** The accessible name of the first section's list. The section shows no visible label. */
const MAIN_LIST_LABEL = "Main";
const SETTINGS: ExampleScreen[] = ["profile", "notifications", "security", "members", "billing"];

/** Where an example nav link points. A host app routes the default `#/app/<screen>` to its full-page examples. */
export type ExampleHref = (screen: ExampleScreen) => string;

const defaultHref: ExampleHref = (screen) => `#/app/${screen}`;

/**
 * The example app's collapse state. Keeping it is product code, not the library's: here it lives for the page session, so
 * it survives moving between screens (each screen mounts its own shell).
 */
let savedVariant: AppSideNavVariant = "expanded";

function useSavedVariant() {
  const [variant, setVariant] = React.useState(savedVariant);
  const change = React.useCallback((next: AppSideNavVariant) => {
    savedVariant = next;
    setVariant(next);
  }, []);
  return [variant, change] as const;
}

/** The avatar slot: the account menu trigger, an IconButton ghost md with the `user` icon (Grounded UI has no Avatar component). */
function AccountButton() {
  return <IconButton variant="ghost" size="md" aria-label="Account menu" icon={<User />} />;
}

/**
 * The example app's top bar: wordmark, search (an IconButton below `sm` that opens a search dialog), help and
 * notifications actions, and the account menu trigger.
 */
export function ExampleTopBar({
  href = defaultHref,
  ...props
}: { href?: ExampleHref } & Partial<Omit<AppTopBarProps, "brand">>) {
  const [searchOpen, setSearchOpen] = React.useState(false);
  return (
    <>
      <AppTopBar
        brand={
          <a href={href("home")} className={`rounded-sm ${focusRing}`}>
            Acme
          </a>
        }
        showSearch
        onSearchClick={() => setSearchOpen(true)}
        actions={
          <>
            <IconButton aria-label="Help" icon={<CircleHelp />} />
            <IconButton aria-label="Notifications" icon={<Bell />} />
          </>
        }
        avatar={<AccountButton />}
        {...props}
      />
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Search</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <Input type="search" aria-label="Search" placeholder="Search" leadingIcon={<Search />} />
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * The example app's side nav: a first section with no visible label (Home, Inbox), then a "Settings" section with one
 * route per settings page. In the rail the one divider is the Settings one. It can be collapsed to the icon rail (from
 * `lg` up), and the choice is kept while you move between screens.
 */
export function ExampleSideNav({
  active,
  href = defaultHref,
  label,
}: {
  active: ExampleScreen;
  href?: ExampleHref;
  label?: string;
}) {
  const [variant, setVariant] = useSavedVariant();
  const item = (screen: ExampleScreen) => (
    <AppSideNavItem key={screen} href={href(screen)} icon={EXAMPLE_SCREENS[screen].icon} active={active === screen}>
      {EXAMPLE_SCREENS[screen].label}
    </AppSideNavItem>
  );
  return (
    <AppSideNav label={label} variant={variant} onVariantChange={setVariant}>
      <AppSideNavSection listLabel={MAIN_LIST_LABEL}>{MAIN.map(item)}</AppSideNavSection>
      <AppSideNavSection label="Settings">{SETTINGS.map(item)}</AppSideNavSection>
    </AppSideNav>
  );
}
