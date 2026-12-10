/**
 * fetch-all-search-products — paginated Bokun catalog fetch for sync and listing routes.
 *
 * Shared by the explore catalog build and the daily cron sync endpoint.
 */

import { createBokunUrl, generateBokunHeaders } from "@/lib/bokun";
import { toBokunProductIdDigits } from "@/lib/bokun/bokun-product-id";
import type { BokunProduct, BokunSearchResponse } from "@/types/bokun";

/** Probe / fallback page size for full-catalog Bokun crawls. */
export const BOKUN_SEARCH_PAGE_SIZE = 100;
export const BOKUN_SEARCH_MAX_PAGES = 500;
/**
 * When totalHits is at most this size, re-fetch page 1 in one request to avoid
 * offset pagination drift across pages.
 */
export const BOKUN_SEARCH_SINGLE_FETCH_MAX = 500;
/** Stable sort for catalog crawls (primary pass). */
export const BOKUN_CATALOG_SORT_FIELD = "TITLE";
/** Second-pass sort used only to surface products missed by the primary crawl. */
export const BOKUN_CATALOG_RECOVERY_SORT_FIELD = "BEST_SELLING_GLOBAL";
/** Stop a pass after this many consecutive pages that add no new unique ids. */
export const BOKUN_SEARCH_STAGNANT_PAGE_LIMIT = 2;
const BOKUN_SEARCH_TIMEOUT_MS = 12_000;

export type FetchBokunSearchPageResult =
  | { ok: true; items: BokunProduct[]; totalHits?: number }
  | { ok: false; error: string };

export type FetchAllBokunSearchProductsResult =
  | { ok: true; products: BokunProduct[] }
  | { ok: false; error: string };

type CatalogRow = BokunProduct | null | undefined;

function normalizeCatalogProductId(product: BokunProduct): string {
  return toBokunProductIdDigits(product.id) ?? String(product.id ?? "");
}

type DedupeProductsByIdResult = {
  products: BokunProduct[];
  /** Repeated product ids only (not nullish / empty-id rows). */
  duplicatesDropped: number;
  nullishDropped: number;
  invalidIdDropped: number;
};

/**
 * Keeps the first occurrence of each product id (normalized digits).
 * Skips null/undefined rows so a malformed API item cannot abort the crawl.
 */
function dedupeProductsById(
  products: ReadonlyArray<CatalogRow>,
): DedupeProductsByIdResult {
  const seen = new Set<string>();
  const unique: BokunProduct[] = [];
  let duplicatesDropped = 0;
  let nullishDropped = 0;
  let invalidIdDropped = 0;

  for (const product of products) {
    if (product == null) {
      nullishDropped += 1;
      continue;
    }
    const id = normalizeCatalogProductId(product);
    if (!id) {
      invalidIdDropped += 1;
      continue;
    }
    if (seen.has(id)) {
      duplicatesDropped += 1;
      continue;
    }
    seen.add(id);
    unique.push(product);
  }

  return {
    products: unique,
    duplicatesDropped,
    nullishDropped,
    invalidIdDropped,
  };
}

function finalizeCatalog(
  raw: ReadonlyArray<CatalogRow>,
  totalHits: number | undefined,
): FetchAllBokunSearchProductsResult {
  const stats = dedupeProductsById(raw);
  if (
    typeof totalHits === "number" &&
    (stats.products.length !== totalHits ||
      stats.duplicatesDropped > 0 ||
      stats.nullishDropped > 0 ||
      stats.invalidIdDropped > 0)
  ) {
    console.warn(
      "[Bokun search] Catalog crawl drift: unique product count differs from totalHits",
      {
        uniqueCount: stats.products.length,
        totalHits,
        duplicatesDropped: stats.duplicatesDropped,
        nullishDropped: stats.nullishDropped,
        invalidIdDropped: stats.invalidIdDropped,
        rawCount: raw.length,
      },
    );
  }
  return { ok: true, products: stats.products };
}

/**
 * Fetches one page from Bokun `POST /activity.json/search`.
 *
 * @param page - 1-based page number
 * @param pageSize - Items per page
 * @param countryCode - Optional ISO2 country filter
 * @param sortField - Bokun sort field (defaults to catalog TITLE)
 */
