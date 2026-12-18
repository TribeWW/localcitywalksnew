/**
 * Explore country query helpers (AC-14).
 */

import { describe, expect, it } from "vitest";
import {
  exploreCountryHref,
  parseExploreCountryQuery,
} from "@/lib/explore/country-query";

describe("parseExploreCountryQuery", () => {
  it("accepts one two letter code in any case", () => {
    expect(parseExploreCountryQuery("FR")).toBe("FR");
    expect(parseExploreCountryQuery("fr")).toBe("FR");
    expect(parseExploreCountryQuery(" Es ")).toBe("ES");
  });

  it("builds the explore country address nav search uses", () => {
    expect(exploreCountryHref("fr")).toBe("/explore?country=FR");
    expect(exploreCountryHref(" ES ")).toBe("/explore?country=ES");
    expect(exploreCountryHref("France")).toBe("/explore");
  });

  it("rejects unknown shapes", () => {
    expect(parseExploreCountryQuery(null)).toBeNull();
    expect(parseExploreCountryQuery("")).toBeNull();
    expect(parseExploreCountryQuery("FRA")).toBeNull();
    expect(parseExploreCountryQuery("F")).toBeNull();
    expect(parseExploreCountryQuery("fr,es")).toBeNull();
  });
});
