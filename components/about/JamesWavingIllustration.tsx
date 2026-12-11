import Image from "next/image";
import { cn } from "@/lib/utils";

interface JamesWavingIllustrationProps {
  className?: string;
  title?: string;
}

/**
 * Illustrated LocalCityWalks guide waving hello (curved cut baked into the asset).
 */
export function JamesWavingIllustration({
  className,
  title = "An illustrated LocalCityWalks guide waving hello",
}: JamesWavingIllustrationProps) {
  return (
    <Image
      src="/james-waving.png"
      alt={title}
      title={title}
      width={1024}
      height={982}
      className={cn("h-auto w-full", className)}
      priority={false}
    />
  );
}
