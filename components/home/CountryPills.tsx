import Link from "next/link";
import { exploreCountryHref } from "@/lib/explore/country-query";
import { cn } from "@/lib/utils";

/** One featured country. `countryCode` is the ISO2 code explore and nav search share. */
export type CountryPillCountry = {
  country: string;
  countryCode: string;
  flagIconUrl?: string | null;
};

interface CountryPillsProps {
  countries: CountryPillCountry[];
  scrollOnMobile?: boolean;
  label?: string;
}

/**
 * Country links for the homepage. Each pill opens Explore filtered to that
 * country, the same address a country result in nav search uses.
 */
export function CountryPills({
  countries,
  scrollOnMobile = false,
  label = "Browse by country",
}: CountryPillsProps) {
  const layout = scrollOnMobile
    ? "-mx-4 overflow-x-auto px-4 py-2 -my-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:my-0 md:py-0 md:flex-wrap md:overflow-visible md:px-0 md:justify-center"
    : "flex-wrap justify-center";

  return (
    <nav aria-label={label}>
      <ul className={cn("m-0 flex list-none gap-2 p-0", layout)}>
        {countries.map((country) => (
          <li key={country.countryCode} className="flex-shrink-0">
            <Link
              href={exploreCountryHref(country.countryCode)}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-border bg-white px-4 text-sm font-medium text-brand-dark transition-colors duration-150 hover:border-brand-dark"
            >
              {country.flagIconUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={country.flagIconUrl}
                  alt=""
                  width={18}
                  height={18}
                  aria-hidden
                  className="size-[18px] shrink-0 rounded-full object-cover"
                />
              ) : (
                <span
                  aria-hidden
                  className="size-[18px] shrink-0 rounded-full border border-border bg-pearl-gray"
                />
              )}
              {country.country}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
