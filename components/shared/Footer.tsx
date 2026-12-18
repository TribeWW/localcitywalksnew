import Image from "next/image";
import CookieSettingsLink from "@/components/shared/CookieSettingsLink";
import FooterCityLinks from "./FooterCityLinks";
import FooterCustomTourLink from "./FooterCustomTourLink";
import { Card } from "../ui/card";
import Link from "next/link";

const IUBENDA_COOKIE_POLICY_ID =
  process.env.NEXT_PUBLIC_IUBENDA_COOKIE_POLICY_ID;

/** Column heading: 14px semibold, brand-dark, sentence case (was 12px uppercase with wide tracking). */
function ColumnHeading({ children }: { children: string }) {
  return (
    <span className="mb-4 text-sm font-semibold text-brand-dark">
      {children}
    </span>
  );
}

const FOOTER_NAV_LINK_CLASS =
  "no-underline transition-colors duration-150 hover:underline hover:underline-offset-link hover:text-brand-dark text-base text-brand-dark";

const companyLinks = [
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;

const paymentIcons = [
  {
    name: "Visa",
    src: "/vectors/Visa.svg",
  },
  {
    name: "Mastercard",
    src: "/vectors/Mastercard.svg",
  },
  {
    name: "Link",
    src: "/vectors/Link.svg",
  },
  {
    name: "Google Pay",
    src: "/vectors/google-pay.svg",
  },
  {
    name: "Apple Pay",
    src: "/vectors/apple-pay.svg",
  },
  {
    name: "Stripe",
    src: "/vectors/Stripe.svg",
  },
  {
    name: "Amazon Pay",
    src: "/vectors/amazon-pay.svg",
  },
  {
    name: "Scalapay",
    src: "/vectors/Scalapay.svg",
  },
  {
    name: "American Express",
    src: "/vectors/Amex.svg",
  },
  {
    name: "Bancontact",
    src: "/vectors/Bancontact.svg",
  },
  {
    name: "Discover",
    src: "/vectors/Discover.svg",
  },
  {
    name: "Klarna",
    src: "/vectors/Klarna.svg",
  },
];

const SMILO_SRC = "/illustrations/smilo.svg";

function LegalLinks() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4 text-xs md:justify-end">
      <a
        href="/docs/LocalCityWalks_TermsAndConditions_EN.pdf"
        target="_blank"
        rel="noopener noreferrer"
        className="cursor-pointer text-muted-foreground underline-offset-4 hover:underline"
      >
        Terms and Conditions
      </a>

      {IUBENDA_COOKIE_POLICY_ID && (
        <>
          <a
            href={`https://www.iubenda.com/privacy-policy/${IUBENDA_COOKIE_POLICY_ID}`}
            target="_blank"
            rel="noopener noreferrer"
            className="cursor-pointer text-muted-foreground underline-offset-4 hover:underline"
          >
            Privacy Policy
          </a>
          <a
            href={`https://www.iubenda.com/privacy-policy/${IUBENDA_COOKIE_POLICY_ID}/cookie-policy`}
            target="_blank"
            rel="noopener noreferrer"
            className="cursor-pointer text-muted-foreground underline-offset-4 hover:underline"
          >
            Cookie Policy
          </a>
          <CookieSettingsLink className="iubenda-cs-preferences-link cursor-pointer text-muted-foreground underline-offset-4 hover:underline">
            Cookie settings
          </CookieSettingsLink>
        </>
      )}
    </div>
  );
}

function LegalRow() {
  const currentYear = new Date().getFullYear();

  return (
    <div className="mx-auto flex flex-col flex-wrap items-center justify-center gap-4 text-center md:flex-row md:justify-between md:text-left">
      <p className="m-0 text-xs text-muted-foreground">
        © {currentYear} LocalCityWalks™. All rights reserved.
      </p>
      <LegalLinks />
    </div>
  );
}

interface FooterProps {
  variant?: "full" | "minimal";
}

const Footer = ({ variant = "full" }: FooterProps) => {
  const currentYear = new Date().getFullYear();

  if (variant === "minimal") {
    return (
      <footer className="border-t border-border bg-white font-sans">
        <div className="mx-auto max-w-6xl px-4 py-6">
          <div className="flex flex-col items-center gap-3 md:flex-row md:justify-between">
            <p className="m-0 text-xs text-muted-foreground">
              © {currentYear} LocalCityWalks™. All rights reserved.
            </p>
            <LegalLinks />
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="relative bg-white font-sans overflow-x-clip">
      <div className="relative z-10 mx-auto max-w-6xl px-4 md:px-8 xl:px-0 py-6 pt-16 lg:pt-12 pb-6">
        {/* Grey rounded card */}
        <Card className=" bg-section-bg relative overflow-hidden border-none p-0!">
          <div className="relative z-10 px-6 pt-6 md:px-8 md:pt-8 pb-36 lg:pb-8">
            {/* Navigation + Trust columns, from the left */}
            <div className="grid grid-cols-2 gap-8 md:flex md:flex-wrap md:items-start md:gap-16">
              <div className="flex flex-col">
                <ColumnHeading>Tours</ColumnHeading>
                <ul className="list-none p-0 m-0 flex flex-col gap-2">
                  <li>
                    <Link href="/explore" className={FOOTER_NAV_LINK_CLASS}>
                      Explore tours
                    </Link>
                  </li>
                  <li>
                    <FooterCustomTourLink />
                  </li>
                </ul>
              </div>
              {/* Col 2: Company */}
              <div className="flex flex-col">
                <ColumnHeading>Company</ColumnHeading>
                <ul className="list-none p-0 m-0 flex flex-col gap-2">
                  {companyLinks.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className={FOOTER_NAV_LINK_CLASS}>
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              {/* Col 3: Secure checkout */}
              <div className="col-span-2 flex flex-col">
                <ColumnHeading>Secure checkout</ColumnHeading>
                <div className="grid grid-cols-[repeat(4,max-content)] items-center gap-2">
                  {paymentIcons.map((icon) => (
                    <Image
                      key={icon.name}
                      src={icon.src}
                      alt={icon.name}
                      className="h-6 w-auto block"
                      width={16}
                      height={16}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
          {/* Smilo, cropped by the card (overflow hidden): right edge from lg, bottom-right corner below lg */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden lg:block absolute top-1/2"
            style={{
              right: -72,
              transform: "translateY(-50%) rotate(-14deg)",
            }}
          >
            <Image src={SMILO_SRC} alt="" width={160} height={193} />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none lg:hidden absolute"
            style={{
              right: -56,
              bottom: -72,
              transform: "rotate(-14deg)",
            }}
          >
            <Image src={SMILO_SRC} alt="" width={160} height={193} />
          </div>
        </Card>
        <div className="py-8">
          <FooterCityLinks />
        </div>
        <div>
          <LegalRow />
        </div>
      </div>
    </footer>
  );
};

export default Footer;
