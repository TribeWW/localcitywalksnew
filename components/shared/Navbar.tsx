"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useState } from "react";
import {
  CompassIcon,
  HelpCircleIcon,
  LucideIcon,
  MailIcon,
  MenuIcon,
  XIcon,
} from "lucide-react";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ExploreToursLink,
  NavSearchHomeField,
  NavSearchPhoneButton,
} from "@/components/shared/nav-search/NavSearch";
import { useNavSearch } from "@/components/shared/nav-search/NavSearchContext";
import { cn } from "@/lib/utils";

const LOGO_SRC = "/logo-long-dark.svg";
const SMILO_SRC = "/illustrations/smilo.svg";
/** Mirrors Tailwind's lg breakpoint. */
const NAV_DESKTOP_QUERY = "(min-width: 1024px)";

export type NavbarVariant = "default" | "hero" | "minimal";

interface NavbarProps {
  variant?: NavbarVariant;
  /** Sticky position is opt-in, independent of the visual variant (only the homepage uses it). */
  sticky?: boolean;
  /** Notifies the marketing search provider when the menu sheet opens or closes. */
  onMenuOpenChange?: (open: boolean) => void;
}

/** Homepage (hero variant): scroll distance before the navbar turns white. */
const NAV_SCROLL_THRESHOLD = 24;
/** Full width up to 1920px. Side padding on the 8px grid: 16 / 32 / 48 / 64px. */
const NAV_CONTAINER =
  "mx-auto w-full max-w-[1920px] px-4 md:px-8 lg:px-12 2xl:px-16";
/** Keyboard-only focus ring, shared by every navbar action. */
const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand-dark focus-visible:ring-offset-3";
/** Icon button: 48px on mobile (touch target), 40px from lg. Light grey circle on hover. */
const NAV_ICON_BUTTON = cn(
  "flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full text-brand-dark transition-colors duration-150 hover:bg-pearl-gray lg:size-10",
  FOCUS_RING,
);

type NavItem = { label: string; href: string; icon: LucideIcon };

const EXPLORE: NavItem = {
  label: "Explore tours",
  href: "/explore",
  icon: CompassIcon,
};
const ABOUT: NavItem = {
  label: "About us",
  href: "/about",
  icon: HelpCircleIcon,
};
const CONTACT: NavItem = {
  label: "Contact us",
  href: "/contact",
  icon: MailIcon,
};
const MENU_ITEMS: NavItem[] = [EXPLORE, ABOUT, CONTACT];
const DESKTOP_ICON_ITEMS: NavItem[] = [ABOUT, CONTACT];

/** True once the page has scrolled past the threshold. Only listens when needed. */
function useScrolled(enabled: boolean) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const onScroll = () => setScrolled(window.scrollY > NAV_SCROLL_THRESHOLD);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [enabled]);

  return enabled && scrolled;
}

/** Keeps the 400px home slot. The field itself mounts once the hero search scrolls away. */
function HeroNavSearchSlot() {
  const { heroSearchInView } = useNavSearch();

  return (
    <div className="relative hidden w-full max-w-[400px] flex-1 lg:block">
      {heroSearchInView ? null : (
        <NavSearchHomeField className="relative w-full" />
      )}
    </div>
  );
}

