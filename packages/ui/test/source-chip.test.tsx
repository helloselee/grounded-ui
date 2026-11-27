import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Skeleton, SourceChip, type SourceChipBehavior, SourceChipGroup, type SourceChipProps } from "../src";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const HREF = "https://example.com/report";
const chip = () => document.querySelector<HTMLElement>("[data-slot=source-chip]")!;
const silenceWarnings = () => vi.spyOn(console, "warn").mockImplementation(() => {});

describe("SourceChip link", () => {
  it("is a real new-tab link with a safe rel and a trailing external icon", () => {
    render(<SourceChip index={1} domain="example.com" href={HREF} />);
    const link = screen.getByRole("link", { name: "Source 1: example.com, opens in new tab" });
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe(HREF);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.querySelector("svg.lucide-external-link")!.getAttribute("aria-hidden")).toBe("true");
  });

  it("shows the index as [1] with tabular numbers, before the label", () => {
    render(<SourceChip index={1} domain="example.com" href={HREF} />);
    const index = chip().querySelector("[data-slot=index]")!;
    expect(index.textContent).toBe("[1]");
    expect(index.className).toContain("tabular-nums");
    expect(chip().firstElementChild).toBe(index);
  });

  it("external={false} stays in the tab: no target, rel, icon or new-tab wording", () => {
    render(<SourceChip index={1} label="Annual report 2025" href="/docs/report" external={false} />);
    const link = screen.getByRole("link", { name: "Source 1: Annual report 2025" });
    expect(link.hasAttribute("target")).toBe(false);
    expect(link.hasAttribute("rel")).toBe(false);
    expect(link.querySelector("svg")).toBeNull();
  });

  it("showLabel={false} drops the label and the icon, and the name still says new tab", () => {
    render(<SourceChip index={1} showLabel={false} domain="example.com" href={HREF} />);
    const link = screen.getByRole("link", { name: "Source 1: example.com, opens in new tab" });
    expect(link.textContent).toBe("[1]");
    expect(link.querySelector("svg")).toBeNull();
    expect(link.className).toContain("var(--space-4)-var(--border-width-1)");
  });

  it("forwards a ref and ordinary props, and can't have its link attributes replaced", () => {
    const ref = { current: null as HTMLElement | null };
    const props = { target: "_self", rel: "opener", "data-test": "x" };
    render(<SourceChip ref={ref} domain="example.com" href={HREF} {...props} />);
    expect(ref.current).toBe(chip());
    expect(chip().getAttribute("target")).toBe("_blank");
    expect(chip().getAttribute("rel")).toBe("noopener noreferrer");
    expect(chip().getAttribute("data-test")).toBe("x");
  });
});

