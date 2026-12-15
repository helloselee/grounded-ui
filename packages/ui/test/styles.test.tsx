import { describe, expect, it } from "vitest";
import { cn, colorTransition, focusRing } from "../src";
import * as styles from "../src/lib/styles";

describe("colorTransition and focusRing", () => {
  it("are exported from the package entry and are the shared class strings", () => {
    expect(colorTransition).toBe(styles.colorTransition);
    expect(focusRing).toBe(styles.focusRing);
    expect(typeof colorTransition).toBe("string");
    expect(typeof focusRing).toBe("string");
    expect(colorTransition.length).toBeGreaterThan(0);
    expect(focusRing.length).toBeGreaterThan(0);
  });

  it("colorTransition transitions colors on the fast token and turns off under reduced motion", () => {
    const classes = colorTransition.split(" ");
    for (const name of ["transition-colors", "duration-fast", "ease-standard", "motion-reduce:transition-none"]) {
      expect(classes, name).toContain(name);
    }
  });

  it("focusRing is a focus-visible outline: solid, offset, in the focus-ring color", () => {
    const classes = focusRing.split(" ");
    expect(classes.length).toBeGreaterThan(0);
    for (const name of classes) expect(name.startsWith("focus-visible:"), name).toBe(true);
    expect(classes).toContain("focus-visible:outline-solid");
    expect(classes).toContain("focus-visible:outline-focus-ring");
    expect(focusRing).toMatch(/\bfocus-visible:outline-offset-/);
    // An outline, not a box-shadow ring: the gap shows the real page background.
    expect(focusRing).not.toMatch(/\bring-|\bshadow-/);
  });

  it("compose with cn without losing any class", () => {
    const merged = cn("rounded-sm", focusRing, colorTransition).split(" ");
    for (const name of [...focusRing.split(" "), ...colorTransition.split(" "), "rounded-sm"]) {
      expect(merged, name).toContain(name);
    }
  });
});
