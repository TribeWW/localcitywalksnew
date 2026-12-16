/**
 * Destination rows for nav search (spec 0003).
 * Built once per visit from the explore catalogue snapshot and published Sanity cities.
 */

export type SearchCityRow = {
  kind: "city";
  citySlug: string;
  name: string;
  countryName: string;
  countryCode: string;
  href: string;
};

export type SearchCountryRow = {
  kind: "country";
  name: string;
  countryCode: string;
  cityCount: number;
  href: string;
};

export type SearchDestinationRow = SearchCityRow | SearchCountryRow;

export type SearchIndexPayload = {
  cities: SearchCityRow[];
  countries: SearchCountryRow[];
  /** Surviving city slugs in spotlight editorial order, capped at five. */
  suggestionSlugs: string[];
};

export type SearchIndexResult =
  | { success: true; data: SearchIndexPayload }
  | { success: false; error: string };

export type MatchRank = 1 | 2 | 3 | 4;

export type MatchedDestination = {
  row: SearchDestinationRow;
  rank: MatchRank;
  /** Inclusive start / exclusive end in the display name, or null when bold is skipped. */
  boldRange: { start: number; end: number } | null;
};
