"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/shared/Navbar";

/**
 * Picks the navbar variant for the current page (rendered in the marketing layout).
 * - Homepage: hero, sticky, centre search field.
 * - Everywhere else: default nav; Explore tours is always a link (search lives on
 *   the home field, Explore filter row, and the phone icon).
 */
export function SiteNavbar({
  onMenuOpenChange,
}: {
  onMenuOpenChange?: (open: boolean) => void;
}) {
  const pathname = usePathname();

  if (pathname === "/") {
    return (
      <Navbar variant="hero" sticky onMenuOpenChange={onMenuOpenChange} />
    );
  }

  return <Navbar onMenuOpenChange={onMenuOpenChange} />;
}
