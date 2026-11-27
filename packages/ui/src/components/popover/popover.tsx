import * as PopoverPrimitive from "@radix-ui/react-popover";
import * as React from "react";
import { cn } from "../../lib/cn.ts";
import { mergeRefs } from "../../lib/merge-refs.ts";

/** Replaced by the consumer's bundler (Vite, webpack, …), as in React itself; `test` under Vitest. */
declare const process: { env: { NODE_ENV?: string } };

type NamePart = "title" | "description";

/**
 * The ids of the rendered `PopoverTitle` and `PopoverDescription` (registered as they render), so `PopoverContent`
 * can point `aria-labelledby` / `aria-describedby` at them. Radix Popover has no Title part of its own.
 */
interface PopoverContextValue {
  titleId: string;
  descriptionId: string;
  title?: string;
  description?: string;
  register: (part: NamePart, id: string) => () => void;
}

const PopoverContext = React.createContext<PopoverContextValue | null>(null);

function usePopoverContext(part: string) {
  const ctx = React.useContext(PopoverContext);
  if (!ctx) throw new Error(`<${part}> must be used inside <Popover>.`);
  return ctx;
}

export type PopoverProps = React.ComponentProps<typeof PopoverPrimitive.Root>;

/**
 * A small panel that opens next to its trigger. Renders nothing itself: it holds the open
 * state. Non-modal by default (`modal={false}`): the page stays usable, and Esc, a click outside or focus moving
 * outside closes it.
 */
export function Popover({ modal = false, ...props }: PopoverProps) {
  const base = React.useId();
  const [ids, setIds] = React.useState<Partial<Record<NamePart, string>>>({});
  const register = React.useCallback((part: NamePart, id: string) => {
    setIds((prev) => (prev[part] === id ? prev : { ...prev, [part]: id }));
    return () => setIds((prev) => (prev[part] === id ? { ...prev, [part]: undefined } : prev));
  }, []);
  const ctx = React.useMemo<PopoverContextValue>(
    () => ({
      titleId: `${base}-title`,
      descriptionId: `${base}-description`,
      title: ids.title,
      description: ids.description,
      register,
    }),
    [base, ids.title, ids.description, register],
  );
  return (
    <PopoverContext value={ctx}>
      <PopoverPrimitive.Root modal={modal} {...props} />
    </PopoverContext>
  );
}

export type PopoverTriggerProps = Omit<React.ComponentPropsWithRef<typeof PopoverPrimitive.Trigger>, "asChild"> & {
  /** Always `true`: the trigger is the Grounded UI `Button` or `IconButton` it wraps, with its own look and states. */
  asChild: true;
  /** One `Button` or `IconButton`. An IconButton needs an `aria-label` naming the panel. */
  children: React.ReactElement;
};

/**
 * Wraps the Grounded UI Button or IconButton that opens the panel. Never styled by Popover. Radix adds
 * `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls` and `data-state`.
 */
export function PopoverTrigger(props: PopoverTriggerProps) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

export type PopoverAnchorProps = React.ComponentPropsWithRef<typeof PopoverPrimitive.Anchor>;

/** The element the panel is positioned against, when that is not the trigger (the Date picker's input group). */
export function PopoverAnchor(props: PopoverAnchorProps) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />;
}

export type PopoverWidth = "md" | "auto";

export type PopoverContentProps = Omit<
  React.ComponentPropsWithRef<typeof PopoverPrimitive.Content>,
  "asChild" | "sticky" | "hideWhenDetached" | "arrowPadding"
> & {
  /** `md` = `--popover-width-md` (288). `auto` hugs the content (the Calendar). Never wider than the viewport. */
  width?: PopoverWidth;
};

/** `--space-4`, the gap between the trigger and the panel (Radix needs a number), as `SelectContent`. */
const SIDE_OFFSET = 4;
/** `--space-8`: a shifted or flipped panel keeps at least this far from the viewport edge. */
const COLLISION_PADDING = 8;

const WIDTH: Record<PopoverWidth, string> = {
  md: "w-popover-width-md",
  auto: "w-auto",
};

/**
 * The panel, in a portal (`role="dialog"`). The same surface as `SelectContent` (surface bg, 1px border/default,
 * `--shadow-md`, radius md) with a fixed `--space-16` padding and a `--space-12` gap between its blocks. Max width and
 * height = the space available; longer content scrolls. Named by `PopoverTitle` (`aria-labelledby`) or, without a
 * title, by `aria-label`; `PopoverDescription` sets `aria-describedby`.
 */
