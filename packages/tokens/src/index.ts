import {
  componentSizeTokens,
  dimensionTokens,
  effectTokens,
  motionTokens,
  primitiveColorTokens,
  semanticColorTokens,
  typographyTokens,
} from "./token-names.ts";

export { componentSizeSpacingKey } from "./component-size.ts";
export {
  componentSizeTokens,
  dimensionTokens,
  effectTokens,
  motionTokens,
  primitiveColorTokens,
  semanticColorTokens,
  typographyTokens,
};

export type SemanticColorToken = (typeof semanticColorTokens)[number];
export type PrimitiveColorToken = (typeof primitiveColorTokens)[number];
export type MotionToken = (typeof motionTokens)[number];
export type TypographyToken = (typeof typographyTokens)[number];
export type DimensionToken = (typeof dimensionTokens)[number];
export type ComponentSizeToken = (typeof componentSizeTokens)[number];
export type EffectToken = (typeof effectTokens)[number];
/** Any token name, e.g. `color/bg/surface`, `shadow/md`. */
export type TokenName =
  | SemanticColorToken
  | PrimitiveColorToken
  | MotionToken
  | TypographyToken
  | DimensionToken
  | ComponentSizeToken
  | EffectToken;

type Slug<S extends string> = S extends `${infer A}/${infer B}` ? `${A}-${Slug<B>}` : S;
/** `color/bg/surface` -> `--color-bg-surface`. */
export type CssVar<T extends TokenName = TokenName> = `--${Slug<T>}`;

/** CSS custom property for a token name: `cssVar("color/bg/surface")` -> `"--color-bg-surface"`. */
export function cssVar<T extends TokenName>(name: T): CssVar<T> {
  return `--${name.replaceAll("/", "-")}` as CssVar<T>;
}

/** `var()` reference for a token: `cssVarRef("color/primary")` -> `"var(--color-primary)"`. */
export function cssVarRef<T extends TokenName>(name: T): `var(${CssVar<T>})` {
  return `var(${cssVar(name)})`;
}

export const allTokens: readonly TokenName[] = [
  ...semanticColorTokens,
  ...primitiveColorTokens,
  ...motionTokens,
  ...typographyTokens,
  ...dimensionTokens,
  ...componentSizeTokens,
  ...effectTokens,
];
