"use client";

import type { MouseEvent, ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Standalone text link with a trailing arrow (nightsky, underlined, never orange).
 * The arrow nudges 4px right on hover; disabled under prefers-reduced-motion.
 * Size: default 16px (`text-base`), sm 14px (`text-sm`) for compact interfaces.
 * `className` is for placement only (margins, self-start).
 * Optional `onClick` supports modal triggers; `href="#"` does not navigate.
 */
type TextLinkProps = {
  children: ReactNode;
  href: string;
  className?: string;
  size?: "default" | "sm";
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

export function TextLink({
  children,
  href,
  className,
  size = "default",
  onClick,
}: TextLinkProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (href === "#") {
      event.preventDefault();
    }
    onClick?.(event);
  }

  return (
    <Link
      href={href}
      onClick={handleClick}
      className={cn(
        "group inline-flex items-center gap-2 font-medium text-brand-dark underline decoration-1 underline-offset-[3px]",
        size === "sm" ? "text-sm" : "text-base",
        className,
      )}
    >
      {children}
      <ArrowRight
        aria-hidden
        className="size-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
      />
    </Link>
  );
}
