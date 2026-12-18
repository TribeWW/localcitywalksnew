import Link from "next/link";
import CityCard from "@/components/cards/CityCard";
import { enrichCityCardsForListing } from "@/lib/city-cards/enrich-city-cards-for-listing";
import { getHomeSpotlightCityCards } from "@/lib/home/spotlight";
import { cardsWidgetUpdate } from "@/flags";
import { getCountryFlagIconUrls } from "@/lib/explore/country-flag-icons";
import { SectionHeading } from "../shared/SectionHeading";
import { TextLink } from "../shared/TextLink";
import { CountryPills, type CountryPillCountry } from "./CountryPills";

/** Homepage country pills. Codes match the explore `?country=` filter. */
const HOME_FEATURED_COUNTRIES: CountryPillCountry[] = [
  { country: "France", countryCode: "FR" },
  { country: "Spain", countryCode: "ES" },
  { country: "Portugal", countryCode: "PT" },
  { country: "Germany", countryCode: "DE" },
  { country: "Belgium", countryCode: "BE" },
];

/**
 * Curated home tour grid from Sanity `homeSpotlight` + Bokun detail.
 * Renders nothing when zero cards resolve (no published doc or all ids failed).
 */
export default async function HomeSpotlight() {
  const [cardsWidgetUpdateEnabled, citiesResult, flagIconUrls] =
    await Promise.all([
      cardsWidgetUpdate(),
      getHomeSpotlightCityCards(),
      getCountryFlagIconUrls(),
    ]);
  let cities = citiesResult;
  if (cities.length === 0) {
    return null;
  }
  if (cardsWidgetUpdateEnabled) {
    try {
      cities = await enrichCityCardsForListing(cities);
    } catch (e) {
      console.error("[Home spotlight] enrichment failed", e);
    }
  }

  const featuredCountries = HOME_FEATURED_COUNTRIES.map((country) => ({
    ...country,
    flagIconUrl: flagIconUrls.get(country.countryCode),
  }));

  return (
    <section id="cities" className="py-16 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-6">
          <SectionHeading
            size="large"
            align="center"
            title="Explore our city walks"
            lead="Explore Europe's top cities with a private walking tour."
          />
        </div>
        <div className="mt-12">
          <CityCard
            cities={cities}
            noHorizontalPadding
            cardsWidgetUpdate={cardsWidgetUpdateEnabled}
          />
          <div className="mt-12 flex flex-col items-center gap-4">
            <p className="m-0 text-base text-muted-foreground">
              Not sure where yet? Browse by country.
            </p>
            <div className="w-full">
              <CountryPills countries={featuredCountries} scrollOnMobile />
            </div>
            <TextLink href="/explore" className="mt-2">
              Browse all walking tours
            </TextLink>
          </div>
        </div>
      </div>
    </section>
  );
}
