import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Navbar from "./Navbar";

vi.mock("next/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img {...props} alt={props.alt ?? ""} />
  ),
}));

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

describe("Navbar", () => {
  it("uses a safe browse route for the Browse tours CTA", () => {
    render(<Navbar />);

    const browseLinks = screen.getAllByRole("link", { name: "Browse tours" });
    expect(browseLinks.length).toBeGreaterThan(0);
    for (const link of browseLinks) {
      expect(link).toHaveAttribute("href", "/explore");
    }
  });

  it("routes About us to the about page", () => {
    render(<Navbar />);

    const aboutLinks = screen.getAllByRole("link", { name: "About us" });
    expect(aboutLinks.length).toBeGreaterThan(0);
    for (const link of aboutLinks) {
      expect(link).toHaveAttribute("href", "/about");
    }
  });

  it("hides browse and utility links in the minimal variant", () => {
    render(<Navbar variant="minimal" />);

    expect(
      screen.queryByRole("link", { name: "Browse tours" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Open menu" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "About us" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Contact us" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "LocalCityWalks" }),
    ).toHaveAttribute("href", "/");
  });
});
