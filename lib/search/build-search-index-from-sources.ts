/**
 * Pure nav search index builder (spec 0003 AC-6, AC-8).
 * No Sanity / catalogue / env imports — safe for unit tests.
 */

import { exploreCountryHref } from "@/lib/explore/country-query";
import { parseLocalTourPagePath } from "@/lib/search/tour-page-path";
import type {
  SearchCityRow,
  SearchCountryRow,
  SearchIndexPayload,
  SearchIndexResult,
} from "@/lib/search/types";
import type { CityCardData } from "@/types/bokun";

const ISO2_REGEX = /^[A-Z]{2}$/;
const MAX_SUGGESTIONS = 5;

type EligibleCard = {
  id: string;
  citySlug: string;
  cityName: string;
  countryCode: string;
  countryName: string;
};

function isRealCountryLabel(label: string | undefined): boolean {
  const trimmed = label?.trim() ?? "";
  return trimmed.length > 0 && trimmed !== "Unknown";
}

function normalizeSlugKey(raw: string): string {
  return raw.trim().toLowerCase();
}

/** Same rule as Explore `buildCompleteCountryList` (first real label wins). */
function countryLabelsFromCards(
  items: CityCardData[],
): Array<{ countryCode: string; country: string }> {
  const byCode = new Map<string, string>();
  for (const item of items) {
    const code = item.countryCode?.trim().toUpperCase();
    if (!code || !ISO2_REGEX.test(code)) continue;
    const currentLabel = byCode.get(code);
    const incomingLabel = item.country?.trim() || "Unknown";
    const currentIsMissingOrUnknown =
      !currentLabel || currentLabel.trim() === "" || currentLabel === "Unknown";
    const incomingIsRealLabel = incomingLabel !== "Unknown";

    if (!byCode.has(code) || (currentIsMissingOrUnknown && incomingIsRealLabel)) {
      byCode.set(code, incomingLabel);
    }
  }
  return Array.from(byCode.entries()).map(([countryCode, country]) => ({
    countryCode,
    country,
  }));
}

function collectEligibleBySlug(
  cards: CityCardData[],
): Map<string, EligibleCard> {
  type Acc = {
    byCountry: Map<string, EligibleCard>;
    conflict: boolean;
  };
  const groups = new Map<string, Acc>();

  for (const card of cards) {
    const citySlugRaw = card.citySlug?.trim();
    if (!citySlugRaw) continue;
    const cityName = card.cityName?.trim();
    if (!cityName) continue;

    const countryCode = card.countryCode?.trim().toUpperCase() ?? "";
    if (!ISO2_REGEX.test(countryCode)) continue;
    if (!isRealCountryLabel(card.country)) continue;

    const slugKey = normalizeSlugKey(citySlugRaw);
    let group = groups.get(slugKey);
    if (!group) {
      group = { byCountry: new Map(), conflict: false };
      groups.set(slugKey, group);
    }
    if (group.conflict) continue;

    if (!group.byCountry.has(countryCode) && group.byCountry.size > 0) {
      group.conflict = true;
      group.byCountry.clear();
      console.warn(
        "[nav-search] Skipping citySlug with conflicting countries",
        slugKey,
      );
      continue;
    }

    if (!group.byCountry.has(countryCode)) {
      group.byCountry.set(countryCode, {
        id: card.id,
        citySlug: citySlugRaw,
        cityName,
        countryCode,
        countryName: card.country!.trim(),
      });
    }
  }

  const eligible = new Map<string, EligibleCard>();
  for (const [slugKey, group] of groups) {
    if (group.conflict) continue;
    const only = group.byCountry.values().next().value as
      | EligibleCard
      | undefined;
    if (only) eligible.set(slugKey, only);
  }
  return eligible;
}

type PathJoin = {
  href: string;
  productId: string;
};

function buildPublishedPathByCode(
  cities: Array<{ cityCode: string; tourPagePath: string }>,
): Map<string, PathJoin> {
  const byCode = new Map<string, PathJoin>();
  const conflicts = new Set<string>();

  for (const city of cities) {
    const key = normalizeSlugKey(city.cityCode);
    const parsed = parseLocalTourPagePath(city.tourPagePath);
    if (!parsed) {
      console.warn(
        "[nav-search] Skipping city with invalid tourPagePath",
        city.cityCode,
        city.tourPagePath,
      );
      continue;
    }
    const href = `/tours/${parsed.citySegment}/${parsed.slugSegment}`;
    const existing = byCode.get(key);
    if (existing && existing.href !== href) {
      conflicts.add(key);
      byCode.delete(key);
      console.warn(
        "[nav-search] Skipping cityCode with conflicting tour paths",
        key,
      );
      continue;
    }
    if (conflicts.has(key)) continue;
    byCode.set(key, { href, productId: parsed.productId });
  }

  return byCode;
}

