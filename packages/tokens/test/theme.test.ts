import { compile } from "@tailwindcss/node";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PKG } from "../scripts/build.ts";
import { typographyTokens } from "../src/index.ts";

const theme = readFileSync(join(PKG, "dist/theme.css"), "utf8");

async function build(candidates: string[]) {
  const compiler = await compile(`@import "tailwindcss";\n${theme}`, {
    base: PKG,
    onDependency: () => {},
  });
  return compiler.build(candidates);
}

describe("Tailwind v4 theme (dist/theme.css)", () => {
  it("maps utilities onto semantic tokens", async () => {
    const css = await build([
      "bg-bg-surface",
      "text-fg-default",
      "border-border-strong",
      "bg-primary",
      "text-primary-foreground",
      "outline-focus-ring",
      "p-12",
      "p-80",
      "h-control-md",
      "h-table-row-sm",
      "max-w-source-chip-width-max",
      "w-popover-width-md",
      "w-dialog-width-md",
      "w-toast-width-md",
      "h-progress-md",
      "h-progress-sm",
      "bg-bg-track",
      "h-app-top-bar",
      "max-w-app-top-bar-search-width-max",
      "w-app-side-nav-width-expanded",
      "w-app-side-nav-width-collapsed",
      "max-w-page-container-max-width-default",
      "bg-bg-overlay",
      "bg-switch-thumb-on",
      "size-calendar-day-md",
      "min-h-textarea-md",
      "size-icon-16",
      "size-checkbox-md",
      "size-checkbox-glyph-lg",
      "shadow-md",
      "rounded-md",
      "text-body-md",
      "font-mono",
      "ease-standard",
      "duration-fast",
    ]);
    expect(css).toMatch(/\.bg-bg-surface \{\s*background-color: var\(--color-bg-surface\);/);
    expect(css).toMatch(/\.text-fg-default \{\s*color: var\(--color-fg-default\);/);
    expect(css).toMatch(/\.border-border-strong \{\s*border-color: var\(--color-border-strong\);/);
    expect(css).toMatch(/\.outline-focus-ring \{\s*outline-color: var\(--color-focus-ring\);/);
    expect(css).toMatch(/\.p-12 \{\s*padding: var\(--space-12\);/);
    expect(css).toMatch(/\.p-80 \{\s*padding: var\(--space-80\);/);
    expect(css).toMatch(/\.h-control-md \{\s*height: var\(--control-height-md\);/);
    expect(css).toMatch(/\.h-table-row-sm \{\s*height: var\(--table-row-height-sm\);/);
    expect(css).toMatch(/\.max-w-source-chip-width-max \{\s*max-width: var\(--source-chip-width-max\);/);
    expect(css).toMatch(/\.w-popover-width-md \{\s*width: var\(--popover-width-md\);/);
    expect(css).toMatch(/\.w-dialog-width-md \{\s*width: var\(--dialog-width-md\);/);
    expect(css).toMatch(/\.w-toast-width-md \{\s*width: var\(--toast-width-md\);/);
    expect(css).toMatch(/\.h-app-top-bar \{\s*height: var\(--app-top-bar-height\);/);
    expect(css).toMatch(/\.w-app-side-nav-width-expanded \{\s*width: var\(--app-side-nav-width-expanded\);/);
    expect(css).toMatch(/\.w-app-side-nav-width-collapsed \{\s*width: var\(--app-side-nav-width-collapsed\);/);
    expect(css).toMatch(
      /\.max-w-page-container-max-width-default \{\s*max-width: var\(--page-container-max-width-default\);/,
    );
    expect(css).toMatch(/\.bg-bg-overlay \{\s*background-color: var\(--color-bg-overlay\);/);
    expect(css).toMatch(/\.h-progress-md \{\s*height: var\(--progress-height-md\);/);
    expect(css).toMatch(/\.bg-bg-track \{\s*background-color: var\(--color-bg-track\);/);
    expect(css).toMatch(/\.bg-switch-thumb-on \{\s*background-color: var\(--color-switch-thumb-on\);/);
    expect(css).toMatch(
      /\.size-calendar-day-md \{\s*width: var\(--calendar-day-size-md\);\s*height: var\(--calendar-day-size-md\);/,
    );
    expect(css).toMatch(/\.min-h-textarea-md \{\s*min-height: var\(--textarea-min-height-md\);/);
    expect(css).toMatch(/\.rounded-md \{\s*border-radius: var\(--radius-md\);/);
    expect(css).toMatch(
      /\.size-checkbox-md \{\s*width: var\(--checkbox-size-md\);\s*height: var\(--checkbox-size-md\);/,
    );
    expect(css).toMatch(/\.size-checkbox-glyph-lg \{\s*width: var\(--checkbox-glyph-lg\);/);
    // The theme's shadow-md replaces Tailwind's; its colour is the theme-aware --color-shadow.
    expect(css).toMatch(/\.shadow-md \{[^}]*0 4px 12px -2px var\(--tw-shadow-color, var\(--color-shadow\)\)/);
    expect(css).toContain("font-size: var(--text-body-md-size);");
    expect(css).toContain("transition-duration: var(--duration-fast);");
  });
  it("maps a utility onto every component-size variable", async () => {
    const rows: [utility: string, property: string, cssVar: string][] = [
      ...(["sm", "md", "lg"] as const).flatMap((s): [string, string, string][] => [
        [`size-checkbox-${s}`, "width", `--checkbox-size-${s}`],
        [`size-checkbox-glyph-${s}`, "width", `--checkbox-glyph-${s}`],
        [`size-radio-${s}`, "width", `--radio-size-${s}`],
        [`size-radio-${s}`, "height", `--radio-size-${s}`],
        [`size-radio-dot-${s}`, "width", `--radio-dot-${s}`],
        [`w-switch-width-${s}`, "width", `--switch-width-${s}`],
        [`h-switch-${s}`, "height", `--switch-height-${s}`],
        [`size-switch-thumb-${s}`, "width", `--switch-thumb-${s}`],
        [`min-h-textarea-${s}`, "min-height", `--textarea-min-height-${s}`],
        [`min-h-textarea-counter-${s}`, "min-height", `--textarea-min-height-counter-${s}`],
        [`size-calendar-day-${s}`, "width", `--calendar-day-size-${s}`],
        [`size-calendar-day-${s}`, "height", `--calendar-day-size-${s}`],
      ]),
      ["h-table-row-sm", "height", "--table-row-height-sm"],
      ["h-table-row-md", "height", "--table-row-height-md"],
      ["max-w-source-chip-width-max", "max-width", "--source-chip-width-max"],
      ["w-popover-width-md", "width", "--popover-width-md"],
      ...(["sm", "md", "lg", "xl"] as const).map((s): [string, string, string] => [
        `w-dialog-width-${s}`,
        "width",
        `--dialog-width-${s}`,
      ]),
      ["w-toast-width-md", "width", "--toast-width-md"],
      ["h-progress-md", "height", "--progress-height-md"],
      ["h-progress-sm", "height", "--progress-height-sm"],
      ["h-app-top-bar", "height", "--app-top-bar-height"],
      ["top-app-top-bar", "top", "--app-top-bar-height"],
      ["max-w-app-top-bar-search-width-max", "max-width", "--app-top-bar-search-width-max"],
      ["w-app-side-nav-width-expanded", "width", "--app-side-nav-width-expanded"],
      ["w-app-side-nav-width-collapsed", "width", "--app-side-nav-width-collapsed"],
      ["max-w-page-container-max-width-default", "max-width", "--page-container-max-width-default"],
      ["max-w-page-container-max-width-narrow", "max-width", "--page-container-max-width-narrow"],
      ["inset-calendar-day-fill", "inset", "--calendar-day-fill-inset"],
      ["inset-y-calendar-day-fill", "inset-block", "--calendar-day-fill-inset"],
      ["size-calendar-today-dot", "width", "--calendar-today-dot-size"],
      ["size-calendar-today-dot", "height", "--calendar-today-dot-size"],
    ];
    const css = await build(rows.map((r) => r[0]));
    for (const [utility, property, cssVar] of rows)
      expect(css, utility).toMatch(new RegExp(`\\.${utility} \\{[^}]*${property}: var\\(${cssVar}\\);`));
  });
  it("numeric/* text styles render in Geist Mono with tabular figures", async () => {
    const numeric = typographyTokens
      .filter((n) => n.startsWith("text/numeric/") && n.endsWith("/size"))
      .map((n) => n.split("/").slice(1, -1).join("/"));
    expect(numeric).toContain("numeric/md");
    for (const style of numeric) {
      const cls = `text-${style.replaceAll("/", "-")}`;
      const css = await build([cls]);
      const rules = [...css.matchAll(new RegExp(`\\.${cls} \\{([^}]*)\\}`, "g"))].map((m) => m[1]).join("\n");
      expect(rules, style).toContain("font-family: var(--font-family-mono);");
      expect(rules, style).toContain("font-variant-numeric: tabular-nums;");
      expect(rules, style).toContain(`font-size: var(--text-${style.replaceAll("/", "-")}-size);`);
    }
  });
  it("code/* styles are mono; sans styles leave the family to the default (font-* can still override)", async () => {
    const css = await build(["text-code-sm", "text-body-md", "text-caption-overline"]);
    expect(css).toMatch(/\.text-code-sm \{\s*font-family: var\(--font-family-mono\);/);
    expect(css).toMatch(/\.text-caption-overline \{\s*text-transform: uppercase;/);
    const bodyRules = [...css.matchAll(/\.text-body-md \{([^}]*)\}/g)].map((m) => m[1]).join("\n");
    expect(bodyRules).not.toContain("font-family");
  });
  it("does not redeclare token variables (no self-referencing custom properties)", async () => {
    const css = await build(["bg-bg-surface", "text-fg-default"]);
    expect(css).not.toMatch(/--color-bg-surface:\s*var\(--color-bg-surface\)/);
  });
  it("drops Tailwind defaults so off-system values can't be used", async () => {
    const css = await build(["bg-white", "bg-blue-500", "p-13", "rounded-2xl", "text-xl", "bg-cyan-9"]);
    for (const c of ["bg-white", "bg-blue-500", "p-13", "rounded-2xl", "text-xl", "bg-cyan-9"])
      expect(css).not.toContain(`.${c}`);
  });
  it("dark variant covers .dark and [data-theme=dark]", async () => {
    const css = await build(["dark:bg-bg-subtle"]);
    expect(css).toContain('.dark, .dark *, [data-theme="dark"], [data-theme="dark"] *');
  });
});
