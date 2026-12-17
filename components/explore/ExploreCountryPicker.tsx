"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

/** Catalog country option for the explore multi-select picker. */
export type ExploreCountryOption = {
  countryCode: string;
  country: string;
  /** Optional Sanity `flagIcon` asset URL for the circular flag glyph. */
  flagIconUrl?: string | null;
};

export type ExploreCountryPickerProps = {
  /** Full catalog country list (checkbox options; no search). */
  countries: ExploreCountryOption[];
  /** Currently selected ISO2 country codes. */
  selectedCountryCodes: string[];
  /** Disables the trigger while filters/sort are loading. */
  disabled?: boolean;
  resultCount?: number;
  /** Optional wrapper className (layout differs on mobile vs desktop). */
  className?: string;
  /** DOM id for the dropdown panel (`aria-controls`). */
  menuId?: string;
  /** Toggle one country in the multi-select selection. */
  onToggleCountry: (countryCode: string) => void;
  /** Clear all selected countries (shown inside the open menu). */
  onClear: () => void;
};

/**
 * Circular flag glyph for a country option.
 *
 * Renders a Sanity SVG/image URL when present; otherwise a muted placeholder
 * matching the design-brief empty-flag treatment.
 *
 * @param flagIconUrl - Optional Sanity flag asset URL
 * @param country - Country display name (used only for img alt fallback context)
 */
function CountryFlagGlyph({
  flagIconUrl,
  country,
}: {
  flagIconUrl?: string | null;
  country: string;
}) {
  if (flagIconUrl) {
    return (
      // Decorative; option already has an accessible name via aria-label
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={flagIconUrl}
        alt=""
        width={18}
        height={18}
        aria-hidden
        className="size-[18px] shrink-0 rounded-full object-cover ring-1 ring-grapes/14"
        data-country={country}
      />
    );
  }

  return (
    <span
      aria-hidden
      className="size-[18px] shrink-0 rounded-full border border-border bg-pearl-gray"
    />
  );
}

/**
 * Multi-select country picker for the explore catalog filters.
 *
 * Trigger labelled **All countries**, checkbox list with optional flags,
 * footer with selection count + Clear all, close on outside click / Escape.
 * No search field. Shared by mobile and desktop layouts.
 *
 * @param props - Countries, selection, callbacks, and optional layout classes
 * @returns Country picker trigger + dropdown panel
 */
