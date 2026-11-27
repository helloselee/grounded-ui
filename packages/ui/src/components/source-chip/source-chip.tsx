import { cva } from "class-variance-authority";
import { ExternalLink, Link2Off } from "lucide-react";
import * as React from "react";
import { flushSync } from "react-dom";
import { cn } from "../../lib/cn.ts";
import { colorTransition, focusRing } from "../../lib/styles.ts";
import { buttonVariants } from "../button/button.tsx";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "../popover/popover.tsx";
import { redactHref, safeHref } from "./safe-href.ts";

/** Replaced by the consumer's bundler (Vite, webpack, …), as in React itself; `test` under Vitest. */
declare const process: { env: { NODE_ENV?: string } };

export type SourceChipSize = "sm" | "md";
export type SourceChipBehavior = "link" | "preview";

/**
 * A real border, not Badge's inset ring, because a ring can't be dashed. Its width comes off the padding, so the
 * heights stay 20 / 24. The `after` box is the invisible `--space-2` hit area, which makes even `sm` 24px high. It is positioned from
 * inside the border, so the offset includes the border's width.
 */
const chipVariants = cva(
  cn(
    "relative inline-flex max-w-full shrink-0 items-center gap-4 whitespace-nowrap rounded-sm border text-label-sm",
    "after:absolute after:inset-[calc((var(--space-2)+var(--border-width-1))*-1)] after:content-['']",
    colorTransition,
    focusRing,
  ),
  {
    variants: {
      size: {
        sm: "py-[calc(var(--space-2)-var(--border-width-1))]",
        md: "py-[calc(var(--space-4)-var(--border-width-1))]",
      },
      padding: {
        sm: "px-[calc(var(--space-6)-var(--border-width-1))]",
        md: "px-[calc(var(--space-8)-var(--border-width-1))]",
        compact: "px-[calc(var(--space-4)-var(--border-width-1))]",
      },
      state: {
        // Hover and an open preview darken the text and underline it; the fill doesn't change, because border/strong
        // would fall under 3:1 on bg/subtle.
        enabled: cn(
          "border-border-strong bg-bg-surface text-fg-muted",
          "hover-enabled:text-fg-default hover-enabled:[&_[data-underline]]:underline",
          "data-[state=open]:text-fg-default data-[state=open]:[&_[data-underline]]:underline",
        ),
        unavailable: cn(
          "border-dashed border-border-strong bg-bg-surface text-fg-muted",
          "hover-enabled:text-fg-default hover-enabled:[&_[data-underline]]:underline",
          "data-[state=open]:text-fg-default data-[state=open]:[&_[data-underline]]:underline",
        ),
        disabled: "cursor-not-allowed border-border-default bg-bg-subtle text-fg-disabled",
      },
    },
  },
);

const LEADING_ICON_SIZE: Record<SourceChipSize, string> = { sm: "size-icon-12", md: "size-icon-16" };

/** The chip's root takes ordinary element props. `title` means the preview title here, and `children` are built. */
type SourceChipRootProps = Omit<React.HTMLAttributes<HTMLElement>, "title" | "children" | "dangerouslySetInnerHTML"> & {
  /** The `<a>` or `<button>` that the chip renders. */
  ref?: React.Ref<HTMLElement>;
};

interface SourceChipCommonProps {
  /** Height 20 / 24, as Badge. */
  size?: SourceChipSize;
  /** A favicon or icon in a fixed 12 / 16 box, decorative. A failed image is dropped. SourceChip never fetches a favicon. */
  leadingIcon?: React.ReactNode;
  /** `false`: a source in the same product. Stays in the same tab, with no icon and no "opens in new tab". */
  external?: boolean;
}

/** At least one of them: a chip with neither has no identity. */
type SourceChipIdentity =
  | { /** The source title, in sentence form. Capped at 200, cut with an ellipsis. */ label: string; domain?: string }
  | {
      label?: string;
      /** The registrable domain ("example.com"). As the label it is uncapped, and clips at the start. */
      domain: string;
    };

/** `showLabel={false}` needs an index, or the chip has nothing visible that identifies it. */
type SourceChipDisplay =
  | { /** Rendered as `[1]`. Numbering belongs to the product. */ index?: number; showLabel?: true }
  | {
      index: number;
      /** `false`: index only, the inline citation. Drops the trailing external icon. */ showLabel: boolean;
    };

