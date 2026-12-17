"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export function WaveEmoji() {
  const handRef = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.set(handRef.current, {
        transformOrigin: "70% 80%",
      });

      gsap.to(handRef.current, {
        keyframes: [
          { rotation: 16 },
          { rotation: -8 },
          { rotation: 14 },
          { rotation: -4 },
          { rotation: 0 },
        ],
        defaults: {
          duration: 0.18,
          ease: "sine.inOut",
        },
        delay: 0.25,
        ease: "none",
      });
    });

    return () => mm.revert();
  });

  return (
    <span ref={handRef} aria-hidden="true" className="inline-block">
      👋
    </span>
  );
}
