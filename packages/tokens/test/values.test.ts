import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PKG } from "../scripts/build.ts";
import { componentSizeSpacingKey } from "../src/component-size.ts";
import { componentSizeTokens, cssVar, dimensionTokens, type TokenName } from "../src/index.ts";

const css = readFileSync(join(PKG, "dist/tokens.css"), "utf8");
const dimensionCss = readFileSync(join(PKG, "src/css/dimension.css"), "utf8");

/** px value of a dimension or component-size token, from its declaration in src/css/dimension.css. */
function pxOf(name: TokenName): number {
  const m = dimensionCss.match(new RegExp(`^\\s*${cssVar(name)}: ([^;]+);(?: /\\* (\\d+)px \\*/)?`, "m"));
  if (!m) throw new Error(`dimension.css: ${cssVar(name)} is not declared`);
  if (m[2]) return Number(m[2]);
  if (m[1] === "0") return 0;
  const px = m[1]!.match(/^(\d+)px$/);
  if (!px) throw new Error(`dimension.css: ${cssVar(name)} has no px value`);
  return Number(px[1]);
}
const px = (group: string) => dimensionTokens.filter((n) => n.split("/")[0] === group).map(pxOf);

describe("dimension values", () => {
  it("space 0,2,4,6,8,12,16,20,24,32,40,48,64,80", () => {
    expect(px("space")).toEqual([0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80]);
  });
  it("radius 0,4,8,12,16,full", () => {
    expect(px("radius")).toEqual([0, 4, 8, 12, 16, 9999]);
    expect(css).toContain("--radius-full: 9999px;");
  });
  it("border 1,2", () => expect(px("border-width")).toEqual([1, 2]));
  it("icon 12,16,20,24", () => expect(px("icon")).toEqual([12, 16, 20, 24]));
  it("control height 28,36,44", () => expect(px("control-height")).toEqual([28, 36, 44]));
  it.each([
    ["--space-12", "0.75rem"],
    ["--space-80", "5rem"],
    ["--radius-md", "0.5rem"],
    ["--control-height-md", "2.25rem"],
  ])("%s is %s in dist/tokens.css", (name, value) => {
    expect(css).toMatch(new RegExp(`^\\s*${name}: ${value};`, "m"));
  });
  it("the variables the components use exist", () => {
    for (const v of [
      "--space-12",
      "--radius-md",
      "--radius-lg",
      "--border-width-1",
      "--border-width-2",
      "--icon-16",
      "--control-height-sm",
      "--textarea-min-height-md",
      "--textarea-min-height-counter-md",
      "--table-row-height-md",
      "--source-chip-width-max",
      "--popover-width-md",
      "--dialog-width-sm",
      "--dialog-width-md",
      "--dialog-width-lg",
      "--dialog-width-xl",
      "--toast-width-md",
      "--progress-height-md",
      "--progress-height-sm",
      "--app-top-bar-height",
      "--app-top-bar-search-width-max",
      "--app-side-nav-width-expanded",
      "--app-side-nav-width-collapsed",
      "--page-container-max-width-default",
      "--page-container-max-width-narrow",
      "--calendar-day-size-sm",
      "--calendar-day-size-md",
      "--calendar-day-size-lg",
      "--calendar-day-fill-inset",
      "--calendar-today-dot-size",
      "--checkbox-size-md",
      "--checkbox-glyph-md",
      "--radio-size-md",
      "--radio-dot-md",
      "--switch-width-md",
      "--switch-height-md",
      "--switch-thumb-md",
    ])
      expect(css).toMatch(new RegExp(`^\\s*${v}:`, "m"));
  });
});

/**
 * The component-size collection: every token, with its px value, CSS value, CSS name and Tailwind name. This table is
 * the expected contract; src/css/dimension.css and src/token-names.ts must match it exactly.
 */
