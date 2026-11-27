import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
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
  overlayScrim,
} from "../../lib/styles.ts";

/** Replaced by the consumer's bundler (Vite, webpack, …), as in React itself; `test` under Vitest. */
declare const process: { env: { NODE_ENV?: string } };

export type AlertDialogProps = React.ComponentProps<typeof AlertDialogPrimitive.Root>;

/**
 * Asks for one decision and blocks until it gets an answer, usually to confirm a destructive or costly action.
 * It holds the open state and renders nothing. Esc closes it (the same as Cancel); an outside
 * click doesn't.
 */
export function AlertDialog(props: AlertDialogProps) {
  return <AlertDialogPrimitive.Root {...props} />;
}

export type AlertDialogTriggerProps = Omit<
  React.ComponentPropsWithRef<typeof AlertDialogPrimitive.Trigger>,
  "asChild"
> & {
  /** Always `true`: the trigger is the Grounded UI `Button` or `IconButton` it wraps. */
  asChild: true;
  /** One `Button` or `IconButton`: `secondary` or `ghost`, since `danger` is for the final confirmation. */
  children: React.ReactElement;
};

/** Wraps the Grounded UI Button or IconButton that opens the dialog. */
export function AlertDialogTrigger(props: AlertDialogTriggerProps) {
  return <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />;
}

export type AlertDialogContentProps = Omit<
  React.ComponentPropsWithRef<typeof AlertDialogPrimitive.Content>,
  "asChild" | "forceMount"
>;

/**
 * The panel and its overlay, in a portal (`role="alertdialog"`). The same surface as `DialogContent`, always
 * `--dialog-width-sm` (no `size`) and with no body: only the title, the description and the two buttons. Focus starts
 * on Cancel, so pressing Enter twice never confirms.
 */
export function AlertDialogContent({ className, children, ref, ...props }: AlertDialogContentProps) {
  const contentRef = React.useRef<HTMLDivElement>(null);
  const composedRef = React.useMemo(() => mergeRefs(contentRef, ref), [ref]);
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Overlay data-slot="alert-dialog-overlay" aria-hidden="true" className={overlayScrim} />
      <AlertDialogPrimitive.Content
        data-slot="alert-dialog-content"
        ref={composedRef}
        className={cn(dialogSurface, "w-dialog-width-sm", className)}
        {...props}
      >
        {children}
        {process.env.NODE_ENV !== "production" && <PartsCheck contentRef={contentRef} />}
      </AlertDialogPrimitive.Content>
    </AlertDialogPrimitive.Portal>
  );
}

/**
 * Development only: children can't be typed, so the alert shape is checked on the rendered panel: one title, a
 * description, Cancel (a `secondary` Button), Action (a `primary` or `danger` Button) and no body.
 */
function PartsCheck({ contentRef }: { contentRef: React.RefObject<HTMLDivElement | null> }) {
  React.useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const warn = (message: string) => console.warn(`<AlertDialogContent> ${message}`);
    const titles = el.querySelectorAll("[data-slot=alert-dialog-title]").length;
    if (titles === 0) warn("has no <AlertDialogTitle>. A visible title is required.");
    else if (titles > 1) warn("has more than one <AlertDialogTitle>. Use one: it names the dialog.");
    if (el.querySelector("[data-slot=alert-dialog-description]") === null) {
      warn("has no <AlertDialogDescription>. State the consequence of the action.");
    }
    const cancel = el.querySelector<HTMLElement>("[data-alert-dialog-cancel]");
    if (!cancel) warn("has no <AlertDialogCancel>. Focus starts on it.");
    else if (cancel.dataset.variant && cancel.dataset.variant !== "secondary") {
      warn(`has an <AlertDialogCancel> wrapping a ${cancel.dataset.variant} Button. Use a secondary Button.`);
    }
    const action = el.querySelector<HTMLElement>("[data-alert-dialog-action]");
    if (!action) warn("has no <AlertDialogAction>.");
    else if (action.dataset.variant === "ghost" || action.dataset.variant === "secondary") {
      warn(`has an <AlertDialogAction> wrapping a ${action.dataset.variant} Button. Use a primary or danger Button.`);
    }
    if (el.querySelector("[data-slot=dialog-body]") !== null) {
      warn("has a <DialogBody>. An AlertDialog has no body: use a Dialog for longer content.");
    }
  }, [contentRef]);
  return null;
}