describe("SourceChip href check", () => {
  it.each([
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    " javascript:alert(1)",
    "\tjavascript:alert(1)",
    "java\nscript:alert(1)",
    "java\tscript:alert(1)",
    "\u0001javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "file:///etc/passwd",
    "ftp://example.com/a",
    "mailto:someone@example.com",
    "blob:https://example.com/id",
    "example.com:8080/report",
    "//example.com/report",
    "\\\\example.com\\report",
    "\t//example.com/report",
    "//example.com@example.net/report",
    "http://",
    "",
    "   ",
    // Credentials: the part that looks like the domain isn't where the link goes.
    "https://example.com@example.net",
    "https://example.com@example.net/report?a=b#c",
    "http://example.com@example.net",
    "https://user:pass@example.net",
    "https://user@example.net",
    "https://user:@example.net",
    "https://:pass@example.net",
    "HTTPS://USER:PASS@EXAMPLE.NET",
    " https://example.com@example.net",
    "https://exam\nple.com@example.net",
    "https://example.com%2F@example.net",
    "https://example.com:443@example.net",
    "https://example.com:pass@example.net:8443/report",
    "https:\\\\example.com@example.net",
    // Without slashes, these are a path against a base of the same scheme but go to example.net from any other.
    "http:example.com@example.net",
    "http:/example.com@example.net",
    "https:example.com@example.net",
    "https:/example.com@example.net",
    // No valid host: the encoded or full-width @ decodes inside the host instead of ending the credentials.
    "https://example.com%40example.net",
    "https://example.com＠example.net",
    // Empty credentials: the parser drops them, so the raw authority is read (decision 16 rejects any userinfo).
    "https://@example.net",
    "https://:@example.net",
    "HTTPS://@example.net",
    "http:@example.net",
    "https:@example.net",
    "https:/@example.net",
    "https:\\@example.net",
    "https:\\\\@example.net",
    "\thttps://@example.net",
    " https://@example.net ",
    "htt\nps://@example.net",
    "https://\n@example.net",
    "https:/\t/@example.net",
    "https://@@example.net",
  ])("rejects %j: no link, an unavailable chip and a dev warning", (href) => {
    const warn = silenceWarnings();
    render(<SourceChip index={1} domain="example.com" href={href} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(document.querySelector("[href]")).toBeNull();
    const button = screen.getByRole("button", { name: "Source 1: example.com, unavailable" });
    expect(button.hasAttribute("data-unavailable")).toBe(true);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("rejected the href"));
  });

  it.each([
    "https://example.com/a?b=c#d",
    "HTTP://EXAMPLE.COM",
    "http://example.com",
    "/docs/report",
    "docs/report",
    "./report",
    "../report",
    "?page=2",
    "#section",
    "report.pdf",
    "docs/a:b",
    "javascript%3Aalert(1)",
    // An @ outside the authority isn't a credential: the link goes to the host it shows, or stays on this origin.
    "https://example.com/@user",
    "https://example.com/a?email=user@example.net",
    "https://example.com#user@example.net",
    "https://example.com?user@example.net",
    "https://example.com\\@example.net",
    "/docs/user@example.net",
    "docs/user@example.net",
    "user@example.net",
    "?email=user@example.net",
    "#user@example.net",
  ])("allows %j", (href) => {
    const warn = silenceWarnings();
    render(<SourceChip domain="example.com" href={href} />);
    expect(screen.getByRole("link").getAttribute("href")).toBe(href);
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([
    ["https://user:s3cret@example.net/report", "https://***@example.net/report"],
    ["https://s3cret@example.net", "https://***@example.net"],
    ["http:user:s3cret@example.net", "http:***@example.net"],
    ["https:\\\\user:s3cret@example.net", "https://***@example.net"],
    ["https://us\ter:s3cret@example.com@example.net", "https://***@example.net"],
  ])("the dev warning for %j masks the credentials as %j", (href, shown) => {
    const warn = silenceWarnings();
    render(<SourceChip domain="example.com" href={href} />);
    expect(warn).toHaveBeenCalledTimes(1);
    const message = String(warn.mock.calls[0]![0]);
    expect(message).toContain(`rejected the href ${JSON.stringify(shown)}`);
    expect(message).not.toContain("s3cret");
    expect(message).not.toContain("user");
  });

  it("the dev warning shows an href with no credentials as it is", () => {
    const warn = silenceWarnings();
    render(<SourceChip domain="example.com" href="javascript:alert(1)" />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('rejected the href "javascript:alert(1)"'));
  });

  it("a preview with a rejected href is unavailable, and offers no link", async () => {
    silenceWarnings();
    render(<SourceChip behavior="preview" domain="example.com" href="javascript:alert(1)" snippet="Quote" />);
    await userEvent.click(screen.getByRole("button", { name: "Source: example.com, unavailable" }));
    const panel = screen.getByRole("dialog");
    expect(within(panel).queryByRole("link")).toBeNull();
    expect(within(panel).getByText("This source can't be opened.")).toBeTruthy();
    expect(within(panel).getByText("Quote")).toBeTruthy();
  });

  it("a preview with credentials in its href is unavailable, and offers no link", async () => {
    silenceWarnings();
    render(<SourceChip behavior="preview" domain="example.com" href="https://example.com@example.net" />);
    await userEvent.click(screen.getByRole("button", { name: "Source: example.com, unavailable" }));
    expect(within(screen.getByRole("dialog")).queryByRole("link")).toBeNull();
    expect(document.querySelector("[href]")).toBeNull();
  });

  it("an unavailable chip with credentials in its href offers no Try opening link", async () => {
    silenceWarnings();
    render(<SourceChip domain="example.com" href="https://user:pass@example.net" unavailable />);
    await userEvent.click(screen.getByRole("button"));
    expect(within(screen.getByRole("dialog")).queryByRole("link")).toBeNull();
  });

  it("an unavailable chip with a rejected href offers no Try opening link", async () => {
    silenceWarnings();
    render(<SourceChip domain="example.com" href="data:text/html,x" unavailable />);
    await userEvent.click(screen.getByRole("button"));
    expect(within(screen.getByRole("dialog")).queryByRole("link")).toBeNull();
  });

  it("a disabled chip never renders a rejected or a safe href", () => {
    silenceWarnings();
    const { rerender } = render(<SourceChip domain="example.com" href="javascript:alert(1)" disabled />);
    expect(chip().hasAttribute("href")).toBe(false);
    rerender(<SourceChip domain="example.com" href={HREF} disabled />);
    expect(chip().hasAttribute("href")).toBe(false);
  });

  it("the Open link is checked too, and it renders only a safe href", async () => {
    render(<SourceChip behavior="preview" domain="example.com" href={HREF} />);
    await userEvent.click(screen.getByRole("button"));
    expect(within(screen.getByRole("dialog")).getByRole("link").getAttribute("href")).toBe(HREF);
  });

  it("renders source text as text, never as HTML", async () => {
    const html = "<img src=x onerror=alert(1)>";
    render(<SourceChip behavior="preview" label={html} domain={html} title={html} snippet={html} href={HREF} />);
    expect(chip().querySelector("img")).toBeNull();
    await userEvent.click(chip());
    expect(screen.getByRole("dialog").querySelector("img")).toBeNull();
  });
});

describe("SourceChip preview", () => {
  const preview = (props: Partial<SourceChipProps> = {}) => (
    <>
      <SourceChip
        behavior="preview"
        index={2}
        label="Annual report 2025"
        domain="example.com"
        href={HREF}
        snippet="Revenue rose 12%."
        {...(props as object)}
      />
      <button type="button">Outside</button>
    </>
  );

  it("is a button wired to a dialog popup, with no trailing icon", () => {
    render(preview());
    const trigger = screen.getByRole("button", { name: "Source 2: Annual report 2025, example.com" });
    expect(trigger.tagName).toBe("BUTTON");
    expect(trigger.getAttribute("type")).toBe("button");
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.querySelector("svg")).toBeNull();
  });

  it("never opens on hover or focus", async () => {
    render(preview());
    const trigger = chip();
    await userEvent.hover(trigger);
    fireEvent.pointerEnter(trigger);
    expect(screen.queryByRole("dialog")).toBeNull();
    await userEvent.tab();
    expect(document.activeElement).toBe(trigger);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("a click opens and closes it, and the open chip keeps data-state=open", async () => {
    render(preview());
    await userEvent.click(chip());
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(chip().getAttribute("data-state")).toBe("open");
    expect(chip().className).toContain("data-[state=open]:text-fg-default");
  });

  it.each(["{Enter}", " "])(
    "%j on the chip opens it; focus lands on Open link; Esc closes and returns",
    async (key) => {
      render(preview());
      await userEvent.tab();
      await userEvent.keyboard(key);
      const panel = screen.getByRole("dialog", { name: "Annual report 2025" });
      expect(document.activeElement).toBe(within(panel).getByRole("link"));
      await userEvent.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(chip());
    },
  );

  it("a click outside closes it", async () => {
    render(preview());
    await userEvent.click(chip());
    await userEvent.click(screen.getByText("Outside"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("composes the panel: md width, start aligned, title, domain, snippet, then a new-tab Open link", async () => {
    render(preview());
    await userEvent.click(chip());
    const panel = screen.getByRole("dialog");
    expect(panel.getAttribute("data-width")).toBe("md");
    expect(panel.getAttribute("data-align")).toBe("start");
    expect(panel.querySelector("[data-slot=popover-title]")!.className).toContain("line-clamp-2");
    expect(panel.querySelector("[data-slot=popover-description]")!.textContent).toBe("example.com");
    expect(panel.querySelector("[data-slot=source-chip-snippet]")!.className).toContain("line-clamp-4");
    const open = within(panel).getByRole("link", { name: "Open link to example.com, opens in new tab" });
    expect(open.textContent).toBe("Open link");
    expect(open.getAttribute("target")).toBe("_blank");
    expect(open.getAttribute("rel")).toBe("noopener noreferrer");
    expect(open.querySelector("svg.lucide-external-link")).not.toBeNull();
    expect(panel.querySelector("[data-slot=source-chip-open]")).toBe(open);
    expect(panel.lastElementChild!.contains(open)).toBe(true);
  });

  it("describes the panel with the domain and the snippet; the full snippet stays in the DOM", async () => {
    const long = "Revenue rose. ".repeat(100);
    render(preview({ snippet: long }));
    await userEvent.click(chip());
    const panel = screen.getByRole("dialog");
    const described = panel
      .getAttribute("aria-describedby")!
      .split(" ")
      .map((id) => document.getElementById(id)!.textContent);
    expect(described).toContain(long);
    expect(described).toContain("example.com");
  });

  it("the title prop names the panel and never reaches the native attribute", async () => {
    render(preview({ title: "Full report title" }));
    expect(chip().hasAttribute("title")).toBe(false);
    await userEvent.click(chip());
    expect(screen.getByRole("dialog", { name: "Full report title" })).toBeTruthy();
    expect(chip().hasAttribute("title")).toBe(false);
  });

  it("the title falls back to label, then domain, without repeating the domain", async () => {
    render(<SourceChip behavior="preview" domain="example.com" />);
    await userEvent.click(chip());
    const panel = screen.getByRole("dialog", { name: "example.com" });
    expect(panel.querySelector("[data-slot=popover-description]")).toBeNull();
  });

  it("with no href there is no Open link and focus moves to the panel", async () => {
    render(preview({ href: undefined }));
    await userEvent.click(chip());
    const panel = screen.getByRole("dialog");
    expect(within(panel).queryByRole("link")).toBeNull();
    expect(document.activeElement).toBe(panel);
  });

  it("with no snippet the row is left out; a Skeleton can stand in for one", async () => {
    const { unmount } = render(preview({ snippet: undefined }));
    await userEvent.click(chip());
    expect(document.querySelector("[data-slot=source-chip-snippet]")).toBeNull();
    unmount();
    render(preview({ snippet: <Skeleton shape="text" size="md" width="full" /> }));
    await userEvent.click(chip());
    expect(document.querySelector("[data-slot=source-chip-snippet] [data-slot=skeleton]")).not.toBeNull();
  });

  it("openLabel renames the action and stays in its name; external={false} is same-tab", async () => {
    render(preview({ openLabel: "Read the report", external: false }));
    await userEvent.click(chip());
    const open = within(screen.getByRole("dialog")).getByRole("link", { name: "Read the report to example.com" });
    expect(open.hasAttribute("target")).toBe(false);
    expect(open.querySelector("svg")).toBeNull();
  });

  it("the panel stays open after Open link is used", async () => {
    render(preview());
    await userEvent.click(chip());
    const open = within(screen.getByRole("dialog")).getByRole("link");
    open.addEventListener("click", (e) => e.preventDefault());
    await userEvent.click(open);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});

describe("SourceChip disabled", () => {
  it("a link has no href, is not a tab stop, and keeps its name", async () => {
    const onClick = vi.fn();
    render(<SourceChip index={1} domain="example.com" href={HREF} disabled onClick={onClick} />);
    const link = screen.getByRole("link", { name: "Source 1: example.com" });
    expect(link.tagName).toBe("A");
    expect(link.hasAttribute("href")).toBe(false);
    expect(link.getAttribute("aria-disabled")).toBe("true");
    await userEvent.tab();
    expect(document.activeElement).not.toBe(link);
    fireEvent.click(link);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("a preview is a disabled button that opens nothing", async () => {
    render(<SourceChip behavior="preview" index={1} domain="example.com" snippet="Quote" disabled />);
    const button = screen.getByRole<HTMLButtonElement>("button", { name: "Source 1: example.com" });
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("uses the subtle fill and decorative border, with no opacity", () => {
    render(<SourceChip domain="example.com" disabled />);
    const { className } = chip();
    for (const c of ["bg-bg-subtle", "border-border-default", "text-fg-disabled", "cursor-not-allowed"])
      expect(className).toContain(c);
    expect(className).not.toContain("opacity");
    expect(className).not.toContain("hover-enabled");
  });
});

describe("SourceChip unavailable", () => {
  it("stays a focusable button, neutral and dashed, with the link-2-off icon", async () => {
    render(<SourceChip index={1} domain="example.com" unavailable />);
    const button = screen.getByRole("button", { name: "Source 1: example.com, unavailable" });
    await userEvent.tab();
    expect(document.activeElement).toBe(button);
    expect(button.querySelector("svg.lucide-link-2-off")).not.toBeNull();
    expect(button.querySelector("svg.lucide-external-link")).toBeNull();
    for (const c of ["border-dashed", "border-border-strong", "bg-bg-surface", "text-fg-muted"])
      expect(button.className).toContain(c);
    expect(button.className).not.toMatch(/danger|warning/);
  });

  it("keeps the icon cue when only the index shows", () => {
    render(<SourceChip index={1} showLabel={false} domain="example.com" unavailable />);
    expect(chip().querySelector("svg.lucide-link-2-off")).not.toBeNull();
  });

  it("opens a preview with the default reason, and no link without an href", async () => {
    render(<SourceChip domain="example.com" unavailable />);
    await userEvent.click(chip());
    const panel = screen.getByRole("dialog");
    const reason = within(panel).getByText("This source can't be opened.");
    expect(panel.getAttribute("aria-describedby")!.split(" ")).toContain(reason.id);
    expect(within(panel).queryByRole("link")).toBeNull();
    expect(document.activeElement).toBe(panel);
  });

  it("gives the product's reason, above the snippet, and Try opening link with an href", async () => {
    render(
      <SourceChip
        domain="example.com"
        href={HREF}
        unavailable
        unavailableReason="The link is broken."
        snippet="Older quote"
      />,
    );
    expect(chip().tagName).toBe("BUTTON");
    await userEvent.click(chip());
    const panel = screen.getByRole("dialog");
    const reason = within(panel).getByText("The link is broken.");
    const snippet = within(panel).getByText("Older quote");
    expect(reason.compareDocumentPosition(snippet) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const open = within(panel).getByRole("link", { name: "Try opening link to example.com, opens in new tab" });
    expect(open.textContent).toBe("Try opening link");
    expect(open.getAttribute("href")).toBe(HREF);
  });

  it("a link with no href is unavailable rather than a dead link", () => {
    silenceWarnings();
    render(<SourceChip {...({ domain: "example.com" } as SourceChipProps)} />);
    expect(screen.getByRole("button", { name: "Source: example.com, unavailable" })).toBeTruthy();
  });
});

describe("SourceChip names and label", () => {
  it.each<[string, SourceChipProps, string]>([
    ["index + domain", { index: 1, domain: "example.com", href: HREF }, "Source 1: example.com, opens in new tab"],
    ["no index", { domain: "example.com", href: HREF }, "Source: example.com, opens in new tab"],
    [
      "title + domain",
      { index: 1, label: "Annual report 2025", domain: "example.com", href: HREF },
      "Source 1: Annual report 2025, example.com, opens in new tab",
    ],
    [
      "same tab",
      { index: 1, label: "Annual report 2025", href: "/r", external: false },
      "Source 1: Annual report 2025",
    ],
    ["preview", { behavior: "preview", index: 1, domain: "example.com" }, "Source 1: example.com"],
    ["unavailable", { unavailable: true, index: 1, domain: "example.com" }, "Source 1: example.com, unavailable"],
    ["disabled", { disabled: true, index: 1, domain: "example.com" }, "Source 1: example.com"],
    ["index 0", { index: 0, domain: "example.com", href: HREF }, "Source 0: example.com, opens in new tab"],
  ])("%s", (_case, props, name) => {
    render(<SourceChip {...props} />);
    expect(chip().getAttribute("aria-label")).toBe(name);
  });

  it("aria-label replaces the built name", () => {
    render(<SourceChip index={1} domain="example.com" href={HREF} aria-label="Fuente 1: example.com" />);
    expect(screen.getByRole("link", { name: "Fuente 1: example.com" })).toBeTruthy();
  });

  it("a title is one capped, isolated line; the name holds the full text", () => {
    const long = "A very long title ".repeat(10).trim();
    render(<SourceChip label={long} domain="example.com" href={HREF} />);
    const label = chip().querySelector("[data-slot=label]")!;
    expect(label.tagName).toBe("BDI");
    expect(label.textContent).toBe(long);
    for (const c of ["max-w-source-chip-width-max", "truncate", "min-w-0"]) expect(label.className).toContain(c);
    expect(chip().getAttribute("aria-label")).toContain(long);
  });

  it("a domain as the label is uncapped and clips at the start, as isolated LTR text", () => {
    render(<SourceChip domain="example.com.other.net" href={HREF} />);
    const label = chip().querySelector("[data-slot=label]")!;
    expect(label.className).not.toContain("max-w-source-chip-width-max");
    expect(label.className).toContain("[direction:rtl]");
    expect(label.getAttribute("data-clip")).toBe("start");
    const inner = label.querySelector("bdi")!;
    expect(inner.getAttribute("dir")).toBe("ltr");
    expect(inner.textContent).toBe("example.com.other.net");
  });

  it("a title wins over the domain on the chip", () => {
    render(<SourceChip label="Report" domain="example.com" href={HREF} />);
    expect(chip().textContent).toBe("Report");
  });

  it("the native title appears on pointer entry only when the label overflows, and leaves with the pointer", () => {
    render(<SourceChip label="A long title" domain="example.com" href={HREF} />);
    const label = chip().querySelector("[data-slot=label]")!;
    expect(chip().hasAttribute("title")).toBe(false);
    fireEvent.pointerEnter(chip());
    expect(chip().hasAttribute("title")).toBe(false);
    vi.spyOn(label, "scrollWidth", "get").mockReturnValue(300);
    vi.spyOn(label, "clientWidth", "get").mockReturnValue(200);
    fireEvent.pointerEnter(chip());
    expect(chip().getAttribute("title")).toBe("A long title");
    fireEvent.pointerLeave(chip());
    expect(chip().hasAttribute("title")).toBe(false);
  });

  it("the pointer handlers compose with the consumer's", () => {
    const onPointerEnter = vi.fn();
    const onPointerLeave = vi.fn();
    render(
      <SourceChip domain="example.com" href={HREF} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave} />,
    );
    fireEvent.pointerEnter(chip());
    fireEvent.pointerLeave(chip());
    expect(onPointerEnter).toHaveBeenCalledOnce();
    expect(onPointerLeave).toHaveBeenCalledOnce();
  });

  it("the leading icon is decorative, sized by the chip, and a failed image is dropped", () => {
    const { rerender } = render(
      <SourceChip size="sm" domain="example.com" href={HREF} leadingIcon={<img src="x.png" alt="" />} />,
    );
    const box = chip().querySelector("[data-slot=leading-icon]")!;
    expect(box.getAttribute("aria-hidden")).toBe("true");
    expect(box.className).toContain("size-icon-12");
    fireEvent.error(box.querySelector("img")!);
    expect(chip().querySelector("[data-slot=leading-icon]")).toBeNull();
    rerender(<SourceChip size="md" domain="b.example" href={HREF} leadingIcon={<svg />} />);
    expect(chip().textContent).toBe("b.example");
  });

  it("order is index, leading icon, label, trailing icon; sizes use the border-compensated padding", () => {
    render(<SourceChip size="sm" index={1} domain="example.com" href={HREF} leadingIcon={<svg />} />);
    const slots = Array.from(chip().children).map((el) =>
      el.tagName === "svg" ? "trailing" : el.getAttribute("data-slot"),
    );
    expect(slots).toEqual(["index", "leading-icon", "label", "trailing"]);
    expect(chip().className).toContain("px-[calc(var(--space-6)-var(--border-width-1))]");
    expect(chip().className).toContain("py-[calc(var(--space-2)-var(--border-width-1))]");
    expect(chip().className).toContain("rounded-sm");
  });
});

describe("SourceChip development warnings", () => {
  it("warns about a missing label and domain", () => {
    const warn = silenceWarnings();
    render(<SourceChip {...({ href: HREF } as SourceChipProps)} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("needs a `label` or a `domain`"));
  });

  it("warns about showLabel={false} with no index, and keeps the label visible", () => {
    const warn = silenceWarnings();
    render(<SourceChip {...({ showLabel: false, domain: "example.com", href: HREF } as SourceChipProps)} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("needs an `index`"));
    expect(chip().textContent).toBe("example.com");
  });

  it("stays quiet for a valid chip", () => {
    const warn = silenceWarnings();
    render(<SourceChip index={1} showLabel={false} domain="example.com" href={HREF} />);
    expect(warn).not.toHaveBeenCalled();
  });
});

const chips = (count: number, props: Partial<SourceChipProps> = {}) =>
  Array.from({ length: count }, (_, i) => (
    <SourceChip key={i} index={i + 1} domain={`s${i + 1}.example`} href={HREF} {...(props as object)} />
  ));
const shown = () => document.querySelectorAll("[data-slot=source-chip]").length;
const more = () => document.querySelector<HTMLElement>("[data-slot=source-chip-more]");

describe("SourceChipGroup collapse rules", () => {
  it.each([
    // layout, chips, shown, more text
    ["row", 5, 5, null],
    ["row", 6, 6, null], // one over max: never hide just one
    ["row", 7, 5, "+2 more"],
    ["row", 12, 5, "+7 more"],
    ["inline", 3, 3, null],
    ["inline", 4, 4, null],
    ["inline", 5, 3, "+2 more"],
    ["inline", 9, 3, "+6 more"],
  ] as const)("%s with %i chips shows %i, more %s", (layout, count, visible, text) => {
    render(<SourceChipGroup layout={layout}>{chips(count)}</SourceChipGroup>);
    expect(shown()).toBe(visible);
    expect(more()?.textContent ?? null).toBe(text);
  });

  it("defaults to the row layout", () => {
    render(<SourceChipGroup>{chips(1)}</SourceChipGroup>);
    expect(document.querySelector("[data-slot=source-chip-group]")!.getAttribute("data-layout")).toBe("row");
  });

  it("max overrides the default, with the same never-hide-one rule", () => {
    const { rerender } = render(<SourceChipGroup max={2}>{chips(3)}</SourceChipGroup>);
    expect(shown()).toBe(3);
    expect(more()).toBeNull();
    rerender(<SourceChipGroup max={2}>{chips(4)}</SourceChipGroup>);
    expect(shown()).toBe(2);
    expect(more()!.textContent).toBe("+2 more");
  });

  it.each([0, -3, 1.5, Number.NaN])("max=%d still shows a chip", (max) => {
    render(<SourceChipGroup max={max}>{chips(7)}</SourceChipGroup>);
    expect(shown()).toBeGreaterThanOrEqual(1);
    expect(more()).not.toBeNull();
  });

  it("ignores empty children, and renders nothing with none", () => {
    const { rerender } = render(
      <SourceChipGroup>
        {null}
        {false}
        {chips(1)}
      </SourceChipGroup>,
    );
    expect(document.querySelectorAll("li")).toHaveLength(1);
    rerender(<SourceChipGroup>{null}</SourceChipGroup>);
    expect(document.querySelector("[data-slot=source-chip-group]")).toBeNull();
  });

  it("the count follows chips that arrive later", () => {
    const { rerender } = render(<SourceChipGroup>{chips(7)}</SourceChipGroup>);
    rerender(<SourceChipGroup>{chips(9)}</SourceChipGroup>);
    expect(more()!.textContent).toBe("+4 more");
  });
});

describe("SourceChipGroup expand", () => {
  it("expands in place: chips appear, the more chip goes, focus moves to the first revealed, no collapse", async () => {
    render(<SourceChipGroup>{chips(8)}</SourceChipGroup>);
    await userEvent.click(more()!);
    expect(shown()).toBe(8);
    expect(more()).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: /^Source 6:/ }));
    expect(document.querySelector("[role=dialog]")).toBeNull();
  });

  it.each(["{Enter}", " "])("%j on the more chip reveals the chips and moves focus", async (key) => {
    render(
      <SourceChipGroup layout="inline" max={1}>
        {chips(3)}
      </SourceChipGroup>,
    );
    more()!.focus();
    await userEvent.keyboard(key);
    expect(shown()).toBe(3);
    expect(document.activeElement).toBe(screen.getByRole("link", { name: /^Source 2:/ }));
  });

  it("skips a disabled chip when moving focus", async () => {
    render(
      <SourceChipGroup max={1}>
        <SourceChip index={1} domain="a.example" href={HREF} />
        <SourceChip index={2} domain="b.example" disabled />
        <SourceChip index={3} domain="c.example" href={HREF} />
      </SourceChipGroup>,
    );
    await userEvent.click(more()!);
    expect(document.activeElement).toBe(screen.getByRole("link", { name: /^Source 3:/ }));
  });

  it("keeps focus in the group when every revealed chip is disabled", async () => {
    render(
      <SourceChipGroup max={1}>
        <SourceChip index={1} domain="a.example" href={HREF} />
        <SourceChip index={2} domain="b.example" disabled />
        <SourceChip index={3} domain="c.example" behavior="preview" disabled />
      </SourceChipGroup>,
    );
    await userEvent.click(more()!);
    expect(document.activeElement).toBe(screen.getByRole("list"));
  });

  it("a revealed preview chip opens its own panel", async () => {
    render(<SourceChipGroup max={1}>{chips(3, { behavior: "preview", href: undefined })}</SourceChipGroup>);
    await userEvent.click(more()!);
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("dialog", { name: "s2.example" })).toBeTruthy();
  });
});

describe("SourceChipGroup roles and names", () => {
  it("a row is a <ul role=list> named by its visible label, with <li> items", () => {
    render(<SourceChipGroup label="Cited sources">{chips(2)}</SourceChipGroup>);
    const list = screen.getByRole("list", { name: "Cited sources" });
    expect(list.tagName).toBe("UL");
    expect(list.className).toContain("flex-wrap");
    expect(list.className).toContain("gap-8");
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((li) => li.tagName),
    ).toEqual(["LI", "LI"]);
    expect(screen.getByText("Cited sources").className).toContain("text-caption-md");
  });

  it("inline is valid inside a <p>, with spans and a hidden name", () => {
    render(
      <p>
        Claim.
        <SourceChipGroup layout="inline">{chips(2)}</SourceChipGroup>
      </p>,
    );
    const list = screen.getByRole("list", { name: "Sources" });
    expect(list.tagName).toBe("SPAN");
    expect(list.getAttribute("role")).toBe("list");
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((li) => li.tagName),
    ).toEqual(["SPAN", "SPAN"]);
    expect(screen.queryByText("Sources")).toBeNull();
    expect(document.querySelector("p ul")).toBeNull();
  });

  it("the more chip is a button in its own list item, named with its visible count", () => {
    render(<SourceChipGroup>{chips(8)}</SourceChipGroup>);
    const button = screen.getByRole("button", { name: "Show 3 more sources" });
    expect(button.textContent).toBe("+3 more");
    expect(button.getAttribute("type")).toBe("button");
    expect(button.querySelector("svg")).toBeNull();
    expect(button.closest("li")).not.toBeNull();
    for (const c of ["border-border-strong", "bg-bg-surface", "text-fg-muted"]) expect(button.className).toContain(c);
  });

  it("takes the size of its chips", () => {
    const { rerender } = render(<SourceChipGroup>{chips(8, { size: "sm" })}</SourceChipGroup>);
    expect(more()!.getAttribute("data-size")).toBe("sm");
    rerender(<SourceChipGroup>{chips(8)}</SourceChipGroup>);
    expect(more()!.getAttribute("data-size")).toBe("md");
  });

  it("formatMore and formatMoreName replace the wording", () => {
    render(
      <SourceChipGroup formatMore={(n) => `+${n} más`} formatMoreName={(n) => `Mostrar ${n} fuentes más`}>
        {chips(8)}
      </SourceChipGroup>,
    );
    expect(screen.getByRole("button", { name: "Mostrar 3 fuentes más" }).textContent).toBe("+3 más");
  });

  it("keeps the product's order and index", async () => {
    render(
      <SourceChipGroup max={1}>
        <SourceChip index={7} domain="a.example" href={HREF} />
        <SourceChip index={2} domain="b.example" href={HREF} />
        <SourceChip index={9} domain="c.example" href={HREF} />
      </SourceChipGroup>,
    );
    await userEvent.click(more()!);
    const indexes = Array.from(document.querySelectorAll("[data-slot=index]")).map((el) => el.textContent);
    expect(indexes).toEqual(["[7]", "[2]", "[9]"]);
  });
});

/**
 * Type-level checks (props). `pnpm typecheck` covers this file, so an invalid combination
 * that starts to compile fails the check through its unused `@ts-expect-error`. Each element stays on one line, where
 * the error is reported.
 */
function validChips(b: boolean, behavior: SourceChipBehavior) {
  return [
    // Booleans the product sets at runtime ("the answer is still streaming", "the link check failed").
    <SourceChip key="disabled" domain="example.com" href={HREF} disabled={b} />,
    <SourceChip key="unavailable" domain="example.com" href={HREF} unavailable={b} />,
    <SourceChip key="reason" domain="example.com" href={HREF} unavailable={b} unavailableReason="Link check failed" />,
    <SourceChip key="show" index={1} domain="example.com" href={HREF} showLabel={b} />,
    <SourceChip key="behavior" domain="example.com" behavior={behavior} href={HREF} />,
    <SourceChip key="spread" domain="example.com" href={HREF} {...(b ? { disabled: true as const } : {})} />,
    <SourceChip key="preview" behavior="preview" domain="example.com" disabled={b} />,
    <SourceChip key="preview-unavailable" behavior="preview" domain="example.com" unavailable={b} snippet="Quote" />,
    // Static values, as before.
    <SourceChip key="link" domain="example.com" href={HREF} />,
    <SourceChip key="link-disabled" domain="example.com" disabled />,
    <SourceChip key="link-unavailable" domain="example.com" unavailable title="Report" snippet="Quote" />,
    <SourceChip key="index-only" index={1} domain="example.com" showLabel={false} href={HREF} />,
  ];
}

function invalidChips(b: boolean) {
  return [
    // @ts-expect-error Neither label nor domain.
    <SourceChip key="no-identity" href={HREF} />,
    // @ts-expect-error showLabel={false} without an index.
    <SourceChip key="no-index" domain="example.com" href={HREF} showLabel={false} />,
    // @ts-expect-error A dynamic showLabel without an index.
    <SourceChip key="no-index-dynamic" domain="example.com" href={HREF} showLabel={b} />,
    // @ts-expect-error A working link without href.
    <SourceChip key="no-href" domain="example.com" />,
    // @ts-expect-error A link that may be working without href.
    <SourceChip key="no-href-disabled" domain="example.com" disabled={b} />,
    // @ts-expect-error A link that may be available without href.
    <SourceChip key="no-href-unavailable" domain="example.com" unavailable={b} />,
    // @ts-expect-error A dynamic behavior without href.
    <SourceChip key="no-href-behavior" domain="example.com" behavior={b ? "link" : "preview"} />,
    // @ts-expect-error disabled together with unavailable.
    <SourceChip key="both" domain="example.com" href={HREF} disabled unavailable />,
    // @ts-expect-error disabled together with a dynamic unavailable.
    <SourceChip key="both-dynamic" domain="example.com" href={HREF} disabled unavailable={b} />,
    // @ts-expect-error A dynamic disabled together with unavailable.
    <SourceChip key="both-preview" behavior="preview" domain="example.com" disabled={b} unavailable />,
    // @ts-expect-error title on a link.
    <SourceChip key="title" domain="example.com" href={HREF} title="Report" />,
    // @ts-expect-error snippet on a link.
    <SourceChip key="snippet" domain="example.com" href={HREF} snippet="Quote" />,
    // @ts-expect-error snippet on a link that may be disabled.
    <SourceChip key="snippet-disabled" domain="example.com" href={HREF} disabled={b} snippet="Quote" />,
    // @ts-expect-error unavailableReason without unavailable.
    <SourceChip key="reason" domain="example.com" href={HREF} unavailableReason="Link check failed" />,
  ];
}

describe("SourceChip types", () => {
  it("accept runtime booleans, and reject the invalid combinations at compile time", () => {
    expect(validChips(true, "link")).toHaveLength(12);
    expect(invalidChips(true)).toHaveLength(14);
  });
});
