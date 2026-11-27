/**
 * Naming rule of the `component-size` collection, shared by the theme build (scripts/build.ts) and by consumers that
 * need the Tailwind names (for example tailwind-merge in @grounded-ui/ui). No imports: scripts load this file directly.
 *
 * Token `<component>-<property>/<size>` -> CSS `--<component>-<property>-<size>` (1:1, like every token).
 * Tailwind spacing key = the group without its property word (`size`, `min-height`, `height`, `inset`), because the
 * utility already names the property: `checkbox-size/md` -> `size-checkbox-md`, `textarea-min-height-counter/md` ->
 * `min-h-textarea-counter-md`, `table-row-height/md` -> `h-table-row-md`. `checkbox-glyph`, `radio-dot` and
 * `switch-thumb` have no property word. `width` is kept (`switch-width/md` -> `w-switch-width-md`): dropping it would
 * give `switch-width` and `switch-height` the same key, and every key must name exactly one variable.
 *
 * A value that doesn't change with the component's size has no `/<size>`: `calendar-today-dot-size` ->
 * `--calendar-today-dot-size` -> `size-calendar-today-dot`, `calendar-day-fill-inset` -> `inset-calendar-day-fill`.
 */
export function componentSizeSpacingKey(name: string): string {
  const [group, size] = name.split("/");
  if (!group) throw new Error(`component-size variable must be <group> or <group>/<size>: ${name}`);
  const key = group.replace(/-(min-height|height|size|inset)(?=-|$)/, "");
  return size ? `${key}-${size}` : key;
}
