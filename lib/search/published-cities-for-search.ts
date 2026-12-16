/**
 * Published Sanity cities used for the nav search join (spec 0003 AC-8).
 * Drafts excluded. Join key is stored `cityCode`, compared case-insensitively
 * to catalogue `citySlug`. Never slugify a display name for this lookup.
 */

import { client } from "@/sanity/lib/client";

const DRAFT_EXCLUDED = `!(_id in path("drafts.**"))`;

const PUBLISHED_CITIES_QUERY = `*[_type == "city" && defined(cityCode) && defined(tourPagePath) && ${DRAFT_EXCLUDED}] {
  "cityCode": cityCode,
  "tourPagePath": tourPagePath
}`;

export type PublishedCityForSearch = {
  cityCode: string;
  tourPagePath: string;
};

export type PublishedCitiesResult =
  | { ok: true; cities: PublishedCityForSearch[] }
  | { ok: false; error: string };

/**
 * Loads published city join rows from Sanity.
 * A failed fetch returns `{ ok: false }` so the index builder can surface AC-11.
 */
export async function fetchPublishedCitiesForSearch(): Promise<PublishedCitiesResult> {
  try {
    const rows = await client.fetch<
      Array<{ cityCode?: string | null; tourPagePath?: string | null }>
    >(PUBLISHED_CITIES_QUERY);

    const cities: PublishedCityForSearch[] = [];
    for (const row of rows ?? []) {
      const cityCode = row.cityCode?.trim();
      const tourPagePath = row.tourPagePath?.trim();
      if (!cityCode || !tourPagePath) continue;
      cities.push({ cityCode, tourPagePath });
    }
    return { ok: true, cities };
  } catch (error) {
    console.error("[nav-search] Sanity city read failed", error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Sanity city read failed",
    };
  }
}
