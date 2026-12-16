import type { SearchDestinationRow } from "@/lib/search/types";

/** Stable option id for aria-activedescendant (spec 0003 / cross-check). */
export function destinationOptionId(row: SearchDestinationRow): string {
  if (row.kind === "city") {
    return `nav-search-option-city-${row.citySlug}`;
  }
  return `nav-search-option-country-${row.countryCode}`;
}
