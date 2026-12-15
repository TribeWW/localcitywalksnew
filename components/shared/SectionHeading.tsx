import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Section title with an optional lead line below it.
 * - size: `small` (title 24px, lead 16px, 8px apart — form cards; default) |
 *   `large` (title ~32px, lead 18px, 16px apart — page sections)
 * - as: `h2` (default) | `h1` — semantic level is independent of visual size
 * - leadGap: `default` (size-dependent) | `compact` (8px)
 * - align: `left` (default) | `center`
 * - lead: text, or composed content (e.g. rating + copy) in one wrapping row
 * - titleTone: `dark` (default) | `white`
 * - leadTone: `muted` (default) | `dark` (body text) | `white` (white/80 on dark surfaces)
 * - leadWidth: `default` (640px) | `compact` (480px)
 * No outer margin: the page owns space below the heading.
 */
export type SectionHeadingProps = {
  as?: "h1" | "h2";
  title?: ReactNode;
  titleId?: string;
  titleClassName?: string;
  lead?: ReactNode;
  size?: "small" | "large";
  align?: "left" | "center";
  titleTone?: "dark" | "white";
  leadTone?: "muted" | "dark" | "white";
  leadWidth?: "default" | "compact";
  leadGap?: "default" | "compact";
};

export function SectionHeading({
  as: Heading = "h2",
  title,
  titleId,
  titleClassName,
  lead,
  size = "small",
  align = "left",
  titleTone = "dark",
  leadTone = "muted",
  leadWidth = "default",
  leadGap = "default",
}: SectionHeadingProps) {
  const large = size === "large";
  const center = align === "center";
  const titleColor = titleTone === "white" ? "text-white" : "text-brand-dark";
  const leadColor = {
    muted: "text-muted-foreground",
    dark: "text-foreground",
    white: "text-white/80",
  }[leadTone];
  const leadWidthClass =
    leadWidth === "compact" ? "max-w-[480px]" : "max-w-[640px]";

  return (
    <div className={cn(center && "text-center")}>
      {title ? (
        <Heading
          id={titleId}
          className={cn(
            "m-0 font-semibold",
            titleColor,
            large ? "text-3xl" : "text-2xl",
            titleClassName,
          )}
        >
          {title}
        </Heading>
      ) : null}
      {lead ? (
        <div
          className={cn(
            "flex flex-wrap items-center gap-x-2 leading-relaxed",
            leadWidthClass,
            leadColor,
            large ? "text-lg" : "text-base",
            title
              ? large && leadGap === "default"
                ? "mt-4"
                : "mt-2"
              : undefined,
            center && "mx-auto justify-center",
          )}
        >
          {lead}
        </div>
      ) : null}
    </div>
  );
}
