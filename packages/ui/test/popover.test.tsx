import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Settings } from "lucide-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Button,
  IconButton,
  Input,
  Popover,
  PopoverAnchor,
  PopoverClose,
  PopoverContent,
  type PopoverContentProps,
  PopoverDescription,
  PopoverHeader,
  type PopoverProps,
  PopoverTitle,
  PopoverTrigger,
} from "../src";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** A form-like popover: header, one control and a Done button that closes it. */
function Filters({ content, ...props }: Partial<PopoverProps> & { content?: Partial<PopoverContentProps> }) {
  return (
    <>
      <Popover {...props}>
        <PopoverTrigger asChild>
          <Button variant="secondary">Filters</Button>
        </PopoverTrigger>
        <PopoverContent {...content}>
          <PopoverHeader>
            <PopoverTitle>Filters</PopoverTitle>
            <PopoverDescription>Narrow the list of invoices.</PopoverDescription>
          </PopoverHeader>
          <Input aria-label="Customer" />
          <div className="flex justify-end gap-8">
            <PopoverClose asChild>
              <Button size="sm">Done</Button>
            </PopoverClose>
          </div>
        </PopoverContent>
      </Popover>
      <button type="button">Outside</button>
    </>
  );
}

const trigger = () => screen.getByRole("button", { name: "Filters", hidden: true });
const dialog = () => screen.queryByRole("dialog");

describe("Popover roles and names", () => {
  it("trigger: aria-haspopup=dialog, aria-expanded, aria-controls -> the content (role=dialog)", async () => {
    const user = userEvent.setup();
    render(<Filters />);
    const t = trigger();
    expect(t.getAttribute("aria-haspopup")).toBe("dialog");
    expect(t.getAttribute("aria-expanded")).toBe("false");
    expect(t.getAttribute("data-slot")).toBe("button");
    await user.click(t);
    expect(t.getAttribute("aria-expanded")).toBe("true");
    const content = screen.getByRole("dialog");
    expect(t.getAttribute("aria-controls")).toBe(content.id);
    expect(content.getAttribute("data-slot")).toBe("popover-content");
  });

  it("PopoverTitle names the content (aria-labelledby), PopoverDescription describes it (aria-describedby)", async () => {
    const user = userEvent.setup();
    render(<Filters />);
    await user.click(trigger());
    const content = screen.getByRole("dialog", { name: "Filters" });
    const title = screen.getByText("Filters", { selector: "[data-slot=popover-title]" });
    const description = screen.getByText("Narrow the list of invoices.");
    expect(title.tagName).toBe("DIV");
    expect(content.getAttribute("aria-labelledby")).toBe(title.id);
    expect(content.getAttribute("aria-describedby")).toBe(description.id);
    expect(content.querySelector("[data-slot=popover-header]")?.contains(title)).toBe(true);
    expect(description.getAttribute("data-slot")).toBe("popover-description");
  });

  it("an own aria-describedby comes first, then the description; an aria-label names a panel without a title", async () => {
    const user = userEvent.setup();
    render(
      <>
        <p id="note">Applies to this view only.</p>
        <Popover>
          <PopoverTrigger asChild>
            <IconButton variant="secondary" aria-label="Display options" icon={<Settings />} />
          </PopoverTrigger>
          <PopoverContent aria-label="Display options" aria-describedby="note">
            Nothing to set yet.
          </PopoverContent>
        </Popover>
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Display options" }));
    const content = screen.getByRole("dialog", { name: "Display options" });
    expect(content.hasAttribute("aria-labelledby")).toBe(false);
    expect(content.getAttribute("aria-describedby")).toBe("note");
  });
});

describe("Popover open and close", () => {
  it("opens and closes on click", async () => {
    const user = userEvent.setup();
    render(<Filters />);
    expect(dialog()).toBeNull();
    await user.click(trigger());
    expect(dialog()).not.toBeNull();
    await user.click(trigger());
    expect(dialog()).toBeNull();
  });

  it("Enter and Space on the trigger open and close it", async () => {
    const user = userEvent.setup();
    render(<Filters />);
    trigger().focus();
    await user.keyboard("{Enter}");
    expect(dialog()).not.toBeNull();
    trigger().focus();
    await user.keyboard("{Enter}");
    expect(dialog()).toBeNull();
    await user.keyboard(" ");
    expect(dialog()).not.toBeNull();
    trigger().focus();
    await user.keyboard(" ");
    expect(dialog()).toBeNull();
  });

  it("focus moves to the first focusable element inside; Esc closes and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    render(<Filters />);
    await user.click(trigger());
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Customer" }));
    await user.keyboard("{Escape}");
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it("with nothing focusable inside, focus moves to the panel itself", async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <PopoverTrigger asChild>
          <Button>About</Button>
        </PopoverTrigger>
        <PopoverContent aria-label="About this total">The total includes tax.</PopoverContent>
      </Popover>,
    );
    await user.click(screen.getByRole("button", { name: "About" }));
    expect(document.activeElement).toBe(screen.getByRole("dialog", { name: "About this total" }));
  });

  it("a click outside closes it", async () => {
    const user = userEvent.setup();
    render(<Filters />);
    await user.click(trigger());
    await user.click(screen.getByRole("button", { name: "Outside" }));
    expect(dialog()).toBeNull();
  });

  it("PopoverClose closes it and returns focus to the trigger; onOpenChange reports it", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Filters onOpenChange={onOpenChange} />);
    await user.click(trigger());
    const done = screen.getByRole("button", { name: "Done" });
    expect(done.getAttribute("data-slot")).toBe("button");
    await user.click(done);
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(trigger());
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("non-modal by default: the rest of the page stays in the accessibility tree", async () => {
    const user = userEvent.setup();
    render(<Filters />);
    await user.click(trigger());
    expect(screen.queryByRole("button", { name: "Outside" })).not.toBeNull();
  });

  it("modal: the rest of the page is hidden from assistive tech while it is open", async () => {
    const user = userEvent.setup();
    render(<Filters modal />);
    await user.click(trigger());
    expect(screen.queryByRole("button", { name: "Outside" })).toBeNull();
    expect(screen.getByRole("button", { name: "Outside", hidden: true }).closest("[aria-hidden=true]")).not.toBeNull();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("button", { name: "Outside" })).not.toBeNull();
  });
});

