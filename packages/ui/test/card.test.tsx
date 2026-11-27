import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Button, Card } from "../src";

afterEach(cleanup);

const slot = (name: string) => document.querySelector(`[data-slot=${name}]`);

describe("Card", () => {
  it("md: border/default 1px, radius/md, bg/surface, padding 24, header → content 16; a div, not a landmark", () => {
    render(
      <Card title="Overall progress">
        <p>Content</p>
      </Card>,
    );
    const card = slot("card")!;
    expect(card.tagName).toBe("DIV");
    expect(card.getAttribute("data-size")).toBe("md");
    for (const c of ["rounded-md", "border", "border-border-default", "bg-bg-surface", "p-24", "gap-16"])
      expect(card.className.split(" ")).toContain(c);
    expect(card.hasAttribute("role")).toBe(false);
    expect(screen.queryByRole("region")).toBeNull();
    expect(document.querySelector("section")).toBeNull();
    expect(slot("card-header")).not.toBeNull();
    expect(slot("card-content")!.textContent).toBe("Content");
  });

  it("sm: padding 16, header → content 12, title label/lg and description body/sm", () => {
    render(
      <Card size="sm" title="Seats" description="Paid seats in use.">
        <p>Content</p>
      </Card>,
    );
    const card = slot("card")!;
    expect(card.className.split(" ")).toEqual(expect.arrayContaining(["p-16", "gap-12"]));
    expect(screen.getByRole("heading", { name: "Seats" }).className).toContain("text-label-lg");
    expect(screen.getByText("Paid seats in use.").className).toContain("text-body-sm");
  });

  it("the title is a real heading at headingLevel (2 by default)", () => {
    render(
      <>
        <Card title="Default level" />
        <Card title="Level 3" headingLevel={3} />
        <Card title="Level 4" headingLevel={4} />
      </>,
    );
    expect(screen.getByRole("heading", { name: "Default level" }).tagName).toBe("H2");
    expect(screen.getByRole("heading", { name: "Default level" }).className).toContain("text-heading-sm");
    expect(screen.getByRole("heading", { name: "Level 3", level: 3 })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Level 4", level: 4 })).toBeTruthy();
  });

  it("no header without a title, even with a description and actions", () => {
    render(
      <Card description="Hidden" showActions actions={<Button size="sm">Action</Button>}>
        <p>Content</p>
      </Card>,
    );
    expect(slot("card-header")).toBeNull();
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.queryByText("Hidden")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("showDescription (default on) gates the description, which renders only when set", () => {
    const { rerender } = render(<Card title="Plan" description="Pro plan." />);
    expect(screen.getByText("Pro plan.")).toBeTruthy();
    rerender(<Card title="Plan" description="Pro plan." showDescription={false} />);
    expect(screen.queryByText("Pro plan.")).toBeNull();
    rerender(<Card title="Plan" showDescription />);
    expect(slot("card-header")!.querySelector("p")).toBeNull();
  });

  it("showActions (default off) gates the actions, which render only when set", () => {
    const action = (
      <Button size="sm" variant="secondary">
        Edit plan
      </Button>
    );
    const { rerender } = render(<Card title="Plan" actions={action} />);
    expect(screen.queryByRole("button", { name: "Edit plan" })).toBeNull();
    rerender(<Card title="Plan" showActions actions={action} />);
    expect(screen.getByRole("button", { name: "Edit plan" })).toBeTruthy();
    rerender(<Card title="Plan" showActions />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders no content wrapper without children, and passes div props through", () => {
    render(<Card title="Empty" id="plan-card" data-testid="plan" />);
    expect(slot("card-content")).toBeNull();
    expect(screen.getByTestId("plan").id).toBe("plan-card");
  });
});
