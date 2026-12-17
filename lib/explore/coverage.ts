/**
 * Explore header coverage claim: published city and country counts from Sanity.
 *
 * Counts destinations visitors can open (valid local tourPagePath), not every
 * city document. Draft cities and cities whose country is missing or unpublished
 * are excluded. Country count is unique countries among those cities.
 */

import { client } from "@/sanity/lib/client";
import { parseLocalTourPagePath } from "@/lib/search/tour-page-path";

const DRAFT_EXCLUDED = `!(_id in path("drafts.**"))`;

/**
 * Published cities with a tour path whose country document resolves as published.
 * Path validity is checked in JS via {@link parseLocalTourPagePath}.
 */
export const EXPLORE_COVERAGE_CITIES_QUERY = `*[_type == "city" && defined(tourPagePath) && defined(country._ref) && defined(country->_id) && ${DRAFT_EXCLUDED} && !(country->_id in path("drafts.**"))]{
  _id,
  "countryId": country->_id,
  "tourPagePath": tourPagePath
}`;

export type ExploreCoverageRow = {
  _id?: string | null;
  countryId?: string | null;
  tourPagePath?: string | null;
};

export type ExploreCoverage = {
  cityCount: number;
  countryCount: number;
};

/**
 * Derives coverage counts from Sanity rows.
 * Skips rows without ids, without a published country, or with an invalid tour path.
 */
export function computeExploreCoverage(
  rows: ExploreCoverageRow[] | null | undefined,
): ExploreCoverage | null {
  if (!rows?.length) return null;

  const cityIds = new Set<string>();
  const countryIds = new Set<string>();

  for (const row of rows) {
    const cityId = row._id?.trim();
    const countryId = row.countryId?.trim();
    const tourPagePath = row.tourPagePath?.trim();
    if (!cityId || !countryId || !tourPagePath) continue;
    if (!parseLocalTourPagePath(tourPagePath)) continue;

    cityIds.add(cityId);
    countryIds.add(countryId);
  }

  if (cityIds.size === 0 || countryIds.size === 0) return null;

  return {
    cityCount: cityIds.size,
    countryCount: countryIds.size,
  };
}

/** Marketing copy for the explore hero coverage line. */
export function formatExploreCoverageClaim(coverage: ExploreCoverage): string {
  const cityLabel = coverage.cityCount === 1 ? "city" : "cities";
  const countryLabel =
    coverage.countryCount === 1 ? "European country" : "European countries";
  return `${coverage.cityCount} ${cityLabel} across ${coverage.countryCount} ${countryLabel}`;
}

/**
 * Loads explore coverage from Sanity (API, not CDN).
 * Uses a 1 hour Next.js Data Cache revalidate to match `/explore` ISR.
 * Returns `null` when the fetch fails or no countable destinations remain.
 */
export async function getExploreCoverage(): Promise<ExploreCoverage | null> {
  try {
    const rows = await client
      .withConfig({ useCdn: false })
      .fetch<ExploreCoverageRow[]>(
        EXPLORE_COVERAGE_CITIES_QUERY,
        {},
        { next: { revalidate: 60 * 60 } },
      );

    return computeExploreCoverage(rows);
  } catch (error) {
    console.error("[Explore coverage] Sanity fetch failed", error);
    return null;
  }
}
