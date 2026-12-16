/**
 * matchDestinations — ranks, tie breaks, bold ranges, empty query (AC-7, AC-10, AC-15).
 */

import { describe, expect, it } from "vitest";
import { matchDestinations } from "@/lib/search/match-destinations";
import { isEmptySearchQuery } from "@/lib/search/simplify-for-search";
import type { SearchDestinationRow } from "@/lib/search/types";

const france: SearchDestinationRow = {
  kind: "country",
  name: "France",
  countryCode: "FR",
  cityCount: 3,
  href: "/explore?country=FR",
};

const frankfurt: SearchDestinationRow = {
  kind: "city",
  citySlug: "frankfurt",
  name: "Frankfurt",
  countryName: "Germany",
  countryCode: "DE",
  href: "/tours/frankfurt/walk-1",
};

const frCity: SearchDestinationRow = {
  kind: "city",
  citySlug: "fr",
  name: "Fr",
  countryName: "France",
  countryCode: "FR",
  href: "/tours/fr/walk-1",
};

const bordeaux: SearchDestinationRow = {
  kind: "city",
  citySlug: "bordeaux",
  name: "Bordeaux",
  countryName: "France",
  countryCode: "FR",
  href: "/tours/bordeaux/walk-1",
};

const goerlitz: SearchDestinationRow = {
  kind: "city",
  citySlug: "goerlitz",
  name: "Görlitz",
  countryName: "Germany",
  countryCode: "DE",
  href: "/tours/goerlitz/walk-1",
};

const strasse: SearchDestinationRow = {
  kind: "city",
  citySlug: "strasse",
  name: "Straße",
  countryName: "Germany",
  countryCode: "DE",
  href: "/tours/strasse/walk-1",
};

const saintMalo: SearchDestinationRow = {
  kind: "city",
  citySlug: "saint-malo",
  name: "Saint-Malo",
  countryName: "France",
  countryCode: "FR",
  href: "/tours/saint-malo/walk-1",
};

const sevilla: SearchDestinationRow = {
  kind: "city",
  citySlug: "sevilla",
  name: "Sevilla",
  countryName: "Spain",
  countryCode: "ES",
  href: "/tours/sevilla/walk-1",
};

const muenchen: SearchDestinationRow = {
  kind: "city",
  citySlug: "muenchen",
  name: "München",
  countryName: "Germany",
  countryCode: "DE",
  href: "/tours/muenchen/walk-1",
};

describe("isEmptySearchQuery", () => {
  it("treats spaces, punctuation, and zero-width characters as empty", () => {
    expect(isEmptySearchQuery("")).toBe(true);
    expect(isEmptySearchQuery("   ")).toBe(true);
    expect(isEmptySearchQuery("---")).toBe(true);
    expect(isEmptySearchQuery("\u200B\u200C")).toBe(true);
  });
});

describe("matchDestinations", () => {
  it("returns no rows for an empty simplified query (AC-15)", () => {
    expect(matchDestinations([bordeaux], "   ")).toEqual([]);
  });

  it("ranks fr: exact Fr, then France before Frankfurt at prefix", () => {
    const rows = matchDestinations(
      [frankfurt, france, frCity],
      "fr",
    );
    expect(rows.map((r) => r.row.name)).toEqual([
      "Fr",
      "France",
      "Frankfurt",
    ]);
    expect(rows[0].rank).toBe(1);
    expect(rows[1].rank).toBe(2);
    expect(rows[2].rank).toBe(2);
  });

  it("matches saint malo to Saint-Malo as exact with full name bold", () => {
    const rows = matchDestinations([saintMalo], "saint malo");
    expect(rows).toHaveLength(1);
    expect(rows[0].rank).toBe(1);
    expect(rows[0].boldRange).toEqual({ start: 0, end: "Saint-Malo".length });
  });

  it("matches gorlitz and goerlitz; only plain spelling bolds", () => {
    const plain = matchDestinations([goerlitz], "gorlitz");
    expect(plain).toHaveLength(1);
    expect(plain[0].rank).toBe(1);
    expect(plain[0].boldRange).toEqual({ start: 0, end: "Görlitz".length });

    const expanded = matchDestinations([goerlitz], "goerlitz");
    expect(expanded).toHaveLength(1);
    expect(expanded[0].rank).toBe(1);
    expect(expanded[0].boldRange).toBeNull();
  });

  it("matches strasse to Straße with one character for ß", () => {
    const rows = matchDestinations([strasse], "strasse");
    expect(rows).toHaveLength(1);
    expect(rows[0].rank).toBe(1);
    expect(rows[0].boldRange).toEqual({ start: 0, end: "Straße".length });
  });

  it("rejects ux and accepts deaux as contains with bold", () => {
    expect(matchDestinations([bordeaux], "ux")).toEqual([]);
    const rows = matchDestinations([bordeaux], "deaux");
    expect(rows).toHaveLength(1);
    expect(rows[0].rank).toBe(4);
    expect(rows[0].boldRange).toEqual({ start: 3, end: 8 });
  });

  it("does not match seville to Sevilla or bordaux to Bordeaux", () => {
    expect(matchDestinations([sevilla], "seville")).toEqual([]);
    expect(matchDestinations([bordeaux], "bordaux")).toEqual([]);
  });

  it("skips bold when only the umlaut expansion matches (muenchen)", () => {
    const rows = matchDestinations([muenchen], "muenchen");
    expect(rows).toHaveLength(1);
    expect(rows[0].boldRange).toBeNull();
  });

  it("caps at eight rows with a stable order for tied ranks", () => {
    const tied: SearchDestinationRow[] = Array.from({ length: 9 }, (_, i) => ({
      kind: "city" as const,
      citySlug: `city-${i}`,
      name: `Alpha${i}`,
      countryName: "France",
      countryCode: "FR",
      href: `/tours/city-${i}/walk-1`,
    }));
    // Shuffle input order.
    const shuffled = [
      tied[5],
      tied[1],
      tied[8],
      tied[0],
      tied[3],
      tied[7],
      tied[2],
      tied[6],
      tied[4],
    ];
    const rows = matchDestinations(shuffled, "alpha");
    expect(rows).toHaveLength(8);
    expect(rows.map((r) => r.row.name)).toEqual([
      "Alpha0",
      "Alpha1",
      "Alpha2",
      "Alpha3",
      "Alpha4",
      "Alpha5",
      "Alpha6",
      "Alpha7",
    ]);
  });

  it("lists countries before cities at the same rank", () => {
    const cityFrance: SearchDestinationRow = {
      kind: "city",
      citySlug: "france-city",
      name: "France",
      countryName: "Belgium",
      countryCode: "BE",
      href: "/tours/france-city/walk-1",
    };
    const rows = matchDestinations([cityFrance, france], "france");
    expect(rows.map((r) => r.row.kind)).toEqual(["country", "city"]);
  });
});
