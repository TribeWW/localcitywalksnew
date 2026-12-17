import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: function MockImage(props: { alt: string }) {
    return <span aria-label={props.alt} />;
  },
}));

vi.mock("@/lib/explore/coverage", () => ({
  getExploreCoverage: vi.fn(),
  formatExploreCoverageClaim: vi.fn(
    (coverage: { cityCount: number; countryCount: number }) =>
      `${coverage.cityCount} cities across ${coverage.countryCount} European countries`,
  ),
}));

import { getExploreCoverage } from "@/lib/explore/coverage";
import ExploreCoverageClaim from "./ExploreCoverageClaim";

const mockedGetExploreCoverage = vi.mocked(getExploreCoverage);

describe("ExploreCoverageClaim", () => {
  it("renders the coverage sentence when counts are available", async () => {
    mockedGetExploreCoverage.mockResolvedValue({
      cityCount: 262,
      countryCount: 16,
    });

    render(await ExploreCoverageClaim());

    expect(
      screen.getByText("262 cities across 16 European countries"),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Local guides avatars"),
    ).toBeInTheDocument();
  });

  it("renders nothing when coverage is unavailable", async () => {
    mockedGetExploreCoverage.mockResolvedValue(null);

    const { container } = render(await ExploreCoverageClaim());

    expect(container).toBeEmptyDOMElement();
  });
});