const COMPONENT_SIZE_TABLE: [name: string, px: number, css: string, cssVar: string, tailwind: string][] = [
  ["checkbox-size/sm", 14, "0.875rem", "--checkbox-size-sm", "size-checkbox-sm"],
  ["checkbox-size/md", 16, "1rem", "--checkbox-size-md", "size-checkbox-md"],
  ["checkbox-size/lg", 20, "1.25rem", "--checkbox-size-lg", "size-checkbox-lg"],
  ["checkbox-glyph/sm", 12, "0.75rem", "--checkbox-glyph-sm", "size-checkbox-glyph-sm"],
  ["checkbox-glyph/md", 14, "0.875rem", "--checkbox-glyph-md", "size-checkbox-glyph-md"],
  ["checkbox-glyph/lg", 18, "1.125rem", "--checkbox-glyph-lg", "size-checkbox-glyph-lg"],
  ["radio-size/sm", 14, "0.875rem", "--radio-size-sm", "size-radio-sm"],
  ["radio-size/md", 16, "1rem", "--radio-size-md", "size-radio-md"],
  ["radio-size/lg", 20, "1.25rem", "--radio-size-lg", "size-radio-lg"],
  ["radio-dot/sm", 6, "0.375rem", "--radio-dot-sm", "size-radio-dot-sm"],
  ["radio-dot/md", 8, "0.5rem", "--radio-dot-md", "size-radio-dot-md"],
  ["radio-dot/lg", 10, "0.625rem", "--radio-dot-lg", "size-radio-dot-lg"],
  ["switch-width/sm", 24, "1.5rem", "--switch-width-sm", "w-switch-width-sm"],
  ["switch-width/md", 28, "1.75rem", "--switch-width-md", "w-switch-width-md"],
  ["switch-width/lg", 36, "2.25rem", "--switch-width-lg", "w-switch-width-lg"],
  ["switch-height/sm", 14, "0.875rem", "--switch-height-sm", "h-switch-sm"],
  ["switch-height/md", 16, "1rem", "--switch-height-md", "h-switch-md"],
  ["switch-height/lg", 20, "1.25rem", "--switch-height-lg", "h-switch-lg"],
  ["switch-thumb/sm", 10, "0.625rem", "--switch-thumb-sm", "size-switch-thumb-sm"],
  ["switch-thumb/md", 12, "0.75rem", "--switch-thumb-md", "size-switch-thumb-md"],
  ["switch-thumb/lg", 16, "1rem", "--switch-thumb-lg", "size-switch-thumb-lg"],
  ["textarea-min-height/sm", 64, "4rem", "--textarea-min-height-sm", "min-h-textarea-sm"],
  ["textarea-min-height/md", 80, "5rem", "--textarea-min-height-md", "min-h-textarea-md"],
  ["textarea-min-height/lg", 96, "6rem", "--textarea-min-height-lg", "min-h-textarea-lg"],
  ["textarea-min-height-counter/sm", 74, "4.625rem", "--textarea-min-height-counter-sm", "min-h-textarea-counter-sm"],
  ["textarea-min-height-counter/md", 82, "5.125rem", "--textarea-min-height-counter-md", "min-h-textarea-counter-md"],
  ["textarea-min-height-counter/lg", 98, "6.125rem", "--textarea-min-height-counter-lg", "min-h-textarea-counter-lg"],
  ["table-row-height/sm", 36, "2.25rem", "--table-row-height-sm", "h-table-row-sm"],
  ["table-row-height/md", 44, "2.75rem", "--table-row-height-md", "h-table-row-md"],
  ["source-chip-width/max", 200, "12.5rem", "--source-chip-width-max", "max-w-source-chip-width-max"],
  ["popover-width/md", 288, "18rem", "--popover-width-md", "w-popover-width-md"],
  ["dialog-width/sm", 400, "25rem", "--dialog-width-sm", "w-dialog-width-sm"],
  ["dialog-width/md", 512, "32rem", "--dialog-width-md", "w-dialog-width-md"],
  ["dialog-width/lg", 640, "40rem", "--dialog-width-lg", "w-dialog-width-lg"],
  ["dialog-width/xl", 768, "48rem", "--dialog-width-xl", "w-dialog-width-xl"],
  ["toast-width/md", 356, "22.25rem", "--toast-width-md", "w-toast-width-md"],
  ["progress-height/md", 8, "0.5rem", "--progress-height-md", "h-progress-md"],
  ["progress-height/sm", 4, "0.25rem", "--progress-height-sm", "h-progress-sm"],
  ["app-top-bar-height", 56, "3.5rem", "--app-top-bar-height", "h-app-top-bar"],
  [
    "app-top-bar-search-width/max",
    320,
    "20rem",
    "--app-top-bar-search-width-max",
    "max-w-app-top-bar-search-width-max",
  ],
  ["app-side-nav-width/expanded", 240, "15rem", "--app-side-nav-width-expanded", "w-app-side-nav-width-expanded"],
  ["app-side-nav-width/collapsed", 64, "4rem", "--app-side-nav-width-collapsed", "w-app-side-nav-width-collapsed"],
  [
    "page-container-max-width/default",
    1040,
    "65rem",
    "--page-container-max-width-default",
    "max-w-page-container-max-width-default",
  ],
  [
    "page-container-max-width/narrow",
    720,
    "45rem",
    "--page-container-max-width-narrow",
    "max-w-page-container-max-width-narrow",
  ],
  ["calendar-day-size/sm", 32, "2rem", "--calendar-day-size-sm", "size-calendar-day-sm"],
  ["calendar-day-size/md", 36, "2.25rem", "--calendar-day-size-md", "size-calendar-day-md"],
  ["calendar-day-size/lg", 44, "2.75rem", "--calendar-day-size-lg", "size-calendar-day-lg"],
  ["calendar-day-fill-inset", 4, "var(--space-4)", "--calendar-day-fill-inset", "inset-calendar-day-fill"],
  ["calendar-today-dot-size", 4, "0.25rem", "--calendar-today-dot-size", "size-calendar-today-dot"],
];

