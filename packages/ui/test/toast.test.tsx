import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Button,
  Toast,
  Toaster,
  type ToastProps,
  ToastProvider,
  type ToastVariant,
  ToastViewport,
  useToast,
} from "../src";

afterEach(cleanup);

function Shown(props: Partial<ToastProps>) {
  return (
    <ToastProvider duration={Infinity}>
      <Toast title="Changes saved" {...props} />
      <ToastViewport />
    </ToastProvider>
  );
}

const toastEl = () => document.querySelector<HTMLElement>("[data-slot=toast]")!;

/** Radix renders its announcer a frame after mount, as a visually hidden live region in <body>. */
async function announcer() {
  let el: HTMLElement | undefined;
  await waitFor(() => {
    el = Array.from(document.querySelectorAll<HTMLElement>("[aria-live]")).find((n) =>
      n.textContent?.startsWith("Notification"),
    );
    expect(el).toBeDefined();
  });
  return el!;
}

describe("Toast content", () => {
  it("renders title, description and a named dismiss button in a named region", () => {
    render(<Shown description="Your profile is up to date." />);
    expect(screen.getByRole("region", { name: "Notifications (F8)" })).toBeTruthy();
    expect(screen.getByText("Changes saved")).toBeTruthy();
    expect(screen.getByText("Your profile is up to date.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Dismiss" })).toBeTruthy();
    expect(toastEl().tagName).toBe("LI");
    expect(toastEl().className).toContain("w-toast-width-md");
  });

  it("title clamps to 1 line, description to 2; icons are 20px", () => {
    render(<Shown variant="success" description="Your profile is up to date." />);
    expect(toastEl().querySelector("[data-slot=toast-title]")?.className).toContain("line-clamp-1");
    expect(toastEl().querySelector("[data-slot=toast-description]")?.className).toContain("line-clamp-2");
    expect(toastEl().querySelector("[data-slot=toast-icon]")?.className).toContain("[&>svg]:size-icon-20");
  });

  it("dismissLabel renames the dismiss button", () => {
    render(<Shown dismissLabel="Close message" />);
    expect(screen.getByRole("button", { name: "Close message" })).toBeTruthy();
  });

  it.each<[ToastVariant, string | null, string | null]>([
    ["default", null, null],
    ["success", "lucide-circle-check", "Success: "],
    ["error", "lucide-circle-x", "Error: "],
    ["warning", "lucide-triangle-alert", "Warning: "],
    ["info", "lucide-info", "Info: "],
  ])("%s: icon %s and screen-reader prefix %j", (variant, iconClass, prefix) => {
    render(<Shown variant={variant} />);
    expect(toastEl().dataset.variant).toBe(variant);
    const icon = toastEl().querySelector("[data-slot=toast-icon]");
    if (iconClass) {
      expect(icon?.getAttribute("aria-hidden")).toBe("true");
      expect(icon?.querySelector("svg")?.classList.contains(iconClass)).toBe(true);
    } else {
      expect(icon).toBeNull();
    }
    const sr = toastEl().querySelector("[data-slot=toast-title] .sr-only");
    expect(sr?.textContent ?? null).toBe(prefix);
  });

  it("loading: a decorative md muted Spinner, a Loading prefix, and no dismiss button or action", () => {
    render(
      <Shown
        variant="loading"
        title="Uploading file"
        action={{ label: "Undo", altText: "Restore it from the Trash folder.", onClick: () => {} }}
      />,
    );
    expect(toastEl().dataset.variant).toBe("loading");
    const spinner = toastEl().querySelector("[data-slot=toast-icon] [data-slot=spinner]");
    expect(spinner?.getAttribute("aria-hidden")).toBe("true");
    expect(spinner?.getAttribute("role")).toBeNull();
    const svgClass = spinner?.querySelector("svg")?.getAttribute("class") ?? "";
    expect(svgClass).toContain("size-icon-20");
    expect(svgClass).toContain("text-fg-muted");
    expect(toastEl().querySelector(".sr-only")?.textContent).toBe("Loading: ");
    expect(toastEl().querySelector("[data-slot=toast-close]")).toBeNull();
    expect(toastEl().querySelector("[data-slot=toast-action]")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("variantLabel localises the prefix", () => {
    render(<Shown variant="error" variantLabel="Fehler" />);
    expect(toastEl().querySelector(".sr-only")?.textContent).toBe("Fehler: ");
  });
});

describe("Toast live region", () => {
  it.each<[ToastVariant, string]>([
    ["default", "polite"],
    ["success", "polite"],
    ["info", "polite"],
    ["warning", "polite"],
    ["loading", "polite"],
    ["error", "assertive"],
  ])("%s is announced %s", async (variant, live) => {
    render(<Shown variant={variant} />);
    const el = await announcer();
    expect(el.getAttribute("aria-live")).toBe(live);
    expect(el.textContent).toContain("Changes saved");
  });

  it("announces the action's altText, not its label", async () => {
    render(<Shown action={{ label: "Undo", altText: "Restore it from the Trash folder.", onClick: () => {} }} />);
    const el = await announcer();
    expect(el.textContent).toContain("Restore it from the Trash folder.");
    expect(el.textContent).not.toContain("Undo");
  });
});

describe("Toast closing", () => {
  it("the dismiss button closes it", async () => {
    const onOpenChange = vi.fn();
    render(<Shown onOpenChange={onOpenChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await waitFor(() => expect(toastEl()).toBeNull());
  });

  it("the action runs and closes it", async () => {
    const onClick = vi.fn();
    render(<Shown action={{ label: "Undo", altText: "Restore it from the Trash folder.", onClick }} />);
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(onClick).toHaveBeenCalledOnce();
    await waitFor(() => expect(toastEl()).toBeNull());
  });

  describe("default duration", () => {
    function after(ms: number, ui: React.ReactElement, providerDuration?: number) {
      vi.useFakeTimers();
      try {
        render(
          <ToastProvider duration={providerDuration}>
            {ui}
            <ToastViewport />
          </ToastProvider>,
        );
        act(() => vi.advanceTimersByTime(ms));
        return toastEl() !== null;
      } finally {
        vi.useRealTimers();
      }
    }
    const undo = { label: "Undo", altText: "Restore it from the Trash folder.", onClick: () => {} };

    it("default, success and info use the provider's 5000 ms", () => {
      for (const variant of ["default", "success", "info"] as const) {
        expect(after(5100, <Toast variant={variant} title="Changes saved" />)).toBe(false);
        cleanup();
      }
    });

    it.each<[string, React.ReactElement]>([
      ["warning", <Toast key="w" variant="warning" title="Storage almost full" />],
      ["error", <Toast key="e" variant="error" title="Couldn't upload file" />],
      ["an action", <Toast key="a" title="Draft moved to trash" action={undo} />],
    ])("%s stays 8000 ms", (_, ui) => {
      expect(after(7900, ui)).toBe(true);
      cleanup();
      expect(after(8100, ui)).toBe(false);
    });

    it("a longer provider duration wins over 8000 ms", () => {
      expect(after(60_000, <Toast variant="error" title="Couldn't upload file" />, Infinity)).toBe(true);
    });

    it("loading doesn't close by itself, unless it gets a duration", () => {
      expect(after(60_000, <Toast variant="loading" title="Uploading file" />)).toBe(true);
      cleanup();
      expect(after(2100, <Toast variant="loading" title="Uploading file" duration={2000} />)).toBe(false);
    });

    it("a duration prop overrides the variant default", () => {
      expect(after(1100, <Toast variant="error" title="Couldn't upload file" duration={1000} />)).toBe(false);
    });
  });

  it("closes after its duration", () => {
    vi.useFakeTimers();
    try {
      render(
        <ToastProvider duration={3000}>
          <Toast title="Changes saved" />
          <ToastViewport />
        </ToastProvider>,
      );
      expect(toastEl()).not.toBeNull();
      act(() => vi.advanceTimersByTime(3100));
      expect(toastEl()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("Toast motion", () => {
  it("fades in, and has no animation or transition under reduced motion", () => {
    render(<Shown />);
    const classes = toastEl().className.split(" ");
    // Only under motion-safe: a bare motion-reduce:animate-none loses to data-[state=open]'s attribute selector.
    expect(classes).toContain("motion-safe:data-[state=open]:animate-fade-in");
    expect(classes.filter((c) => c.includes("animate-fade-in"))).toEqual([
      "motion-safe:data-[state=open]:animate-fade-in",
    ]);
    expect(classes).toContain("motion-reduce:transition-none");
  });
});

describe("Toaster and useToast", () => {
  function Trigger() {
    const { toast, dismiss } = useToast();
    return (
      <>
        <Button onClick={() => toast({ id: "upload", variant: "error", title: "Couldn't upload file" })}>Upload</Button>
        <Button onClick={() => dismiss("upload")}>Clear</Button>
      </>
    );
  }

  it("toast() shows one, the same id replaces it, dismiss() removes it", async () => {
    render(
      <Toaster>
        <Trigger />
      </Toaster>,
    );
    expect(toastEl()).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Upload" }));
    expect(toastEl().dataset.variant).toBe("error");
    await userEvent.click(screen.getByRole("button", { name: "Upload" }));
    expect(document.querySelectorAll("[data-slot=toast]")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(toastEl()).toBeNull();
  });

  it("shows at most 3; the oldest drops off", async () => {
    function Many() {
      const { toast } = useToast();
      const n = React.useRef(0);
      return <Button onClick={() => toast({ title: `Toast ${++n.current}` })}>Add</Button>;
    }
    render(
      <Toaster>
        <Many />
      </Toaster>,
    );
    for (let i = 0; i < 4; i++) await userEvent.click(screen.getByRole("button", { name: "Add" }));
    const titles = Array.from(document.querySelectorAll("[data-slot=toast-title]")).map((n) => n.textContent);
    expect(titles).toEqual(["Toast 2", "Toast 3", "Toast 4"]);
  });

  it("a loading toast is replaced by its outcome through the same id, and the outcome is announced", async () => {
    function Upload() {
      const { toast } = useToast();
      return (
        <>
          <Button onClick={() => toast({ id: "upload", variant: "loading", title: "Uploading file" })}>Start</Button>
          <Button onClick={() => toast({ id: "upload", variant: "success", title: "File uploaded" })}>Finish</Button>
        </>
      );
    }
    render(
      <Toaster>
        <Upload />
      </Toaster>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Start" }));
    expect(toastEl().dataset.variant).toBe("loading");
    await userEvent.click(screen.getByRole("button", { name: "Finish" }));
    expect(document.querySelectorAll("[data-slot=toast]")).toHaveLength(1);
    expect(toastEl().dataset.variant).toBe("success");
    await waitFor(() => {
      const live = Array.from(document.querySelectorAll("[aria-live]")).map((n) => n.textContent);
      expect(live).toContain("Notification Success: File uploaded");
    });
  });

  it("the dismiss button removes it from the queue", async () => {
    render(
      <Toaster>
        <Trigger />
      </Toaster>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Upload" }));
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    await waitFor(() => expect(toastEl()).toBeNull());
  });

  it("useToast() outside a Toaster throws", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Trigger />)).toThrow("useToast() must be used inside a <Toaster>.");
    spy.mockRestore();
  });
});
