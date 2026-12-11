"use client";

import Image from "next/image";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { HelpCircleIcon, MailIcon, MenuIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

// Keep CTA on a guaranteed-safe route.
const BROWSE_HREF = "/explore";
const ABOUT_HREF = "/about";
const CONTACT_HREF = "/contact";

const iconLinkClassName = cn(
  "rounded-full p-2 text-grapes transition-all",
  "hover:bg-pearl-gray hover:text-tangerine",
);

const iconTooltipContentClassName = "bg-pearl-gray text-nightsky";

interface NavbarProps {
  variant?: "full" | "minimal";
  /**
   * When false, the bar does not stick on its own (parent chrome owns sticky).
   * Defaults to true for checkout / 404 and other standalone uses.
   */
  sticky?: boolean;
}

export default function Navbar({
  variant = "full",
  sticky = true,
}: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const isFull = variant === "full";

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const browseClassName = cn(
    "h-9 px-4 rounded-md text-sm font-semibold flex items-center justify-center bg-tangerine text-white",
    "hover:bg-grapefruit whitespace-nowrap transition-colors duration-200",
  );

  return (
    <header className="relative z-40 w-full font-sans">
      <div
        className={cn(
          "w-full border-b border-border bg-white transition-all duration-300",
          sticky && "sticky top-0",
          isScrolled && "shadow-[0px_4px_4px_rgba(0,0,0,0.05)]",
        )}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-8 xl:px-0">
          <div className="flex flex-shrink-0 items-center gap-4">
            {isFull && (
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="-ml-2 rounded-md text-watermelon hover:bg-pearl-gray lg:hidden"
                    aria-label="Open menu"
                  >
                    <MenuIcon className="size-6" />
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className={cn(
                    "w-[85%] max-w-[320px] gap-0 border-border p-0 shadow-2xl",
                    "data-[state=closed]:duration-300 data-[state=open]:duration-300",
                    "[&>button]:hidden",
                  )}
                >
                  <div className="flex h-full flex-col">
                    <SheetHeader className="space-y-0 border-b border-border p-4">
                      <SheetTitle className="sr-only">
                        Navigation menu
                      </SheetTitle>
                      <div className="flex items-center justify-between">
                        <SheetClose asChild>
                          <Link href="/" className="block">
                            <Image
                              src="/logo-long-dark.svg"
                              alt="LocalCityWalks"
                              width={173}
                              height={40}
                              className="h-7 w-auto"
                            />
                          </Link>
                        </SheetClose>
                        <SheetClose asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-full text-muted-foreground hover:bg-pearl-gray hover:text-watermelon"
                            aria-label="Close menu"
                          >
                            <XIcon className="size-6" />
                          </Button>
                        </SheetClose>
                      </div>
                    </SheetHeader>

                    <div className="flex-1 overflow-y-auto px-4 py-6">
                      <SheetClose asChild>
                        <Link
                          href={BROWSE_HREF}
                          className={cn(
                            browseClassName,
                            "w-full justify-center",
                          )}
                        >
                          Browse tours
                        </Link>
                      </SheetClose>

                      <div className="my-4 h-px w-full bg-border" />

                      <SheetClose asChild>
                        <Link
                          href={ABOUT_HREF}
                          className="flex items-center gap-3 rounded-lg px-2 py-3 text-[15px] font-medium text-watermelon transition-colors hover:bg-pearl-gray hover:text-tangerine"
                        >
                          <HelpCircleIcon className="size-5 shrink-0" />
                          About us
                        </Link>
                      </SheetClose>
                      <SheetClose asChild>
                        <Link
                          href={CONTACT_HREF}
                          className="flex items-center gap-3 rounded-lg px-2 py-3 text-[15px] font-medium text-watermelon transition-colors hover:bg-pearl-gray hover:text-tangerine"
                        >
                          <MailIcon className="size-5 shrink-0" />
                          Contact us
                        </Link>
                      </SheetClose>
                    </div>

                    <div className="border-t border-border bg-pearl-gray p-4">
                      <p className="text-center text-xs text-muted-foreground">
                        © {new Date().getFullYear()} LocalCityWalks. All rights
                        reserved.
                      </p>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            )}

            <Link
              href="/"
              className="flex-shrink-0 transition-opacity hover:opacity-80"
            >
              <Image
                src="/logo-long-dark.svg"
                alt="LocalCityWalks"
                width={173}
                height={40}
                className="h-8 w-auto"
              />
            </Link>
          </div>

          {isFull && (
            <div className="flex flex-shrink-0 items-center gap-2">
              <Link
                href={BROWSE_HREF}
                className={cn(browseClassName, "hidden lg:flex")}
              >
                Browse tours
              </Link>
              <div
                className="mx-1 hidden h-5 w-px bg-border lg:block"
                aria-hidden
              />
              <TooltipProvider delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link
                      href={ABOUT_HREF}
                      className={cn(iconLinkClassName, "hidden lg:flex")}
                      aria-label="About us"
                    >
                      <HelpCircleIcon className="size-5" />
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent
                    side="bottom"
                    sideOffset={6}
                    showArrow={false}
                    className={iconTooltipContentClassName}
                  >
                    About us
                  </TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link
                      href={CONTACT_HREF}
                      className={cn(iconLinkClassName, "hidden lg:flex")}
                      aria-label="Contact us"
                    >
                      <MailIcon className="size-5" />
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent
                    side="bottom"
                    sideOffset={6}
                    showArrow={false}
                    className={iconTooltipContentClassName}
                  >
                    Contact us
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