function cardById(cards: CityCardData[]): Map<string, CityCardData> {
  const map = new Map<string, CityCardData>();
  for (const card of cards) {
    if (card.id) map.set(String(card.id), card);
  }
  return map;
}

/**
 * Pure builder: catalogue cards + published cities + optional spotlight ids.
 */
export function buildSearchIndexFromSources(input: {
  cards: CityCardData[];
  publishedCities: Array<{ cityCode: string; tourPagePath: string }>;
  spotlightProductIds: string[] | null;
  countryLabels?: Array<{ countryCode: string; country: string }>;
}): SearchIndexResult {
  const { cards, publishedCities, spotlightProductIds } = input;

  const labels =
    input.countryLabels ??
    countryLabelsFromCards(cards).map((row) => ({
      countryCode: row.countryCode.trim().toUpperCase(),
      country: row.country,
    }));

  const labelByCode = new Map(
    labels.map((row) => [row.countryCode.trim().toUpperCase(), row.country]),
  );

  const eligible = collectEligibleBySlug(cards);
  const pathsByCode = buildPublishedPathByCode(publishedCities);
  const products = cardById(cards);

  const cities: SearchCityRow[] = [];
  const loggedUnmatched = new Set<string>();

  for (const [slugKey, eligibleCard] of eligible) {
    const published = pathsByCode.get(slugKey);
    if (!published) {
      if (!loggedUnmatched.has(slugKey)) {
        console.warn(
          "[nav-search] Catalogue citySlug matched no published city",
          slugKey,
        );
        loggedUnmatched.add(slugKey);
      }
      continue;
    }

    const pathProduct = products.get(published.productId);
    if (!pathProduct) {
      console.warn(
        "[nav-search] Skipping city: tour path product missing from snapshot",
        slugKey,
        published.productId,
      );
      continue;
    }

    const pathSlug = pathProduct.citySlug?.trim();
    const pathCountry = pathProduct.countryCode?.trim().toUpperCase() ?? "";
    if (
      !pathSlug ||
      normalizeSlugKey(pathSlug) !== slugKey ||
      pathCountry !== eligibleCard.countryCode
    ) {
      console.warn(
        "[nav-search] Skipping city: tour path product belongs to another city or country",
        slugKey,
        published.productId,
      );
      continue;
    }

    const countryName =
      labelByCode.get(eligibleCard.countryCode) ?? eligibleCard.countryName;

    cities.push({
      kind: "city",
      citySlug: eligibleCard.citySlug,
      name: eligibleCard.cityName,
      countryName,
      countryCode: eligibleCard.countryCode,
      href: published.href,
    });
  }

  if (cities.length === 0) {
    return {
      success: false,
      error: "Destinations could not be loaded.",
    };
  }

  const cityCountByCountry = new Map<string, number>();
  for (const city of cities) {
    cityCountByCountry.set(
      city.countryCode,
      (cityCountByCountry.get(city.countryCode) ?? 0) + 1,
    );
  }

  const countries: SearchCountryRow[] = [];
  for (const [code, count] of cityCountByCountry) {
    const name = labelByCode.get(code);
    if (!name || !isRealCountryLabel(name)) continue;
    countries.push({
      kind: "country",
      name,
      countryCode: code,
      cityCount: count,
      href: exploreCountryHref(code),
    });
  }
  countries.sort((a, b) =>
    a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
  );

  const survivingSlugs = new Set(
    cities.map((city) => normalizeSlugKey(city.citySlug)),
  );
  const suggestionSlugs: string[] = [];
  const seenSuggestion = new Set<string>();

  if (spotlightProductIds && spotlightProductIds.length > 0) {
    for (const productId of spotlightProductIds) {
      if (suggestionSlugs.length >= MAX_SUGGESTIONS) break;
      const card = products.get(String(productId));
      const slug = card?.citySlug?.trim();
      if (!slug) continue;
      const key = normalizeSlugKey(slug);
      if (!survivingSlugs.has(key) || seenSuggestion.has(key)) continue;
      seenSuggestion.add(key);
      const row = cities.find((c) => normalizeSlugKey(c.citySlug) === key);
      if (row) suggestionSlugs.push(row.citySlug);
    }
  }

  const payload: SearchIndexPayload = {
    cities,
    countries,
    suggestionSlugs,
  };
  return { success: true, data: payload };
}
