import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/sanity/lib/client", () => ({
  client: {
    withConfig: vi.fn(() => ({
      fetch: vi.fn(),
    })),
  },
}));

import { client } from "@/sanity/lib/client";
import {
  computeExploreCoverage,
  EXPLORE_COVERAGE_CITIES_QUERY,
  formatExploreCoverageClaim,
  getExploreCoverage,
} from "./coverage";

const mockedWithConfig = vi.mocked(client.withConfig);

describe("computeExploreCoverage", () => {
  it("counts unique cities and countries with a valid tour page path", () => {
    expect(
      computeExploreCoverage([
        {
          _id: "city-paris",
          countryId: "country-fr",
          tourPagePath: "/tours/paris/hello-paris-100",
        },
        {
          _id: "city-lyon",
          countryId: "country-fr",
          tourPagePath: "/tours/lyon/hello-lyon-200",
        },
        {
          _id: "city-madrid",
          countryId: "country-es",
          tourPagePath: "/tours/madrid/hello-madrid-300",
        },
      ]),
    ).toEqual({ cityCount: 3, countryCount: 2 });
  });

  it("excludes cities without a valid local tour page path", () => {
    expect(
      computeExploreCoverage([
        {
          _id: "city-ok",
          countryId: "country-fr",
          tourPagePath: "/tours/paris/hello-paris-100",
        },
        {
          _id: "city-bad-path",
          countryId: "country-fr",
          tourPagePath: "/about",
        },
        {
          _id: "city-empty",
          countryId: "country-es",
          tourPagePath: "   ",
        },
        {
          _id: "city-missing-country",
          countryId: null,
          tourPagePath: "/tours/rome/hello-rome-400",
        },
      ]),
    ).toEqual({ cityCount: 1, countryCount: 1 });
  });

  it("returns null for empty or fully invalid input", () => {
    expect(computeExploreCoverage([])).toBeNull();
    expect(computeExploreCoverage(null)).toBeNull();
    expect(
      computeExploreCoverage([
        {
          _id: "city-bad",
          countryId: "country-fr",
          tourPagePath: "https://example.com/tours/paris/x-1",
        },
      ]),
    ).toBeNull();
  });
});

describe("formatExploreCoverageClaim", () => {
  it("matches the Magic Patterns coverage sentence", () => {
    expect(
      formatExploreCoverageClaim({ cityCount: 262, countryCount: 16 }),
    ).toBe("262 cities across 16 European countries");
  });

  it("singularizes when counts are one", () => {
    expect(
      formatExploreCoverageClaim({ cityCount: 1, countryCount: 1 }),
    ).toBe("1 city across 1 European country");
  });
});

describe("getExploreCoverage", () => {
  const fetch = vi.fn();

  beforeEach(() => {
    fetch.mockReset();
    mockedWithConfig.mockReturnValue({ fetch } as never);
  });

  it("fetches with draft and country filters, without CDN, on a 1 hour revalidate", async () => {
    fetch.mockResolvedValue([
      {
        _id: "city-paris",
        countryId: "country-fr",
        tourPagePath: "/tours/paris/hello-paris-100",
      },
    ]);

    await expect(getExploreCoverage()).resolves.toEqual({
      cityCount: 1,
      countryCount: 1,
    });

    expect(mockedWithConfig).toHaveBeenCalledWith({ useCdn: false });
    expect(fetch).toHaveBeenCalledWith(
      EXPLORE_COVERAGE_CITIES_QUERY,
      {},
      { next: { revalidate: 60 * 60 } },
    );
    expect(EXPLORE_COVERAGE_CITIES_QUERY).toContain('_type == "city"');
    expect(EXPLORE_COVERAGE_CITIES_QUERY).toContain("drafts");
    expect(EXPLORE_COVERAGE_CITIES_QUERY).toContain("country->_id");
    expect(EXPLORE_COVERAGE_CITIES_QUERY).toContain("tourPagePath");
  });

  it("returns null when Sanity fetch fails", async () => {
    fetch.mockRejectedValue(new Error("Sanity unavailable"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(getExploreCoverage()).resolves.toBeNull();

    spy.mockRestore();
  });
});