export function PopoverContent({
  width = "md",
  side = "bottom",
  align = "center",
  sideOffset = SIDE_OFFSET,
  collisionPadding = COLLISION_PADDING,
  className,
  children,
  ref,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  ...props
}: PopoverContentProps) {
  const ctx = usePopoverContext("PopoverContent");
  const contentRef = React.useRef<HTMLDivElement>(null);
  const composedRef = React.useMemo(() => mergeRefs(contentRef, ref), [ref]);
  const describedByIds = [describedBy, ctx.description].filter(Boolean).join(" ") || undefined;
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        data-width={width}
        ref={composedRef}
        side={side}
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        aria-labelledby={labelledBy ?? ctx.title}
        aria-describedby={describedByIds}
        className={cn(
          "z-50 flex flex-col gap-12 overflow-y-auto [scrollbar-width:thin]",
          WIDTH[width],
          "max-h-(--radix-popover-content-available-height) max-w-(--radix-popover-content-available-width)",
          "rounded-md border border-border-default bg-bg-surface p-16 text-body-md text-fg-default shadow-md",
          // Focus lands on the panel itself only when it holds nothing focusable: no ring for that programmatic focus.
          "outline-none",
          "origin-(--radix-popover-content-transform-origin) animate-fade-in motion-reduce:animate-none",
          className,
        )}
        {...props}
      >
        {children}
        {process.env.NODE_ENV !== "production" && <NameCheck contentRef={contentRef} />}
      </PopoverPrimitive.Content>
    </PopoverPrimitive.Portal>
  );
}

/**
 * Development only: an open panel needs exactly one name, a `PopoverTitle` or an `aria-label` (or `aria-labelledby`).
 * Checked on the rendered panel, because children can't be typed. Mounts with the open panel and renders nothing.
 */
function NameCheck({ contentRef }: { contentRef: React.RefObject<HTMLDivElement | null> }) {
  React.useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const hasTitle = el.querySelector("[data-slot=popover-title]") !== null;
    const hasLabel = el.hasAttribute("aria-label");
    if (!hasTitle && !hasLabel && !el.hasAttribute("aria-labelledby")) {
      console.warn(
        "<PopoverContent> has no accessible name. Add a <PopoverTitle> or, without a title, an aria-label " +
          '("Filters").',
      );
    } else if (hasTitle && hasLabel) {
      console.warn(
        "<PopoverContent> has both a <PopoverTitle> and an aria-label. Use one: the title names the panel, so " +
          "remove the aria-label.",
      );
    }
  }, [contentRef]);
  return null;
}

export type PopoverHeaderProps = React.ComponentPropsWithRef<"div">;

/** Wraps `PopoverTitle` and `PopoverDescription`, `--space-4` apart. */
export function PopoverHeader({ className, ...props }: PopoverHeaderProps) {
  return <div data-slot="popover-header" className={cn("flex flex-col gap-4", className)} {...props} />;
}

export type PopoverTitleProps = Omit<React.ComponentPropsWithRef<"div">, "children"> & { children: React.ReactNode };

/**
 * The panel's name: label/lg in fg/default. A `<div>`, not a heading: the panel sits at the end of `body`, where a
 * heading level would be wrong. Its id becomes the content's `aria-labelledby`.
 */
export function PopoverTitle({ id, className, ...props }: PopoverTitleProps) {
  const ctx = usePopoverContext("PopoverTitle");
  const titleId = id ?? ctx.titleId;
  const { register } = ctx;
  React.useLayoutEffect(() => register("title", titleId), [register, titleId]);
  return (
    <div data-slot="popover-title" id={titleId} className={cn("text-label-lg text-fg-default", className)} {...props} />
  );
}

export type PopoverDescriptionProps = Omit<React.ComponentPropsWithRef<"p">, "children"> & {
  children: React.ReactNode;
};

/** Help under the title: body/md in fg/muted. Its id is added to the content's `aria-describedby`. */
export function PopoverDescription({ id, className, ...props }: PopoverDescriptionProps) {
  const ctx = usePopoverContext("PopoverDescription");
  const descriptionId = id ?? ctx.descriptionId;
  const { register } = ctx;
  React.useLayoutEffect(() => register("description", descriptionId), [register, descriptionId]);
  return (
    <p
      data-slot="popover-description"
      id={descriptionId}
      className={cn("text-body-md text-fg-muted", className)}
      {...props}
    />
  );
}

export type PopoverCloseProps = Omit<React.ComponentPropsWithRef<typeof PopoverPrimitive.Close>, "asChild"> & {
  /** Always `true`: it wraps one Grounded UI `Button` ("Done", "Cancel"), unstyled. */
  asChild: true;
  children: React.ReactElement;
};

/** Closes the panel and returns focus to the trigger. No built-in X button. */
export function PopoverClose(props: PopoverCloseProps) {
  return <PopoverPrimitive.Close data-slot="popover-close" {...props} />;
}
