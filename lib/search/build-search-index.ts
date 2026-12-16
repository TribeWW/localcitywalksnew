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

  // buildCompleteCountryList keys by trimmed code without uppercasing, so
  // casing variants can appear as separate rows; merge before the lookup.
  const countryLabelsByCode = new Map<string, string>();
  for (const row of buildCompleteCountryList(catalog.cards)) {
    const code = row.countryCode.trim().toUpperCase();
    if (!code) continue;
    const currentLabel = countryLabelsByCode.get(code);
    const incomingLabel = row.country.trim() || "Unknown";
    const currentIsMissingOrUnknown =
      !currentLabel ||
      currentLabel.trim() === "" ||
      currentLabel === "Unknown";
    const incomingIsRealLabel = incomingLabel !== "Unknown";
    if (
      !countryLabelsByCode.has(code) ||
      (currentIsMissingOrUnknown && incomingIsRealLabel)
    ) {
      countryLabelsByCode.set(code, incomingLabel);
    }
  }
  const countryLabels = Array.from(countryLabelsByCode.entries()).map(
    ([countryCode, country]) => ({ countryCode, country }),
  );

  return buildSearchIndexFromSources({
    cards: catalog.cards,
    publishedCities: published.cities,
    spotlightProductIds,
    countryLabels,
  });
}
