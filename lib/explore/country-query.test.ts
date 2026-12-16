/**
 * Explore country query helpers (AC-14).
 */

import { describe, expect, it } from "vitest";
import { parseExploreCountryQuery } from "@/lib/explore/country-query";

describe("parseExploreCountryQuery", () => {
  it("accepts one two letter code in any case", () => {
    expect(parseExploreCountryQuery("FR")).toBe("FR");
    expect(parseExploreCountryQuery("fr")).toBe("FR");
    expect(parseExploreCountryQuery(" Es ")).toBe("ES");
  });

  it("rejects unknown shapes", () => {
    expect(parseExploreCountryQuery(null)).toBeNull();
    expect(parseExploreCountryQuery("")).toBeNull();
    expect(parseExploreCountryQuery("FRA")).toBeNull();
    expect(parseExploreCountryQuery("F")).toBeNull();
    expect(parseExploreCountryQuery("fr,es")).toBeNull();
  });
});
