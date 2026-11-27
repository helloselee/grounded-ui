import { ArrowDown, ArrowUp, ChevronsUpDown, RefreshCw } from "lucide-react";
import * as React from "react";
import { cn } from "../../lib/cn.ts";
import { useDeprecatedProp } from "../../lib/deprecated-prop.ts";
import { colorTransition, focusRing } from "../../lib/styles.ts";
import { Badge } from "../badge/badge.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Progress, resolveProgress } from "../progress/progress.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";

export type TableSize = "md" | "sm";
/** `outline` (default): the table draws its own frame on a `bg/surface` fill. `plain`: no frame or fill, for a table inside a `Card`. */
export type TableVariant = "outline" | "plain";
export type TableHeadAlign = "left" | "right";
export type TableSort = "none" | "asc" | "desc";
export type TableCellKind = "text" | "numeric" | "badge" | "actions" | "progress";
export type TableCellState = "default" | "loading" | "error" | "edited";

/** Lets a `TableCaption` name the table's scroll region. */
const TableCaptionContext = React.createContext<((id: string | null) => void) | null>(null);
/** Lets a `TableCaption` pad itself inside the `outline` frame. */
const TableVariantContext = React.createContext<TableVariant>("outline");

export type TableProps = React.ComponentPropsWithRef<"table"> & {
  /**
   * `outline` (default) draws the frame: `border/default` 1px and `radius/md` on the scroll region, which clips the
   * corners, filled with `bg/surface`. The last row's divider is dropped, so the frame's bottom edge is the only line
   * there. `plain` has no frame and no fill (the parent's surface shows through): use it inside a `Card`, so frames
   * don't stack.
   */
  variant?: TableVariant;
};

const containerVariant: Record<TableVariant, string> = {
  outline: "rounded-md border border-border-default bg-bg-surface",
  plain: "",
};

/** The scroll region's name when the table has no `aria-label`, `aria-labelledby` or `TableCaption`. */
const DEFAULT_REGION_LABEL = "Table";

/**
 * Scrolls horizontally inside its container instead of breaking the page layout. The container is a focusable,
 * named region (`tabIndex={0}`, `role="region"`), so keyboard users can reach and scroll a table that overflows. Its
 * name is the table's `aria-labelledby` or `aria-label`, else its `TableCaption`, else "Table". `variant` sets the
 * container's frame and fill (`data-variant`).
 */
export function Table({ variant = "outline", className, ...props }: TableProps) {
  const [captionId, setCaptionId] = React.useState<string | null>(null);
  const labelledBy = props["aria-labelledby"] ?? (props["aria-label"] ? undefined : (captionId ?? undefined));
  const label = labelledBy ? undefined : (props["aria-label"] ?? DEFAULT_REGION_LABEL);
  return (
    <TableCaptionContext value={setCaptionId}>
      <TableVariantContext value={variant}>
        <div
          data-slot="table-container"
          data-variant={variant}
          role="region"
          // A scroll container needs a tab stop so keyboard users can scroll it (WCAG 2.1.1, axe
          // scrollable-region-focusable); the rule only knows widgets.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          aria-label={label}
          aria-labelledby={labelledBy}
          // A header-only table (the body is empty) drops the header's divider too, so the frame's bottom edge is the
          // only line under it. The focus ring is inset, as a focusable TableRow's, so a clipping parent doesn't cut it.
          className={cn(
            "relative w-full overflow-x-auto [&:has(tbody:empty)_thead_th]:border-0",
            containerVariant[variant],
            focusRing,
            "focus-visible:-outline-offset-2",
          )}
        >
          <table
            data-slot="table"
            className={cn("w-full caption-bottom border-collapse text-left", className)}
            {...props}
          />
        </div>
      </TableVariantContext>
    </TableCaptionContext>
  );
}

/** The `<thead>`: one `TableRow` of `TableHead` cells. */
export function TableHeader({ className, ...props }: React.ComponentPropsWithRef<"thead">) {
  return <thead data-slot="table-header" className={className} {...props} />;
}