interface SourceChipPreviewProps {
  /** The preview's title. Default `label`, then `domain`. Replaces the native attribute, which SourceChip sets itself. */
  title?: string;
  /** Text, or a Skeleton while loading. Rendered as content, never as HTML. */
  snippet?: React.ReactNode;
  /** Default "Open link", or "Try opening link" when unavailable. */
  openLabel?: string;
}

interface NoPreviewProps {
  title?: never;
  snippet?: never;
  openLabel?: never;
}

/**
 * The valid behaviours. A working link needs `href`; `disabled` + `unavailable`, and `title` or `snippet` on a chip
 * that can't open a preview, don't type-check. `disabled`, `unavailable` and `behavior` may be set at runtime, but only
 * one of `disabled` and `unavailable` at a time: the other stays unset or `false`.
 */
type SourceChipMode =
  | (NoPreviewProps & {
      behavior?: SourceChipBehavior;
      /** `http:`, `https:` or relative, with no credentials. Anything else renders the chip as unavailable. */
      href: string;
      /** The chip can't be used here, for now. Not operable and not a tab stop. */
      disabled?: boolean;
      unavailable?: false;
      unavailableReason?: never;
    })
  | (NoPreviewProps & {
      behavior?: "link";
      href?: string;
      disabled: true;
      unavailable?: false;
      unavailableReason?: never;
    })
  | (SourceChipPreviewProps & {
      behavior: "preview";
      /** Adds the Open link action to the panel. */
      href?: string;
      disabled?: boolean;
      unavailable?: false;
      unavailableReason?: never;
    })
  | (SourceChipPreviewProps & {
      behavior?: SourceChipBehavior;
      href?: string;
      disabled?: false;
      /** The source can't be reached. Neutral and focusable: always opens a preview that gives the reason. */
      unavailable: true;
      /** The product's wording. Default "This source can't be opened." */
      unavailableReason?: string;
    })
  | (SourceChipPreviewProps & {
      behavior?: SourceChipBehavior;
      /** Set at runtime: a link chip still needs `href` for when it is available. */
      href: string;
      disabled?: false;
      unavailable: boolean;
      unavailableReason?: string;
    })
  | (SourceChipPreviewProps & {
      behavior: "preview";
      href?: string;
      disabled?: false;
      unavailable: boolean;
      unavailableReason?: string;
    });

export type SourceChipProps = SourceChipRootProps &
  SourceChipCommonProps &
  SourceChipIdentity &
  SourceChipDisplay &
  SourceChipMode;

const NEW_TAB = ", opens in new tab";
const DEFAULT_REASON = "This source can't be opened.";

/** The English accessible name. */
function chipName({ index, label, domain }: { index?: number; label?: string; domain?: string }, suffix: string) {
  const source = [label, domain].filter(Boolean).join(", ");
  return `Source${index === undefined ? "" : ` ${index}`}: ${source}${suffix}`;
}

/**
 * A title is capped and cut at the end. A domain as the label is uncapped and clips at the start, so that
 * `example.com.other.net` can't read as `example.com…`: an RTL box with the text isolated as LTR inside it.
 */
function ChipLabel({ label, domain }: { label?: string; domain?: string }) {
  if (label) {
    return (
      <bdi data-slot="label" data-underline="" className="min-w-0 max-w-source-chip-width-max truncate">
        {label}
      </bdi>
    );
  }
  if (!domain) return null;
  return (
    <span data-slot="label" data-underline="" data-clip="start" className="min-w-0 truncate [direction:rtl]">
      <bdi dir="ltr">{domain}</bdi>
    </span>
  );
}

function LeadingIcon({ size, children }: { size: SourceChipSize; children: React.ReactNode }) {
  const [failed, setFailed] = React.useState(false);
  if (failed) return null;
  return (
    <span
      aria-hidden="true"
      data-slot="leading-icon"
      className={cn("inline-flex shrink-0 [&>*]:size-full", LEADING_ICON_SIZE[size])}
      onErrorCapture={() => setFailed(true)}
    >
      {children}
    </span>
  );
}

