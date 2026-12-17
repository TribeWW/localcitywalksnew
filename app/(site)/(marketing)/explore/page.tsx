import { Suspense } from "react";
import ExploreCatalog from "@/components/explore/ExploreCatalog";
import ExploreCatalogSkeleton from "@/components/explore/ExploreCatalogSkeleton";
import ExploreCoverageClaim from "@/components/explore/ExploreCoverageClaim";
import { ExploreJsonLdSection } from "@/components/seo/ExploreJsonLdSection";
import { buildExplorePageMetadata } from "@/lib/explore/page-metadata";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { WaveEmoji } from "@/components/shared/WaveEmoji";

export const metadata = buildExplorePageMetadata();

/**
 * ISR for `/explore` (1 hour).
 * Balances freshness of the catalog HTML with reduced Bokun/Sanity load.
 */
export const revalidate = 3600;

/** Render the Explore page; hero streams while catalog and JSON-LD resolve in Suspense. */
export default function ExplorePage() {
  return (
    <main className="bg-white">
      <Suspense fallback={null}>
        <ExploreJsonLdSection />
      </Suspense>
      <div className="bg-section-bg">
        <div className="mx-auto w-full max-w-[1140px] px-4 py-6 md:px-8 md:py-8 xl:px-0">
          <SectionHeading
            as="h1"
            size="large"
            leadGap="compact"
            title={
              <>
                <WaveEmoji /> Hello Walks
              </>
            }
            lead="Local-led private walking tours that blend iconic landmarks, hidden local corners and personal stories, bringing the city to life."
          />

          <Suspense fallback={null}>
            <ExploreCoverageClaim />
          </Suspense>
        </div>
      </div>

      <div className="w-full">
        <Suspense fallback={<ExploreCatalogSkeleton />}>
          <ExploreCatalog />
        </Suspense>
      </div>
    </main>
  );
}