export default function ExploreCountryPicker({
  countries,
  selectedCountryCodes,
  disabled = false,
  resultCount,
  className,
  menuId = "explore-country-menu",
  onToggleCountry,
  onClear,
}: ExploreCountryPickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const selectedCount = selectedCountryCodes.length;
  const hasSelection = selectedCount > 0;

  const [mobile, setMobile] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const sync = () => setMobile(!media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!open || !mobile) return;
    const dialog = dialogRef.current;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.showModal();
    return () => {
      dialog?.close();
      document.body.style.overflow = previous;
    };
  }, [open, mobile]);

  useEffect(() => {
    if (!open || mobile) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (!rootRef.current) return;
      const target = event.target as Node;
      if (!rootRef.current.contains(target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        triggerRef.current?.focus();
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, mobile]);

  /** Close the native dialog while it is still mounted, then drop React open state. */
  const dismissMobileDialog = () => {
    dialogRef.current?.close();
    setOpen(false);
  };

  const options =
    open &&
    [...countries]
      .sort((a, b) => a.country.localeCompare(b.country, "en"))
      .map(({ countryCode, country, flagIconUrl }) => {
        const checked = selectedCountryCodes.includes(countryCode);
        return (
          <button
            key={countryCode}
            type="button"
            role="checkbox"
            aria-label={`Country option ${country}`}
            aria-checked={checked}
            aria-disabled={disabled}
            onClick={() => !disabled && onToggleCountry(countryCode)}
            className={`flex min-h-12 min-w-0 w-full cursor-pointer items-center gap-2 px-4 py-2 text-left text-sm font-normal text-brand-dark hover:bg-section-bg md:min-h-0 md:gap-3 ${checked ? "bg-section-bg" : "bg-white"}`}
          >
            <span
              aria-hidden
              className={`inline-flex size-4 shrink-0 items-center justify-center rounded border-[1.5px] ${checked ? "border-brand-dark bg-brand-dark" : "border-border bg-white"}`}
            >
              {checked && (
                <Check className="size-3 text-white" strokeWidth={3} />
              )}
            </span>
            <CountryFlagGlyph flagIconUrl={flagIconUrl} country={country} />
            <span className="min-w-0 break-words">{country}</span>
          </button>
        );
      });
  const instruction = (
    <p className="px-4 py-2 text-xs text-muted-foreground">
      Select one or more countries
    </p>
  );
  const summary = hasSelection && (
    <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-white px-4 py-2 text-xs text-muted-foreground">
      <span>
        {selectedCount} {selectedCount === 1 ? "country" : "countries"} selected
      </span>
      <button
        type="button"
        disabled={disabled}
        onClick={onClear}
        className="cursor-pointer underline underline-offset-2 hover:text-brand-dark"
      >
        Clear all
      </button>
    </div>
  );

  return (
    <div
      ref={rootRef}
      className={`relative w-full md:w-auto md:shrink-0 ${className ?? ""}`}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        disabled={disabled}
        aria-expanded={open}
        aria-controls={menuId}
        ref={triggerRef}
        aria-haspopup={mobile ? "dialog" : undefined}
        className={`flex h-12 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border-[1.5px] bg-white text-sm font-normal text-brand-dark transition-colors duration-150 hover:border-brand-dark disabled:opacity-50 md:-mb-px md:h-auto md:w-auto md:py-4 md:rounded-none md:border-0 md:border-b-2 md:bg-transparent ${
          hasSelection
            ? "border-brand-dark md:border-brand-primary"
            : "border-border md:border-transparent md:text-muted-foreground md:hover:border-transparent md:hover:text-brand-dark"
        }`}
      >
        <span className="grid text-left tabular-nums">
          <span
            aria-hidden="true"
            className="invisible col-start-1 row-start-1 hidden md:block"
          >
            All countries ({Math.max(countries.length, selectedCount)})
          </span>

          <span className="col-start-1 row-start-1">
            All countries{hasSelection ? ` (${selectedCount})` : ""}
          </span>
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-brand-dark md:text-muted-foreground transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden
        />
      </button>
      {open &&
        (mobile ? (
          <dialog
            ref={dialogRef}
            id={menuId}
            aria-label="All countries"
            onCancel={dismissMobileDialog}
            className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-white p-0 text-brand-dark open:flex open:flex-col"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-border p-4">
              <h2 className="text-lg font-semibold">All countries</h2>
              <button
                type="button"
                aria-label="Close country filter"
                onClick={dismissMobileDialog}
                className="size-10 text-2xl"
              >
                ×
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-2 pb-4">
              {instruction}
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,max(50%,11rem)),1fr))]">
                {options}
              </div>
            </div>
            {summary}
            <div className="shrink-0 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                disabled={disabled}
                onClick={dismissMobileDialog}
                className="h-12 w-full rounded-lg border-[1.5px] border-brand-dark font-medium disabled:opacity-50"
              >
                {disabled
                  ? "Updating…"
                  : resultCount == null
                    ? "Show tours"
                    : `Show ${resultCount} ${resultCount === 1 ? "tour" : "tours"}`}
              </button>
            </div>
          </dialog>
        ) : (
          <div
            id={menuId}
            role="group"
            aria-label="Filter by country"
            className="absolute left-0 top-[calc(100%+1px)] z-40 flex max-h-[min(60dvh,32rem)] w-[min(42rem,calc(100vw-4rem))] flex-col overflow-hidden rounded-lg border border-border bg-white pt-2 shadow-lg"
          >
            {instruction}
            <div
              className="grid min-h-0 grid-flow-col grid-cols-3 overflow-y-auto overscroll-contain pb-4"
              style={{
                gridTemplateRows: `repeat(${Math.max(1, Math.ceil(countries.length / 3))}, auto)`,
              }}
            >
              {options}
            </div>
            {summary}
          </div>
        ))}
    </div>
  );
}