describe("PopoverContent look and placement", () => {
  it("width md (default) uses --popover-width-md; auto hugs the content", () => {
    const { unmount } = render(<Filters defaultOpen />);
    const md = screen.getByRole("dialog");
    expect(md.getAttribute("data-width")).toBe("md");
    expect(md.className).toContain("w-popover-width-md");
    expect(md.className).not.toContain("w-auto");
    for (const c of [
      "bg-bg-surface",
      "border-border-default",
      "shadow-md",
      "rounded-md",
      "p-16",
      "gap-12",
      "z-50",
      "animate-fade-in",
      "motion-reduce:animate-none",
      "max-w-(--radix-popover-content-available-width)",
      "max-h-(--radix-popover-content-available-height)",
      "overflow-y-auto",
    ])
      expect(md.className, c).toContain(c);
    unmount();
    render(<Filters defaultOpen content={{ width: "auto" }} />);
    const auto = screen.getByRole("dialog");
    expect(auto.className).toContain("w-auto");
    expect(auto.className).not.toContain("w-popover-width-md");
  });

  it("opens below the trigger, centred, by default; side and align can be set", () => {
    const { unmount } = render(<Filters defaultOpen />);
    expect(screen.getByRole("dialog").getAttribute("data-side")).toBe("bottom");
    expect(screen.getByRole("dialog").getAttribute("data-align")).toBe("center");
    unmount();
    render(<Filters defaultOpen content={{ side: "top", align: "end" }} />);
    expect(screen.getByRole("dialog").getAttribute("data-side")).toBe("top");
    expect(screen.getByRole("dialog").getAttribute("data-align")).toBe("end");
  });

  it("PopoverAnchor renders its element with data-slot", () => {
    render(
      <Popover defaultOpen>
        <PopoverAnchor asChild>
          <div data-testid="anchor">
            <PopoverTrigger asChild>
              <Button>Choose date</Button>
            </PopoverTrigger>
          </div>
        </PopoverAnchor>
        <PopoverContent width="auto" align="start" aria-label="Choose date">
          Calendar
        </PopoverContent>
      </Popover>,
    );
    expect(screen.getByTestId("anchor").getAttribute("data-slot")).toBe("popover-anchor");
    expect(screen.getByRole("dialog", { name: "Choose date" }).getAttribute("data-align")).toBe("start");
  });
});

describe("Popover development warnings", () => {
  it("warns when the content has neither a PopoverTitle nor an aria-label", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Popover defaultOpen>
        <PopoverTrigger asChild>
          <Button>Open</Button>
        </PopoverTrigger>
        <PopoverContent>No name.</PopoverContent>
      </Popover>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toMatch(/no accessible name/);
  });

  it("warns when the content has both a PopoverTitle and an aria-label", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Popover defaultOpen>
        <PopoverTrigger asChild>
          <Button>Open</Button>
        </PopoverTrigger>
        <PopoverContent aria-label="Filters">
          <PopoverTitle>Filters</PopoverTitle>
        </PopoverContent>
      </Popover>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toMatch(/both a <PopoverTitle> and an aria-label/);
  });

  it("doesn't warn when named by a PopoverTitle or by an aria-label, or while closed", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { unmount } = render(<Filters defaultOpen />);
    expect(screen.getByRole("dialog", { name: "Filters" })).not.toBeNull();
    unmount();
    const labelled = render(
      <Popover defaultOpen>
        <PopoverTrigger asChild>
          <Button>Open</Button>
        </PopoverTrigger>
        <PopoverContent aria-label="Display options">Text only.</PopoverContent>
      </Popover>,
    );
    expect(screen.getByRole("dialog", { name: "Display options" })).not.toBeNull();
    labelled.unmount();
    render(
      <Popover>
        <PopoverTrigger asChild>
          <Button>Closed</Button>
        </PopoverTrigger>
        <PopoverContent>Never opened.</PopoverContent>
      </Popover>,
    );
    expect(warn).not.toHaveBeenCalled();
  });
});
