import type { ReactNode } from "react";
import { Suspense } from "react";
import type { Metadata } from "next";
import type { SanityReviewListItem } from "@/types/review";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BadgeCheck, Check, Clock, MessagesSquare, Users } from "lucide-react";
import { getTourDetailById } from "@/lib/tours/detail.actions";
import {
  getAllReviewRatings,
  getFallbackReviews,
  getReviewRatingsForTour,
  getTourReviews,
} from "@/lib/reviews/reviews.actions";
import { slugifyForUrl } from "@/lib/utils";
import { meanStarRating } from "@/lib/reviews/review-summary";
import { FallbackReviewInfoTooltip } from "@/components/reviews/FallbackReviewInfoTooltip";
import { RatingDisplay } from "@/components/reviews/Rating";
import { ReviewsSection } from "@/components/reviews/ReviewsSection";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Card, CardContent } from "@/components/ui/card";
import TourRequestFormSection from "@/components/tours/tour-request-form-section";
import RelatedToursSection from "@/components/tours/RelatedToursSection";
import { RelatedToursSkeleton } from "@/components/tours/RelatedToursSkeleton";
import { cardsWidgetUpdate } from "@/flags";
import { extractGuidedLanguagesFromGuidanceTypes } from "@/lib/bokun/extract-guided-languages";
import { enrichProductPricesFromPriceList } from "@/lib/bokun/enrich-product-prices-from-price-list";
import {
  pickBokunHeroPhotoUrl,
  pickBokunOgImageUrl,
} from "@/lib/bokun/pick-bokun-photo-url";
import { tourPageUrl } from "@/lib/site";
import {
  extractTourIdFromSlug,
  resolveTourPageMetadata,
} from "@/lib/tours/page-metadata";
import { getTourSeoMetadata } from "@/lib/tours/seo";
import { TourJsonLd } from "@/components/seo/TourJsonLd";
import TourImageGallery from "@/components/tours/tour-image-gallery";
import FaqAccordion from "@/components/tours/faq-accordion";
import sanitizeHtml from "sanitize-html";
import { resolveTourProductId } from "@/lib/tours/resolve-tour-product-id";

/**
 * Resolves tour page SEO metadata from Sanity overrides and city-templated code fallbacks.
 *
 * Returns `{}` when the slug has no tour id, or when Bokun and Sanity both lack usable fields.
 *
 * @param params - Route params promise containing `{ city, slug }`
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string; slug: string }>;
}): Promise<Metadata> {
  const { city, slug } = await params;
  return resolveTourPageMetadata(city, slug);
}

/**
 * Render the tour detail page for the provided route parameters.
 *
 * Extracts the numeric tour id from `slug`, validates and loads tour data, enforces canonical city/slug by redirecting when necessary, prepares images and sanitized content, and loads and displays reviews. The rendered page includes images, tour metadata, booking request form, reviews (when available), a Suspense-wrapped related-tours section, and an FAQ section.
 *
 * @param params - A promise that resolves to route parameters `{ city, slug }`
 * @returns The React element for the tour detail page containing images, content, booking UI, reviews, and FAQ
 *
 * @throws Error when fetching tour details or reviews fails with a non-recoverable error
 * @remarks
 * This function will call `notFound()` when the slug does not contain a valid numeric id or when the requested tour is not found, and will call `redirect()` to the canonical city/slug when the incoming route does not match canonical values.
 */
