import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as React from "react";
import { cn } from "../../lib/cn.ts";
import { mergeRefs } from "../../lib/merge-refs.ts";
import {
  dialogDescription,
  dialogFooter,
  dialogFooterLayout,
  type DialogFooterLayout,
  dialogHeader,
  dialogSurface,
  dialogTitle,
  focusRing,
  overlayScrim,
} from "../../lib/styles.ts";

/** Replaced by the consumer's bundler (Vite, webpack, …), as in React itself; `test` under Vitest. */
declare const process: { env: { NODE_ENV?: string } };

export type DialogProps = Omit<React.ComponentProps<typeof DialogPrimitive.Root>, "modal">;

/**
 * A window on top of the page. Renders nothing itself: it holds the open state. Always modal:
 * a non-blocking panel is a Popover. Esc, an overlay click and a `DialogClose` close it.
 */
export function Dialog(props: DialogProps) {
  return <DialogPrimitive.Root {...props} modal />;
}

export type DialogTriggerProps = Omit<React.ComponentPropsWithRef<typeof DialogPrimitive.Trigger>, "asChild"> & {
  /** Always `true`: the trigger is the Grounded UI `Button` or `IconButton` it wraps, with its own look and states. */
  asChild: true;
  /** One `Button` or `IconButton`. */
  children: React.ReactElement;
};

/** Wraps the Grounded UI Button or IconButton that opens the dialog. Radix adds `aria-haspopup`, `aria-expanded`, `aria-controls`. */
export function DialogTrigger(props: DialogTriggerProps) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

export type DialogSize = "sm" | "md" | "lg" | "xl";

const SIZE: Record<DialogSize, string> = {
  sm: "w-dialog-width-sm",
  md: "w-dialog-width-md",
  lg: "w-dialog-width-lg",
  xl: "w-dialog-width-xl",
};

export type DialogContentProps = Omit<
  React.ComponentPropsWithRef<typeof DialogPrimitive.Content>,
  "asChild" | "forceMount"
> & {
  /** `--dialog-width-*`: 400 / 512 / 640 / 768. Shrinks to fit the viewport, never grows past the token. */
  size?: DialogSize;
};

/**
 * The panel and its overlay, in a portal (`role="dialog"`). Named by `DialogTitle`; `DialogDescription` sets
 * `aria-describedby`. Focus moves to the first focusable element, is trapped inside, and returns to the trigger.
 * Fades in only. Use `onPointerDownOutside` / `onEscapeKeyDown` to guard unsaved changes.
 */
export function DialogContent({ size = "md", className, children, ref, ...props }: DialogContentProps) {
  const contentRef = React.useRef<HTMLDivElement>(null);
  const composedRef = React.useMemo(() => mergeRefs(contentRef, ref), [ref]);
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay data-slot="dialog-overlay" aria-hidden="true" className={overlayScrim} />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        data-size={size}
        ref={composedRef}
        className={cn(dialogSurface, SIZE[size], className)}
        {...props}
      >
        {children}
        {process.env.NODE_ENV !== "production" && <PartsCheck contentRef={contentRef} />}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

/**
 * Development only: an open dialog needs exactly one `DialogTitle` and a visible way out. Checked on the rendered
 * panel, because children can't be typed. Mounts with the open panel and renders nothing.
 */
function PartsCheck({ contentRef }: { contentRef: React.RefObject<HTMLDivElement | null> }) {
  React.useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const titles = el.querySelectorAll("[data-slot=dialog-title]").length;
    if (titles === 0) {
      console.warn(
        "<DialogContent> has no <DialogTitle>. A visible title is required: there is no aria-label alternative.",
      );
    } else if (titles > 1) {
      console.warn("<DialogContent> has more than one <DialogTitle>. Use one: it names the dialog.");
    }
    if (el.querySelector("[data-dialog-close]") === null) {
      console.warn(
        "<DialogContent> has no <DialogClose>. Every dialog needs a visible Cancel, Close or Done in its footer.",
      );
    }
  }, [contentRef]);
  return null;
}

export type DialogHeaderProps = React.ComponentPropsWithRef<"div">;

/** Wraps `DialogTitle` and `DialogDescription`, `--space-4` apart. It doesn't scroll. */
export function DialogHeader({ className, ...props }: DialogHeaderProps) {
  return <div data-slot="dialog-header" className={cn(dialogHeader, className)} {...props} />;
}

export type DialogTitleProps = Omit<
  React.ComponentPropsWithRef<typeof DialogPrimitive.Title>,
  "asChild" | "children"
> & {
  /** The task ("Edit profile") or the question. */
  children: string;
};

/** The dialog's visible name: an `<h2>`, heading/sm in fg/default, left-aligned at every width. Required. */
export function DialogTitle({ className, ...props }: DialogTitleProps) {
  return <DialogPrimitive.Title data-slot="dialog-title" className={cn(dialogTitle, className)} {...props} />;
}

export type DialogDescriptionProps = Omit<React.ComponentPropsWithRef<typeof DialogPrimitive.Description>, "asChild">;

/** One or two sentences under the title: body/md in fg/muted. Optional; sets the content's `aria-describedby`. */
export function DialogDescription({ className, ...props }: DialogDescriptionProps) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(dialogDescription, className)}
      {...props}
    />
  );
}

export type DialogBodyProps = React.ComponentPropsWithRef<"div">;

const FOCUSABLE = [
  "a[href]",
  "area[href]",
  "button",
  'input:not([type="hidden"])',
  "select",
  "textarea",
  "summary",
  "iframe",
  "audio[controls]",
  "video[controls]",
  '[contenteditable]:not([contenteditable="false"])',
  "[tabindex]",
].join(",");