interface PreviewPanelProps extends SourceChipPreviewProps {
  label?: string;
  domain?: string;
  href?: string;
  external: boolean;
  /** Set when the chip is unavailable. */
  reason?: string;
}

/** The panel: title, domain, the reason when unavailable, the snippet, and the Open link. */
function PreviewPanel({ label, domain, title, snippet, href, external, openLabel, reason }: PreviewPanelProps) {
  const id = React.useId();
  const openRef = React.useRef<HTMLAnchorElement>(null);
  const reasonId = `${id}-reason`;
  const snippetId = `${id}-snippet`;
  const heading = title ?? label ?? domain ?? "Source";
  const action = openLabel ?? (reason ? "Try opening link" : "Open link");
  const target = domain ?? label;
  const describedBy = [reason && reasonId, snippet != null && snippetId].filter(Boolean).join(" ") || undefined;
  return (
    <PopoverContent
      width="md"
      align="start"
      aria-describedby={describedBy}
      // Radix's first-focus search skips links, and here the link is the action. With no link, focus goes to the panel.
      onOpenAutoFocus={(event) => {
        if (!openRef.current) return;
        event.preventDefault();
        openRef.current.focus();
      }}
    >
      <PopoverHeader>
        <PopoverTitle className="line-clamp-2 wrap-anywhere">
          <bdi>{heading}</bdi>
        </PopoverTitle>
        {/* Never truncated. Left out when the domain is already the title. */}
        {domain && domain !== heading ? (
          <PopoverDescription className="wrap-anywhere">
            <bdi>{domain}</bdi>
          </PopoverDescription>
        ) : null}
      </PopoverHeader>
      {reason ? (
        <p id={reasonId} data-slot="source-chip-reason">
          {reason}
        </p>
      ) : null}
      {snippet != null ? (
        // The clamp is visual: the full text stays in the DOM for a screen reader.
        <div id={snippetId} data-slot="source-chip-snippet" className="line-clamp-4 wrap-anywhere">
          {snippet}
        </div>
      ) : null}
      {href ? (
        <div className="flex justify-end">
          <a
            ref={openRef}
            data-slot="source-chip-open"
            href={href}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            aria-label={`${action}${target ? ` to ${target}` : ""}${external ? NEW_TAB : ""}`}
            className={buttonVariants({ variant: "secondary", size: "sm" })}
          >
            {action}
            {external ? <ExternalLink aria-hidden="true" /> : null}
          </a>
        </div>
      ) : null}
    </PopoverContent>
  );
}

/**
 * A small chip that cites where a piece of AI output came from. It links to the source, or
 * opens a Popover preview of it, on click, Enter or Space only. It says nothing about whether a claim is right: there
 * is no verdict, score or tone. `label`, `domain` and `snippet` are untrusted and render as text; `href` is checked.
 */
