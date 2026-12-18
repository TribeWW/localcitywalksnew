/**
 * Shared Tailwind class strings for checkout form controls (LOC-1147 / LOC-1151).
 *
 * Matches design brief borders and DESIGN_SYSTEM.md brand tokens.
 */

import { cn } from "@/lib/utils";

/** Summary page max width — design brief §3.1. */
export const CHECKOUT_SUMMARY_MAX_WIDTH_CLASS = "max-w-[1140px]";

/** Success page max width — design brief §4. */
export const CHECKOUT_SUCCESS_MAX_WIDTH_CLASS = "max-w-[600px]";

/** Page horizontal + vertical padding; tighter on mobile. */
export const CHECKOUT_PAGE_PADDING_CLASS =
  "px-4 pt-10 pb-16 sm:px-6 sm:pt-12 sm:pb-15";

/**
 * Summary grid: stacked ≤959px, 1.4fr / 1fr from 960px — design brief §3.1.
 */
export const CHECKOUT_SUMMARY_GRID_CLASS =
  "grid grid-cols-1 items-start gap-8 min-[960px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] min-[960px]:gap-12";

/** Focus/active border for checkout inputs — design brief #1A1A1A. */
const CHECKOUT_FIELD_FOCUS_CLASS =
  "focus:border-2 focus-visible:border-2 active:border-2 focus:border-foreground focus-visible:border-foreground active:border-foreground focus:ring-0 focus-visible:ring-0 active:ring-0";

/** Input/textarea chrome for checkout contact fields. */
export const CHECKOUT_FIELD_CLASS = [
  "min-h-11 h-auto w-full rounded-lg border border-border bg-white px-4 py-[9px] text-base font-normal text-foreground shadow-none outline-none",
  "focus:border-brand-dark focus:ring-1 focus:ring-inset focus:ring-brand-dark",
  "focus-visible:border-brand-dark focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-brand-dark",
  "aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-inset aria-invalid:ring-destructive",
].join(" ");

export const SELECT_CONTROL_CLASS = [
  CHECKOUT_FIELD_CLASS,
  "justify-between data-[state=open]:border-brand-dark data-[state=open]:ring-1 data-[state=open]:ring-inset data-[state=open]:ring-brand-dark",
].join(" ");

/** Checkbox focus ring aligned with checkout fields. */
export const CHECKOUT_CHECKBOX_CLASS = cn(
  "mt-0.5 bg-white",
  CHECKOUT_FIELD_FOCUS_CLASS,
);

/** Full-width tangerine primary CTA for Pay button. */
export const CHECKOUT_PRIMARY_BUTTON_CLASS =
  "w-full rounded-md bg-tangerine h-auto py-3 px-8 text-base font-semibold text-white hover:bg-grapefruit whitespace-nowrap transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:pointer-events-none";

/** Inline tangerine CTA (success page — not full width). */
export const CHECKOUT_INLINE_BUTTON_CLASS =
  "rounded-lg bg-tangerine px-6 py-2.5 text-base font-medium text-white hover:bg-tangerine/90";

/** Bordered card shell used by order summary and payment placeholder. */
export const CHECKOUT_CARD_CLASS =
  "rounded-2xl border-[1.5px] border-border bg-white";

/** Card padding — compact on mobile. */
export const CHECKOUT_CARD_PADDING_CLASS = "p-4 sm:p-6";