/**
 * Body rows get `bg/subtle` on hover, except a row holding an `EmptyState` (it has no fill of its own); the last row
 * drops its bottom border.
 */
export function TableBody({ className, ...props }: React.ComponentPropsWithRef<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn(
        "[&>tr:not(:has([data-slot=empty-state])):hover]:bg-bg-subtle [&>tr:last-child>*]:border-0",
        className,
      )}
      {...props}
    />
  );
}

/** Not a Figma component. The row owns hover (from TableBody) and a visible focus ring when it is focusable. */
export function TableRow({ className, ...props }: React.ComponentPropsWithRef<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(colorTransition, focusRing, "focus-visible:-outline-offset-2", className)}
      {...props}
    />
  );
}

export type TableCaptionProps = React.ComponentPropsWithRef<"caption"> & {
  /** Match the rows' size: inside the `outline` frame the caption is padded `px-12 pb-12` (md) / `px-8 pb-8` (sm). */
  size?: TableSize;
};

const captionInset: Record<TableSize, string> = {
  md: "px-12 pb-12",
  sm: "px-8 pb-8",
};

/** Also names the table's scroll region, unless the `Table` has its own `aria-label` or `aria-labelledby`. */
export function TableCaption({ id, size = "md", className, ...props }: TableCaptionProps) {
  const ownId = React.useId();
  const captionId = id ?? ownId;
  const setCaptionId = React.use(TableCaptionContext);
  const variant = React.use(TableVariantContext);
  React.useLayoutEffect(() => {
    if (!setCaptionId) return;
    setCaptionId(captionId);
    return () => setCaptionId(null);
  }, [setCaptionId, captionId]);
  return (
    <caption
      id={captionId}
      data-slot="table-caption"
      className={cn(
        "pt-12 text-left text-caption-md text-fg-muted",
        variant === "outline" && captionInset[size],
        className,
      )}
      {...props}
    />
  );
}

const cellSize: Record<TableSize, string> = {
  md: "h-table-row-md px-12",
  sm: "h-table-row-sm px-8",
};

/** Sortable: `sort` + `onSort`. Not sortable: leave both undefined (no icon, no button). */
type TableHeadSort = { sort?: undefined; onSort?: undefined } | { sort: TableSort; onSort: () => void };

export type TableHeadProps = Omit<React.ComponentPropsWithRef<"th">, "align" | "children"> &
  TableHeadSort & {
    /** The column label. Visually hidden labels (`<span className="sr-only">Actions</span>`) are fine. */
    children: React.ReactNode;
    /** `right` for numeric columns: the sort icon moves before the label so the label lines up with the numbers. */
    align?: TableHeadAlign;
    /** Row height 44 / 36 (`--table-row-height-md|sm`). */
    size?: TableSize;
  };

const SORT_ICON: Record<TableSort, React.ReactNode> = {
  none: <ChevronsUpDown aria-hidden="true" className="size-icon-16 shrink-0 text-fg-muted" />,
  asc: <ArrowUp aria-hidden="true" className="size-icon-16 shrink-0 text-fg-default" />,
  desc: <ArrowDown aria-hidden="true" className="size-icon-16 shrink-0 text-fg-default" />,
};
const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

/**
 * Column header: `<th scope="col">`, `label/sm` in `fg/muted`, bottom border `border/default`. When sortable, the
 * label is a `<button>` named by the label; `aria-sort` is set only on the sorted column.
 */
export function TableHead({
  align = "left",
  size = "md",
  sort,
  onSort,
  scope = "col",
  className,
  children,
  ...props
}: TableHeadProps) {
  return (
    <th
      data-slot="table-head"
      scope={scope}
      aria-sort={sort === "asc" || sort === "desc" ? ARIA_SORT[sort] : undefined}
      className={cn(
        cellSize[size],
        "whitespace-nowrap border-b border-border-default align-middle text-label-sm text-fg-muted",
        align === "right" ? "text-right" : "text-left",
        className,
      )}
      {...props}
    >
      {sort ? (
        <button
          type="button"
          onClick={onSort}
          className={cn(
            "inline-flex items-center gap-4 rounded-sm text-inherit hover:text-fg-default",
            colorTransition,
            focusRing,
          )}
        >
          {/* Right-aligned: icon first (in DOM and visual order). The label is the only item aligned to the
              baseline, so the button's baseline always comes from its text, never from the icon, and every
              header label in a row sits on the same line as plain (non-sortable) headers. */}
          {align === "right" ? SORT_ICON[sort] : null}
          <span className="self-baseline">{children}</span>
          {align === "right" ? null : SORT_ICON[sort]}
        </button>
      ) : (
        children
      )}
    </th>
  );
}

