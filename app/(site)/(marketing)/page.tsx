import { Suspense } from "react";
import HomeSpotlight from "@/components/home/HomeSpotlight";
import CustomTourBanner from "@/components/home/CustomTourBanner";
import Reviews from "@/components/home/Reviews";
import { OrganizationJsonLd } from "@/components/seo/OrganizationJsonLd";
import About from "@/components/home/About";
import HeroSection from "@/components/home/HeroSection";

/**
 * Renders the landing page layout with the reviews section.
 *
 * The layout contains the hero section, About, HomeSpotlight, plus CustomTourBanner.
 * Emits Organization JSON-LD (homepage only) so tour provider `@id` refs resolve to one entity.
 *
 * @returns The page's JSX layout with the `Reviews` section.
 */
export default async function Home() {
  return (
    <>
      <OrganizationJsonLd />
      <HeroSection />
      <Suspense fallback={null}>
        <HomeSpotlight />
      </Suspense>
      <Suspense fallback={null}>
        <Reviews />
      </Suspense>
      <section className="my-8 px-4 md:px-0 mx-auto max-w-[1140px]">
        <CustomTourBanner />
      </section>
      <section
        className="px-4 pt-16 pb-0 md:px-8 lg:pb-16 mx-auto max-w-[1140px]"
        aria-labelledby="about-title"
      >
        <About />
      </section>
    </>
  );
}
