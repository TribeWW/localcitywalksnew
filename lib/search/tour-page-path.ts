/**
 * Validates Sanity `tourPagePath` values for nav search (spec 0003 AC-8).
 * Accepts only a local `/tours/{city}/{segment}` with two nonempty segments.
 *
 * Product id extraction matches `extractTourIdFromSlug` in
 * `lib/tours/page-metadata.ts`, kept local so this module stays free of
 * server action / env imports for unit tests.
 */

export type ParsedTourPagePath = {
  citySegment: string;
  slugSegment: string;
  productId: string;
};

function productIdFromSlugSegment(slug: string): string | null {
  const trimmed = slug.trim();
  if (!trimmed) return null;
  const parts = trimmed.split("-").filter(Boolean);
  if (parts.length === 0) return null;
  const last = parts[parts.length - 1];
  return /^\d+$/.test(last) ? last : null;
}

function decodePathSegment(segment: string): string | null {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

function isForbiddenDotSegment(decoded: string): boolean {
  return (
    decoded === "." ||
    decoded === ".." ||
    decoded.includes("..")
  );
}

/**
 * Parses a local tour path. Rejects absolute URLs, query, hash, backslash,
 * whitespace, traversal, and malformed segments.
 */
export function parseLocalTourPagePath(
  raw: string,
): ParsedTourPagePath | null {
  const path = raw.trim();
  if (!path.startsWith("/tours/")) return null;
  if (path.includes("://") || path.includes("\\") || /\s/.test(path)) {
    return null;
  }
  if (path.includes("?") || path.includes("#")) return null;
  if (
    path.includes("%2f") ||
    path.includes("%2F") ||
    path.includes("%5c") ||
    path.includes("%5C")
  ) {
    return null;
  }

  const rest = path.slice("/tours/".length);
  if (!rest || rest.startsWith("/") || rest.endsWith("/")) return null;

  const parts = rest.split("/");
  if (parts.length !== 2) return null;

  const [rawCitySegment, rawSlugSegment] = parts;
  if (!rawCitySegment || !rawSlugSegment) return null;

  const decodedCity = decodePathSegment(rawCitySegment);
  const decodedSlug = decodePathSegment(rawSlugSegment);
  if (decodedCity === null || decodedSlug === null) return null;
  if (!decodedCity || !decodedSlug) return null;
  if (
    isForbiddenDotSegment(decodedCity) ||
    isForbiddenDotSegment(decodedSlug)
  ) {
    return null;
  }

  const productId = productIdFromSlugSegment(decodedSlug);
  if (!productId) return null;
  if (decodedSlug.endsWith("-")) return null;

  // Keep validated raw segments for href so decoded `?` / `#` cannot split the URL.
  return {
    citySegment: rawCitySegment,
    slugSegment: rawSlugSegment,
    productId,
  };
}