export default function Navbar({
  variant = "default",
  sticky = false,
  onMenuOpenChange,
}: NavbarProps) {
  const pathname = usePathname();
  const isHero = variant === "hero";
  const isMinimal = variant === "minimal";
  const scrolled = useScrolled(isHero || sticky);
  const blended = isHero && !scrolled;
  const [menuOpen, setMenuOpen] = useState(false);
  /** Explore owns search in the discovery bar under lg; avoid a duplicate nav icon. */
  const showPhoneSearch = pathname !== "/explore";

  const setMenuOpenSafe = (next: boolean) => {
    setMenuOpen(next);
    onMenuOpenChange?.(next);
  };

  return (
    <header
      className={cn(
        sticky ? "sticky top-0" : "relative",
        "z-40 w-full border-b font-sans transition-[background-color,border-color,box-shadow] duration-300",
        blended ? "border-transparent bg-hero-sky" : "border-border bg-white",
        sticky && scrolled && "shadow-md",
      )}
    >
      <div
        className={cn(
          NAV_CONTAINER,
          "flex h-nav items-center justify-between gap-2",
        )}
      >
        <Link
          href="/"
          aria-label="LocalCityWalks home"
          className={cn(
            "flex shrink-0 items-center transition-opacity duration-150 hover:opacity-80",
            FOCUS_RING,
          )}
        >
          <Image
            src={LOGO_SRC}
            alt="LocalCityWalks"
            width={173}
            height={40}
            priority
            className="h-8 w-auto"
          />
        </Link>

        {!isMinimal && isHero ? <HeroNavSearchSlot /> : null}

        {!isMinimal && (
          <div className="flex shrink-0 items-center gap-2">
            <ExploreToursLink className="hidden lg:inline-flex" />
            {showPhoneSearch ? <NavSearchPhoneButton /> : null}
            <span
              aria-hidden="true"
              className="hidden h-6 w-px bg-border lg:block"
            />
            <TooltipProvider delayDuration={200}>
              <div className="hidden items-center gap-2 lg:flex">
                {DESKTOP_ICON_ITEMS.map(({ label, href, icon: Icon }) => (
                  <Tooltip key={href}>
                    <TooltipTrigger asChild>
                      <Link
                        href={href}
                        aria-label={label}
                        className={NAV_ICON_BUTTON}
                      >
                        <Icon className="size-6" aria-hidden="true" />
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent
                      side="bottom"
                      sideOffset={8}
                      showArrow={false}
                    >
                      {label}
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            </TooltipProvider>
            <MobileMenu open={menuOpen} onOpenChange={setMenuOpenSafe} />
          </div>
        )}
      </div>
    </header>
  );
}

function MobileMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  useEffect(() => {
    if (!open) return;
    const mql = window.matchMedia(NAV_DESKTOP_QUERY);
    const onChange = () => {
      if (mql.matches) onOpenChange(false);
    };
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [open, onOpenChange]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Open menu"
          className={cn(NAV_ICON_BUTTON, "-mr-2 lg:hidden")}
        >
          <MenuIcon className="size-6" aria-hidden="true" />
        </button>
      </SheetTrigger>

      <SheetContent
        side="right"
        aria-describedby={undefined}
        className="w-full max-w-[480px] gap-0 overflow-hidden border-0 p-0 shadow-lg sm:max-w-[480px] [&>button]:hidden"
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 bottom-16 hidden [@media(min-height:640px)]:block"
        >
          <Image
            src={SMILO_SRC}
            alt=""
            width={200}
            height={200}
            className="-rotate-20"
          />
        </div>

        <div className="relative flex h-nav shrink-0 items-center justify-between border-b border-border bg-white pr-2 pl-4">
          <Image
            src={LOGO_SRC}
            alt="LocalCityWalks"
            width={173}
            height={40}
            className="h-8 w-auto"
          />
          <SheetClose asChild>
            <button
              type="button"
              aria-label="Close menu"
              className={NAV_ICON_BUTTON}
            >
              <XIcon className="size-6" aria-hidden="true" />
            </button>
          </SheetClose>
        </div>

        <nav aria-label="Main" className="relative flex-1 overflow-y-auto p-4">
          <ul className="flex flex-col gap-2">
            {MENU_ITEMS.map(({ label, href, icon: Icon }) => (
              <li key={href}>
                <SheetClose asChild>
                  <Link
                    href={href}
                    className={cn(
                      "flex h-12 items-center gap-4 rounded-lg px-2 text-lg font-medium text-brand-dark transition-colors duration-150 hover:bg-pearl-gray",
                      FOCUS_RING,
                    )}
                  >
                    <Icon className="size-6" aria-hidden="true" />
                    {label}
                  </Link>
                </SheetClose>
              </li>
            ))}
          </ul>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
