/**
 * about-page-metadata — unit tests for about page Next.js metadata.
 */

import { describe, expect, it } from "vitest";
import {
  ABOUT_PAGE_DESCRIPTION,
  ABOUT_PAGE_KEYWORDS,
  ABOUT_PAGE_TITLE,
  buildAboutPageMetadata,
} from "@/lib/about/page-metadata";

describe("buildAboutPageMetadata", () => {
  it("uses the about SEO title, description, and keywords", () => {
    expect(ABOUT_PAGE_TITLE).toBe("About Us | LocalCityWalks");
    expect(ABOUT_PAGE_DESCRIPTION).toBe(
      "Meet the team behind LocalCityWalks. We connect travellers with passionate local guides for walking tours that share a city's stories on foot.",
    );
    expect(ABOUT_PAGE_KEYWORDS).toBe("about localcitywalks");
  });

  it("returns title, description, canonical, openGraph, and twitter tags", () => {
    expect(buildAboutPageMetadata()).toEqual({
      title: ABOUT_PAGE_TITLE,
      description: ABOUT_PAGE_DESCRIPTION,
      keywords: ABOUT_PAGE_KEYWORDS,
      alternates: {
        canonical: "https://www.localcitywalks.com/about",
      },
      openGraph: {
        title: ABOUT_PAGE_TITLE,
        description: ABOUT_PAGE_DESCRIPTION,
        url: "https://www.localcitywalks.com/about",
        type: "website",
        siteName: "LocalCityWalks",
        images: [
          {
            url: "https://www.localcitywalks.com/guide.png",
            alt: ABOUT_PAGE_TITLE,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title: ABOUT_PAGE_TITLE,
        description: ABOUT_PAGE_DESCRIPTION,
        images: ["https://www.localcitywalks.com/guide.png"],
      },
    });
  });
});
