/**
 * Parse and clear the Explore `?country=` address param (spec 0003 AC-14).
 */

const ISO2 = /^[A-Za-z]{2}$/;

/**
 * Returns one uppercase ISO2 code when `raw` is exactly one two letter code.
 * Unknown shape → null (caller leaves the filter empty).
 */
export function parseExploreCountryQuery(
  raw: string | null | undefined,
): string | null {
  if (raw == null) return null;
  const trimmed = raw.trim();
  if (!ISO2.test(trimmed)) return null;
  return trimmed.toUpperCase();
}

/**
 * Explore address for one country. Same target a country row in nav search opens.
 * A code that is not ISO2 falls back to the unfiltered explore page.
 */
export function exploreCountryHref(countryCode: string): string {
  const code = parseExploreCountryQuery(countryCode);
  if (!code) return "/explore";
  return `/explore?country=${code}`;
}

/**
 * Removes only the `country` search param from the current address without a reload.
 * Preserves other params and the hash.
 */
export function stripExploreCountryFromAddress(): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (!url.searchParams.has("country")) return;
  url.searchParams.delete("country");
  const next = `${url.pathname}${url.search}${url.hash}`;
  window.history.replaceState(window.history.state, "", next);
}
