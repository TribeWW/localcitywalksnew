import { describe, expect, it } from "vitest";
import { parseLocalTourPagePath } from "@/lib/search/tour-page-path";

describe("parseLocalTourPagePath", () => {
  it("accepts an ordinary local tour path", () => {
    expect(parseLocalTourPagePath("/tours/toledo/walk-100")).toEqual({
      citySegment: "toledo",
      slugSegment: "walk-100",
      productId: "100",
    });
  });

  it("rejects encoded dot segments", () => {
    expect(parseLocalTourPagePath("/tours/%2e%2e/walk-100")).toBeNull();
    expect(parseLocalTourPagePath("/tours/toledo/%2e%2e-100")).toBeNull();
    expect(parseLocalTourPagePath("/tours/%2e/walk-100")).toBeNull();
  });

  it("rejects malformed percent escapes", () => {
    expect(parseLocalTourPagePath("/tours/toledo/walk-%ZZ-100")).toBeNull();
    expect(parseLocalTourPagePath("/tours/%E0%A4%A/walk-100")).toBeNull();
  });

  it("keeps encoded # and ? in returned segments so href stays a path", () => {
    const withHash = parseLocalTourPagePath("/tours/toledo/walk%23foo-100");
    expect(withHash).toEqual({
      citySegment: "toledo",
      slugSegment: "walk%23foo-100",
      productId: "100",
    });
    expect(`/tours/${withHash!.citySegment}/${withHash!.slugSegment}`).toBe(
      "/tours/toledo/walk%23foo-100",
    );

    const withQuery = parseLocalTourPagePath("/tours/toledo/walk%3Ffoo-100");
    expect(withQuery).toEqual({
      citySegment: "toledo",
      slugSegment: "walk%3Ffoo-100",
      productId: "100",
    });
    expect(`/tours/${withQuery!.citySegment}/${withQuery!.slugSegment}`).toBe(
      "/tours/toledo/walk%3Ffoo-100",
    );
  });
});
