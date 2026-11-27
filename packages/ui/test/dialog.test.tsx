import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  type DialogContentProps,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  type DialogProps,
  DialogTitle,
  DialogTrigger,
  Input,
} from "../src";
import { dialogFooterLayout } from "../src/lib/styles";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Profile({ content, ...props }: DialogProps & { content?: DialogContentProps }) {
  return (
    <>
      <Dialog {...props}>
        <DialogTrigger asChild>
          <Button variant="secondary">Edit profile</Button>
        </DialogTrigger>
        <DialogContent {...content}>
          <DialogHeader>
            <DialogTitle>Edit profile</DialogTitle>
            <DialogDescription>Shown to your team.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Input aria-label="Name" />
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary">Cancel</Button>
            </DialogClose>
            <Button>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <button type="button">Outside</button>
    </>
  );
}

function Confirm({ onAction, pending }: { onAction?: React.MouseEventHandler<HTMLButtonElement>; pending?: boolean }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost">Delete…</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete project?</AlertDialogTitle>
          <AlertDialogDescription>This can’t be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="secondary">Cancel</Button>
          </AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button variant="danger" loading={pending} onClick={onAction}>
              Delete project
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const trigger = (name = "Edit profile") => screen.getByRole("button", { name, hidden: true });
const overlay = (slot = "dialog-overlay") => document.querySelector<HTMLElement>(`[data-slot=${slot}]`)!;
/** Radix handles an outside press on pointerdown + click on the overlay surface. */
const pressOverlay = (el: HTMLElement) => {
  fireEvent.pointerDown(el, { button: 0 });
  fireEvent.pointerUp(el, { button: 0 });
  fireEvent.click(el, { button: 0 });
};

describe("Dialog roles and names", () => {
  it("is role=dialog, named by an h2 title and described by the description", async () => {
    const user = userEvent.setup();
    render(<Profile />);
    expect(trigger().getAttribute("aria-haspopup")).toBe("dialog");
    await user.click(trigger());
    const dialog = screen.getByRole("dialog", { name: "Edit profile" });
    expect(dialog.dataset.size).toBe("md");
    expect(dialog.className).toContain("w-dialog-width-md");
    expect(screen.getByRole("heading", { level: 2, name: "Edit profile" })).toBeTruthy();
    expect(document.getElementById(dialog.getAttribute("aria-describedby")!)?.textContent).toBe("Shown to your team.");
    expect(overlay().getAttribute("aria-hidden")).toBe("true");
  });

  it("has no aria-describedby without a description", () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename</DialogTitle>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button>Close</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole("dialog").hasAttribute("aria-describedby")).toBe(false);
  });

  it.each(["sm", "md", "lg", "xl"] as const)("size %s uses its width token and never w-full", (size) => {
    render(<Profile defaultOpen content={{ size }} />);
    const { className } = screen.getByRole("dialog");
    expect(className).toContain(`w-dialog-width-${size}`);
    expect(className).not.toContain("w-full");
  });

  it("has no built-in X: the only close button is the one in the footer", () => {
    render(<Profile defaultOpen />);
    const names = screen.getAllByRole("button").map((b) => b.textContent);
    expect(names).toEqual(["Cancel", "Save changes"]);
  });

  it("the types reject modal, a missing asChild and size on AlertDialogContent", () => {
    // @ts-expect-error Dialog is always modal.
    const modal = <Dialog modal={false} />;
    // @ts-expect-error asChild is required.
    const noAsChild = <DialogTrigger><Button>Open</Button></DialogTrigger>; // prettier-ignore
    // @ts-expect-error AlertDialogContent has no size.
    const size = <AlertDialogContent size="lg" />;
    expect([modal, noAsChild, size]).toHaveLength(3);
  });

  it("stays modal even if modal={false} gets past the types", async () => {
    const user = userEvent.setup();
    const props = { modal: false } as DialogProps;
    render(<Profile {...props} />);
    await user.click(trigger());
    expect(overlay()).not.toBeNull();
  });
});

