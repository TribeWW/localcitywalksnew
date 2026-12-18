"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

import { WaveEmoji } from "../shared/WaveEmoji";

gsap.registerPlugin(useGSAP);

/*
  GuideGreetings: three guide faces with a rotating greeting bubble ("👋 Hallo! I'm Anna. I guide in Frankfurt.").

  - Faces are stacked: 48px, overlapping by 16px, each with a 2px white border.
  - Stacking follows the speaker: z-index = 10 - distance from the active face. Active face on top, its
    neighbours below it, the furthest one at the back. First active: 1 > 2 > 3. Middle active: 2 on top of
    both. Last active: 3 > 2 > 1. No face is ever covered on both sides by a lower-priority face.
  - Every 4s the next guide becomes active: their face gets a 2px Brand Dark ring and the bubble changes
    (fade + small rise), then the 👋 waves once. Hover or keyboard focus on a face makes that guide active
    and pauses the cycle.
  - Below sm the bubble sits above the faces, both centred, with its pointer in the middle. From sm they sit
    side by side, with the tail in the bottom left corner.
  - Bubble text: one weight (regular 400), wave emoji only, no flag (emoji flags render as letters on
    Windows, and flags mark countries, not languages).
  - bubbleWidthClass: optional fixed width for the bubble slot. Use it when the row is centred, so the faces
    don't shift sideways when a shorter or longer greeting comes in. Only needed from sm (side by side).
  - Pauses while `paused` is true (the hero passes this while the search field has focus), so it never
    pulls attention from the search. Under prefers-reduced-motion it does not rotate or wave: first
    greeting only.
  - Copy rule: "I guide in {city}", never "I live in" / "from": not every guide lives in the city.
  - PLACEHOLDER DATA: names are made up for the mockup. Live: real guides with their OK, one square photo each.
  - Sizes on the 8px grid: faces 48px, 16px overlap; 16px gap to the bubble (beside or below it).
*/

interface Guide {
  name: string;
  city: string;
  hello: string;
  /** Square headshot, no border or round crop. */
  photo: string;
}

const GUIDES: Guide[] = [
  {
    name: "Anna",
    city: "Frankfurt",
    hello: "Hallo",
    photo: "/images/Anna.jpg",
  },
  {
    name: "Luis",
    city: "Sevilla",
    hello: "Hola",
    photo: "/images/Luis.jpg",
  },
  {
    name: "Inês",
    city: "Lisbon",
    hello: "Olá",
    photo: "/images/Ines.jpg",
  },
];

const CYCLE_MS = 4000;

export function GuideGreetings({
  paused = false,
  bubbleWidthClass = "",
}: {
  paused?: boolean;
  bubbleWidthClass?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const guide = GUIDES[active];

  useEffect(() => {
    if (paused || hovering || focused) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;

    const stop = () => {
      if (timer === undefined) return;
      window.clearInterval(timer);
      timer = undefined;
    };

    const start = () => {
      if (timer !== undefined) return;
      timer = window.setInterval(() => {
        setActive((index) => (index + 1) % GUIDES.length);
      }, CYCLE_MS);
    };

    const onMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) stop();
      else start();
    };

    if (!motionQuery.matches) start();
    motionQuery.addEventListener("change", onMotionChange);

    return () => {
      stop();
      motionQuery.removeEventListener("change", onMotionChange);
    };
  }, [paused, hovering, focused]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-greeting-bubble]", {
          autoAlpha: 0,
          y: 8,
          duration: 0.32,
          ease: "power2.out",
        });
      });

      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [active], revertOnUpdate: true },
  );

  return (
    <div
      ref={rootRef}
      className="flex flex-col-reverse items-center gap-4 sm:flex-row"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocused(false);
        }
      }}
    >
      <div className="flex flex-shrink-0">
        {GUIDES.map((item, index) => (
          <button
            key={item.name}
            type="button"
            onMouseEnter={() => setActive(index)}
            onFocus={() => setActive(index)}
            aria-label={`${item.name}, guide in ${item.city}`}
            className={`relative h-12 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-white p-0 ${
              index === 0 ? "" : "-ml-4"
            } ${
              index === active
                ? "ring-2 ring-brand-dark"
                : "ring-0 ring-brand-dark"
            }`}
            style={{
              backgroundImage: `url(${item.photo})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              zIndex: 10 - Math.abs(index - active),
            }}
          />
        ))}
      </div>

      <div className={`min-w-0 text-center sm:text-left ${bubbleWidthClass}`}>
        <div
          key={active}
          data-greeting-bubble
          className="relative inline-block rounded-3xl bg-white px-4 py-3 text-left text-sm font-normal leading-relaxed text-brand-dark shadow-md"
        >
          <WaveEmoji context="greeting" className="mr-1" />
          {guide.hello}! I&apos;m {guide.name}. I guide in {guide.city}.
          <span
            aria-hidden
            className="absolute top-full left-1/2 -translate-x-1/2 border-x-8 border-t-8 border-x-transparent border-t-white sm:left-5 sm:translate-x-0"
          />
        </div>
      </div>
    </div>
  );
}