export async function fetchBokunSearchPageRaw(
  page: number,
  pageSize: number,
  countryCode?: string,
  sortField: string = BOKUN_CATALOG_SORT_FIELD,
): Promise<FetchBokunSearchPageResult> {
  try {
    const url = createBokunUrl("/activity.json/search");
    const headers = generateBokunHeaders("POST", "/activity.json/search");
    const body: {
      page: number;
      pageSize: number;
      sortField: string;
      facetFilters?: Array<{
        name: string;
        values: string[];
        excluded?: boolean;
      }>;
    } = {
      page: Math.max(1, Math.floor(page)),
      pageSize,
      sortField,
    };
    if (countryCode) {
      body.facetFilters = [
        { name: "country", values: [countryCode], excluded: false },
      ];
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      BOKUN_SEARCH_TIMEOUT_MS,
    );

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!response.ok) {
      throw new Error(
        `Bokun API request failed with status: ${response.status}`,
      );
    }

    const data: BokunSearchResponse = await response.json();
    if (!data.items || !Array.isArray(data.items)) {
      throw new Error("Invalid response format from Bokun API");
    }

    return {
      ok: true,
      items: data.items as BokunProduct[],
      totalHits: data.totalHits,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

function maxPagesForPass(totalHits: number | undefined, pageSize: number): number {
  if (typeof totalHits === "number" && totalHits > 0) {
    // Enough pages to cover totalHits, plus a small drift buffer — never 500.
    return Math.min(
      BOKUN_SEARCH_MAX_PAGES,
      Math.ceil(totalHits / pageSize) + 2,
    );
  }
  return BOKUN_SEARCH_MAX_PAGES;
}

/**
 * Appends paged search results into `raw` until unique ids cover totalHits
 * (or pages end / stagnate / hit the per-pass page cap).
 */
async function appendPagedCatalog(options: {
  raw: CatalogRow[];
  pageSize: number;
  sortField: string;
  startPage: number;
  totalHits?: number;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  let page = Math.max(1, options.startPage);
  let pagesFetched = 0;
  let stagnantPages = 0;
  const maxPages = maxPagesForPass(options.totalHits, options.pageSize);

  while (pagesFetched < maxPages) {
    const uniqueBefore = dedupeProductsById(options.raw).products.length;
    if (
      typeof options.totalHits === "number" &&
      uniqueBefore >= options.totalHits
    ) {
      return { ok: true };
    }

    const res = await fetchBokunSearchPageRaw(
      page,
      options.pageSize,
      undefined,
      options.sortField,
    );
    if (!res.ok) {
      return { ok: false, error: res.error };
    }

    pagesFetched += 1;

    if (res.items.length === 0) {
      return { ok: true };
    }

    options.raw.push(...res.items);
    const uniqueAfter = dedupeProductsById(options.raw).products.length;

    if (uniqueAfter <= uniqueBefore) {
      stagnantPages += 1;
      if (stagnantPages >= BOKUN_SEARCH_STAGNANT_PAGE_LIMIT) {
        console.warn(
          "[Bokun search] Stopped page crawl: consecutive pages added no new unique products",
          {
            sortField: options.sortField,
            stagnantPages,
            uniqueCount: uniqueAfter,
            totalHits: options.totalHits,
          },
        );
        return { ok: true };
      }
    } else {
      stagnantPages = 0;
    }

    if (res.items.length < options.pageSize) {
      return { ok: true };
    }

    page += 1;
  }

  if (pagesFetched >= maxPages) {
    console.warn(
      "[Bokun search] Stopped fetch after per-pass page cap",
      maxPages,
    );
  }

  return { ok: true };
}

/**
 * Loads the full Bokun search catalog (all countries).
 *
 * Prefer a single page-1 request sized to totalHits (avoids offset drift).
 * If that under-delivers, merge a BEST_SELLING_GLOBAL recovery pass so missing
 * products can still surface.
 *
 * @returns All products from the search API, or an error when a page fetch fails
 */
export async function fetchAllBokunSearchProducts(): Promise<FetchAllBokunSearchProductsResult> {
  const probe = await fetchBokunSearchPageRaw(
    1,
    BOKUN_SEARCH_PAGE_SIZE,
    undefined,
    BOKUN_CATALOG_SORT_FIELD,
  );
  if (!probe.ok) {
    return { ok: false, error: probe.error };
  }

  const totalHits = probe.totalHits;
  const raw: CatalogRow[] = [];

  const fitsInOneShot =
    typeof totalHits === "number" &&
    totalHits > 0 &&
    totalHits <= BOKUN_SEARCH_SINGLE_FETCH_MAX;

  if (fitsInOneShot && totalHits <= BOKUN_SEARCH_PAGE_SIZE) {
    raw.push(...probe.items);
    return finalizeCatalog(raw, totalHits);
  }

  if (fitsInOneShot) {
    const oneShot = await fetchBokunSearchPageRaw(
      1,
      totalHits,
      undefined,
      BOKUN_CATALOG_SORT_FIELD,
    );
    if (!oneShot.ok) {
      return { ok: false, error: oneShot.error };
    }
    raw.push(...oneShot.items);

    if (dedupeProductsById(raw).products.length < totalHits) {
      const recovery = await appendPagedCatalog({
        raw,
        pageSize: BOKUN_SEARCH_PAGE_SIZE,
        sortField: BOKUN_CATALOG_RECOVERY_SORT_FIELD,
        startPage: 1,
        totalHits,
      });
      if (!recovery.ok) {
        return recovery;
      }
    }

    return finalizeCatalog(raw, totalHits);
  }

  // Catalog larger than the one-shot cap: page with TITLE, then recover if short.
  raw.push(...probe.items);
  const primary = await appendPagedCatalog({
    raw,
    pageSize: BOKUN_SEARCH_PAGE_SIZE,
    sortField: BOKUN_CATALOG_SORT_FIELD,
    startPage: 2,
    totalHits,
  });
  if (!primary.ok) {
    return primary;
  }

  if (
    typeof totalHits === "number" &&
    dedupeProductsById(raw).products.length < totalHits
  ) {
    const recovery = await appendPagedCatalog({
      raw,
      pageSize: BOKUN_SEARCH_PAGE_SIZE,
      sortField: BOKUN_CATALOG_RECOVERY_SORT_FIELD,
      startPage: 1,
      totalHits,
    });
    if (!recovery.ok) {
      return recovery;
    }
  }

  return finalizeCatalog(raw, totalHits);
}