describe("DialogFooter and AlertDialogFooter layout", () => {
  const footers = [
    ["DialogFooter", DialogFooter, "dialog-footer"],
    ["AlertDialogFooter", AlertDialogFooter, "alert-dialog-footer"],
  ] as const;

  it.each(footers)("%s defaults to inline: a wrapping row aligned to the end", (_, Footer, slot) => {
    render(
      <Footer>
        <Button variant="secondary">Cancel</Button>
        <Button>Save</Button>
      </Footer>,
    );
    const footer = document.querySelector<HTMLElement>(`[data-slot=${slot}]`)!;
    expect(footer.dataset.layout).toBe("inline");
    for (const name of ["flex-row", "flex-wrap", "items-center", "justify-end", "gap-8", "*:shrink-0"]) {
      expect(footer.classList.contains(name), name).toBe(true);
    }
    expect(footer.classList.contains("flex-col")).toBe(false);
    expect(footer.classList.contains("*:w-full")).toBe(false);
  });

  it.each(footers)("%s stacked: a column of full-width buttons, never column-reverse", (_, Footer, slot) => {
    render(
      <Footer layout="stacked">
        <Button variant="secondary">Cancel</Button>
        <Button>Save</Button>
      </Footer>,
    );
    const footer = document.querySelector<HTMLElement>(`[data-slot=${slot}]`)!;
    expect(footer.dataset.layout).toBe("stacked");
    for (const name of ["flex-col", "*:w-full", "gap-8"]) expect(footer.classList.contains(name), name).toBe(true);
    expect(footer.className).not.toMatch(/flex-col-reverse|flex-row|justify-end/);
    // DOM order is the visual order: Cancel first, the primary last.
    expect([...footer.children].map((el) => el.textContent)).toEqual(["Cancel", "Save"]);
  });

  it.each(footers)(
    "%s responsive: the stacked classes below sm and the inline classes from sm up",
    (_, Footer, slot) => {
      render(
        <Footer layout="responsive">
          <Button variant="secondary">Cancel</Button>
          <Button>Save</Button>
        </Footer>,
      );
      const footer = document.querySelector<HTMLElement>(`[data-slot=${slot}]`)!;
      expect(footer.dataset.layout).toBe("responsive");
      // Exactly the classes of the two other layouts, behind max-sm: and sm:, so each state renders as that layout.
      const expected = [
        ...dialogFooterLayout.stacked.split(" ").map((name) => `max-sm:${name}`),
        ...dialogFooterLayout.inline.split(" ").map((name) => `sm:${name}`),
      ];
      expect(dialogFooterLayout.responsive.split(" ")).toEqual(expected);
      for (const name of [...expected, "flex", "gap-8"]) expect(footer.classList.contains(name), name).toBe(true);
      // Nothing unprefixed from either layout, and never column-reverse.
      for (const name of [...dialogFooterLayout.stacked.split(" "), ...dialogFooterLayout.inline.split(" ")]) {
        expect(footer.classList.contains(name), name).toBe(false);
      }
      expect(footer.className).not.toMatch(/flex-col-reverse/);
      expect([...footer.children].map((el) => el.textContent)).toEqual(["Cancel", "Save"]);
    },
  );

  it.each(footers)("%s padding: pt-0 px-24 pb-24, max-sm:px-16 max-sm:pb-16", (_, Footer, slot) => {
    render(
      <Footer>
        <Button>Save</Button>
      </Footer>,
    );
    const footer = document.querySelector<HTMLElement>(`[data-slot=${slot}]`)!;
    for (const name of ["pt-0", "px-24", "pb-24", "max-sm:px-16", "max-sm:pb-16"]) {
      expect(footer.classList.contains(name), name).toBe(true);
    }
    expect(footer.className).not.toMatch(/(^|\s)(px-16|pb-16|sm:\S+|max-sm:pt-\S+)(\s|$)/);
  });
});