/** The attributes that can change whether something inside the body takes keyboard focus. */
const FOCUSABILITY_ATTRIBUTES = [
  "disabled",
  "tabindex",
  "hidden",
  "inert",
  "href",
  "type",
  "contenteditable",
  "controls",
  "class",
  "style",
];

function takesTabFocus(node: Element, body: Element) {
  if (Number(node.getAttribute("tabindex") ?? 0) < 0) return false;
  if (node.matches(":disabled") || node.closest("[inert]")) return false;
  if (getComputedStyle(node).visibility === "hidden") return false;
  for (let n: Element | null = node; n && n !== body; n = n.parentElement) {
    if (getComputedStyle(n).display === "none") return false;
  }
  return true;
}

/**
 * Sets the scroll state on the element itself rather than through React state, so it is already in place when Radix
 * picks the first tabbable element and runs `onOpenAutoFocus` in the same commit. `tabindex` is 0 only while the body
 * overflows and nothing inside it takes focus, so focus goes straight to the first field. Otherwise it is -1: not a tab
 * stop, but it can still take programmatic focus.
 */
function syncOverflow(el: HTMLElement) {
  const overflowing = el.scrollHeight > el.clientHeight;
  const tabStop = overflowing && !Array.from(el.querySelectorAll(FOCUSABLE)).some((node) => takesTabFocus(node, el));
  el.toggleAttribute("data-overflow", overflowing);
  // Written only when it differs: tabindex is observed, so an unconditional write would queue another sync.
  const tabIndex = tabStop ? "0" : "-1";
  if (el.getAttribute("tabindex") !== tabIndex) el.setAttribute("tabindex", tabIndex);
  const title = el.closest("[data-slot=dialog-content]")?.querySelector("[data-slot=dialog-title]");
  if (tabStop && title?.id) {
    // ARIA doesn't allow a name on an element without a role, so the named tab stop is a group.
    el.setAttribute("role", "group");
    el.setAttribute("aria-labelledby", title.id);
  } else {
    el.removeAttribute("role");
    el.removeAttribute("aria-labelledby");
  }
}

/**
 * The only part that scrolls (a Grounded UI addition): the title and the actions stay visible. While its content overflows it
 * shows 1px dividers. If it also has no focusable controls, it becomes a tab stop named by the title, so keyboard users
 * can scroll the text. Both are re-evaluated when the size, the content or a control's focusability changes.
 */
export function DialogBody({ className, ref, ...props }: DialogBodyProps) {
  const bodyRef = React.useRef<HTMLDivElement>(null);
  const composedRef = React.useMemo(() => mergeRefs(bodyRef, ref), [ref]);
  React.useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    syncOverflow(el);
    const sync = () => syncOverflow(el);
    // The body's own box stops changing once it reaches the max height, so its content is watched as well.
    const resize = new ResizeObserver(sync);
    const observeAll = () => {
      resize.disconnect();
      resize.observe(el);
      for (const child of el.children) resize.observe(child);
    };
    observeAll();
    const mutation = new MutationObserver((records) => {
      if (records.some((record) => record.type === "childList")) observeAll();
      sync();
    });
    mutation.observe(el, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: FOCUSABILITY_ATTRIBUTES,
    });
    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  }, []);
  return (
    <div
      data-slot="dialog-body"
      ref={composedRef}
      className={cn(
        "min-h-0 flex-1 space-y-16 overflow-y-auto px-24 py-16 [scrollbar-width:thin] max-sm:px-16",
        "data-[overflow]:border-y data-[overflow]:border-border-default",
        // The body fills the panel edge to edge, so its ring is drawn inside it.
        focusRing,
        "focus-visible:outline-offset-[calc(-1*var(--border-width-2))]",
        className,
      )}
      {...props}
    />
  );
}

export type { DialogFooterLayout };

export type DialogFooterProps = React.ComponentPropsWithRef<"div"> & {
  /**
   * `inline` (default): a wrapping row aligned to the end, buttons hug their label. `stacked`: a column of full-width
   * buttons in DOM order, for mobile and narrow dialogs. `responsive`: `stacked` below `sm`, `inline` from `sm` up, in
   * CSS only; use it for dialogs shown on both mobile and desktop. Also set as `data-layout`.
   */
  layout?: DialogFooterLayout;
};

/**
 * Wraps the actions, `md` Buttons in DOM = visual order: an optional tertiary (`ghost`, with `me-auto` in `inline`),
 * the close button, then the primary, last. At most three.
 */
export function DialogFooter({ layout = "inline", className, ...props }: DialogFooterProps) {
  return (
    <div
      data-slot="dialog-footer"
      data-layout={layout}
      className={cn(dialogFooter, dialogFooterLayout[layout], className)}
      {...props}
    />
  );
}

export type DialogCloseProps = Omit<React.ComponentPropsWithRef<typeof DialogPrimitive.Close>, "asChild"> & {
  /** Always `true`: it wraps one Grounded UI `Button` ("Cancel", "Close", "Done"), unstyled. */
  asChild: true;
  children: React.ReactElement;
};

/**
 * Closes the dialog and returns focus to the trigger. No built-in X button. `data-dialog-close` is what the
 * development check looks for: a wrapped Grounded UI Button keeps its own `data-slot`.
 */
export function DialogClose(props: DialogCloseProps) {
  return <DialogPrimitive.Close data-slot="dialog-close" data-dialog-close="" {...props} />;
}
