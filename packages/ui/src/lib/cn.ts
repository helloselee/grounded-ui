import {
  componentSizeSpacingKey,
  componentSizeTokens,
  dimensionTokens,
  semanticColorTokens,
  typographyTokens,
} from "@grounded-ui/tokens";
import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const colors = semanticColorTokens.map((n) => n.replace(/^color\//, "").replaceAll("/", "-"));
const after = (prefix: string, list: readonly string[]) =>
  list.filter((n) => n.startsWith(prefix)).map((n) => n.slice(prefix.length));
const textStyles = [...new Set(after("text/", typographyTokens).map((n) => n.split("/").slice(0, -1).join("-")))];
const spacing = [
  ...after("space/", dimensionTokens),
  ...after("control-height/", dimensionTokens).map((s) => `control-${s}`),
  ...after("icon/", dimensionTokens).map((s) => `icon-${s}`),
  // size-checkbox-md, min-h-textarea-counter-md, h-table-row-md … (same keys as the theme, from one naming rule)
  ...componentSizeTokens.map(componentSizeSpacingKey),
];

/** tailwind-merge configured with the Grounded UI theme, so `text-body-md` and `text-fg-muted` don't collide. */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      color: colors,
      spacing,
      radius: after("radius/", dimensionTokens),
      text: textStyles,
      "font-weight": after("font/weight/", typographyTokens),
      ease: ["standard"],
    },
    classGroups: {
      duration: [{ duration: ["fast", "base", "slow", "shimmer"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