describe("Dialog mobile padding", () => {
  const maxSm = (el: HTMLElement) => [...el.classList].filter((c) => c.startsWith("max-sm:")).sort();

  it("DialogHeader: max-sm:pt-16 max-sm:px-16; DialogBody: max-sm:px-16", async () => {
    render(<Profile defaultOpen />);
    await screen.findByRole("dialog");
    const header = document.querySelector<HTMLElement>("[data-slot=dialog-header]")!;
    const body = document.querySelector<HTMLElement>("[data-slot=dialog-body]")!;
    expect(maxSm(header)).toEqual(["max-sm:pt-16", "max-sm:px-16"].sort());
    for (const name of ["pt-24", "px-24"]) expect(header.classList.contains(name), name).toBe(true);
    expect(maxSm(body)).toEqual(["max-sm:px-16"]);
    for (const name of ["px-24", "py-16"]) expect(body.classList.contains(name), name).toBe(true);
  });

  it("AlertDialogHeader: max-sm:pt-16 max-sm:px-16", async () => {
    const user = userEvent.setup();
    render(<Confirm />);
    await user.click(screen.getByRole("button", { name: "Delete…" }));
    await screen.findByRole("alertdialog");
    const header = document.querySelector<HTMLElement>("[data-slot=alert-dialog-header]")!;
    expect(maxSm(header)).toEqual(["max-sm:pt-16", "max-sm:px-16"].sort());
  });
});

describe("Dialog focus", () => {
  it("starts on the first focusable element and returns to the trigger", async () => {
    const user = userEvent.setup();
    render(<Profile />);
    await user.click(trigger());
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Name" })));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
  });

  it("traps Tab and Shift+Tab inside the panel", async () => {
    const user = userEvent.setup();
    render(<Profile />);
    await user.click(trigger());
    const input = screen.getByRole("textbox", { name: "Name" });
    await waitFor(() => expect(document.activeElement).toBe(input));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Save changes" }));
    await user.tab();
    expect(document.activeElement).toBe(input);
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Save changes" }));
  });
});