/** The progress props, rejected on every kind but `progress`. */
type NoProgress = { value?: undefined; max?: undefined; valueText?: undefined; ariaLabel?: undefined };

/**
 * Valid kind × state combinations: text and numeric have every state; badge has no
 * `edited` (two badges read as two statuses); actions are static UI, so only `default` (disable them in a loading row);
 * progress is `default` or `loading` (a failed or edited percentage is reported elsewhere).
 */
type TableCellKindState =
  | ({ kind?: "text" | "numeric"; state?: TableCellState; children?: React.ReactNode } & NoProgress)
  | ({ kind: "badge"; state?: Exclude<TableCellState, "edited">; children?: React.ReactNode } & NoProgress)
  | ({ kind: "actions"; state?: "default"; children?: React.ReactNode } & NoProgress)
  | (TableCellProgressCommon & {
      state?: "default";
      /** The current amount, clamped to 0…`max`. Required in the `default` state. */
      value: number;
    })
  | (TableCellProgressCommon & {
      state: "loading";
      /** A loading row has no reading yet: omit `value` (the Skeleton bar shows instead). */
      value?: number;
    });

type TableCellProgressCommon = {
  kind: "progress";
  /** The top of the range, greater than 0. Default 100. */
  max?: number;
  /** The visible text and `aria-valuetext`. Default: the rounded percent of `value / max` ("40%"). */
  valueText?: string;
  /**
   * The bar's accessible name (Progress `label`, shown only to assistive tech). Name the column and the row:
   * "Approval progress for INV-0144". Not the cell's `aria-label`.
   */
  ariaLabel: string;
  /** A progress cell renders its own bar and value text. */
  children?: never;
};

/** A retry button needs a label that names the value and the row ("Retry loading amount for INV-0144"). */
type TableCellRetry =
  | { onRetry?: undefined; retryLabel?: undefined; retrying?: undefined }
  | {
      /** Shows the retry IconButton (ghost, sm) in the `error` state. */
      onRetry: () => void;
      /** The retry button's accessible name, naming the value and the row. Required with `onRetry`. */
      retryLabel: string;
      /** A retry is running: `aria-busy` on the cell and the retry IconButton in `loading`. Code only. */
      retrying?: boolean;
    };

export type TableCellProps = Omit<React.ComponentPropsWithRef<"td">, "children"> &
  TableCellKindState &
  TableCellRetry & {
    /** Row height 44 / 36 (`--table-row-height-md|sm`), padding-x 12 / 8, `body/md` / `body/sm`. */
    size?: TableSize;
    /** Short failure text in `danger-text`. Put the reason in a tooltip or a table-level message. */
    errorMessage?: string;
    /** @deprecated Use `errorMessage`. Ignored when `errorMessage` is set. Removed in the next major release. */
    errorText?: string;
    /** Renders `<th scope="row">` styled like a text cell, for the column that identifies the row. */
    rowHeader?: boolean;
  };

const LOADING_BAR: Record<Exclude<TableCellKind, "actions">, string> = {
  text: "w-[7.5rem]",
  numeric: "w-[4rem]",
  badge: "w-[3.5rem]",
  progress: "w-full",
};

/**
 * One value of a record. Cells have no fill (the row's hover shows through) and a bottom border `border/default`.
 * Text truncates to one line: pass the full value as `title`. When a retry succeeds while its IconButton has focus,
 * the button goes away with the error, so focus moves to the cell (`tabIndex=-1`) instead of falling to `<body>`.
 */
