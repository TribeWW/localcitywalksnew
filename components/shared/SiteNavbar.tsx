"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/shared/Navbar";

/**
 * Picks the navbar variant for the current page (rendered in the marketing layout).
 * - Homepage: hero, sticky, centre search field.
 * - Explore: default nav with Browse all hidden in search.
 * - Everything else: default nav with search.
 */
export function SiteNavbar() {
  const pathname = usePathname();

  if (pathname === "/") {
    return <Navbar variant="hero" sticky />;
  }

  if (pathname === "/explore") {
    return <Navbar hideBrowseAll />;
  }

  return <Navbar />;
}
