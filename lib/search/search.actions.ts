/**
 * Nav search server actions (spec 0003).
 * Thin entry: list building lives in `build-search-index.ts`.
 */

"use server";

import { buildSearchIndex } from "@/lib/search/build-search-index";
import type { SearchIndexResult } from "@/lib/search/types";

/**
 * Returns the prepared city / country list for the visit.
 * Public catalogue data only. Callers cache the result in the browser.
 */
export async function getSearchIndex(): Promise<SearchIndexResult> {
  return buildSearchIndex();
}
