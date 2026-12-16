"use client";

import Link from "next/link";
import { GlobeIcon, MapPinIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { destinationOptionId } from "@/components/shared/nav-search/destination-option-id";
import type { MatchedDestination } from "@/lib/search/types";
import type { SearchCityRow, SearchDestinationRow } from "@/lib/search/types";

function boldName(
  name: string,
  boldRange: { start: number; end: number } | null,
) {
  if (!boldRange || boldRange.start >= boldRange.end) {
    return name;
  }
  const { start, end } = boldRange;
  return (
    <>
      {name.slice(0, start)}
      <span className="font-semibold">{name.slice(start, end)}</span>
      {name.slice(end)}
    </>
  );
}

function subtitleFor(row: SearchDestinationRow): string {
  if (row.kind === "city") {
    return `City in ${row.countryName}`;
  }
  return row.cityCount === 1 ? "1 city" : `${row.cityCount} cities`;
}

type NavSearchRowsProps = {
  rows: Array<SearchDestinationRow | MatchedDestination>;
  activeIndex: number;
  listId: string;
  onChoose: (row: SearchDestinationRow) => void;
  /** When true, rows are matched results with optional bold ranges. */
  matched?: boolean;
  labelledBy?: string;
  listLabel?: string;
};

export function NavSearchRows({
  rows,
  activeIndex,
  listId,
  onChoose,
  matched = false,
  labelledBy,
  listLabel,
}: NavSearchRowsProps) {
  return (
    <ul
      id={listId}
      role="listbox"
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : listLabel}
      className="m-0 list-none px-0 py-2"
    >
      {rows.map((entry, index) => {
        const row = matched
          ? (entry as MatchedDestination).row
          : (entry as SearchDestinationRow);
        const boldRange = matched
          ? (entry as MatchedDestination).boldRange
          : null;
        const id = destinationOptionId(row);
        const active = index === activeIndex;

        return (
          <li key={id} role="presentation">
            <Link
              id={id}
              role="option"
              aria-selected={active}
              href={row.href}
              tabIndex={-1}
              className={cn(
                "flex cursor-pointer items-center gap-4 px-4 py-2 text-left transition-colors duration-150",
                active ? "bg-section-bg" : "bg-white",
              )}
              onClick={(event) => {
                if (
                  event.defaultPrevented ||
                  event.button !== 0 ||
                  event.metaKey ||
                  event.altKey ||
                  event.ctrlKey ||
                  event.shiftKey
                ) {
                  return;
                }
                event.preventDefault();
                onChoose(row);
              }}
            >
              <span
                aria-hidden
                className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-section-bg text-brand-dark"
              >
                {row.kind === "country" ? (
                  <GlobeIcon className="size-4" />
                ) : (
                  <MapPinIcon className="size-4" />
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm text-brand-dark">
                  {boldName(row.name, boldRange)}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {subtitleFor(row)}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function suggestionRowsFromSlugs(
  slugs: string[],
  cities: SearchCityRow[],
): SearchCityRow[] {
  const bySlug = new Map(
    cities.map((city) => [city.citySlug.toLowerCase(), city]),
  );
  const rows: SearchCityRow[] = [];
  for (const slug of slugs) {
    const row = bySlug.get(slug.toLowerCase());
    if (row) rows.push(row);
  }
  return rows;
}
