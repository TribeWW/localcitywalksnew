import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Site button — mockup matrix on the shadcn `cva` + `asChild` shell.
 *
 * Variants: primary / primary-outline / secondary / secondary-outline / ghost / subtle
 * (plus legacy aliases: default→secondary, outline→secondary-outline, destructive, link).
 *
 * Sizes: sm 32px, default 40px, lg 56px; icon / icon-sm / icon-lg for square controls.
 * Prefer `asChild` + Next `Link` for navigation (not a raw `href` prop).
 */
const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 font-sans font-medium rounded-lg",
    "transition-colors duration-150 cursor-pointer",
    "disabled:pointer-events-none disabled:cursor-not-allowed",
    "[&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0",
    "outline-none focus-visible:ring-3 focus-visible:ring-brand-dark focus-visible:ring-offset-3",
    "aria-invalid:ring-destructive/20 aria-invalid:border-destructive",
  ].join(" "),
  {
    variants: {
      variant: {
        primary: [
          "border-none bg-brand-primary text-white hover:bg-brand-primary-hover",
          "disabled:bg-section-bg disabled:text-muted-foreground",
        ].join(" "),
        "primary-outline": [
          "border border-brand-primary bg-transparent text-brand-primary",
          "hover:bg-brand-primary hover:text-white",
          "disabled:opacity-40",
        ].join(" "),
        secondary: [
          "border-none bg-brand-dark text-white hover:bg-brand-dark-hover",
          "disabled:bg-section-bg disabled:text-muted-foreground",
        ].join(" "),
        "secondary-outline": [
          "border border-brand-dark bg-transparent text-brand-dark",
          "hover:bg-brand-dark hover:text-white",
          "disabled:opacity-40",
        ].join(" "),
        ghost: [
          "border border-border bg-transparent text-muted-foreground",
          "hover:border-brand-dark hover:bg-section-bg hover:text-brand-dark",
          "disabled:opacity-40",
        ].join(" "),
        subtle: [
          "border-none bg-transparent text-muted-foreground",
          "hover:bg-section-bg hover:text-brand-dark",
          "disabled:opacity-40",
        ].join(" "),
        /** @deprecated Prefer `secondary` (brand-dark fill). */
        default: [
          "border-none bg-brand-dark text-white hover:bg-brand-dark-hover",
          "disabled:bg-section-bg disabled:text-muted-foreground",
        ].join(" "),
        /** @deprecated Prefer `secondary-outline`. */
        outline: [
          "border border-brand-dark bg-transparent text-brand-dark",
          "hover:bg-brand-dark hover:text-white",
          "disabled:opacity-40",
        ].join(" "),
        destructive: [
          "border-none bg-destructive text-white shadow-xs hover:bg-destructive/90",
          "disabled:opacity-40",
        ].join(" "),
        link: "border-none bg-transparent text-brand-dark underline-offset-4 hover:underline disabled:opacity-40",
      },
      size: {
        sm: "min-h-8 px-4 py-1 text-sm",
        default: "min-h-10 px-6 py-2 text-base",
        lg: "min-h-14 px-8 py-4 text-base [&_svg:not([class*='size-'])]:size-6",
        "icon-sm": "size-8 shrink-0 p-0",
        icon: "size-10 shrink-0 p-0",
        "icon-lg": "size-14 shrink-0 p-0 [&_svg:not([class*='size-'])]:size-6",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
