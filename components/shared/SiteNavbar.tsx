"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/shared/Navbar";

/**
 * Picks the navbar variant for the current page (rendered once in the root layout).
 * - Homepage: hero, sticky.
 * - Everything else: default, not sticky.
 */
export function SiteNavbar() {
  const pathname = usePathname();

  if (pathname === "/") {
    return <Navbar variant="hero" sticky />;
  }

  return <Navbar />;
}
