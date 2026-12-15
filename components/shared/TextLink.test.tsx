import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TextLink } from "./TextLink";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe("TextLink", () => {
  it("renders children and links to the given href", () => {
    render(<TextLink href="/explore">Browse tours</TextLink>);

    const link = screen.getByRole("link", { name: "Browse tours" });
    expect(link).toHaveAttribute("href", "/explore");
  });

  it("uses text-base by default and text-sm when size is sm", () => {
    const { rerender } = render(
      <TextLink href="/about">About us</TextLink>,
    );

    expect(screen.getByRole("link", { name: "About us" })).toHaveClass(
      "text-base",
    );

    rerender(
      <TextLink href="/about" size="sm">
        About us
      </TextLink>,
    );

    expect(screen.getByRole("link", { name: "About us" })).toHaveClass(
      "text-sm",
    );
  });

  it("merges placement className without dropping base styles", () => {
    render(
      <TextLink href="/explore" className="mt-4 self-start">
        See all
      </TextLink>,
    );

    const link = screen.getByRole("link", { name: "See all" });
    expect(link).toHaveClass(
      "mt-4",
      "self-start",
      "text-brand-dark",
      "underline",
    );
  });

  it("marks the arrow as decorative", () => {
    const { container } = render(
      <TextLink href="/explore">Browse tours</TextLink>,
    );

    const arrow = container.querySelector("svg");
    expect(arrow).toHaveAttribute("aria-hidden", "true");
  });

  it("calls onClick and does not navigate when href is #", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <TextLink href="#" onClick={onClick}>
        Request a custom tour
      </TextLink>,
    );

    const link = screen.getByRole("link", { name: "Request a custom tour" });
    await user.click(link);

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0]?.[0].defaultPrevented).toBe(true);
  });
});
