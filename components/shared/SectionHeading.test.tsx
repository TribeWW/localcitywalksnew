import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SectionHeading } from "./SectionHeading";

describe("SectionHeading", () => {
  it("renders an h2 by default with the title text", () => {
    render(<SectionHeading title="Popular tours" />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Popular tours" }),
    ).toBeInTheDocument();
  });

  it("renders an h1 when as is h1", () => {
    render(<SectionHeading as="h1" title="Explore" />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Explore" }),
    ).toBeInTheDocument();
  });

  it("sets titleId on the heading", () => {
    render(
      <SectionHeading title="Related tours" titleId="related-tours-heading" />,
    );

    expect(
      screen.getByRole("heading", { name: "Related tours" }),
    ).toHaveAttribute("id", "related-tours-heading");
  });

  it("renders the lead below the title", () => {
    render(
      <SectionHeading
        title="Reviews"
        lead="What travellers say about this tour."
      />,
    );

    expect(
      screen.getByText("What travellers say about this tour."),
    ).toBeInTheDocument();
  });

  it("uses small title/lead classes by default and large when size is large", () => {
    const { rerender } = render(<SectionHeading title="Details" lead="Lead." />);

    expect(screen.getByRole("heading", { name: "Details" })).toHaveClass(
      "text-2xl",
    );
    expect(screen.getByText("Lead.")).toHaveClass("text-base", "mt-2");

    rerender(
      <SectionHeading title="Details" lead="Lead." size="large" />,
    );

    expect(screen.getByRole("heading", { name: "Details" })).toHaveClass(
      "text-3xl",
    );
    expect(screen.getByText("Lead.")).toHaveClass("text-lg", "mt-4");
  });

  it("keeps an 8px lead gap when leadGap is compact on large size", () => {
    render(
      <SectionHeading
        title="Details"
        lead="Lead."
        size="large"
        leadGap="compact"
      />,
    );

    expect(screen.getByText("Lead.")).toHaveClass("mt-2");
    expect(screen.getByText("Lead.")).not.toHaveClass("mt-4");
  });

  it("centers the block when align is center", () => {
    const { container } = render(
      <SectionHeading title="Centered" lead="Lead." align="center" />,
    );

    expect(container.firstChild).toHaveClass("text-center");
    expect(screen.getByText("Lead.")).toHaveClass(
      "mx-auto",
      "justify-center",
    );
  });

  it("applies title and lead tone classes", () => {
    render(
      <SectionHeading
        title="On dark"
        lead="Supporting copy."
        titleTone="white"
        leadTone="white"
      />,
    );

    expect(screen.getByRole("heading", { name: "On dark" })).toHaveClass(
      "text-white",
    );
    expect(screen.getByText("Supporting copy.")).toHaveClass("text-white/80");
  });

  it("uses compact lead width when requested", () => {
    render(
      <SectionHeading title="Card" lead="Narrow lead." leadWidth="compact" />,
    );

    expect(screen.getByText("Narrow lead.")).toHaveClass("max-w-[480px]");
  });

  it("merges titleClassName onto the heading", () => {
    render(
      <SectionHeading title="Custom" titleClassName="tracking-tight" />,
    );

    expect(screen.getByRole("heading", { name: "Custom" })).toHaveClass(
      "tracking-tight",
      "font-semibold",
    );
  });

  it("renders lead alone when title is omitted", () => {
    render(<SectionHeading lead="Lead only." />);

    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.getByText("Lead only.")).toBeInTheDocument();
    expect(screen.getByText("Lead only.")).not.toHaveClass("mt-2", "mt-4");
  });
});
