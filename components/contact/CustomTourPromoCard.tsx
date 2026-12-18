import Image from "next/image";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/shared/SectionHeading";

/**
 * Promo card encouraging custom tour inquiries on the contact page.
 */
export function CustomTourPromoCard() {
  return (
    <Card>
      <div className="flex justify-start">
        <Image
          src="/illustrations/elena-contact.svg"
          alt="Elena from LocalCityWalks giving a thumbs up"
          width={843}
          height={940}
          className="h-auto w-32"
        />
      </div>
      <SectionHeading
        title="Looking for a customised experience?"
        lead="We organise tailor-made walking experiences for private groups, families, and corporate events. Just contact us here and we'll take it from there."
      />
    </Card>
  );
}