export function SourceChip({
  behavior = "link",
  size = "md",
  label,
  domain,
  index,
  showLabel = true,
  leadingIcon,
  href,
  external = true,
  disabled = false,
  unavailable = false,
  unavailableReason = DEFAULT_REASON,
  title,
  snippet,
  openLabel,
  "aria-label": ariaLabel,
  className,
  onClick,
  onPointerEnter,
  onPointerLeave,
  ref,
  ...rest
}: SourceChipProps) {
  const safe = safeHref(href);
  const hasName = Boolean(label || domain);
  // A rejected or missing href leaves nowhere reliable to go, so the chip explains that rather than dying silently.
  const isLinkWithoutHref = behavior === "link" && !safe;
  const isUnavailable = !disabled && (unavailable || isLinkWithoutHref || (href !== undefined && !safe));
  // A chip with no index has nothing else to show, whatever showLabel says.
  const showText = showLabel || index === undefined;
  const unsafeHref = href !== undefined && !safe ? href : undefined;

  React.useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    if (!hasName) console.warn("<SourceChip> needs a `label` or a `domain`.");
    if (!showLabel && index === undefined)
      console.warn("<SourceChip showLabel={false}> needs an `index`, or it has no visible identity.");
    if (unsafeHref !== undefined)
      console.warn(
        `<SourceChip> rejected the href ${JSON.stringify(redactHref(unsafeHref))}: only http:, https: and relative URLs with no ` +
          "credentials are allowed. The chip renders as unavailable.",
      );
  }, [hasName, showLabel, index, unsafeHref]);

  /** The full text of a cut label, for pointers only. Set on entry so a screen reader doesn't read it twice. */
  const handlePointerEnter: React.PointerEventHandler<HTMLElement> = (event) => {
    onPointerEnter?.(event);
    const el = event.currentTarget.querySelector("[data-slot=label]");
    const text = label ?? domain;
    if (el && text && el.scrollWidth > el.clientWidth) event.currentTarget.setAttribute("title", text);
  };
  const handlePointerLeave: React.PointerEventHandler<HTMLElement> = (event) => {
    onPointerLeave?.(event);
    event.currentTarget.removeAttribute("title");
  };

  const isOpensPreview = !disabled && (isUnavailable || behavior === "preview");
  const isNewTabLink = !disabled && !isOpensPreview && external;
  const suffix = isUnavailable ? ", unavailable" : isNewTabLink ? NEW_TAB : "";

  const showExternalIcon = behavior === "link" && external && showText && !isUnavailable;
  const content = (
    <>
      {index !== undefined ? (
        <span data-slot="index" data-underline={showText ? undefined : ""} className="tabular-nums">
          [{index}]
        </span>
      ) : null}
      {leadingIcon ? <LeadingIcon size={size}>{leadingIcon}</LeadingIcon> : null}
      {showText ? <ChipLabel label={label} domain={domain} /> : null}
      {isUnavailable ? <Link2Off aria-hidden="true" className="size-icon-12 shrink-0" /> : null}
      {showExternalIcon ? <ExternalLink aria-hidden="true" className="size-icon-12 shrink-0" /> : null}
    </>
  );

  const root = {
    ...rest,
    "data-slot": "source-chip",
    "data-size": size,
    "data-unavailable": isUnavailable ? "" : undefined,
    "aria-label": ariaLabel ?? chipName({ index, label, domain }, suffix),
    className: cn(
      chipVariants({
        size,
        padding: showText ? size : "compact",
        state: disabled ? "disabled" : isUnavailable ? "unavailable" : "enabled",
      }),
      className,
    ),
    onPointerEnter: handlePointerEnter,
    onPointerLeave: handlePointerLeave,
  };

  if (disabled) {
    // Screen readers still reach it while reading, so the source's name is never hidden.
    return behavior === "preview" ? (
      <button {...root} ref={ref as React.Ref<HTMLButtonElement>} type="button" disabled>
        {content}
      </button>
    ) : (
      <a {...root} ref={ref as React.Ref<HTMLAnchorElement>} role="link" aria-disabled="true">
        {content}
      </a>
    );
  }

  if (isOpensPreview) {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <button {...root} ref={ref as React.Ref<HTMLButtonElement>} type="button" onClick={onClick}>
            {content}
          </button>
        </PopoverTrigger>
        <PreviewPanel
          label={label}
          domain={domain}
          title={title}
          snippet={snippet}
          href={safe}
          external={external}
          openLabel={openLabel}
          reason={isUnavailable ? unavailableReason : undefined}
        />
      </Popover>
    );
  }

  return (
    <a
      {...root}
      ref={ref as React.Ref<HTMLAnchorElement>}
      href={safe}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      onClick={onClick}
    >
      {content}
    </a>
  );
}

export type SourceChipGroupLayout = "inline" | "row";

export type SourceChipGroupProps = Omit<React.HTMLAttributes<HTMLElement>, "children"> & {
  /** `inline`: after a sentence, the group name hidden. `row`: under an answer, the group name visible. */
  layout?: SourceChipGroupLayout;
  /** Chips shown before "+N more". Default 3 inline, 5 in a row. The group never hides just one. */
  max?: number;
  /** The group's name ("Cited sources"). Default "Sources". */
  label?: string;
  /** The visible text of the more chip. Default "+3 more". */
  formatMore?: (count: number) => string;
  /** The accessible name of the more chip; must contain the visible count. Default "Show 3 more sources". */
  formatMoreName?: (count: number) => string;
  /** `SourceChip` elements. */
  children: React.ReactNode;
};

