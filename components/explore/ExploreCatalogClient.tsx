"use client";

import React, {
  useState,
  useCallback,
  useMemo,
  useRef,
  useEffect,
} from "react";
import { useSearchParams } from "next/navigation";
import posthog from "posthog-js";
import CityCard from "@/components/cards/CityCard";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getExploreCatalogPage } from "@/lib/explore/tour.actions";
import {
  parseExploreCountryQuery,
  stripExploreCountryFromAddress,
} from "@/lib/explore/country-query";
import { enrichListingCardsIfFlagged } from "@/lib/city-cards/enrich-listing-cards-if-flagged";
import { Skeleton } from "@/components/ui/skeleton";
import { CityCardData } from "@/types/bokun";
import { X } from "lucide-react";
import ExploreCountryPicker, {
  type ExploreCountryOption,
} from "@/components/explore/ExploreCountryPicker";
import {
  NavSearchExploreFilterField,
  NavSearchExplorePhoneButton,
} from "@/components/shared/nav-search/NavSearch";

const PAGE_SIZE = 20;

type CountryOption = ExploreCountryOption;

interface ExploreCatalogClientProps {
  initialData: CityCardData[];
  totalHits: number;
  initialSortAscending: boolean;
  completeCountryList: CountryOption[];
  /**
   * Featured countries for desktop quick filters (Sanity ∩ catalog, max 5).
   * Empty list omits the divider and quick-filter group on the sticky bar.
   */
  featuredCountries?: CountryOption[];
  /** Vercel Flag `cards-widget-update` — forwarded to `CityCard` for gated UI. */
  cardsWidgetUpdate?: boolean;
}

/**
 * Render an explore-catalog UI that displays city cards with title sorting,
 * country filtering, and incremental "Show more" pagination.
 *
 * Sticky filter bar: shared country picker and optional desktop quick filters.
 * Sort is desktop-only in the catalog meta row (`N tours found` → gap → chips →
 * Sort right-aligned) and is hidden on mobile. Quick filters always reset to a
 * single country; the picker remains multi-select.
 *
 * @param initialData - Initial page of city card data shown when the component mounts
 * @param totalHits - Total number of available results used to determine whether more pages exist
 * @param initialSortAscending - Whether the initial title sort order is ascending (A–Z)
 * @param completeCountryList - Full catalog country options for the picker
 * @param featuredCountries - Optional featured countries for desktop quick filters (default `[]`)
 * @param cardsWidgetUpdate - When true, enrich listing cards via the cards-widget flag path
 * @returns The ExploreCatalogClient React element
 */
