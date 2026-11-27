import * as React from "react";

/** `radiogroup`: a RadioGroup in the set that takes the set's description and error as its own. */
export type FieldSetPart = "legend" | "description" | "error" | "radiogroup";

/**
 * What a `FieldSet` gives its contents: the ids of its legend, description and error (registered by `FieldLegend`,
 * `FieldDescription` and `FieldError` as they render), and its disabled / invalid state. A `RadioGroup` registers too,
 * so the description and error ids go on its `role="radiogroup"` element instead of the `<fieldset>`. In its own file so that
 * `RadioGroup` can read it without importing `Field` (which imports `RadioGroup`).
 */
export interface FieldSetContextValue {
  disabled: boolean;
  /** A `FieldError` with content is rendered in the set. */
  invalid: boolean;
  legendId?: string;
  /** Description id(s), then error id(s): on the RadioGroup if one registered, else on the `<fieldset>`. */
  describedBy?: string;
  register: (part: FieldSetPart, id: string) => () => void;
}

export const FieldSetContext = React.createContext<FieldSetContextValue | null>(null);

export const useFieldSet = () => React.useContext(FieldSetContext);