export function TableCell({
  kind = "text",
  state = "default",
  size = "md",
  errorMessage,
  errorText,
  onRetry,
  retryLabel,
  retrying = false,
  rowHeader = false,
  value,
  max,
  valueText,
  ariaLabel,
  className,
  children,
  ref,
  ...props
}: TableCellProps) {
  useDeprecatedProp(errorText !== undefined, "TableCell", "errorText", "errorMessage");
  const resolvedErrorMessage = errorMessage ?? errorText ?? "Failed";
  const Comp = rowHeader ? "th" : "td";
  const numeric = kind === "numeric";
  const cellRef = React.useRef<HTMLTableCellElement | null>(null);
  const retryFocused = React.useRef(false);
  const wasError = React.useRef(state === "error");

  React.useLayoutEffect(() => {
    const leftError = wasError.current && state !== "error";
    wasError.current = state === "error";
    if (!leftError || !retryFocused.current) return;
    retryFocused.current = false;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    const cell = cellRef.current;
    if (!cell) return;
    cell.tabIndex = -1;
    cell.focus();
  }, [state]);

  const setRef = (el: HTMLTableCellElement | null) => {
    cellRef.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };

  let content: React.ReactNode;
  if (state === "loading" && kind !== "actions") {
    content = (
      <Skeleton
        // Progress loading bars are 12 high (Skeleton md) in both row sizes.
        size={kind === "badge" ? "lg" : kind === "progress" || size !== "sm" ? "md" : "sm"}
        className={cn("max-w-full", LOADING_BAR[kind])}
      />
    );
  } else if (state === "error") {
    content = (
      <>
        <span className="truncate text-danger-text">{resolvedErrorMessage}</span>
        {onRetry && retryLabel ? (
          <IconButton
            variant="ghost"
            size="sm"
            aria-label={retryLabel}
            icon={<RefreshCw />}
            loading={retrying}
            onClick={onRetry}
            onFocus={() => {
              retryFocused.current = true;
            }}
            onBlur={(event) => {
              // Browsers also blur a focused button that is being removed; only a blur that leaves the button in the
              // page means focus went somewhere else on purpose.
              const button = event.currentTarget;
              queueMicrotask(() => {
                if (button.isConnected) retryFocused.current = false;
              });
            }}
          />
        ) : null}
      </>
    );
  } else if (state === "edited") {
    const edited = (
      <Badge variant="info" size="sm">
        Edited
      </Badge>
    );
    content = numeric ? (
      <>
        {edited}
        <span>{children}</span>
      </>
    ) : (
      <>
        <span className="min-w-0 truncate">{children}</span>
        {edited}
      </>
    );
  } else if (kind === "progress") {
    const { text } = resolveProgress(value ?? 0, max, valueText);
    content = (
      <>
        <Progress
          role="progressbar"
          size="sm"
          value={value ?? 0}
          max={max}
          valueText={text}
          label={ariaLabel ?? ""}
          showLabel={false}
          showValueText={false}
          className="min-w-0 flex-1"
        />
        {/* aria-valuetext on the bar already carries it, so it isn't read twice. */}
        <span
          aria-hidden="true"
          data-slot="table-cell-progress-value"
          className="shrink-0 text-numeric-md min-w-[4ch] text-right tabular-nums"
        >
          {text}
        </span>
      </>
    );
  } else if (kind === "text") {
    content = <span className="min-w-0 truncate">{children}</span>;
  } else {
    content = children;
  }

  return (
    <Comp
      ref={setRef}
      data-slot="table-cell"
      data-kind={kind}
      data-state={state}
      scope={rowHeader ? "row" : undefined}
      aria-busy={retrying || undefined}
      className={cn(
        cellSize[size],
        "border-b border-border-default py-0 align-middle text-fg-default",
        focusRing,
        "focus-visible:-outline-offset-2",
        size === "md" ? "text-body-md" : "text-body-sm",
        numeric ? "text-right text-numeric-md tabular-nums" : "text-left",
        className,
      )}
      {...props}
    >
      <div className={cn("flex min-w-0 items-center gap-8", (numeric || kind === "actions") && "justify-end")}>
        {content}
      </div>
    </Comp>
  );
}