export default function ExploreCatalogClient({
  initialData,
  totalHits,
  initialSortAscending,
  completeCountryList,
  featuredCountries = [],
  cardsWidgetUpdate = false,
}: ExploreCatalogClientProps) {
  const [accumulatedList, setAccumulatedList] =
    useState<CityCardData[]>(initialData);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loadingMore, setLoadingMore] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalHitsView, setTotalHitsView] = useState(totalHits);
  const [selectedCountryCodes, setSelectedCountryCodes] = useState<string[]>(
    [],
  );
  const [loadingFilter, setLoadingFilter] = useState(false);
  const [sortAscending, setSortAscending] = useState(initialSortAscending);
  const refreshRequestId = useRef(0);
  /** Last country selection that successfully loaded results (not optimistic). */
  const committedCountryCodesRef = useRef<string[]>([]);
  const searchParams = useSearchParams();
  const countryQuery = searchParams.get("country");
  const appliedCountryQueryRef = useRef<string | null>(null);

  const visibleList = useMemo(
    () => accumulatedList.slice(0, visibleCount),
    [accumulatedList, visibleCount],
  );

  const hasMoreFilteredToShow = visibleCount < accumulatedList.length;
  const hasMorePages = accumulatedList.length < totalHitsView;

  const handleShowMore = useCallback(async () => {
    if (hasMoreFilteredToShow) {
      const nextVisibleCount = Math.min(
        visibleCount + PAGE_SIZE,
        accumulatedList.length,
      );
      setVisibleCount(nextVisibleCount);
      posthog.capture("explore_more_tours_loaded", {
        source: "loaded_results",
        visible_count: nextVisibleCount,
      });
      return;
    }
    if (!hasMorePages || loadingMore) return;
    const reqId = ++refreshRequestId.current;
    setLoadingMore(true);
    try {
      const nextPage = currentPage + 1;
      const result = await getExploreCatalogPage(
        nextPage,
        selectedCountryCodes,
        sortAscending,
      );
      if (reqId !== refreshRequestId.current) return;
      if (result.success && result.data) {
        const enriched = await enrichListingCardsIfFlagged(
          result.data,
          cardsWidgetUpdate,
        );
        if (reqId !== refreshRequestId.current) return;
        setAccumulatedList((prev) => [...prev, ...enriched]);
        if (result.totalHits != null) setTotalHitsView(result.totalHits);
        setVisibleCount((prev) => prev + enriched.length);
        setCurrentPage(nextPage);
        posthog.capture("explore_more_tours_loaded", {
          source: "next_page",
          page: nextPage,
          tours_loaded: enriched.length,
        });
      }
    } finally {
      if (reqId === refreshRequestId.current) setLoadingMore(false);
    }
  }, [
    currentPage,
    hasMorePages,
    hasMoreFilteredToShow,
    loadingMore,
    visibleCount,
    accumulatedList.length,
    selectedCountryCodes,
    sortAscending,
    cardsWidgetUpdate,
  ]);

  const showMoreVisible =
    hasMoreFilteredToShow || (hasMorePages && accumulatedList.length > 0);

  const selectCountry = useCallback(
    async (countryCodes: string[], options?: { fromUrl?: boolean }) => {
      const reqId = ++refreshRequestId.current;
      // Optimistic UI: update chips / picker selection immediately so Clear all
      // and toggles don't leave stale chips over a loading grid.
      setSelectedCountryCodes(countryCodes);
      // Supersede any in-flight load-more so its finally cannot leave controls stuck.
      setLoadingMore(false);
      setLoadingFilter(true);
      try {
        const result = await getExploreCatalogPage(
          1,
          countryCodes,
          sortAscending,
        );
        if (reqId !== refreshRequestId.current) return;
        if (result.success && result.data) {
          const enriched = await enrichListingCardsIfFlagged(
            result.data,
            cardsWidgetUpdate,
          );
          if (reqId !== refreshRequestId.current) return;
          committedCountryCodesRef.current = [...countryCodes];
          setAccumulatedList(enriched);
          setVisibleCount(PAGE_SIZE);
          setCurrentPage(1);
          if (result.totalHits != null) setTotalHitsView(result.totalHits);
          if (!options?.fromUrl) {
            stripExploreCountryFromAddress();
            posthog.capture("explore_filter_changed", {
              country_count: countryCodes.length,
              result_count: result.totalHits ?? enriched.length,
            });
          }
        } else if (reqId === refreshRequestId.current) {
          setSelectedCountryCodes([...committedCountryCodesRef.current]);
        }
      } catch {
        if (reqId === refreshRequestId.current) {
          setSelectedCountryCodes([...committedCountryCodesRef.current]);
        }
      } finally {
        if (reqId === refreshRequestId.current) setLoadingFilter(false);
      }
    },
    [sortAscending, cardsWidgetUpdate],
  );

  // Apply `?country=XX` after load and when the param changes (AC-14).
  useEffect(() => {
    const parsed = parseExploreCountryQuery(countryQuery);
    const known =
      parsed &&
      completeCountryList.some(
        (row) => row.countryCode.trim().toUpperCase() === parsed,
      )
        ? parsed
        : null;

    // Absent (`null`) and present-empty (`""`) must not share a signature, or a
    // later `?country=` would skip empty-filter handling after a no-param visit.
    const signature =
      known ??
      (countryQuery == null ? "__absent__" : `__none__:${countryQuery}`);
    if (appliedCountryQueryRef.current === signature) return;
    appliedCountryQueryRef.current = signature;

    if (!known) {
      // Absent param: leave the picker selection alone (picker already owns it).
      if (countryQuery == null) return;
      // Present but empty, unknown, or malformed: clear selection, keep the address.
      void selectCountry([], { fromUrl: true });
      return;
    }

    const matchedCode =
      completeCountryList.find(
        (row) => row.countryCode.trim().toUpperCase() === known,
      )?.countryCode ?? known;

    void selectCountry([matchedCode], { fromUrl: true });
  }, [countryQuery, completeCountryList, selectCountry]);

  const applySortOrder = useCallback(
    async (asc: boolean) => {
      const reqId = ++refreshRequestId.current;
      setLoadingFilter(true);
      try {
        const result = await getExploreCatalogPage(
          1,
          selectedCountryCodes,
          asc,
        );
        if (reqId !== refreshRequestId.current) return;
        if (result.success && result.data) {
          const enriched = await enrichListingCardsIfFlagged(
            result.data,
            cardsWidgetUpdate,
          );
          if (reqId !== refreshRequestId.current) return;
          setSortAscending(asc);
          setAccumulatedList(enriched);
          setVisibleCount(PAGE_SIZE);
          setCurrentPage(1);
          if (result.totalHits != null) setTotalHitsView(result.totalHits);
        }
      } finally {
        if (reqId === refreshRequestId.current) setLoadingFilter(false);
      }
    },
    [selectedCountryCodes, cardsWidgetUpdate],
  );

  const showEmptyForCountry =
    selectedCountryCodes.length > 0 &&
    accumulatedList.length === 0 &&
    !loadingFilter;
  const controlsDisabled = loadingFilter || loadingMore;
  const showResultsMeta = !loadingFilter && !showEmptyForCountry;
  const showMetaRow = selectedCountryCodes.length > 0 || showResultsMeta;

  const toggleCountry = useCallback(
    async (countryCode: string) => {
      const isSelected = selectedCountryCodes.includes(countryCode);
      const nextCountryCodes = isSelected
        ? selectedCountryCodes.filter((code) => code !== countryCode)
        : [...selectedCountryCodes, countryCode];
      await selectCountry(nextCountryCodes);
    },
    [selectCountry, selectedCountryCodes],
  );

  /**
   * Desktop-only Sort control for the catalog meta row.
   *
   * @param className - Layout classes for the label wrapper
   */
  const sortControl = (className: string) => (
    <label className={className}>
      <span className="shrink-0 text-sm text-muted-foreground group-hover:text-brand-dark">
        Sort:
      </span>
      <Select
        value={sortAscending ? "asc" : "desc"}
        onValueChange={(v) => void applySortOrder(v === "asc")}
        disabled={controlsDisabled}
      >
        <SelectTrigger
          className="gap-2 border-0 bg-transparent p-0 text-sm font-normal text-muted-foreground shadow-none cursor-pointer transition-colors duration-150 hover:text-brand-dark data-[size=default]:h-auto [&_svg]:opacity-100 [&_svg]:transition-transform [&_svg]:duration-150 data-[state=open]:[&_svg]:rotate-180"
          disabled={controlsDisabled}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          align="end"
          sideOffset={4}
          className="min-w-40 rounded-lg border border-border bg-white shadow-lg"
        >
          <SelectItem
            value="asc"
            className="cursor-pointer rounded-none py-2 pl-4 pr-8 text-sm text-brand-dark focus:bg-section-bg data-[state=checked]:bg-section-bg data-[state=checked]:font-semibold"
          >
            Title A–Z
          </SelectItem>
          <SelectItem
            value="desc"
            className="cursor-pointer rounded-none py-2 pl-4 pr-8 text-sm text-brand-dark focus:bg-section-bg data-[state=checked]:bg-section-bg data-[state=checked]:font-semibold"
          >
            Title Z–A
          </SelectItem>
        </SelectContent>
      </Select>
    </label>
  );

  return (
    <>
      <div
        className="sticky top-0 z-30 w-full border-b border-border bg-white"
        data-testid="explore-filter-bar"
        data-featured-count={featuredCountries.length}
      >
        <div className="mx-auto flex w-full max-w-[1140px] items-center gap-2 px-4 py-2 md:gap-0 md:px-8 md:py-0 xl:px-0">
          <ExploreCountryPicker
            countries={completeCountryList}
            selectedCountryCodes={selectedCountryCodes}
            resultCount={totalHitsView}
            disabled={controlsDisabled}
            className="relative min-w-0 flex-1 md:flex-none"
            menuId="explore-country-menu"
            onToggleCountry={(code) => void toggleCountry(code)}
            onClear={() => void selectCountry([])}
          />

          {featuredCountries.length > 0 ? (
            <>
              <div
                aria-hidden
                className="hidden h-6 w-px shrink-0 bg-border md:mx-2 md:block"
              />
              <div
                role="group"
                aria-label="Filter by country"
                className="hidden min-w-0 flex-1 items-center overflow-x-auto p-2 -my-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex"
              >
                {featuredCountries.map(({ countryCode, country }) => (
                  <button
                    key={`quick-${countryCode || "unknown"}`}
                    type="button"
                    onClick={() => void selectCountry([countryCode])}
                    disabled={controlsDisabled}
                    className="shrink-0 whitespace-nowrap p-4 text-sm font-normal text-muted-foreground transition-colors duration-150 hover:text-brand-dark disabled:opacity-50"
                  >
                    {country}
                  </button>
                ))}
              </div>
            </>
          ) : null}

          <NavSearchExplorePhoneButton />
          <NavSearchExploreFilterField className="ml-auto shrink-0 md:pl-2 lg:ml-4 lg:w-[240px] xl:w-[320px]" />
        </div>
      </div>

      <section id="explore-catalog" className="py-6">
        <div className="mx-auto w-full max-w-[1140px] px-4 md:px-8 xl:px-0 ">
          <div
            data-testid="explore-catalog-meta"
            className={`flex flex-wrap items-center gap-x-4 gap-y-6 pb-6 ${
              showMetaRow ? "" : "hidden lg:flex"
            }`}
          >
            {showResultsMeta ? (
              <div
                className="order-2 text-sm text-muted-foreground"
                data-testid="explore-tours-found"
              >
                <span>
                  {totalHitsView} {totalHitsView === 1 ? "tour" : "tours"} found
                </span>
              </div>
            ) : null}

            {selectedCountryCodes.length > 0 ? (
              <div
                className="order-1 flex w-full flex-wrap items-center gap-2"
                data-testid="explore-country-chips"
              >
                {selectedCountryCodes.map((countryCode) => {
                  const label =
                    completeCountryList.find(
                      (c) => c.countryCode === countryCode,
                    )?.country ?? countryCode;
                  return (
                    <button
                      key={`chip-${countryCode}`}
                      type="button"
                      onClick={() => void toggleCountry(countryCode)}
                      className="group inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border-[1.5px] border-border bg-white pl-3 pr-2 text-sm font-medium text-brand-dark transition-colors duration-150 hover:border-brand-dark"
                      aria-label={`${label} remove`}
                    >
                      {label}
                      <X
                        className="size-4 shrink-0 text-muted-foreground transition-colors duration-150 group-hover:text-brand-dark"
                        aria-hidden
                      />
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => void selectCountry([])}
                  className="ml-2 cursor-pointer text-sm text-muted-foreground underline underline-offset-2 transition-colors duration-150 hover:text-brand-dark"
                  aria-label="Clear all countries"
                >
                  Clear all
                </button>
              </div>
            ) : null}

            <div className="order-3 ml-auto min-w-0 shrink-0">
              {sortControl("group flex items-center gap-1")}
            </div>
          </div>

          <div className="px-0">
            {loadingFilter ? (
              <div className="grid grid-cols-1 justify-items-center gap-6 pb-6 md:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-full overflow-hidden rounded-xl border border-border bg-white shadow-sm"
                  >
                    <Skeleton className="h-48 w-full rounded-none" />
                    <div className="space-y-4">
                      <Skeleton className="mx-auto h-6 w-3/4" />
                      <Skeleton className="h-10 w-full rounded-md" />
                    </div>
                  </div>
                ))}
              </div>
            ) : showEmptyForCountry ? (
              <div className="text-center py-12 px-4 rounded-lg border border-border bg-muted/30 text-foreground">
                <p className="text-lg font-medium">
                  No tours found for this country in the current catalog.
                </p>
              </div>
            ) : (
              <>
                <CityCard
                  cities={visibleList}
                  noHorizontalPadding
                  cardsWidgetUpdate={cardsWidgetUpdate}
                />
                {showMoreVisible && (
                  <div className="mt-16 text-center">
                    <button
                      type="button"
                      onClick={() => void handleShowMore()}
                      disabled={loadingMore}
                      className="inline-flex h-auto min-h-0 items-center justify-center rounded-[8px] border-[1.5px] border-[#0F172A] bg-white px-6 py-4 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#0F172A] hover:text-white focus:outline-none focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loadingMore ? "Loading…" : "Load more tours"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
