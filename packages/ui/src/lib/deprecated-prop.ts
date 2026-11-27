import * as React from "react";

/** Replaced by the consumer's bundler (Vite, webpack, …), as in React itself; `test` under Vitest. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

/**
 * Reads `process.env.NODE_ENV` as written so bundlers can still replace it. No `typeof process` guard:
 * bundlers leave that untouched, so in a browser it would be `"undefined"` even in production builds.
 * The try/catch covers direct ESM loading without a bundler, where `process` is not defined.
 */
function isProduction() {
  try {
    return process.env.NODE_ENV === "production";
  } catch {
    return false;
  }
}

// Deprecated prop aliases that still work and warn: Spinner `tone` (and the `SpinnerTone` type), TableCell
// `errorText`, Field `help` and `error`. They are removed in the next major release, together with their
// tests in test/deprecated-props.test.tsx; drop this hook too if nothing else uses it by then.

/**
 * Dev only: warns once per component and prop (not per instance) when a deprecated prop alias is used.
 * `component` is the JSX name ("Spinner"), `oldName` / `newName` the props.
 */
export function useDeprecatedProp(used: boolean, component: string, oldName: string, newName: string) {
  React.useEffect(() => {
    if (isProduction() || !used) return;
    const key = `${component}.${oldName}`;
    if (warned.has(key)) return;
    warned.add(key);
    console.warn(
      `<${component}> \`${oldName}\` is deprecated: use \`${newName}\`. It will be removed in the next major release.`,
    );
  }, [used, component, oldName, newName]);
}

/** Test only: forget which deprecations have warned. */
export function resetDeprecationWarnings() {
  warned.clear();
}
