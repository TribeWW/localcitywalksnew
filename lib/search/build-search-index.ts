/**
 * Builds the nav search destination list (spec 0003 AC-6, AC-8, AC-11).
 *
 * Joins catalogue `citySlug` to published Sanity `cityCode` (case ignored).
 * Never slugifies a display name for the join.
 */

import {
  buildCompleteCountryList,
  getExploreCatalogCardsForSearch,
} from "@/lib/explore/catalog";
import { getHomeSpotlightProductIds } from "@/lib/home/spotlight";
import { buildSearchIndexFromSources } from "@/lib/search/build-search-index-from-sources";
import { fetchPublishedCitiesForSearch } from "@/lib/search/published-cities-for-search";
import type { SearchIndexResult } from "@/lib/search/types";

export { buildSearchIndexFromSources } from "@/lib/search/build-search-index-from-sources";

/**
 * Loads catalogue + Sanity cities + spotlight ids and builds the search index.
 */
export async function buildSearchIndex(): Promise<SearchIndexResult> {
  const catalog = await getExploreCatalogCardsForSearch();
  if (!catalog.ok) {
    return { success: false, error: "Destinations could not be loaded." };
  }

  const published = await fetchPublishedCitiesForSearch();
  if (!published.ok) {
    return { success: false, error: "Destinations could not be loaded." };
  }

  let spotlightProductIds: string[] | null = [];
  try {
    spotlightProductIds = await getHomeSpotlightProductIds();
  } catch (error) {
    console.warn(
      "[nav-search] Spotlight read failed; suggestions empty",
      error,
    );
    spotlightProductIds = null;
  }

  const countryLabels = buildCompleteCountryList(catalog.cards).map((row) => ({
    countryCode: row.countryCode.trim().toUpperCase(),
    country: row.country,
  }));

  return buildSearchIndexFromSources({
    cards: catalog.cards,
    publishedCities: published.cities,
    spotlightProductIds,
    countryLabels,
  });
}
