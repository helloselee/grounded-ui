import * as ToastPrimitive from "@radix-ui/react-toast";
import { CircleCheck, CircleX, Info, TriangleAlert, X } from "lucide-react";
import * as React from "react";
import { cn } from "../../lib/cn.ts";
import { focusRing } from "../../lib/styles.ts";
import { Button } from "../button/button.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Spinner } from "../spinner/spinner.tsx";

export type ToastVariant = "default" | "success" | "error" | "warning" | "info" | "loading";

/**
 * Lucide icon per variant, in the variant's `-text` colour (≥ 4.5:1 on surface); `loading` has the `md` muted Spinner.
 * `default` has no icon.
 */
const ICON: Record<ToastVariant, React.ReactNode> = {
  default: null,
  success: <CircleCheck className="text-success-text" />,
  error: <CircleX className="text-danger-text" />,
  warning: <TriangleAlert className="text-warning-text" />,
  info: <Info className="text-info-text" />,
  loading: <Spinner size="md" variant="muted" decorative />,
};

/** Read before the title by screen readers, so the variant never relies on colour or icon alone. */
const VARIANT_LABEL: Record<ToastVariant, string | undefined> = {
  default: undefined,
  success: "Success",
  error: "Error",
  warning: "Warning",
  info: "Info",
  loading: "Loading",
};

/**
 * Radix `type`: `foreground` is announced through an assertive live region, `background` through a polite one.
 * Only `error` interrupts.
 */
const LIVE: Record<ToastVariant, "foreground" | "background"> = {
  default: "background",
  success: "background",
  error: "foreground",
  warning: "background",
  info: "background",
  loading: "background",
};

/** The longer default for a toast that has an action or is a `warning` or `error`: there is more to read or do. */
const LONG_DURATION = 8000;

/** The provider's `duration`, so a toast's longer default never shortens a longer provider default (`Infinity`). */
const ProviderDurationContext = React.createContext(5000);

export type ToastProviderProps = React.ComponentProps<typeof ToastPrimitive.Provider>;

/**
 * Holds the toasts and their timers. Defaults: 5000 ms, swipe right to dismiss, announced as "Notification".
 * Timers pause while the pointer or focus is in the viewport and while the window is in the background.
 */
export function ToastProvider({ duration = 5000, swipeDirection = "right", ...props }: ToastProviderProps) {
  return (
    <ProviderDurationContext.Provider value={duration}>
      <ToastPrimitive.Provider duration={duration} swipeDirection={swipeDirection} {...props} />
    </ProviderDurationContext.Provider>
  );
}

export type ToastViewportProps = React.ComponentPropsWithRef<typeof ToastPrimitive.Viewport>;

/**
 * The fixed stack in the bottom-right corner, newest last: 24 from the screen edges from `sm` up, 16 below it (where it
 * spans the width), toasts 12 apart. Radix wraps it in a `role="region"` named "Notifications (F8)"; F8 moves focus
 * into it. It lets clicks through where there is no toast.
 */
export function ToastViewport({ className, ...props }: ToastViewportProps) {
  return (
    <ToastPrimitive.Viewport
      data-slot="toast-viewport"
      className={cn(
        "pointer-events-none fixed right-0 bottom-0 z-50 m-0 flex max-h-dvh w-full list-none flex-col gap-12 p-16",
        "sm:w-auto sm:p-24",
        focusRing,
        "focus-visible:outline-offset-[calc(-1*var(--border-width-2))]",
        className,
      )}
      {...props}
    />
  );
}

export type ToastAction = {
  /** The visible button text: one verb ("Undo", "Retry", "View"). */
  label: string;
  /**
   * Required by Radix: how to do the same thing without the toast ("Undo from the History menu"). It is announced
   * instead of the label, because the toast can close before a screen-reader user reaches the button.
   */
  altText: string;
  onClick: () => void;
};

export type ToastProps = Omit<
  React.ComponentPropsWithRef<typeof ToastPrimitive.Root>,
  "type" | "title" | "children" | "asChild"
> & {
  /**
   * Figma variant props `variant` × `state`, folded into this one prop (only 7 combinations exist; `state` varies only on
   * `variant=default`): `default`…`info` are `state=default`, `loading` is `variant=default, state=loading` (214:8044).
   * `generating` follows in a later PR. Sets the icon and the live region: `error` is assertive, the rest polite.
   * `loading` has no dismiss button and no action, and stays open until it is replaced or closed, unless it gets a
   * `duration`.
   */
  variant?: ToastVariant;
  /** Figma TEXT `title`. What happened, in a few words ("Changes saved"). */
  title: string;
  /** Figma TEXT `description` (+ BOOLEAN `showDescription`). One sentence, optional. */
  description?: string;
  /** Figma BOOLEAN `showAction`. At most one; it closes the toast. Ignored for `loading`. */
  action?: ToastAction;
  /** Accessible name of the dismiss button. Ignored for `loading`, which has none. */
  dismissLabel?: string;
  /** Screen-reader prefix before the title; defaults to the variant name ("Error"). `default` has none. */
  variantLabel?: string;
};

/**
 * A short message about something that just happened, in the `ToastViewport`. Surface,
 * 1px default border, `--shadow-md`, `--toast-width-md` wide. Fades in, with no exit animation; instant under reduced
 * motion. Esc, swipe and the dismiss button close it (`loading` has no dismiss button).
 *
 * Default `duration`: the provider's (5000); at least 8000 with an action or for `warning` and `error`; never for
 * `loading` (`Infinity`). A `duration` prop overrides all of these.
 */
