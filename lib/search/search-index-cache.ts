/**
 * Visit scoped cache for `getSearchIndex` (spec 0003 AC-11).
 * One shared fetch per browser document. Failures are cleared so the next open retries.
 */

import { getSearchIndex } from "@/lib/search/search.actions";
import type { SearchIndexResult } from "@/lib/search/types";

let cachedSuccess: Extract<SearchIndexResult, { success: true }> | null = null;
let inFlight: Promise<SearchIndexResult> | null = null;

/**
 * Loads the search index for this visit. Shares the in flight promise.
 * Successful results are reused. Failures are not cached.
 */
export function loadSearchIndexForVisit(): Promise<SearchIndexResult> {
  if (cachedSuccess) {
    return Promise.resolve(cachedSuccess);
  }
  if (inFlight) return inFlight;

  inFlight = getSearchIndex()
    .then((result) => {
      if (result.success) {
        cachedSuccess = result;
      }
      return result;
    })
    .catch((error): SearchIndexResult => {
      console.error("[nav-search] getSearchIndex failed", error);
      return {
        success: false,
        error: "Destinations could not be loaded.",
      };
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}

/** Test helper: clears the visit cache. */
export function resetSearchIndexCacheForTests(): void {
  cachedSuccess = null;
  inFlight = null;
}
