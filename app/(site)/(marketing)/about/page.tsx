import { AboutLetter } from "@/components/about/AboutLetter";
import { buildAboutPageMetadata } from "@/lib/about/page-metadata";

export const metadata = buildAboutPageMetadata();

export default function AboutPage() {
  return (
    <main className="overflow-x-clip bg-white">
      <div className="mx-auto w-full max-w-6xl px-4 pb-0 pt-12 md:px-8 md:pt-20 lg:pb-16">
        <AboutLetter />
      </div>
    </main>
  );
}
