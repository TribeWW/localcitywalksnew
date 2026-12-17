import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: function MockImage(props: { alt: string; src: string }) {
    return <span data-testid={`footer-image-${props.src}`} aria-label={props.alt} />;
  },
}));

vi.mock("./FooterCityLinks", () => ({
  default: function FooterCityLinksPlaceholder() {
    return <div data-testid="footer-city-links-slot">city links</div>;
  },
}));

vi.mock("@/components/forms/TourRequestModalShell", () => ({
  default: function MockTourRequestModalShell({
    open,
    children,
  }: {
    open: boolean;
    children: React.ReactNode;
  }) {
    if (!open) return null;
    return <div data-testid="footer-custom-tour-modal">{children}</div>;
  },
}));

vi.mock("@/components/forms/TourRequestForm", () => ({
  default: function MockTourRequestForm() {
    return <div data-testid="footer-custom-tour-form">tour request form</div>;
  },
}));

vi.mock("@/components/forms/TourRequestSuccessToast", () => ({
  default: function MockTourRequestSuccessToast() {
    return null;
  },
}));

import Footer from "./Footer";

describe("Footer", () => {
  it("routes Tours and Company links to the real pages", () => {
    render(<Footer />);

    expect(
      screen.getByRole("link", { name: "Explore tours" }),
    ).toHaveAttribute("href", "/explore");
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute(
      "href",
      "/about",
    );
    expect(screen.getByRole("link", { name: "Contact" })).toHaveAttribute(
      "href",
      "/contact",
    );
  });

  it("opens the custom tour form from Custom requests", async () => {
    const user = userEvent.setup();
    render(<Footer />);

    expect(
      screen.queryByTestId("footer-custom-tour-modal"),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Custom requests" }));

    expect(screen.getByTestId("footer-custom-tour-modal")).toBeInTheDocument();
    expect(screen.getByTestId("footer-custom-tour-form")).toBeInTheDocument();
  });

  it("includes the city links strip and copyright", () => {
    render(<Footer />);

    expect(screen.getByTestId("footer-city-links-slot")).toHaveTextContent(
      "city links",
    );
    expect(
      screen.getByText(
        new RegExp(`© ${new Date().getFullYear()} LocalCityWalks`),
      ),
    ).toBeInTheDocument();
  });

  it("renders only copyright and legal links in the minimal variant", () => {
    render(<Footer variant="minimal" />);

    expect(
      screen.queryByRole("link", { name: "Explore tours" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Custom requests" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("footer-city-links-slot"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(
        new RegExp(`© ${new Date().getFullYear()} LocalCityWalks`),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Terms and Conditions" }),
    ).toBeInTheDocument();
  });
});
