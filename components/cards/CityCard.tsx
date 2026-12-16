"use client";

/**
 * Client grid for listing cards. Stays a Client Component because
 * `ExploreCatalogClient` imports it inside client trees.
 * Server parents enrich `CityCardData` before passing `cities` here.
 */
import Image from "next/image";
import Link from "next/link";
import posthog from "posthog-js";
import { upsizeBokunCardImageUrl } from "@/lib/bokun/pick-bokun-card-image-url";
import { slugifyForUrl } from "@/lib/utils";
import {
  getCityCardDisplayContent,
  getCityCardImageAlt,
} from "@/lib/city-cards/display";
import { RatingDisplay } from "@/components/reviews/Rating";
import { CityCardData } from "@/types/bokun";
import { Card } from "../ui/card";

interface CityCardProps {
  cities: CityCardData[];
  /** When true, grid has bottom padding only (`pb-6`); use when the parent supplies horizontal padding (e.g. home spotlight band). */
  noHorizontalPadding?: boolean;
  /** Vercel Flag `cards-widget-update` — gates enriched card UI (price, ratings). */
  cardsWidgetUpdate?: boolean;
}

function LegacyCityCardItem({
  href,
  image,
  imageAlt,
  title,
  subtitle,
}: {
  href: string;
  image: string;
  imageAlt: string;
  title: string;
  subtitle: string | null;
}) {
  return (
    <div className="w-full overflow-hidden rounded-xl bg-white shadow-sm transition-all duration-200 hover:scale-105 hover:shadow-lg">
      <Link
        href={href}
        className="block"
        onClick={() =>
          posthog.capture("tour_card_selected", {
            tour_path: href,
            card_variant: "legacy",
          })
        }
      >
        <div className="relative aspect-[3/2] w-full">
          <Image
            src={image}
            alt={imageAlt}
            fill
            quality={90}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
            className="object-cover"
          />
        </div>
        <div className="flex flex-col gap-2 p-6 text-center">
          <h3 className="line-clamp-2 text-base font-semibold text-nightsky">
            {title}
          </h3>
          {subtitle ? <p className="text-sm">{subtitle}</p> : null}
        </div>
      </Link>
    </div>
  );
}

function normalizeCardImageUrl(image: string): string {
  const trimmed = image?.trim();
  if (!trimmed) {
    return "/placeholder-city.jpg";
  }

  if (trimmed.startsWith("/")) {
    return trimmed;
  }

  return upsizeBokunCardImageUrl(trimmed);
}

function MinimalCityCardItem({
  href,
  image,
  imageAlt,
  cityName,
  priceAmount,
  ratingLine,
}: {
  href: string;
  image: string;
  imageAlt: string;
  cityName: string;
  priceAmount: string | null;
  ratingLine: string | null;
}) {
  return (
    <Link
      href={href}
      className="group block w-full cursor-pointer"
      onClick={() =>
        posthog.capture("tour_card_selected", {
          tour_path: href,
          card_variant: "enriched",
        })
      }
    >
      <Card className="relative aspect-3/2 overflow-hidden border-0 p-0 shadow-sm transition duration-200 ease-in-out group-hover:-translate-y-1 group-hover:shadow-lg md:aspect-4/5">
        <Image
          src={image}
          alt={imageAlt}
          fill
          quality={90}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
          className="object-cover transition-transform duration-500 ease-in-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/80" />
        <div className="text-shadow-photo absolute inset-0 flex flex-col justify-end p-6">
          <span className="mb-1 text-base font-medium text-white/90">
            Hello
          </span>
          <h3 className="m-0 mb-2 text-2xl leading-tight font-semibold text-white">
            {cityName}
          </h3>
          <div className="flex items-center justify-between gap-2 text-base text-white/80">
            <span className="min-w-0 truncate">
              {priceAmount ? (
                <div>
                  From{" "}
                  <span className="text-lg font-semibold text-white">
                    {priceAmount}
                  </span>{" "}
                  / adult
                </div>
              ) : (
                "Private tour"
              )}
            </span>
            {ratingLine ? (
              <RatingDisplay
                variant="score"
                value={ratingLine}
                tone="white"
                size="medium"
              />
            ) : null}
          </div>
        </div>
      </Card>
    </Link>
  );
}

const CityCard = ({
  cities,
  noHorizontalPadding,
  cardsWidgetUpdate = false,
}: CityCardProps) => {
  return (
    <div
      data-cards-widget-update={cardsWidgetUpdate ? "true" : "false"}
      className={`grid grid-cols-1 justify-items-center gap-x-6 gap-y-6 md:grid-cols-2 lg:grid-cols-4 ${
        noHorizontalPadding ? "pb-6" : "px-4 pb-6 md:px-6 lg:px-0"
      }`}
    >
      {cities.map((city) => {
        const citySlug = city.citySlug ?? slugifyForUrl(city.title);
        const slugSegment = city.slug ?? city.id;
        const href = `/tours/${citySlug}/${slugSegment}`;
        const imageAlt = getCityCardImageAlt(city.cityName ?? city.title);
        const { title, cityName, ratingLine, subtitle, priceAmount } =
          getCityCardDisplayContent(city, cardsWidgetUpdate);

        if (cardsWidgetUpdate) {
          return (
            <MinimalCityCardItem
              key={city.id}
              href={href}
              image={normalizeCardImageUrl(city.image)}
              imageAlt={imageAlt}
              cityName={cityName}
              priceAmount={priceAmount}
              ratingLine={ratingLine}
            />
          );
        }

        return (
          <LegacyCityCardItem
            key={city.id}
            href={href}
            image={normalizeCardImageUrl(city.image)}
            imageAlt={imageAlt}
            title={title}
            subtitle={subtitle}
          />
        );
      })}
    </div>
  );
};

export default CityCard;
