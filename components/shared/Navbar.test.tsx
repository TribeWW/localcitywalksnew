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

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

vi.mock("@/lib/search/search-index-cache", () => ({
  loadSearchIndexForVisit: vi.fn(async () => ({
    success: true,
    data: { cities: [], countries: [], suggestionSlugs: [] },
  })),
  resetSearchIndexCacheForTests: vi.fn(),
}));

vi.mock("@/components/forms/TourRequestForm", () => ({
  default: () => null,
}));

vi.mock("@/components/forms/TourRequestModalShell", () => ({
  default: ({ children }: { children?: React.ReactNode }) => (
    <>{children}</>
  ),
}));

vi.mock("@/components/forms/TourRequestSuccessToast", () => ({
  default: () => null,
}));

describe("Navbar", () => {
  it("uses Explore tours as the desktop search trigger", () => {
    render(<Navbar />);

    expect(
      screen.getByRole("button", { name: "Explore tours" }),
    ).toBeInTheDocument();
  });

  it("routes About us to the about page", () => {
    render(<Navbar />);

    const aboutLinks = screen.getAllByRole("link", { name: "About us" });
    expect(aboutLinks.length).toBeGreaterThan(0);
    for (const link of aboutLinks) {
      expect(link).toHaveAttribute("href", "/about");
    }
  });

  it("shows a phone search control on the full nav", () => {
    render(<Navbar />);

    expect(
      screen.getByRole("button", { name: "Search cities and countries" }),
    ).toBeInTheDocument();
  });

  it("hides search and utility links in the minimal variant", () => {
    render(<Navbar variant="minimal" />);

    expect(
      screen.queryByRole("button", { name: "Explore tours" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Search cities and countries" }),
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
      screen.getByRole("link", { name: "LocalCityWalks home" }),
    ).toHaveAttribute("href", "/");
  });
});
