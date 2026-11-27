/** Only used to resolve a relative URL; never rendered. The reserved `.invalid` TLD can't be a real host. */
const RELATIVE_BASE = "http://relative.invalid";

function parse(href: string, base?: string) {
  try {
    return new URL(href, base);
  } catch {
    return undefined;
  }
}

/**
 * Returns `href` when it is `http:`, `https:` or relative, otherwise `undefined` (AI output
 * can contain any URL). The URL parser decides, not a pattern, so it reads a value as a browser does: `" javascript:x"`,
 * `"java\nscript:x"` and `"JaVaScRiPt:x"` all parse as `javascript:`. A network-path reference (`//host`, `\\host`) is
 * rejected: it has no scheme of its own and leaves the current origin, so it isn't relative in any useful sense.
 *
 * A URL with credentials is rejected too: in `https://example.com@example.net` the part that looks like the domain is a
 * username, and the link goes to `example.net`. The parse without a base decides when there is one, because the base can
 * hide the credentials: `http:example.com@example.net` is a path against an `http:` base, but on an `https:` page it goes
 * to `example.net`.
 *
 * Any `@` in the authority counts, even with nothing before it: the parser drops an empty `https://@example.net`, so
 * `username` and `password` can't see it, and the raw authority is read instead (see `splitAuthority`).
 */
export function safeHref(href: string | undefined): string | undefined {
  if (!href?.trim()) return undefined;
  const resolved = parse(href, RELATIVE_BASE);
  if (!resolved || (resolved.protocol !== "http:" && resolved.protocol !== "https:")) return undefined;
  const absolute = parse(href);
  if (!absolute && resolved.origin !== RELATIVE_BASE) return undefined;
  const { username, password } = absolute ?? resolved;
  if (username || password) return undefined;
  if (splitAuthority(href)?.authority.includes("@")) return undefined;
  return href;
}

/**
 * Splits an absolute URL around its authority, read from the raw string after the clean-up the URL parser does first:
 * leading and trailing control characters and spaces go, tabs and newlines go wherever they are, and `\` counts as
 * `/` (as it does for `http:` and `https:`). Any number of slashes may follow the scheme, none included. The authority
 * ends at the first `/`, `?` or `#`, so `https://example.com/@user` and `https://example.com\@example.net` have the
 * authority `example.com`. `undefined` when the string has no scheme.
 */
function splitAuthority(href: string): { before: string; authority: string; after: string } | undefined {
  let start = 0;
  let end = href.length;
  while (start < end && href.charCodeAt(start) <= 0x20) start++;
  while (end > start && href.charCodeAt(end - 1) <= 0x20) end--;
  const cleaned = href
    .slice(start, end)
    .replace(/[\t\n\r]/g, "")
    .replace(/\\/g, "/");
  const match = /^([a-z][a-z\d+.-]*:\/*)([^/?#]*)/i.exec(cleaned);
  if (!match) return undefined;
  const [whole, before = "", authority = ""] = match;
  return { before, authority, after: cleaned.slice(whole.length) };
}

/**
 * `href` for a dev warning, with any credentials masked: `https://user:secret@example.net` reads
 * `https://***@example.net`. A value with no `@` in its authority is returned as it is.
 */
export function redactHref(href: string): string {
  const parts = splitAuthority(href);
  if (!parts?.authority.includes("@")) return href;
  const host = parts.authority.slice(parts.authority.lastIndexOf("@"));
  return `${parts.before}***${host}${parts.after}`;
}
