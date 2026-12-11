/**
 * Next.js metadata for the about page.
 */

import type { Metadata } from "next";
import { absoluteUrl } from "@/lib/site";

/** About page `<title>` and Open Graph title. */
export const ABOUT_PAGE_TITLE = "About Us | LocalCityWalks";

/** About page meta description. */
export const ABOUT_PAGE_DESCRIPTION =
  "Meet the team behind LocalCityWalks. We connect travellers with passionate local guides for walking tours that share a city's stories on foot.";

/** About page `<meta name="keywords">`. */
export const ABOUT_PAGE_KEYWORDS = "about localcitywalks";

export const ABOUT_PAGE_URL = absoluteUrl("/about");

const ABOUT_OG_IMAGE_URL = absoluteUrl("/guide.png");

/**
 * Builds Next.js metadata for `/about` including canonical, Open Graph, and Twitter tags.
 */
export function buildAboutPageMetadata(): Metadata {
  return {
    title: ABOUT_PAGE_TITLE,
    description: ABOUT_PAGE_DESCRIPTION,
    keywords: ABOUT_PAGE_KEYWORDS,
    alternates: {
      canonical: ABOUT_PAGE_URL,
    },
    openGraph: {
      title: ABOUT_PAGE_TITLE,
      description: ABOUT_PAGE_DESCRIPTION,
      url: ABOUT_PAGE_URL,
      type: "website",
      siteName: "LocalCityWalks",
      images: [
        {
          url: ABOUT_OG_IMAGE_URL,
          alt: ABOUT_PAGE_TITLE,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: ABOUT_PAGE_TITLE,
      description: ABOUT_PAGE_DESCRIPTION,
      images: [ABOUT_OG_IMAGE_URL],
    },
  };
}
