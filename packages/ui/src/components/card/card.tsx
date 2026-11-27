import type * as React from "react";
import { cn } from "../../lib/cn.ts";

export type CardSize = "md" | "sm";

export type CardProps = Omit<React.ComponentPropsWithRef<"div">, "title"> & {
  /** `md` (default): padding 24, title heading/sm. `sm`: padding 16, title label/lg, for small tiles in a grid. */
  size?: CardSize;
  /** The card's heading. No header renders when it is unset. */
  title?: string;
  /** The title's heading level. Code only. Use 3 inside a section that has its own h2. */
  headingLevel?: 2 | 3 | 4;
  /** One sentence under the title. */
  description?: string;
  /** Show the `description`. Rendered only when `description` is set too. */
  showDescription?: boolean;
  /** Show the `actions`. Off by default (as in Figma); rendered only when `actions` is set too. */
  showActions?: boolean;
  /** Header actions on the right: sm Buttons / IconButtons that name their target ("Edit plan"), at most one primary. */
  actions?: React.ReactNode;
};

const cardSize: Record<CardSize, { root: string; title: string; description: string }> = {
  md: { root: "gap-16 p-24", title: "text-heading-sm", description: "text-body-md" },
  sm: { root: "gap-12 p-16", title: "text-label-lg", description: "text-body-sm" },
};

/**
 * A bordered group of related content on the page surface: `bg/surface`, 1px
 * `border/default`, `radius/md`, padding 24 / 16. An optional header (a real heading, an optional description and
 * optional actions), then the content, 16 / 12 below it. A `<div>`, not a landmark; no shadow and no hover.
 */
export function Card({
  size = "md",
  title,
  headingLevel = 2,
  description,
  showDescription = true,
  showActions = false,
  actions,
  className,
  children,
  ...props
}: CardProps) {
  const s = cardSize[size];
  const H = `h${headingLevel}` as const;
  return (
    <div
      data-slot="card"
      data-size={size}
      className={cn("flex flex-col rounded-md border border-border-default bg-bg-surface", s.root, className)}
      {...props}
    >
      {title ? (
        <div data-slot="card-header" className="flex items-center justify-between gap-16">
          <div className="flex min-w-0 flex-col gap-4">
            <H className={cn(s.title, "text-fg-default")}>{title}</H>
            {showDescription && description ? (
              <p className={cn(s.description, "text-fg-muted")}>{description}</p>
            ) : null}
          </div>
          {showActions && actions ? <div className="flex shrink-0 items-center gap-8">{actions}</div> : null}
        </div>
      ) : null}
      {children != null && children !== false ? <div data-slot="card-content">{children}</div> : null}
    </div>
  );
}
