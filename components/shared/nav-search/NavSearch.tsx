"use client";

/**
 * Nav search UI pieces (spec 0003). Wrap with `NavSearchProvider`.
 */

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRightIcon, SearchIcon, XIcon } from "lucide-react";
import TourRequestForm from "@/components/forms/TourRequestForm";
import TourRequestModalShell from "@/components/forms/TourRequestModalShell";
import TourRequestSuccessToast from "@/components/forms/TourRequestSuccessToast";
import { Button } from "@/components/ui/button";
import { TextLink } from "@/components/shared/TextLink";
import { NavSearchRows } from "@/components/shared/nav-search/NavSearchRows";
import { destinationOptionId } from "@/components/shared/nav-search/destination-option-id";
import {
  NavSearchProvider,
  useNavSearch,
} from "@/components/shared/nav-search/NavSearchContext";
import { cn } from "@/lib/utils";

/** Selector for tabbable elements inside the phone search focus trap. */
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter(
    (element) => element.tabIndex !== -1 && !element.hasAttribute("disabled"),
  );
}

const FOCUS_RING =
  "outline-none focus-visible:ring-3 focus-visible:ring-brand-dark focus-visible:ring-offset-3";

/** 40px field shell: 1px border grey, 2px brand-dark when focused. */
const FIELD_SHELL =
  "flex h-10 w-full min-w-0 items-center gap-1 rounded-lg bg-white p-1 ring-1 ring-inset ring-border transition-shadow duration-150 focus-within:ring-2 focus-within:ring-brand-dark";
/** Phone full-screen field: always the focused 2px look, 48px tall. */
const FIELD_SHELL_PHONE =
  "flex h-12 w-full min-w-0 items-center gap-1 rounded-lg bg-white p-1 ring-2 ring-inset ring-brand-dark";
const FIELD_INPUT =
  "h-full min-w-0 flex-1 appearance-none border-none bg-transparent p-0 font-sans text-sm text-brand-dark outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden";
const PANEL_DESKTOP =
  "absolute z-50 flex max-h-[min(28rem,calc(100dvh-5rem))] w-[360px] flex-col overflow-hidden rounded-lg border border-border bg-white shadow-lg";
const PANEL_HOME =
  "absolute left-0 z-50 flex max-h-[min(28rem,calc(100dvh-5rem))] w-full flex-col overflow-hidden rounded-lg border border-border bg-white shadow-lg";

const NAV_ICON_BUTTON = cn(
  "flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-brand-dark transition-colors duration-150 hover:bg-section-bg lg:size-10",
  FOCUS_RING,
);
const NAV_TEXT_ACTION = cn(
  "inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border-none bg-transparent px-2 font-sans text-sm font-medium text-brand-dark underline-offset-4 hover:underline",
);

export { NavSearchProvider };

export function NavSearchLiveRegion() {
  const { open, liveMessage } = useNavSearch();
  return (
    <div role="status" aria-live="polite" className="sr-only">
      {open ? liveMessage : ""}
    </div>
  );
}

export function NavSearchCustomTour() {
  const {
    customTourOpen,
    closeCustomTour,
    showSuccessToast,
    setShowSuccessToast,
  } = useNavSearch();

  return (
    <>
      <TourRequestModalShell
        open={customTourOpen}
        onClose={closeCustomTour}
        titleId="nav-search-tour-title"
      >
        <TourRequestForm
          lockCity={false}
          initialCity=""
          titleId="nav-search-tour-title"
          onClose={closeCustomTour}
          onSuccess={() => {
            setShowSuccessToast(true);
            closeCustomTour();
          }}
          presentation="modal"
          elevatedLayer
        />
      </TourRequestModalShell>
      {showSuccessToast ? (
        <TourRequestSuccessToast onDismiss={() => setShowSuccessToast(false)} />
      ) : null}
    </>
  );
}

