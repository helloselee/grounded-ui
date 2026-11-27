import { ChevronLeft } from "lucide-react";
import type * as React from "react";
import { cn } from "../../lib/cn.ts";
import { colorTransition, focusRing } from "../../lib/styles.ts";

export type PageContainerWidth = "default" | "narrow";

export type PageContainerProps = React.ComponentPropsWithRef<"div"> & {
  /**
   * `default`: content at most `--page-container-max-width-default` (1040), for tables, dashboards and lists.
   * `narrow`: at most `--page-container-max-width-narrow` (720), for settings and forms. Both are start-aligned.
   */
  width?: PageContainerWidth;
};

/**
 * The page in the main column. Padding-x `--space-16` below `sm`, `--space-24` from `sm`,
 * `--space-32` from `lg`; padding-top / bottom 24 / 32 below `sm`, 32 / 48 from `sm`. The max width applies to the
 * content box and is start-aligned (not centred), so the page title sits at the same x on every page and both widths.
 */
export function PageContainer({ width = "default", className, children, ...props }: PageContainerProps) {
  return (
    <div
      data-slot="page-container"
      data-width={width}
      className={cn("w-full px-16 pt-24 pb-32 sm:px-24 sm:pt-32 sm:pb-48 lg:px-32", className)}
      {...props}
    >
      <div
        data-slot="page-container-content"
        className={
          width === "narrow" ? "max-w-page-container-max-width-narrow" : "max-w-page-container-max-width-default"
        }
      >
        {children}
      </div>
    </div>
  );
}

export type PageHeaderProps = Omit<React.ComponentPropsWithRef<"div">, "title" | "children"> & {
  /** The page's name: the only `<h1>` on the screen. Matches the active side nav item, except on a child page (a detail screen under it), which has its own title and a back link to its parent. */
  title: string;
  /** One or two sentences under the title. */
  description?: string;
  /** Show the `description`. Rendered only when `description` is set too. */
  showDescription?: boolean;
  /** Show the `actions`. Off by default (as in Figma); rendered only when `actions` is set too. */
  showActions?: boolean;
  /** Page-level actions on the right (under the title below `sm`): Buttons / IconButtons md, at most one primary. */
  actions?: React.ReactNode;
  /** Show the back link above the title. Off by default (as in Figma); rendered only when `backHref` is set too. */
  showBack?: boolean;
  /** The back link's visible text: the page it goes back to ("Projects"). */
  backLabel?: string;
  /** Where the back link goes. Code only: Figma has no link target. */
  backHref?: string;
};

/**
 * The first thing in every `PageContainer`: an optional back link, an `<h1>` in heading/lg, an optional description in
 * body/md fg/muted, and optional actions on the right, centred on the title block. `--space-24` below it.
 */
export function PageHeader({
  title,
  description,
  showDescription = true,
  showActions = false,
  actions,
  showBack = false,
  backLabel = "Back",
  backHref,
  className,
  ...props
}: PageHeaderProps) {
  return (
    <div data-slot="page-header" className={cn("mb-24 flex flex-col gap-8", className)} {...props}>
      {showBack && backHref ? (
        <a
          href={backHref}
          data-slot="page-header-back"
          className={cn(
            "inline-flex w-fit items-center gap-4 rounded-sm text-label-md text-fg-muted hover:text-fg-default",
            colorTransition,
            focusRing,
          )}
        >
          <ChevronLeft aria-hidden="true" className="size-icon-16 shrink-0" />
          {backLabel}
        </a>
      ) : null}
      <div className="flex flex-col gap-16 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-4">
          <h1 className="text-heading-lg text-fg-default">{title}</h1>
          {showDescription && description ? <p className="text-body-md text-fg-muted">{description}</p> : null}
        </div>
        {showActions && actions ? (
          <div data-slot="page-header-actions" className="flex shrink-0 flex-wrap items-center gap-8">
            {actions}
          </div>
        ) : null}
      </div>
    </div>
  );
}
