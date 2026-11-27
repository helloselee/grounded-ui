import { cva } from "class-variance-authority";
import { Inbox } from "lucide-react";
import * as React from "react";
import { cn } from "../../lib/cn.ts";

export type EmptyStateSize = "md" | "sm";

export type EmptyStateProps = Omit<React.ComponentPropsWithRef<"div">, "title" | "children"> & {
  /** `md` (default): on a page, in a Card or an md Table. `sm`: small tiles, Popover / Select content, sm Tables. */
  size?: EmptyStateSize;
  /**
   * A decorative icon element, like other icon props: `icon={<Search />}` for no results. Omitted = `<Inbox />`;
   * `null` renders no icon and no icon container (Figma `showIcon` off). The container sets its size and colour, and
   * the element is rendered `aria-hidden`: the title carries the meaning. Only a direct child `<svg>` is sized; a
   * Fragment is rendered as is, inside the `aria-hidden` container.
   */
  icon?: React.ReactElement | null;
  /** Says what is empty, in plain words: "No invoices yet". Sentence case, no period. */
  title: string;
  /** The reason and/or the next step, one sentence. Omitted = Figma `showDescription` off. */
  description?: React.ReactNode;
  /** The next step: one or two Buttons `sm` (at most one primary), or a link styled as a Button. Omitted = `showAction` off. */
  action?: React.ReactNode;
  /** The title renders as `<h{n}>` when set; by default it is text (`<p>`). Code only. */
  headingLevel?: 2 | 3 | 4;
};

/**
 * Spacing: icon → text 16 / 12 (the `content` gap), text → action 24 / 16 (the root gap). No fill and no border.
 */
const emptyStateVariants = cva("flex w-full flex-col items-center text-center", {
  variants: {
    size: {
      md: "gap-24 px-24 py-48",
      sm: "gap-16 px-16 py-32",
    },
  },
  defaultVariants: { size: "md" },
});

const emptyStateSize: Record<
  EmptyStateSize,
  { content: string; iconBox: string; icon: string; text: string; title: string; description: string }
> = {
  md: {
    content: "gap-16",
    iconBox: "size-48",
    icon: "[&>svg]:size-icon-24",
    // The text block's max width is a fixed measure, raw by decision (no token).
    text: "max-w-[400px]",
    title: "text-heading-sm",
    description: "text-body-md",
  },
  sm: {
    content: "gap-12",
    iconBox: "size-40",
    icon: "[&>svg]:size-icon-20",
    text: "max-w-[320px]",
    title: "text-label-lg",
    description: "text-body-sm",
  },
};

/**
 * Says that a place that normally holds content has none, and offers the next step. No fill and no border: it takes the surface of its Card, Table row or page.
 * A centred column: an optional icon in a `bg/subtle` circle, the title and description, then the action.
 */
export function EmptyState({
  size = "md",
  icon = <Inbox />,
  title,
  description,
  action,
  headingLevel,
  className,
  ...props
}: EmptyStateProps) {
  const s = emptyStateSize[size];
  const Title = headingLevel ? (`h${headingLevel}` as const) : "p";
  return (
    <div data-slot="empty-state" data-size={size} className={cn(emptyStateVariants({ size }), className)} {...props}>
      <div data-slot="empty-state-content" className={cn("flex w-full flex-col items-center", s.content)}>
        {icon ? (
          <div
            data-slot="empty-state-icon"
            aria-hidden="true"
            className={cn(
              "flex shrink-0 items-center justify-center rounded-full bg-bg-subtle text-fg-muted [&>svg]:shrink-0",
              s.iconBox,
              s.icon,
            )}
          >
            {/* A Fragment takes only `key` and `children`: cloning it with `aria-hidden` makes React warn. Its
                children render as they are; the container's `aria-hidden` hides them. */}
            {icon.type === React.Fragment
              ? icon
              : React.cloneElement(
                  icon as React.ReactElement<{ "aria-hidden"?: React.AriaAttributes["aria-hidden"] }>,
                  {
                    "aria-hidden": "true",
                  },
                )}
          </div>
        ) : null}
        <div data-slot="empty-state-text" className={cn("flex w-full flex-col gap-4", s.text)}>
          <Title className={cn(s.title, "text-fg-default")}>{title}</Title>
          {description != null && description !== false && description !== "" ? (
            <p className={cn(s.description, "text-fg-muted")}>{description}</p>
          ) : null}
        </div>
      </div>
      {action != null && action !== false ? (
        <div data-slot="empty-state-action" className="flex flex-wrap items-center justify-center gap-8">
          {action}
        </div>
      ) : null}
    </div>
  );
}
