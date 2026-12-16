"use client";

/**
 * Marketing browse shell: shared nav-search provider for the navbar and page
 * surfaces (e.g. Explore filter search).
 */

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { SiteNavbar } from "@/components/shared/SiteNavbar";
import {
  NavSearchCustomTour,
  NavSearchLiveRegion,
  NavSearchPhoneOverlay,
  NavSearchProvider,
} from "@/components/shared/nav-search/NavSearch";

export function MarketingBrowseChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const hideBrowseAll = pathname === "/explore";

  return (
    <NavSearchProvider
      hideBrowseAll={hideBrowseAll}
      menuOpen={menuOpen}
      pathname={pathname}
    >
      <SiteNavbar onMenuOpenChange={setMenuOpen} />
      {children}
      <NavSearchPhoneOverlay />
      <NavSearchLiveRegion />
      <NavSearchCustomTour />
    </NavSearchProvider>
  );
}