const sizePx = (name: string) => pxOf(name as TokenName);

describe("component-size collection (one source for every component size)", () => {
  it("has exactly the expected tokens, in order, and none of them is also in the dimension collection", () => {
    expect([...componentSizeTokens]).toEqual(COMPONENT_SIZE_TABLE.map((r) => r[0]));
    const foundation = new Set<string>(dimensionTokens);
    expect(componentSizeTokens.filter((n) => foundation.has(n))).toEqual([]);
  });
  it("every group is <component>-<property>, sized or a single value", () => {
    // Only Dialog has a fourth size, and only SourceChip's width and the top-bar search width are caps rather than
    // sizes. The side nav's widths are its two states and the page widths are named after PageContainer's `width`
    // prop, not a size scale.
    const allowed: Record<string, string[]> = {
      "dialog-width": ["sm", "md", "lg", "xl"],
      "source-chip-width": ["max"],
      "app-top-bar-search-width": ["max"],
      "app-side-nav-width": ["expanded", "collapsed"],
      "page-container-max-width": ["default", "narrow"],
    };
    for (const name of componentSizeTokens) {
      const [group, size] = name.split("/");
      expect(group).toMatch(/^[a-z]+(-[a-z]+)+$/);
      if (size) expect(allowed[group!] ?? ["sm", "md", "lg"], name).toContain(size);
    }
  });
  it.each(COMPONENT_SIZE_TABLE)("%s = %ipx = %s, %s, Tailwind %s", (name, px, value, cssVarName, tailwind) => {
    expect(sizePx(name)).toBe(px);
    expect(cssVar(name as TokenName)).toBe(cssVarName);
    // CSS: declared once in dist/tokens.css with its value and px comment.
    const escaped = value.replace(/[.()]/g, "\\$&");
    const declarations = css.match(new RegExp(`^\\s*${cssVarName}: ${escaped}; /\\* ${px}px \\*/$`, "gm"));
    expect(declarations).toHaveLength(1);
    // Tailwind: the spacing key the theme maps onto this token (utility prefix size-/min-h-/max-w-/h-/w-/inset- + key).
    expect(tailwind.replace(/^(size|min-h|max-w|h|w|inset)-/, "")).toBe(componentSizeSpacingKey(name));
  });
  it("every Tailwind key names exactly one variable", () => {
    const keys = componentSizeTokens.map((n) => componentSizeSpacingKey(n));
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("the Calendar fill inset is space/4, and leaves a 24 / 28 / 36 fill in the 32 / 36 / 44 cell", () => {
    const px = sizePx;
    const inset = px("calendar-day-fill-inset");
    expect(inset).toBe(px("space/4"));
    expect((["sm", "md", "lg"] as const).map((s) => px(`calendar-day-size/${s}`) - 2 * inset)).toEqual([24, 28, 36]);
  });
  it("radio and switch sizes follow their specs", () => {
    const px = sizePx;
    const inset = px("space/2");
    const border = px("border-width/1");
    const travel = { sm: 10, md: 12, lg: 16 } as const;
    for (const size of ["sm", "md", "lg"] as const) {
      // The radio box is the checkbox box, and so is the switch track height.
      expect(px(`radio-size/${size}`), size).toBe(px(`checkbox-size/${size}`));
      expect(px(`switch-height/${size}`), size).toBe(px(`checkbox-size/${size}`));
      // The thumb is inset space/2 (border-width/1 + 1px) from the track's outer edge on every side.
      expect(inset, size).toBeGreaterThan(border);
      expect(px(`switch-thumb/${size}`), size).toBe(px(`switch-height/${size}`) - 2 * inset);
      expect(px(`switch-width/${size}`) - px(`switch-thumb/${size}`) - 2 * inset, size).toBe(travel[size]);
      // The dot sits inside the box with room for the box's border on each side.
      expect(px(`radio-dot/${size}`), size).toBeLessThan(px(`radio-size/${size}`) - 2 * border);
    }
  });
  it("textarea-min-height-counter = 2 lines of body text + space/4 + caption/md line + 2 × padding-y + 2 × border", () => {
    const typo = readFileSync(join(PKG, "src/css/typography.css"), "utf8");
    const lineHeight = (style: string) =>
      parseFloat(typo.match(new RegExp(`--text-${style}-line-height: ([0-9.]+)rem;`))![1]!) * 16;
    // Textarea padding-y per size (space/6, space/8, space/12); border-width/1; space/4 gap.
    const paddingY = { sm: 6, md: 8, lg: 12 } as const;
    for (const size of ["sm", "md", "lg"] as const) {
      const derived = 2 * lineHeight(`body-${size}`) + 4 + lineHeight("caption-md") + 2 * paddingY[size] + 2 * 1;
      expect(sizePx(`textarea-min-height-counter/${size}`), size).toBe(derived);
    }
  });
});

describe("motion values", () => {
  it.each([
    ["--duration-fast", "120ms"],
    ["--duration-base", "200ms"],
    ["--duration-slow", "320ms"],
    ["--duration-shimmer", "1600ms"],
    ["--easing-standard", "cubic-bezier(0.2, 0, 0, 1)"],
  ])("%s = %s", (name, value) => {
    expect(css).toContain(`${name}: ${value};`);
  });
});

describe("overlay token", () => {
  it("--color-bg-overlay: light neutral/12 at 40%, dark black at 60%", () => {
    expect(css).toMatch(
      /:root, \[data-brand\], \[data-theme="light"\], \.light \{[^}]*--color-bg-overlay: color-mix\(in srgb, var\(--color-neutral-12\) 40%, transparent\);/,
    );
    expect(css).toMatch(
      /\.dark,[^{]*\[data-theme="dark"\][^{]*\{[^}]*--color-bg-overlay: color-mix\(in srgb, var\(--color-black\) 60%, transparent\);/,
    );
  });
});

describe("switch thumb token", () => {
  it("--color-switch-thumb-on is white in light and brand-dark contrast in dark", () => {
    expect(css).toMatch(
      /:root, \[data-brand\], \[data-theme="light"\], \.light \{[^}]*--color-switch-thumb-on: var\(--color-white\);/,
    );
    expect(css).toMatch(
      /\.dark,[^{]*\[data-theme="dark"\][^{]*\{[^}]*--color-switch-thumb-on: var\(--color-brand-dark-contrast\);/,
    );
  });
});

describe("shadow tokens", () => {
  it("--color-shadow: light neutral/12 at 10%, dark black at 40%", () => {
    expect(css).toMatch(
      /:root, \[data-brand\], \[data-theme="light"\], \.light \{[^}]*--color-shadow: color-mix\(in srgb, var\(--color-neutral-12\) 10%, transparent\);/,
    );
    expect(css).toMatch(
      /\.dark,[^{]*\[data-theme="dark"\][^{]*\{[^}]*--color-shadow: color-mix\(in srgb, var\(--color-black\) 40%, transparent\);/,
    );
  });
  it.each([
    ["--shadow-sm", "0 1px 2px 0 var(--color-shadow)"],
    ["--shadow-md", "0 4px 12px -2px var(--color-shadow), 0 2px 4px -2px var(--color-shadow)"],
  ])("%s = %s", (name, value) => {
    expect(css).toMatch(new RegExp(`^\\s*${name}: ${value.replace(/[()]/g, "\\$&")};`, "m"));
  });
  it("--shadow-* are declared on every theme scope, so they resolve --color-shadow per theme", () => {
    expect(css).toMatch(/:root, \[data-brand\], \[data-theme\], \.light, \.dark \{\n\s+--shadow-sm:/);
  });
});

describe("tokens.css structure", () => {
  it("semantic light on :root, dark under .dark and [data-theme=dark]", () => {
    expect(css).toMatch(
      /:root, \[data-brand\], \[data-theme="light"\], \.light \{\n\s+--color-bg-canvas: var\(--color-neutral-2\);/,
    );
    expect(css).toMatch(
      /\.dark,[^{]*\[data-theme="dark"\][^{]*\{\n\s+--color-bg-canvas: var\(--color-neutral-dark-1\);/,
    );
  });
  it("default theme is cyan brand + stone neutral, step 9 = #63c9f1", () => {
    expect(css).toContain("--color-brand-9: var(--color-cyan-9);");
    expect(css).toContain("--color-neutral-2: var(--color-stone-2);");
    expect(css).toMatch(/--color-cyan-9: oklch\([^)]+\); \/\* #63c9f1 \*\//);
  });
  it("@font-face points at bundled fonts", () => {
    expect(css).toContain('url("./fonts/Geist-Variable.woff2")');
    expect(css).toContain('url("./fonts/GeistMono-Variable.woff2")');
  });
  it("body text default is body/md 14px", () => {
    expect(css).toContain("--text-body-md-size: 0.875rem; /* 14px */");
  });
});