export type AlertDialogHeaderProps = React.ComponentPropsWithRef<"div">;

/** Wraps `AlertDialogTitle` and `AlertDialogDescription`, `--space-4` apart. */
export function AlertDialogHeader({ className, ...props }: AlertDialogHeaderProps) {
  return <div data-slot="alert-dialog-header" className={cn(dialogHeader, className)} {...props} />;
}

export type AlertDialogTitleProps = Omit<
  React.ComponentPropsWithRef<typeof AlertDialogPrimitive.Title>,
  "asChild" | "children"
> & {
  /** The action and the object, as a question: "Delete project “Atlas”?". */
  children: string;
};

/** The dialog's visible name: an `<h2>`, heading/sm in fg/default. Required. */
export function AlertDialogTitle({ className, ...props }: AlertDialogTitleProps) {
  return (
    <AlertDialogPrimitive.Title data-slot="alert-dialog-title" className={cn(dialogTitle, className)} {...props} />
  );
}

export type AlertDialogDescriptionProps = Omit<
  React.ComponentPropsWithRef<typeof AlertDialogPrimitive.Description>,
  "asChild"
>;

/** What happens and whether it can be undone: body/md in fg/muted. Required. */
export function AlertDialogDescription({ className, ...props }: AlertDialogDescriptionProps) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn(dialogDescription, className)}
      {...props}
    />
  );
}

export type AlertDialogFooterProps = React.ComponentPropsWithRef<"div"> & {
  /**
   * As on `DialogFooter`: `inline` (default), `stacked` (mobile and narrow dialogs) or `responsive` (`stacked` below
   * `sm`, `inline` from `sm` up, in CSS only). Also set as `data-layout`.
   */
  layout?: DialogFooterLayout;
};

/** Wraps Cancel and Action, with the same layouts as `DialogFooter`: Cancel first, Action last. */
export function AlertDialogFooter({ layout = "inline", className, ...props }: AlertDialogFooterProps) {
  return (
    <div
      data-slot="alert-dialog-footer"
      data-layout={layout}
      className={cn(dialogFooter, dialogFooterLayout[layout], className)}
      {...props}
    />
  );
}

export type AlertDialogCancelProps = Omit<
  React.ComponentPropsWithRef<typeof AlertDialogPrimitive.Cancel>,
  "asChild"
> & {
  /** Always `true`: it wraps one Grounded UI `Button`, unstyled. */
  asChild: true;
  /** One `Button variant="secondary"`, labelled "Cancel". */
  children: React.ReactElement;
};

/** Closes the dialog without acting. Required: focus starts here. */
export function AlertDialogCancel(props: AlertDialogCancelProps) {
  return <AlertDialogPrimitive.Cancel data-slot="alert-dialog-cancel" data-alert-dialog-cancel="" {...props} />;
}

export type AlertDialogActionProps = Omit<
  React.ComponentPropsWithRef<typeof AlertDialogPrimitive.Action>,
  "asChild"
> & {
  /** Always `true`: it wraps one Grounded UI `Button`, unstyled. */
  asChild: true;
  /** One `Button variant="danger"` (or `primary`), named with verb + object ("Delete project"). */
  children: React.ReactElement;
};

/**
 * Confirms and closes. For a request that can fail, call `event.preventDefault()` in the Button's `onClick`, set it to
 * `loading`, and close with `open={false}` on success.
 */
export function AlertDialogAction(props: AlertDialogActionProps) {
  return <AlertDialogPrimitive.Action data-slot="alert-dialog-action" data-alert-dialog-action="" {...props} />;
}