const DEFAULT_MAX: Record<SourceChipGroupLayout, number> = { inline: 3, row: 5 };
const PLURAL = new Intl.PluralRules("en");
const defaultFormatMore = (count: number) => `+${count} more`;
const defaultFormatMoreName = (count: number) =>
  `Show ${count} more ${PLURAL.select(count) === "one" ? "source" : "sources"}`;

function SourceChipMore({
  size,
  label,
  name,
  onClick,
}: {
  size: SourceChipSize;
  label: string;
  name: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      data-slot="source-chip-more"
      data-size={size}
      aria-label={name}
      className={chipVariants({ size, padding: size, state: "enabled" })}
      onClick={onClick}
    >
      <span data-underline="">{label}</span>
    </button>
  );
}

/**
 * A list of chips with "+N more" past `max`. Selecting it expands the group in place, for good, and focus moves to the
 * first revealed chip that can take it. Indexes and order come from the product; SourceChipGroup doesn't sort or renumber.
 */
export function SourceChipGroup({
  layout = "row",
  max,
  label = "Sources",
  formatMore = defaultFormatMore,
  formatMoreName = defaultFormatMoreName,
  className,
  children,
  ...props
}: SourceChipGroupProps) {
  const [expanded, setExpanded] = React.useState(false);
  const labelId = React.useId();
  const listRef = React.useRef<HTMLElement>(null);
  const items = React.Children.toArray(children);
  if (items.length === 0) return null;

  // A fractional, zero or NaN `max` falls back to something that still shows a chip.
  const limit = Math.max(1, Math.floor(max ?? DEFAULT_MAX[layout])) || DEFAULT_MAX[layout];
  const hidden = items.length - limit;
  // "+1 more" takes about the same space as the chip it would hide, so one source is never hidden.
  const collapsed = !expanded && hidden > 1;
  const shown = collapsed ? items.slice(0, limit) : items;

  const first = items.find((item) => React.isValidElement<{ size?: SourceChipSize }>(item));
  const size = React.isValidElement<{ size?: SourceChipSize }>(first) ? (first.props.size ?? "md") : "md";

  const expand = () => {
    flushSync(() => setExpanded(true));
    const list = listRef.current;
    if (!list) return;
    const revealed = Array.from(list.children).slice(limit);
    const target = revealed
      .map((item) => item.querySelector<HTMLElement>("a[href], button:not(:disabled)"))
      .find(Boolean);
    // The "more" chip has just gone. If every revealed chip is disabled, focus stays in the group.
    (target ?? list).focus();
  };

  const more = collapsed ? (
    <SourceChipMore size={size} label={formatMore(hidden)} name={formatMoreName(hidden)} onClick={expand} />
  ) : null;

  if (layout === "inline") {
    // A <ul> can't sit inside a <p>. Inline boxes, so the chips flow with the sentence and wrap with it.
    return (
      <span
        data-slot="source-chip-group"
        data-layout="inline"
        role="list"
        aria-label={label}
        tabIndex={-1}
        ref={listRef}
        className={cn("outline-none", className)}
        {...props}
      >
        {shown.map((item, i) => (
          <span key={i} role="listitem" className="not-first:ms-4">
            {item}
          </span>
        ))}
        {more ? (
          <span role="listitem" className="not-first:ms-4">
            {more}
          </span>
        ) : null}
      </span>
    );
  }

  return (
    <div data-slot="source-chip-group" data-layout="row" className={cn("flex flex-col gap-4", className)} {...props}>
      <span id={labelId} className="text-caption-md text-fg-muted">
        {label}
      </span>
      {/* Not redundant here: Safari drops a list's role when list-style is none, which preflight sets on every <ul>. */}
      {/* eslint-disable-next-line jsx-a11y/no-redundant-roles */}
      <ul
        role="list"
        aria-labelledby={labelId}
        tabIndex={-1}
        ref={listRef as React.Ref<HTMLUListElement>}
        className="flex flex-wrap gap-8 outline-none"
      >
        {shown.map((item, i) => (
          <li key={i} className="flex min-w-0 max-w-full">
            {item}
          </li>
        ))}
        {more ? <li className="flex">{more}</li> : null}
      </ul>
    </div>
  );
}
