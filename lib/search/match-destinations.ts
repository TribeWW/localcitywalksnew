/**
 * matchDestinations — rank and filter nav search rows (spec 0003 AC-7, AC-10, AC-15).
 */

import {
  isEmptySearchQuery,
  simplifyForSearch,
  type SimplifyMapping,
} from "@/lib/search/simplify-for-search";
import type {
  MatchRank,
  MatchedDestination,
  SearchDestinationRow,
} from "@/lib/search/types";

const MAX_RESULTS = 8;
const CONTAINS_MIN_QUERY_LENGTH = 3;

type RankHit = {
  rank: MatchRank;
  /** Simplified span that set the rank, or null for whole name exact. */
  simpStart: number;
  simpEnd: number;
  /** Bold only when the hit came from the plain simplified form (AC-10). */
  allowBold: boolean;
};

function bestRankForForms(
  queryPlain: string,
  queryExpanded: string,
  namePlain: SimplifyMapping,
  nameExpanded: SimplifyMapping,
): RankHit | null {
  const candidates: RankHit[] = [];

  const tryPair = (
    query: string,
    name: SimplifyMapping,
    allowBold: boolean,
  ) => {
    if (!query || !name.text) return;
    const hit = rankOne(query, name.text);
    if (hit) candidates.push({ ...hit, allowBold });
  };

  tryPair(queryPlain, namePlain, true);
  tryPair(queryExpanded, nameExpanded, false);
  // Query typed with +e against plain name (goerlitz vs Görlitz plain gorlitz) —
  // already covered when queryExpanded equals nameExpanded.
  // Query plain against expanded name covers gorlitz vs goerlitz name form.
  tryPair(queryPlain, nameExpanded, false);
  tryPair(queryExpanded, namePlain, false);

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.rank - b.rank);
  return candidates[0];
}

function rankOne(query: string, name: string): Omit<RankHit, "allowBold"> | null {
  if (name === query) {
    return { rank: 1, simpStart: 0, simpEnd: name.length };
  }
  if (name.startsWith(query)) {
    return { rank: 2, simpStart: 0, simpEnd: query.length };
  }

  const words = name.split(" ");
  let offset = 0;
  for (const word of words) {
    if (word.startsWith(query)) {
      return {
        rank: 3,
        simpStart: offset,
        simpEnd: offset + query.length,
      };
    }
    offset += word.length + 1; // + space
  }

  if (
    query.length >= CONTAINS_MIN_QUERY_LENGTH &&
    name.includes(query)
  ) {
    const idx = name.indexOf(query);
    return {
      rank: 4,
      simpStart: idx,
      simpEnd: idx + query.length,
    };
  }

  return null;
}

function boldRangeFromPlain(
  hit: RankHit,
  plain: SimplifyMapping,
  displayName: string,
): { start: number; end: number } | null {
  if (!hit.allowBold) return null;
  if (plain.origRanges.length === 0) return null;
  if (hit.simpStart < 0 || hit.simpEnd > plain.origRanges.length) return null;
  if (hit.simpStart >= hit.simpEnd) {
    return { start: 0, end: displayName.length };
  }

  const start = plain.origRanges[hit.simpStart]?.start;
  const end = plain.origRanges[hit.simpEnd - 1]?.end;
  if (start == null || end == null) return null;
  if (start < 0 || end > displayName.length || start >= end) return null;
  return { start, end };
}

function countryLabel(row: SearchDestinationRow): string {
  return row.kind === "city" ? row.countryName : row.name;
}

function slugKey(row: SearchDestinationRow): string {
  return row.kind === "city" ? row.citySlug : row.countryCode;
}

function compareMatched(a: MatchedDestination, b: MatchedDestination): number {
  if (a.rank !== b.rank) return a.rank - b.rank;
  // Countries before cities
  if (a.row.kind !== b.row.kind) {
    return a.row.kind === "country" ? -1 : 1;
  }
  const nameCmp = a.row.name.localeCompare(b.row.name, "en", {
    sensitivity: "base",
  });
  if (nameCmp !== 0) return nameCmp;
  const countryCmp = countryLabel(a.row).localeCompare(countryLabel(b.row), "en", {
    sensitivity: "base",
  });
  if (countryCmp !== 0) return countryCmp;
  return slugKey(a.row).localeCompare(slugKey(b.row), "en");
}

/**
 * Filters and ranks destination rows for a raw query.
 * Empty simplified query yields an empty list (caller shows suggestions).
 */
export function matchDestinations(
  rows: SearchDestinationRow[],
  rawQuery: string,
): MatchedDestination[] {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  if (isEmptySearchQuery(rawQuery ?? "")) return [];

  const queryPlain = simplifyForSearch(rawQuery, "plain").text;
  const queryExpanded = simplifyForSearch(rawQuery, "expanded").text;
  if (!queryPlain && !queryExpanded) return [];

  const matched: MatchedDestination[] = [];

  for (const row of rows) {
    const namePlain = simplifyForSearch(row.name, "plain", true);
    const nameExpanded = simplifyForSearch(row.name, "expanded");
    const hit = bestRankForForms(
      queryPlain,
      queryExpanded,
      namePlain,
      nameExpanded,
    );
    if (!hit) continue;

    matched.push({
      row,
      rank: hit.rank,
      boldRange: boldRangeFromPlain(hit, namePlain, row.name),
    });
  }

  matched.sort(compareMatched);
  return matched.slice(0, MAX_RESULTS);
}