export default async function TourPage({
  params,
}: {
  params: Promise<{ city: string; slug: string }>;
}) {
  const { city, slug } = await params;

  const cardsWidgetUpdateEnabled = await cardsWidgetUpdate();

  const requestedId = extractTourIdFromSlug(slug);
  if (!requestedId) notFound();

  const id = resolveTourProductId(requestedId);

  const [detail, tourSeo] = await Promise.all([
    getTourDetailById(id),
    getTourSeoMetadata(id),
  ]);
  if (!detail.success) {
    if (detail.error === "Tour not found") {
      notFound();
    }
    throw new Error(detail.error || "Unable to load tour");
  }

  if (!detail.data) notFound();

  const gpCity = detail.data.googlePlace?.city?.trim();
  const canonicalCity = gpCity ? slugifyForUrl(gpCity) : city;
  const canonicalSlug = `${slugifyForUrl(detail.data.title)}-${id}`;

  if (city !== canonicalCity || slug !== canonicalSlug) {
    redirect(`/tours/${canonicalCity}/${canonicalSlug}`);
  }

  let fromPriceAmount: number | undefined;
  let fromPriceCurrency: string | undefined;

  if (cardsWidgetUpdateEnabled) {
    try {
      const defaultRateIds = new Map<string, number>();
      if (detail.data.defaultRateId != null) {
        defaultRateIds.set(id, detail.data.defaultRateId);
      }
      const headlines = await enrichProductPricesFromPriceList(
        [id],
        defaultRateIds,
      );
      const headline = headlines.get(id);
      if (headline) {
        fromPriceAmount = headline.amount;
        fromPriceCurrency = headline.currency;
      }
    } catch (error) {
      console.error("Failed to enrich from-price headline", {
        tourId: id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const heroImage = pickBokunHeroPhotoUrl(detail.data.keyPhoto);
  const gallery = (detail.data.photos ?? [])
    .map((p) => pickBokunHeroPhotoUrl(p))
    .filter((u): u is string => !!u)
    .slice(0, 8);
  const allImages = Array.from(
    new Set([heroImage, ...gallery].filter(Boolean)),
  ) as string[];

  const cityDisplayName = gpCity || "City";

  const productTitle = detail.data.title;
  const excerpt = detail.data.excerpt?.trim() ?? "";
  const aboutHtml =
    detail.data.description?.trim() || detail.data.summary?.trim() || "";

  const guidedLanguageOptions = extractGuidedLanguagesFromGuidanceTypes(
    detail.data.guidanceTypes,
  );
  const languageBadgeText = guidedLanguageOptions
    .map((option) => option.label)
    .join(", ");

  const sanitizedAboutHtml = aboutHtml
    ? sanitizeHtml(aboutHtml, {
        allowedTags: sanitizeHtml.defaults.allowedTags.concat([
          "h1",
          "h2",
          "h3",
          "h4",
        ]),
        allowedAttributes: {
          ...sanitizeHtml.defaults.allowedAttributes,
          a: ["href", "name", "target", "rel"],
        },
      })
    : "";

  let reviewsSection: ReactNode = null;
  /** Tour-owned reviews for JSON-LD only — never site-wide fallback reviews. */
  let jsonLdReviews: SanityReviewListItem[] = [];
  /** Shown under the title when reviews exist (same basis as ReviewsSection). */
  let heroReviewStats: {
    ratingLabel: string;
    reviewCount: number;
    /** Site-wide / other-tours reviews — show info tooltip next to hero link. */
    usesFallbackReviews: boolean;
  } | null = null;

  /** Tour-specific block + hero stats only when this tour has enough reviews. */
  const MIN_TOUR_REVIEWS_FOR_DEDICATED_BLOCK = 3;

  const tourReviewsResult = await getTourReviews(id);

  if (!tourReviewsResult.ok) {
    console.error(
      "Tour reviews unavailable, falling back to aggregate reviews",
      {
        tourId: id,
        error:
          tourReviewsResult.error instanceof Error
            ? tourReviewsResult.error.message
            : String(tourReviewsResult.error),
      },
    );
  }

  const tourReviews = tourReviewsResult.ok ? tourReviewsResult.reviews : [];
  const canUseTourReviews = tourReviewsResult.ok;
  const canRenderDedicatedTourReviews =
    canUseTourReviews &&
    tourReviews.length >= MIN_TOUR_REVIEWS_FOR_DEDICATED_BLOCK;

  if (canRenderDedicatedTourReviews) {
    const tourSummary = await getReviewRatingsForTour(id);
    const precomputed =
      tourSummary != null && tourSummary.totalCount > 0 ? tourSummary : null;
    const avg = precomputed
      ? precomputed.meanDisplayStars
      : meanStarRating(tourReviews);
    const reviewCount = precomputed
      ? precomputed.totalCount
      : tourReviews.length;
    heroReviewStats = {
      ratingLabel: avg.toFixed(1),
      reviewCount,
      usesFallbackReviews: false,
    };
    jsonLdReviews = tourReviews;
    reviewsSection = (
      <ReviewsSection
        title="Traveller reviews"
        reviews={tourReviews}
        summary={tourSummary}
        variant="tour"
      />
    );
  } else {
    const siteSummaryPromise = getAllReviewRatings();
    const fallbackReviews = await getFallbackReviews(id);
    if (fallbackReviews.length > 0) {
      const siteSummary = await siteSummaryPromise;
      const precomputed =
        siteSummary != null && siteSummary.totalCount > 0 ? siteSummary : null;
      const avg = precomputed
        ? precomputed.meanDisplayStars
        : meanStarRating(fallbackReviews);
      const reviewCount = precomputed
        ? precomputed.totalCount
        : fallbackReviews.length;
      heroReviewStats = {
        ratingLabel: avg.toFixed(1),
        reviewCount,
        usesFallbackReviews: true,
      };
      reviewsSection = (
        <ReviewsSection
          title="Traveller reviews"
          reviews={fallbackReviews}
          summary={siteSummary}
          variant="fallback"
        />
      );
    }
  }

  const canonicalTourUrl = tourPageUrl(canonicalCity, canonicalSlug);
  const schemaImageUrl = pickBokunOgImageUrl(detail.data.keyPhoto);

  return (
    <main className="min-h-screen bg-white">
      <TourJsonLd
        title={productTitle}
        excerpt={excerpt || undefined}
        htmlDescription={aboutHtml || undefined}
        url={canonicalTourUrl}
        imageUrl={schemaImageUrl}
        cityName={gpCity}
        durationText={detail.data.durationText}
        fromPriceAmount={fromPriceAmount}
        fromPriceCurrency={fromPriceCurrency}
        heroReviewStats={heroReviewStats}
        reviews={jsonLdReviews.length > 0 ? jsonLdReviews : undefined}
        aiSummary={tourSeo?.aiSummary}
        sameAsUrl={tourSeo?.sameAsUrl}
        faq={tourSeo?.faq}
      />
      <div
        className={
          cardsWidgetUpdateEnabled
            ? "mx-auto w-full max-w-6xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] md:px-8 lg:pb-0 xl:px-0 py-6"
            : "mx-auto w-full max-w-6xl px-4 md:px-8 xl:px-0 py-6"
        }
      >
        <div className="mb-6 flex items-center justify-between gap-4">
          <Breadcrumb>
            <BreadcrumbList className="flex-wrap gap-2 text-xs text-muted-foreground sm:gap-2">
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link
                    href="/"
                    className="font-medium underline decoration-border underline-offset-2 hover:text-nightsky"
                  >
                    Home
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="text-border [&>svg]:hidden">
                {">"}
              </BreadcrumbSeparator>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link
                    href="/explore"
                    className="font-medium underline decoration-border underline-offset-2 hover:text-nightsky"
                  >
                    Explore
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="text-border [&>svg]:hidden">
                {">"}
              </BreadcrumbSeparator>
              <BreadcrumbItem>
                <span className="font-medium">
                  Private walking tour in {cityDisplayName}
                </span>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        {allImages.length > 0 ? (
          <TourImageGallery images={allImages} title={productTitle} />
        ) : (
          <section className="mb-10">
            <p className="text-sm text-muted-foreground">
              Images for this tour are currently unavailable.
            </p>
          </section>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div>
              {heroReviewStats ? (
                <div className="mb-3 flex items-center gap-1.5">
                  <RatingDisplay
                    variant="score"
                    value={heroReviewStats.ratingLabel}
                    className="gap-1.5"
                    starClassName="size-[14px] fill-nightsky text-nightsky"
                    valueClassName="text-[14px] font-semibold text-nightsky"
                  />
                  <a
                    href="#tour-reviews"
                    className="cursor-pointer text-[14px] text-muted-foreground underline decoration-border hover:text-nightsky underline-offset-2"
                  >
                    ·{" "}
                    {heroReviewStats.usesFallbackReviews
                      ? "All reviews"
                      : `${heroReviewStats.reviewCount} ${heroReviewStats.reviewCount === 1 ? "review" : "reviews"}`}
                  </a>
                  {heroReviewStats.usesFallbackReviews ? (
                    <FallbackReviewInfoTooltip className="top-px" />
                  ) : null}
                </div>
              ) : null}

              <h1 className="mb-4 text-[32px] font-bold leading-[1.3] text-nightsky">
                {productTitle}
              </h1>
              {excerpt ? (
                <p className="mb-6 text-lg font-normal leading-[1.6] text-foreground">
                  {excerpt}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-3">
                {[
                  {
                    icon: <Users size={14} />,
                    text: "Private Tour",
                  },
                  ...(detail.data.durationText?.trim()
                    ? [
                        {
                          icon: <Clock size={14} />,
                          text: detail.data.durationText.trim(),
                        },
                      ]
                    : []),
                  ...(languageBadgeText
                    ? [
                        {
                          icon: <MessagesSquare size={14} />,
                          text: languageBadgeText,
                        },
                      ]
                    : []),
                  {
                    icon: <BadgeCheck size={14} className="text-[#16A34A]" />,
                    text: "Free cancellation",
                  },
                ].map((tag, i) => (
                  <div
                    key={i}
                    className="inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-border bg-[#F7F7F7] px-2.5 py-1 text-sm font-medium text-nightsky"
                  >
                    {tag.icon}
                    <span>{tag.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {aboutHtml ? (
              <section
                id="about"
                className="mb-12 scroll-mt-28"
                aria-labelledby="about-heading"
              >
                <h2
                  id="about-heading"
                  className="mb-4 text-xl font-semibold text-nightsky"
                >
                  About
                </h2>
                <div
                  className="flex flex-col gap-6 text-base leading-[1.6] text-foreground [&_p]:m-0 [&_p]:!text-foreground [&_p]:text-base [&_p]:leading-[1.6]"
                  dangerouslySetInnerHTML={{ __html: sanitizedAboutHtml }}
                />
              </section>
            ) : null}

            <section
              className="mb-12 flex items-center gap-6 rounded-lg border-[1.5px] border-border bg-white p-6"
              aria-labelledby="hello-banner-heading"
            >
              <Image
                src="/hello-image.svg"
                alt="LocalCityWalks badge"
                width={104}
                height={104}
                className="h-[104px] w-[104px] shrink-0 object-contain"
              />
              <div>
                <h3
                  id="hello-banner-heading"
                  className="mb-2 lg:text-lg text-base font-semibold text-nightsky"
                >
                  Hello by LocalCityWalks
                </h3>
                <p className="lg:text-base text-sm leading-[1.6] text-foreground">
                  Local-led private walking tours that blend iconic landmarks,
                  hidden local corners and personal stories, bringing the city
                  to life.
                </p>
              </div>
            </section>

            <section
              id="inclusions"
              className="mb-12"
              aria-labelledby="inclusions-heading"
            >
              <h2
                id="inclusions-heading"
                className="mb-4 text-xl font-semibold text-nightsky"
              >
                Inclusions
              </h2>
              <ul className="space-y-2 text-base leading-[1.6] text-foreground">
                <li className="flex items-center gap-3">
                  <Check
                    size={18}
                    className="shrink-0 text-[#16A34A]"
                    aria-hidden
                  />
                  <span>{cityDisplayName} walking tour</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check
                    size={18}
                    className="shrink-0 text-[#16A34A]"
                    aria-hidden
                  />
                  <span>Private local guide</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check
                    size={18}
                    className="shrink-0 text-[#16A34A]"
                    aria-hidden
                  />
                  <span>Local product sampling</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check
                    size={18}
                    className="shrink-0 text-[#16A34A]"
                    aria-hidden
                  />
                  <span>Personalized recommendations</span>
                </li>
              </ul>
            </section>

            <section className="mb-12" aria-labelledby="good-to-know-heading">
              <h2
                id="what-to-bring-heading"
                className="mb-4 text-xl font-semibold text-nightsky"
              >
                What to bring
              </h2>
              <ul className="list-disc space-y-2 pl-5 text-base leading-[1.6] text-foreground">
                <li>Weather-appropriate clothing</li>
                <li>Comfortable shoes</li>
              </ul>
            </section>

            <section className="mb-12" aria-labelledby="good-to-know-heading">
              <h2
                id="good-to-know-heading"
                className="mb-4 text-xl font-semibold text-nightsky"
              >
                Good to know
              </h2>
              <ul className="list-disc space-y-2 pl-5 text-base leading-[1.6] text-foreground">
                <li>Group size limited to 15 for an intimate experience.</li>
                <li>
                  Not suitable for participants with severe mobility
                  restrictions on uneven terrain.
                </li>
                <li>
                  Please inform us of any dietary requirements for the tasting.
                </li>
              </ul>
            </section>

            <section aria-labelledby="cancellation-policy-heading">
              <h2
                id="cancellation-policy-heading"
                className="mb-4 text-xl font-semibold text-nightsky"
              >
                Cancellation policy
              </h2>
              <p className="text-base leading-[1.6] text-foreground">
                Receive a full refund if you cancel at least 24 hours before the
                experience starts. No refund if cancelled less than 24 hours
                before the start time.
              </p>
            </section>
          </div>

          <div className="space-y-6">
            <div className="w-full lg:sticky lg:top-24">
              <Card
                id="request"
                className={
                  cardsWidgetUpdateEnabled
                    ? "border-0 bg-transparent py-0 shadow-none"
                    : "self-start rounded-lg border-[1.5px] border-border bg-white shadow-sm"
                }
              >
                <CardContent
                  className={cardsWidgetUpdateEnabled ? "p-0" : "p-6"}
                >
                  <TourRequestFormSection
                    cityName={gpCity ?? detail.data.title}
                    cardsWidgetUpdate={cardsWidgetUpdateEnabled}
                    bookingBootstrap={{
                      productId: id,
                      productTitle: detail.data.title,
                      cityName: gpCity ?? detail.data.title,
                      startTimes: detail.data.startTimes ?? [],
                      guidedLanguageOptions,
                      pricingCategories: detail.data.pricingCategories,
                      durationText: detail.data.durationText,
                      defaultRateId: detail.data.defaultRateId,
                      fromPriceAmount,
                      fromPriceCurrency,
                    }}
                  />
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {reviewsSection ? (
          <div className="w-full mt-16">{reviewsSection}</div>
        ) : null}

        <div id="faq" className="mt-16 scroll-mt-28">
          <h2 className="mb-6 text-2xl font-semibold text-nightsky">
            Frequently asked questions
          </h2>
          <FaqAccordion
            items={[
              {
                question: "Can I choose a different starting time?",
                answer:
                  "Yes, we offer flexible scheduling. Simply contact us with your preferred time and we'll do our best to accommodate. Most guides can adjust within a 2-hour window of the listed start time.",
              },
              {
                question: `Can I customize this ${cityDisplayName} walking tour?`,
                answer:
                  "Absolutely. All our private tours can be tailored to your interests. Let us know what you'd like to focus on — food, history, architecture, hidden gems — and your guide will adapt the route.",
              },
              {
                question:
                  "Can I book for bigger groups than your maximum group size?",
                answer:
                  "Yes! For groups larger than our standard maximum, we can arrange a private tour with one or more dedicated guides. Just send us a message with your group size and we'll put together a custom quote.",
              },
              {
                question:
                  "Can I book in a different language than the ones listed?",
                answer:
                  "We're always expanding our language options. If you don't see your preferred language listed, reach out to us — we may have a guide available or can help find one.",
              },
              {
                question: "Are there any entrance tickets included?",
                answer:
                  'This depends on the specific tour. Some tours include entrance fees (noted in the "What\'s included" section), while others focus on outdoor exploration. Any additional costs are always clearly listed before you book.',
              },
            ]}
          />
        </div>
        {/* Related tours stream in via Suspense — do not await in this page. */}
        <Suspense fallback={<RelatedToursSkeleton />}>
          <RelatedToursSection
            productId={id}
            citySlug={canonicalCity}
            cityCode={detail.data.googlePlace?.cityCode}
            countryCode={detail.data.googlePlace?.countryCode}
            countryName={detail.data.googlePlace?.country}
            cardsWidgetUpdate={cardsWidgetUpdateEnabled}
          />
        </Suspense>
      </div>
    </main>
  );
}