export function Toast({
  variant = "default",
  title,
  description,
  action,
  dismissLabel = "Dismiss",
  variantLabel = VARIANT_LABEL[variant],
  duration,
  className,
  ...props
}: ToastProps) {
  const providerDuration = React.useContext(ProviderDurationContext);
  const loading = variant === "loading";
  const shownAction = loading ? undefined : action;
  const long = shownAction !== undefined || variant === "warning" || variant === "error";
  const resolvedDuration =
    duration ?? (loading ? Infinity : long ? Math.max(providerDuration, LONG_DURATION) : undefined);
  const icon = ICON[variant];
  return (
    <ToastPrimitive.Root
      data-slot="toast"
      data-variant={variant}
      type={LIVE[variant]}
      duration={resolvedDuration}
      className={cn(
        "pointer-events-auto relative flex w-toast-width-md max-w-full items-start gap-12",
        "rounded-md border border-border-default bg-bg-surface py-12 ps-16 pe-8 text-fg-default shadow-md",
        focusRing,
        // motion-safe: a bare motion-reduce:animate-none would lose to the attribute selector of data-[state=open].
        "motion-safe:data-[state=open]:animate-fade-in",
        "data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x)",
        "data-[swipe=cancel]:translate-x-0 data-[swipe=cancel]:transition-[translate] data-[swipe=cancel]:duration-fast data-[swipe=cancel]:ease-standard",
        "data-[swipe=end]:translate-x-(--radix-toast-swipe-end-x)",
        "motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      {icon && (
        <span
          aria-hidden="true"
          data-slot="toast-icon"
          className="flex h-24 shrink-0 items-center [&>svg]:size-icon-20"
        >
          {icon}
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2 py-2">
        <ToastPrimitive.Title data-slot="toast-title" className="line-clamp-1 text-label-lg text-fg-default">
          {variantLabel && <span className="sr-only">{`${variantLabel}: `}</span>}
          {title}
        </ToastPrimitive.Title>
        {description && (
          <ToastPrimitive.Description data-slot="toast-description" className="line-clamp-2 text-body-sm text-fg-muted">
            {description}
          </ToastPrimitive.Description>
        )}
      </div>
      {shownAction && (
        <ToastPrimitive.Action altText={shownAction.altText} asChild>
          <Button data-slot="toast-action" variant="secondary" size="sm" onClick={shownAction.onClick}>
            {shownAction.label}
          </Button>
        </ToastPrimitive.Action>
      )}
      {!loading && (
        <ToastPrimitive.Close asChild>
          <IconButton data-slot="toast-close" variant="ghost" size="sm" aria-label={dismissLabel} icon={<X />} />
        </ToastPrimitive.Close>
      )}
    </ToastPrimitive.Root>
  );
}

export type ToastOptions = Omit<ToastProps, "open" | "defaultOpen" | "onOpenChange" | "ref"> & {
  /**
   * Reuse an id to replace a toast that is still open (a retry that fails again, a `loading` toast and its outcome)
   * instead of stacking a second one.
   */
  id?: string;
};

type ToastContextValue = {
  /** Shows a toast and returns its id. */
  toast: (options: ToastOptions) => string;
  /** Closes a toast by id. */
  dismiss: (id: string) => void;
};

const ToastContext = React.createContext<ToastContextValue | null>(null);

export type ToasterProps = Omit<ToastProviderProps, "children"> & {
  children?: React.ReactNode;
  /** Props for the viewport, such as its `label` or `hotkey`. */
  viewport?: Omit<ToastViewportProps, "ref">;
};

/** The most toasts a `Toaster` shows at once; a new one drops the oldest. */
const MAX_VISIBLE = 3;

/**
 * `ToastProvider` + `ToastViewport` + a queue, for toasts raised from code with `useToast()`. Put one near the app
 * root. At most three are shown; a fourth drops the oldest. A closed toast is removed at once (there is no exit
 * animation).
 */
export function Toaster({ children, viewport, ...providerProps }: ToasterProps) {
  const [toasts, setToasts] = React.useState<(ToastOptions & { id: string; key: number })[]>([]);
  const next = React.useRef(0);
  const value = React.useMemo<ToastContextValue>(
    () => ({
      toast: (options) => {
        const key = ++next.current;
        const id = options.id ?? `toast-${key}`;
        // A new key on every call remounts a replaced toast, so Radix announces it again and restarts its timer.
        setToasts((list) => [...list.filter((t) => t.id !== id), { ...options, id, key }].slice(-MAX_VISIBLE));
        return id;
      },
      dismiss: (id) => setToasts((list) => list.filter((t) => t.id !== id)),
    }),
    [],
  );
  return (
    <ToastProvider {...providerProps}>
      <ToastContext.Provider value={value}>
        {children}
        {toasts.map(({ id, key, ...options }) => (
          <Toast
            key={key}
            {...options}
            onOpenChange={(open) => {
              if (!open) value.dismiss(id);
            }}
          />
        ))}
      </ToastContext.Provider>
      <ToastViewport {...viewport} />
    </ToastProvider>
  );
}

/** `toast(options)` and `dismiss(id)` from the nearest `Toaster`. Throws outside one. */
export function useToast(): ToastContextValue {
  const context = React.useContext(ToastContext);
  if (!context) throw new Error("useToast() must be used inside a <Toaster>.");
  return context;
}