describe("Dialog closing", () => {
  it("Esc closes", async () => {
    const onOpenChange = vi.fn();
    const user = userEvent.setup();
    render(<Profile defaultOpen onOpenChange={onOpenChange} />);
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("an overlay click closes", async () => {
    render(<Profile defaultOpen />);
    await new Promise((r) => setTimeout(r, 0));
    pressOverlay(overlay());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("onPointerDownOutside and onEscapeKeyDown can guard it", async () => {
    const user = userEvent.setup();
    render(
      <Profile
        defaultOpen
        content={{
          onPointerDownOutside: (e) => e.preventDefault(),
          onEscapeKeyDown: (e) => e.preventDefault(),
        }}
      />,
    );
    await new Promise((r) => setTimeout(r, 0));
    pressOverlay(overlay());
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("DialogClose closes through the wrapped Button", async () => {
    const user = userEvent.setup();
    render(<Profile defaultOpen />);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("DialogBody overflow", () => {
  const measure = (scrollHeight: number, clientHeight: number) => {
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(scrollHeight);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(clientHeight);
  };
  const body = () => document.querySelector<HTMLElement>("[data-slot=dialog-body]")!;

  function WithBody({ children }: { children: React.ReactNode }) {
    return (
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Terms</DialogTitle>
          </DialogHeader>
          <DialogBody>{children}</DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button>Close</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
  const expectTabStop = () => {
    expect(body().tabIndex).toBe(0);
    expect(body().getAttribute("role")).toBe("group");
    expect(screen.getByRole("group", { name: "Terms", hidden: true })).toBe(body());
  };
  const expectNoTabStop = () => {
    expect(body().tabIndex).toBe(-1);
    expect(body().getAttribute("tabindex")).toBe("-1");
    expect(body().hasAttribute("role")).toBe(false);
    expect(body().hasAttribute("aria-labelledby")).toBe(false);
  };

  it("overflowing with no controls inside: dividers on, a tab stop named by the title, and it takes the first focus", async () => {
    measure(900, 300);
    render(<WithBody>Long text</WithBody>);
    expect(body().hasAttribute("data-overflow")).toBe(true);
    expectTabStop();
    await waitFor(() => expect(document.activeElement).toBe(body()));
  });

  it("overflowing with a control inside: dividers on, not a tab stop, and focus goes straight to the field", async () => {
    measure(900, 300);
    const user = userEvent.setup();
    render(<Profile />);
    await user.click(trigger());
    const input = screen.getByRole("textbox", { name: "Name" });
    expect(body().hasAttribute("data-overflow")).toBe(true);
    expect(body().tabIndex).toBe(-1);
    expect(body().hasAttribute("role")).toBe(false);
    expect(body().hasAttribute("aria-labelledby")).toBe(false);
    await waitFor(() => expect(document.activeElement).toBe(input));
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Save changes" }));
    await user.tab();
    expect(document.activeElement).toBe(input);
  });

  it.each([
    ["a disabled control", <button key="c" type="button" disabled />],
    [
      "a control in a disabled fieldset",
      <fieldset key="c" disabled>
        <input aria-label="A" />
      </fieldset>,
    ],
    ["a hidden input", <input key="c" type="hidden" />],
    ["tabindex=-1", <button key="c" type="button" tabIndex={-1} />],
    ["an area without href", <area key="c" alt="" />],
    [
      "display: none",
      <div key="c" style={{ display: "none" }}>
        <input aria-label="A" />
      </div>,
    ],
    ["visibility: hidden", <input key="c" aria-label="A" style={{ visibility: "hidden" }} />],
    [
      "the hidden attribute",
      <div key="c" hidden>
        <input aria-label="A" />
      </div>,
    ],
    [
      "an inert subtree",
      <div key="c" {...{ inert: true }}>
        <input aria-label="A" />
      </div>,
    ],
  ])("%s doesn't count as a focusable control", (_name, content) => {
    measure(900, 300);
    render(<WithBody>{content}</WithBody>);
    expectTabStop();
  });

  it.each([
    [
      "a link",
      <a key="c" href="#terms">
        Terms
      </a>,
    ],
    ["tabindex=0", <div key="c" role="button" aria-label="A" tabIndex={0} />],
    ["a select", <select key="c" aria-label="A" />],
  ])("%s counts as a focusable control", (_name, content) => {
    measure(900, 300);
    render(<WithBody>{content}</WithBody>);
    expectNoTabStop();
  });

  it("re-evaluates when controls are added or removed", async () => {
    measure(900, 300);
    const { rerender } = render(<WithBody>Long text</WithBody>);
    expectTabStop();
    rerender(
      <WithBody>
        Long text
        <input aria-label="Name" />
      </WithBody>,
    );
    await waitFor(expectNoTabStop);
    rerender(<WithBody>Long text</WithBody>);
    await waitFor(expectTabStop);
  });

  it("re-evaluates when the only control is disabled or enabled again", async () => {
    measure(900, 300);
    const { rerender } = render(
      <WithBody>
        <input aria-label="Name" />
      </WithBody>,
    );
    expectNoTabStop();
    rerender(
      <WithBody>
        <input aria-label="Name" disabled />
      </WithBody>,
    );
    await waitFor(expectTabStop);
    rerender(
      <WithBody>
        <input aria-label="Name" />
      </WithBody>,
    );
    await waitFor(expectNoTabStop);
  });

  it("settles after an update: its own tabindex write doesn't keep the observer running", async () => {
    const scrollHeight = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(900);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(300);
    const { rerender } = render(<WithBody>Long text</WithBody>);
    rerender(
      <WithBody>
        <input aria-label="Name" />
      </WithBody>,
    );
    await waitFor(expectNoTabStop);
    await new Promise((r) => setTimeout(r, 0));
    scrollHeight.mockClear();
    await new Promise((r) => setTimeout(r, 20));
    expect(scrollHeight).not.toHaveBeenCalled();
  });

  it("while it fits: no dividers, not a tab stop, no name", () => {
    measure(300, 300);
    render(<Profile defaultOpen />);
    expect(body().hasAttribute("data-overflow")).toBe(false);
    expect(body().tabIndex).toBe(-1);
    expect(body().hasAttribute("role")).toBe(false);
    expect(body().hasAttribute("aria-labelledby")).toBe(false);
  });

  it("can take focus from onOpenAutoFocus on the first open, overflowing or not", async () => {
    measure(900, 300);
    function Long() {
      const ref = React.useRef<HTMLDivElement>(null);
      return (
        <Dialog defaultOpen>
          <DialogContent
            onOpenAutoFocus={(e) => {
              e.preventDefault();
              ref.current?.focus();
            }}
          >
            <DialogHeader>
              <DialogTitle>Terms</DialogTitle>
            </DialogHeader>
            <DialogBody ref={ref}>Long text</DialogBody>
            <DialogFooter>
              <DialogClose asChild>
                <Button>Close</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      );
    }
    render(<Long />);
    await waitFor(() => expect(document.activeElement).toBe(body()));
  });
});

describe("development warnings", () => {
  const warnings = () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    return () => warn.mock.calls.map((c) => String(c[0]));
  };
  const footer = (
    <DialogFooter>
      <DialogClose asChild>
        <Button>Close</Button>
      </DialogClose>
    </DialogFooter>
  );

  it("no warning for a complete dialog or alert dialog", async () => {
    const calls = warnings();
    const user = userEvent.setup();
    render(<Profile defaultOpen />);
    expect(calls()).toEqual([]);
    cleanup();
    render(<Confirm />);
    await user.click(trigger("Delete…"));
    expect(calls()).toEqual([]);
  });

  it("no DialogTitle", () => {
    const calls = warnings();
    render(
      <Dialog defaultOpen>
        <DialogContent>{footer}</DialogContent>
      </Dialog>,
    );
    expect(calls().join()).toContain("has no <DialogTitle>");
  });

  it("more than one DialogTitle", () => {
    const calls = warnings();
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>One</DialogTitle>
          <DialogTitle>Two</DialogTitle>
          {footer}
        </DialogContent>
      </Dialog>,
    );
    expect(calls().join()).toContain("more than one <DialogTitle>");
  });

  it("no visible close button, even when the footer has a Button", () => {
    const calls = warnings();
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Rename</DialogTitle>
          <DialogFooter>
            <Button>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    expect(calls().join()).toContain("has no <DialogClose>");
  });

  it("AlertDialog: no description, Cancel or Action; a body; wrong button variants", () => {
    const calls = warnings();
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <AlertDialogTitle>Delete?</AlertDialogTitle>
          <DialogBody>Long text</DialogBody>
        </AlertDialogContent>
      </AlertDialog>,
    );
    const text = calls().join();
    expect(text).toContain("has no <AlertDialogDescription>");
    expect(text).toContain("has no <AlertDialogCancel>");
    expect(text).toContain("has no <AlertDialogAction>");
    expect(text).toContain("has a <DialogBody>");
    cleanup();
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <AlertDialogTitle>Delete?</AlertDialogTitle>
          <AlertDialogDescription>Gone for good.</AlertDialogDescription>
          <AlertDialogCancel asChild>
            <Button variant="ghost">Cancel</Button>
          </AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button variant="secondary">Delete</Button>
          </AlertDialogAction>
        </AlertDialogContent>
      </AlertDialog>,
    );
    expect(calls().join()).toContain("wrapping a ghost Button");
    expect(calls().join()).toContain("wrapping a secondary Button");
  });
});

describe("AlertDialog", () => {
  it("is role=alertdialog, 400 wide, and focus starts on Cancel", async () => {
    const user = userEvent.setup();
    render(<Confirm />);
    await user.click(trigger("Delete…"));
    const dialog = screen.getByRole("alertdialog", { name: "Delete project?" });
    expect(dialog.className).toContain("w-dialog-width-sm");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" })));
    expect(document.getElementById(dialog.getAttribute("aria-describedby")!)?.textContent).toContain("undone");
  });

  it("an overlay click doesn't close; Esc does, and focus returns", async () => {
    const user = userEvent.setup();
    render(<Confirm />);
    await user.click(trigger("Delete…"));
    await new Promise((r) => setTimeout(r, 0));
    pressOverlay(overlay("alert-dialog-overlay"));
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(trigger("Delete…")));
  });

  it("Action closes by default; preventDefault in its onClick keeps it open for a request", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Confirm />);
    await user.click(trigger("Delete…"));
    await user.click(screen.getByRole("button", { name: "Delete project" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    unmount();
    render(<Confirm onAction={(e) => e.preventDefault()} />);
    await user.click(trigger("Delete…"));
    await user.click(screen.getByRole("button", { name: "Delete project" }));
    expect(screen.getByRole("alertdialog")).toBeTruthy();
  });

  it("a loading Action ignores clicks and stays open; Cancel still closes", async () => {
    const user = userEvent.setup();
    render(<Confirm pending />);
    await user.click(trigger("Delete…"));
    const action = screen.getByRole("button", { name: "Delete project" });
    expect(action.getAttribute("aria-busy")).toBe("true");
    await user.click(action);
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});
