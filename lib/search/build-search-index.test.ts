/**
 * buildSearchIndexFromSources — slug join, path checks, suggestions (AC-6, AC-8).
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import { buildSearchIndexFromSources } from "@/lib/search/build-search-index-from-sources";
import type { CityCardData } from "@/types/bokun";

afterEach(() => {
  vi.restoreAllMocks();
});

function card(
  partial: Partial<CityCardData> & Pick<CityCardData, "id" | "title">,
): CityCardData {
  return {
    image: "/x.jpg",
    ...partial,
  };
}

describe("buildSearchIndexFromSources", () => {
  it("joins case insensitive citySlug to cityCode and keeps one row per slug", () => {
    const cards = [
      card({
        id: "100",
        title: "Walk A",
        cityName: "Toledo",
        citySlug: "Toledo",
        countryCode: "ES",
        country: "Spain",
      }),
      card({
        id: "101",
        title: "Walk B",
        cityName: "Toledo Old",
        citySlug: "toledo",
        countryCode: "ES",
        country: "Spain",
      }),
    ];
    const result = buildSearchIndexFromSources({
      cards,
      publishedCities: [
        {
          cityCode: "toledo",
          tourPagePath: "/tours/toledo/hello-toledo-100",
        },
      ],
      spotlightProductIds: [],
    });
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.cities).toHaveLength(1);
    expect(result.data.cities[0].name).toBe("Toledo");
    expect(result.data.cities[0].href).toBe("/tours/toledo/hello-toledo-100");
    expect(result.data.countries[0]).toMatchObject({
      countryCode: "ES",
      cityCount: 1,
      href: "/explore?country=ES",
    });
  });

  it("skips cards with no place name", () => {
    const cards = [
      card({
        id: "100",
        title: "Title Only Tour",
        citySlug: "title-only-tour",
        countryCode: "FR",
        country: "France",
      }),
    ];
    const result = buildSearchIndexFromSources({
      cards,
      publishedCities: [
        {
          cityCode: "title-only-tour",
          tourPagePath: "/tours/title-only-tour/title-only-tour-100",
        },
      ],
      spotlightProductIds: [],
    });
    expect(result.success).toBe(false);
  });

  it("skips a path whose product is missing from the snapshot", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const cards = [
      card({
        id: "100",
        title: "Bordeaux Walk",
        cityName: "Bordeaux",
        citySlug: "bordeaux",
        countryCode: "FR",
        country: "France",
      }),
    ];
    const result = buildSearchIndexFromSources({
      cards,
      publishedCities: [
        {
          cityCode: "bordeaux",
          tourPagePath: "/tours/bordeaux/stale-999",
        },
      ],
      spotlightProductIds: [],
    });
    expect(result.success).toBe(false);
    expect(warn).toHaveBeenCalled();
  });

  it("skips a path whose product belongs to another city", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const cards = [
      card({
        id: "100",
        title: "Bordeaux Walk",
        cityName: "Bordeaux",
        citySlug: "bordeaux",
        countryCode: "FR",
        country: "France",
      }),
      card({
        id: "200",
        title: "Paris Walk",
        cityName: "Paris",
        citySlug: "paris",
        countryCode: "FR",
        country: "France",
      }),
    ];
    const result = buildSearchIndexFromSources({
      cards,
      publishedCities: [
        {
          cityCode: "bordeaux",
          tourPagePath: "/tours/bordeaux/paris-walk-200",
        },
        {
          cityCode: "paris",
          tourPagePath: "/tours/paris/paris-walk-200",
        },
      ],
      spotlightProductIds: [],
    });
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.cities.map((c) => c.citySlug)).toEqual(["paris"]);
    expect(warn).toHaveBeenCalled();
  });

  it("allows another product in the same city as the tour link", () => {
    const cards = [
      card({
        id: "100",
        title: "Walk A",
        cityName: "Bordeaux",
        citySlug: "bordeaux",
        countryCode: "FR",
        country: "France",
      }),
      card({
        id: "200",
        title: "Walk B",
        cityName: "Bordeaux",
        citySlug: "bordeaux",
        countryCode: "FR",
        country: "France",
      }),
    ];
    const result = buildSearchIndexFromSources({
      cards,
      publishedCities: [
        {
          cityCode: "bordeaux",
          tourPagePath: "/tours/bordeaux/walk-b-200",
        },
      ],
      spotlightProductIds: ["100"],
    });
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.cities).toHaveLength(1);
    expect(result.data.cities[0].href).toBe("/tours/bordeaux/walk-b-200");
    expect(result.data.suggestionSlugs).toEqual(["bordeaux"]);
  });

  it("skips a slug claimed by two countries", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const cards = [
      card({
        id: "1",
        title: "A",
        cityName: "Split",
        citySlug: "split",
        countryCode: "FR",
        country: "France",
      }),
      card({
        id: "2",
        title: "B",
        cityName: "Split",
        citySlug: "split",
        countryCode: "ES",
        country: "Spain",
      }),
    ];
    const result = buildSearchIndexFromSources({
      cards,
      publishedCities: [
        { cityCode: "split", tourPagePath: "/tours/split/a-1" },
      ],
      spotlightProductIds: [],
    });
    expect(result.success).toBe(false);
    expect(warn).toHaveBeenCalled();
  });

  it("keeps search usable when spotlight is null (suggestions empty)", () => {
    const cards = [
      card({
        id: "100",
        title: "Bordeaux Walk",
        cityName: "Bordeaux",
        citySlug: "bordeaux",
        countryCode: "FR",
        country: "France",
      }),
    ];
    const result = buildSearchIndexFromSources({
      cards,
      publishedCities: [
        {
          cityCode: "bordeaux",
          tourPagePath: "/tours/bordeaux/bordeaux-walk-100",
        },
      ],
      spotlightProductIds: null,
    });
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.suggestionSlugs).toEqual([]);
    expect(result.data.cities).toHaveLength(1);
  });

  it("rejects a non local tour path", () => {
    const cards = [
      card({
        id: "100",
        title: "Bordeaux Walk",
        cityName: "Bordeaux",
        citySlug: "bordeaux",
        countryCode: "FR",
        country: "France",
      }),
    ];
    const result = buildSearchIndexFromSources({
      cards,
      publishedCities: [
        {
          cityCode: "bordeaux",
          tourPagePath: "https://example.com/tours/bordeaux/x-100",
        },
      ],
      spotlightProductIds: [],
    });
    expect(result.success).toBe(false);
  });
});
