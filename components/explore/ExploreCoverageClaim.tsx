import Image from "next/image";
import {
  formatExploreCoverageClaim,
  getExploreCoverage,
} from "@/lib/explore/coverage";

/**
 * Explore hero coverage line: live city/country counts from Sanity.
 * Renders nothing when coverage cannot be loaded or no destinations qualify.
 */
export default async function ExploreCoverageClaim() {
  const coverage = await getExploreCoverage();
  if (!coverage) return null;

  return (
    <div className="mt-4 flex items-center gap-3">
      <Image
        src="/localguides-avatars.png"
        alt="Local guides avatars"
        width={304}
        height={80}
        className="h-10 w-auto"
      />
      <span className="text-sm font-medium text-brand-dark">
        {formatExploreCoverageClaim(coverage)}
      </span>
    </div>
  );
}