/** Hero field: 48px on small screens, 56px from lg. Nav stays 40px. */
const HERO_FIELD_SHELL = "h-12 p-1 lg:h-14 lg:p-2";
const HERO_FIELD_INPUT = "pl-3 text-base lg:pl-2";

export function NavSearchHomeField({
  className,
  inputId = "nav-search-home-input",
  active = true,
  shellClassName,
  appearance = "nav",
}: {
  className?: string;
  inputId?: string;
  /** False while another field owns the shared panel (the hero field, until it scrolls away). */
  active?: boolean;
  shellClassName?: string;
  /** Hero matches the homepage mockup field. Nav stays the compact 40px field. */
  appearance?: "nav" | "hero";
}) {
  const {
    open,
    triggerKind,
    query,
    setQuery,
    listId,
    activeOptionId,
    panelAbove,
    desktopPanelRef,
    assignHomeInput,
    assignDesktopAnchor,
    openPanel,
    onFieldKeyDown,
    suppressHomeOpenUntilGesture,
    setSuppressHomeOpenUntilGesture,
  } = useNavSearch();
  const homeOpen = active && open && triggerKind === "homeField";
  const isHero = appearance === "hero";

  const openHome = () => {
    if (suppressHomeOpenUntilGesture) {
      setSuppressHomeOpenUntilGesture(false);
    }
    if (!homeOpen) void openPanel("homeField");
  };

  return (
    <div
      ref={active ? assignDesktopAnchor : undefined}
      inert={active ? undefined : true}
      className={
        className ?? "relative hidden w-full max-w-[400px] flex-1 lg:block"
      }
    >
      <label className="sr-only" htmlFor={inputId}>
        Search cities and countries
      </label>
      <div className={cn(FIELD_SHELL, isHero && HERO_FIELD_SHELL, shellClassName)}>
        <input
          ref={active ? assignHomeInput : undefined}
          id={inputId}
          type="search"
          role="combobox"
          aria-expanded={homeOpen}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeOptionId}
          aria-label="Search cities and countries"
          placeholder="Search for a city or country"
          value={query}
          autoComplete="off"
          spellCheck={false}
          className={cn(FIELD_INPUT, isHero ? HERO_FIELD_INPUT : "pl-3")}
          onChange={(event) => {
            setSuppressHomeOpenUntilGesture(false);
            setQuery(event.target.value);
            if (!homeOpen) void openPanel("homeField");
          }}
          onClick={openHome}
          onKeyDown={(event) => {
            if (
              suppressHomeOpenUntilGesture &&
              (event.key === "ArrowDown" ||
                (event.key.length === 1 && !event.metaKey && !event.ctrlKey))
            ) {
              setSuppressHomeOpenUntilGesture(false);
            }
            onFieldKeyDown(event, "homeField");
          }}
        />
        {isHero && query ? (
          <Button
            type="button"
            variant="subtle"
            size="icon-sm"
            aria-label="Clear search"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setQuery("")}
          >
            <XIcon aria-hidden="true" />
          </Button>
        ) : null}
        {isHero ? (
          <>
            <Button
              type="button"
              variant="primary"
              size="icon"
              className="lg:hidden"
              aria-label="Search"
              onMouseDown={(event) => event.preventDefault()}
              onClick={openHome}
            >
              <SearchIcon aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="primary"
              size="default"
              className="hidden lg:inline-flex"
              onMouseDown={(event) => event.preventDefault()}
              onClick={openHome}
            >
              Search
            </Button>
          </>
        ) : null}
      </div>
      {homeOpen ? (
        <div
          ref={desktopPanelRef}
          className={cn(
            PANEL_HOME,
            panelAbove ? "bottom-[calc(100%+8px)]" : "top-[calc(100%+8px)]",
          )}
        >
          <NavSearchPanelBody />
        </div>
      ) : null}
    </div>
  );
}

/**
 * Homepage hero field. Same panel as the nav field. The nav slot stays empty
 * until this field scrolls out of view.
 */
