import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Navbar from "./Navbar";
import { NavSearchProvider } from "@/components/shared/nav-search/NavSearch";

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

let mockedPathname = "/";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => mockedPathname,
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

function renderNavbar(ui: React.ReactElement) {
  return render(<NavSearchProvider>{ui}</NavSearchProvider>);
}

describe("Navbar", () => {
  beforeEach(() => {
    mockedPathname = "/";
  });

  it("routes Explore tours to the explore page", () => {
    renderNavbar(<Navbar />);

    expect(
      screen.getByRole("link", { name: "Explore tours" }),
    ).toHaveAttribute("href", "/explore");
  });

  it("routes About us to the about page", () => {
    renderNavbar(<Navbar />);

    const aboutLinks = screen.getAllByRole("link", { name: "About us" });
    expect(aboutLinks.length).toBeGreaterThan(0);
    for (const link of aboutLinks) {
      expect(link).toHaveAttribute("href", "/about");
    }
  });

  it("shows a phone search control on the full nav", () => {
    renderNavbar(<Navbar />);

    expect(
      screen.getByRole("button", { name: "Search cities and countries" }),
    ).toBeInTheDocument();
  });

  it("hides the nav phone search on Explore so the discovery bar owns it", () => {
    mockedPathname = "/explore";
    renderNavbar(<Navbar />);

    expect(
      screen.queryByRole("button", { name: "Search cities and countries" }),
    ).not.toBeInTheDocument();
  });

  it("hides search and utility links in the minimal variant", () => {
    render(<Navbar variant="minimal" />);

    expect(
      screen.queryByRole("link", { name: "Explore tours" }),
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
