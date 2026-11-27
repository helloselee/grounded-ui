import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PKG } from "../scripts/build.ts";
import type * as TokensEntry from "../src/index.ts";

/**
 * The three ways the package exposes the tokens must agree: dist/tokens.json, the CSS variables declared in
 * dist/tokens.css (and used by dist/theme.css), and the JavaScript exports of the built entry (dist/index.js).
 */
const read = (file: string) => readFileSync(join(PKG, "dist", file), "utf8");
const tokensJson = JSON.parse(read("tokens.json")) as { name: string; cssVar: string; collection: string }[];
const tokensCss = read("tokens.css");
const themeCss = read("theme.css");
const declared = new Set([...tokensCss.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((m) => m[1]!));
const dist = (await import(join(PKG, "dist/index.js"))) as typeof TokensEntry;

const exportsByCollection: Record<string, readonly string[]> = {
  primitives: dist.primitiveColorTokens,
  semantic: dist.semanticColorTokens,
  motion: dist.motionTokens,
  dimension: dist.dimensionTokens,
  typography: dist.typographyTokens,
  "component-size": dist.componentSizeTokens,
  effect: dist.effectTokens,
};

describe("dist/tokens.json <-> TS exports", () => {
  it("lists every exported token once, per collection, in export order", () => {
    const byCollection: Record<string, string[]> = {};
    for (const t of tokensJson) (byCollection[t.collection] ??= []).push(t.name);
    expect(Object.keys(byCollection)).toEqual(Object.keys(exportsByCollection));
    for (const [collection, names] of Object.entries(exportsByCollection))
      expect(byCollection[collection], collection).toEqual([...names]);
    expect(tokensJson.map((t) => t.name)).toHaveLength(new Set(dist.allTokens).size);
    expect(new Set(tokensJson.map((t) => t.name))).toEqual(new Set(dist.allTokens));
  });
  it("every cssVar is the 1:1 CSS name of the token (color/bg/surface <-> --color-bg-surface)", () => {
    for (const t of tokensJson) expect(t.cssVar, t.name).toBe(dist.cssVar(t.name as never));
  });
});

describe("dist/tokens.json <-> dist/tokens.css", () => {
  it("every token is declared in tokens.css", () => {
    expect(tokensJson.map((t) => t.cssVar).filter((v) => !declared.has(v))).toEqual([]);
  });
  it("tokens.css only adds the typography composites (--text-{style} and --text-{style}-weight)", () => {
    const known = new Set(tokensJson.map((t) => t.cssVar));
    const styles = new Set(
      dist.typographyTokens.filter((n) => n.startsWith("text/")).map((n) => n.split("/").slice(1, -1).join("-")),
    );
    const extra = [...declared].filter((v) => !known.has(v));
    const composite = (v: string) => {
      const m = v.match(/^--text-(.+?)(-weight)?$/);
      return Boolean(m && styles.has(m[1]!));
    };
    expect(extra.filter((v) => !composite(v))).toEqual([]);
    expect(extra.length).toBeGreaterThan(0);
  });
});

describe("dist/theme.css <-> dist/tokens.css", () => {
  it("every var() the theme references is declared in tokens.css", () => {
    const used = new Set([...themeCss.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1]!));
    expect([...used].filter((v) => !declared.has(v))).toEqual([]);
  });
  it("maps every semantic color onto a utility", () => {
    for (const n of dist.semanticColorTokens) expect(themeCss, n).toContain(`  --${n.replaceAll("/", "-")}: var(`);
  });
});