export function NavSearchHeroField() {
  const anchorRef = useRef<HTMLDivElement>(null);
  const { heroSearchInView, setHeroSearchInView } = useNavSearch();

  useEffect(() => {
    const node = anchorRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setHeroSearchInView(entry.isIntersecting);
      },
      { rootMargin: "-64px 0px 0px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [setHeroSearchInView]);

  return (
    <div ref={anchorRef} data-hero-search className="w-full">
      <NavSearchHomeField
        active={heroSearchInView}
        className="relative w-full"
        inputId="hero-search-input"
        appearance="hero"
        shellClassName="shadow-lg"
      />
    </div>
  );
}

/**
 * Compact search field for the Explore filter row (desktop).
 * Opens the shared destination panel; Browse all stays hidden on Explore.
 */
export function NavSearchExploreFilterField({
  className,
}: {
  className?: string;
}) {
  const {
    open,
    triggerKind,
    query,
    setQuery,
    listId,
    activeOptionId,
    panelAbove,
    desktopPanelRef,
    assignHomeInput,
    assignDesktopAnchor,
    openPanel,
    onFieldKeyDown,
    suppressHomeOpenUntilGesture,
    setSuppressHomeOpenUntilGesture,
  } = useNavSearch();
  const exploreOpen = open && triggerKind === "explore";

  return (
    <div
      ref={assignDesktopAnchor}
      className={cn("relative hidden w-full lg:block", className)}
    >
      <label className="sr-only" htmlFor="explore-filter-search-input">
        Search cities and countries
      </label>
      <div className={FIELD_SHELL}>
        <span
          aria-hidden
          className="flex shrink-0 pl-2 pr-0.5 text-muted-foreground"
        >
          <SearchIcon className="size-4" />
        </span>
        <input
          ref={assignHomeInput}
          id="explore-filter-search-input"
          type="search"
          role="combobox"
          aria-expanded={exploreOpen}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeOptionId}
          aria-label="Search cities and countries"
          placeholder="Search for a city or country"
          value={query}
          autoComplete="off"
          spellCheck={false}
          className={cn(FIELD_INPUT, "pr-2")}
          onChange={(event) => {
            setSuppressHomeOpenUntilGesture(false);
            setQuery(event.target.value);
            if (!exploreOpen) void openPanel("explore");
          }}
          onClick={() => {
            if (suppressHomeOpenUntilGesture) {
              setSuppressHomeOpenUntilGesture(false);
            }
            if (!exploreOpen) void openPanel("explore");
          }}
          onKeyDown={(event) => {
            if (
              suppressHomeOpenUntilGesture &&
              (event.key === "ArrowDown" ||
                (event.key.length === 1 && !event.metaKey && !event.ctrlKey))
            ) {
              setSuppressHomeOpenUntilGesture(false);
            }
            onFieldKeyDown(event, "explore");
          }}
        />
      </div>
      {exploreOpen ? (
        <div
          ref={desktopPanelRef}
          className={cn(
            PANEL_DESKTOP,
            "right-0",
            panelAbove ? "bottom-[calc(100%+8px)]" : "top-[calc(100%+8px)]",
          )}
        >
          <NavSearchPanelBody />
        </div>
      ) : null}
    </div>
  );
}

function useNavSearchPhoneTrigger() {
  const { open, triggerKind, phoneBtnRef, openPanel, closePanel } =
    useNavSearch();
  const phoneOpen = open && triggerKind === "phoneIcon";

  return {
    phoneBtnRef,
    phoneOpen,
    onClick: () => {
      if (phoneOpen) {
        closePanel({ restoreFocus: false });
      } else {
        void openPanel("phoneIcon");
      }
    },
  };
}

export function NavSearchPhoneButton() {
  const { phoneBtnRef, phoneOpen, onClick } = useNavSearchPhoneTrigger();

  return (
    <button
      ref={phoneBtnRef}
      type="button"
      aria-label="Search cities and countries"
      aria-expanded={phoneOpen}
      className={cn(NAV_ICON_BUTTON, "lg:hidden")}
      onClick={onClick}
    >
      <SearchIcon className="size-6" aria-hidden />
    </button>
  );
}

/**
 * Explore discovery-bar search trigger (under 1024px).
 * Same phone overlay as {@link NavSearchPhoneButton}; owns `phoneBtnRef` for
 * focus restore. Pair with hiding the nav phone button on `/explore`.
 */
export function NavSearchExplorePhoneButton() {
  const { phoneBtnRef, phoneOpen, onClick } = useNavSearchPhoneTrigger();

  return (
    <button
      ref={phoneBtnRef}
      type="button"
      aria-label="Search cities and countries"
      aria-expanded={phoneOpen}
      className="flex h-12 w-full flex-1 items-center justify-center gap-2 rounded-lg border-[1.5px] border-border bg-white text-sm font-normal text-brand-dark transition-colors duration-150 hover:border-brand-dark md:ml-auto md:w-12 md:flex-none md:rounded-full md:border-0 md:bg-transparent md:hover:bg-section-bg lg:hidden"
      onClick={onClick}
    >
      <SearchIcon className="size-4 md:size-6" aria-hidden />
      <span className="md:hidden">Search</span>
    </button>
  );
}

export function NavSearchPhoneOverlay() {
  const {
    open,
    triggerKind,
    query,
    setQuery,
    listId,
    activeOptionId,
    phoneInputRef,
    hideBrowseAll,
    closePanel,
    onFieldKeyDown,
  } = useNavSearch();
  const dialogRef = useRef<HTMLDivElement>(null);
  const phoneOpen = open && triggerKind === "phoneIcon";

  useEffect(() => {
    if (!phoneOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (event.defaultPrevented) return;
        event.preventDefault();
        closePanel({ restoreFocus: true });
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) {
        return;
      }

      const focusable = getFocusableElements(dialogRef.current);
      if (focusable.length === 0) {
        return;
      }

      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey) {
        if (active === first || !dialogRef.current.contains(active)) {
          event.preventDefault();
          last.focus();
        }
        return;
      }

      if (active === last || !dialogRef.current.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [phoneOpen, closePanel]);

  if (!phoneOpen) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Search"
      className="fixed inset-0 z-50 flex flex-col bg-white lg:hidden"
    >
      <div className="flex h-nav shrink-0 items-center justify-between border-b border-border px-4">
        <h2 className="text-lg font-semibold text-brand-dark">Search</h2>
        <button
          type="button"
          aria-label="Close search"
          className={NAV_ICON_BUTTON}
          onClick={() => closePanel({ restoreFocus: true })}
        >
          <XIcon className="size-6" aria-hidden />
        </button>
      </div>
      <div className="shrink-0 px-4 pt-4 pb-2">
        <label className="sr-only" htmlFor="nav-search-phone-input">
          Search cities and countries
        </label>
        <div className={FIELD_SHELL_PHONE}>
          <span
            aria-hidden
            className="flex shrink-0 pl-3 pr-1 text-muted-foreground"
          >
            <SearchIcon className="size-4" />
          </span>
          <input
            ref={phoneInputRef}
            id="nav-search-phone-input"
            type="search"
            role="combobox"
            aria-expanded={true}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={activeOptionId}
            aria-label="Search cities and countries"
            placeholder="Search for a city or country"
            value={query}
            autoComplete="off"
            spellCheck={false}
            className={cn(FIELD_INPUT, "text-base")}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => onFieldKeyDown(event, "phoneIcon")}
          />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <NavSearchPanelBody hideBrowseFooter />
      </div>
      {!hideBrowseAll ? (
        <div className="shrink-0 border-t border-border bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button
            asChild
            variant="secondary-outline"
            size="lg"
            className="w-full"
          >
            <Link
              href="/explore"
              onClick={() => closePanel({ restoreFocus: false })}
            >
              Browse all walking tours
            </Link>
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function NavSearchPanelBody({
  hideBrowseFooter = false,
}: {
  hideBrowseFooter?: boolean;
}) {
  const {
    mode,
    matched,
    suggestionRows,
    activeIndex,
    setActiveIndex,
    listId,
    hideBrowseAll,
    chooseRow,
    closePanel,
    openCustomTour,
  } = useNavSearch();

  const suggestionsLabelId = `${listId}-label`;
  const showBrowse = !hideBrowseAll && !hideBrowseFooter;

  return (
    <div className="flex min-h-0 flex-auto flex-col">
      <div
        data-search-results-scroll
        className="min-h-0 flex-auto overflow-y-auto"
      >
        {mode === "loading" ? (
          <p className="m-0 px-4 py-6 text-sm text-muted-foreground">
            Loading destinations.
          </p>
        ) : null}

        {mode === "error" ? (
          <p className="m-0 px-4 py-6 text-sm text-muted-foreground">
            Destinations could not be loaded.
          </p>
        ) : null}

        {mode === "suggestions" ? (
          <div className="pt-2">
            <p
              id={suggestionsLabelId}
              className="m-0 px-4 py-2 text-xs font-normal text-muted-foreground"
            >
              Explore destinations
            </p>
            {suggestionRows.length > 0 ? (
              <div
                onMouseMove={(event) => {
                  const option = (event.target as HTMLElement).closest(
                    '[role="option"]',
                  );
                  if (!option) return;
                  const index = suggestionRows.findIndex(
                    (row) => destinationOptionId(row) === option.id,
                  );
                  if (index >= 0) setActiveIndex(index);
                }}
              >
                <NavSearchRows
                  rows={suggestionRows}
                  activeIndex={activeIndex}
                  listId={listId}
                  onChoose={chooseRow}
                  labelledBy={suggestionsLabelId}
                />
              </div>
            ) : null}
          </div>
        ) : null}

        {mode === "results" ? (
          <div
            onMouseMove={(event) => {
              const option = (event.target as HTMLElement).closest(
                '[role="option"]',
              );
              if (!option) return;
              const index = matched.findIndex(
                (row) => destinationOptionId(row.row) === option.id,
              );
              if (index >= 0) setActiveIndex(index);
            }}
          >
            <NavSearchRows
              rows={matched}
              activeIndex={activeIndex}
              listId={listId}
              onChoose={chooseRow}
              matched
              listLabel="Search results"
            />
          </div>
        ) : null}

        {mode === "empty" ? (
          <div className="p-4" role="status">
            <p className="m-0 mb-2 text-sm font-semibold text-brand-dark">
              No matches found
            </p>
            <p className="m-0 text-sm leading-relaxed text-muted-foreground">
              Try searching for another city or country.
            </p>
            <div className="mt-4 flex flex-col items-start gap-1">
              <p className="m-0 text-sm leading-relaxed text-muted-foreground">
                Still can&apos;t find your destination?
              </p>
              <TextLink
                size="sm"
                href="#"
                onClick={(event) => {
                  event.preventDefault();
                  openCustomTour();
                }}
              >
                Request a custom tour
              </TextLink>
            </div>
          </div>
        ) : null}
      </div>

      {showBrowse ? (
        <Link
          href="/explore"
          className={cn(
            "flex h-12 shrink-0 items-center justify-between gap-2 border-t border-border px-4 text-sm font-medium text-brand-dark no-underline transition-colors duration-150 hover:bg-section-bg",
            FOCUS_RING,
          )}
          onClick={() => closePanel({ restoreFocus: false })}
        >
          <span>Browse all walking tours</span>
          <ArrowRightIcon className="size-4" aria-hidden />
        </Link>
      ) : null}
    </div>
  );
}

/** Home page Explore tours link (not a search trigger). */
export function ExploreToursLink({ className }: { className?: string }) {
  return (
    <Link href="/explore" className={cn(NAV_TEXT_ACTION, className)}>
      Explore tours
    </Link>
  );
}
