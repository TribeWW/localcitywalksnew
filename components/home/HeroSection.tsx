"use client";

import { useState } from "react";
import { IconText } from "../shared/IconText";
import { NavSearchHeroField } from "@/components/shared/nav-search/NavSearch";
import { GuideGreetings } from "./GuideGreetings";

const VALUES = [
  "Private groups",
  "Personalised itineraries",
  "Hand-picked local guides",
];

const HeroSection = () => {
  const [searchFocused, setSearchFocused] = useState(false);

  return (
    <section className="w-full bg-gradient-to-b from-hero-sky to-white font-sans">
      <div className="mx-auto flex max-w-page flex-col items-center gap-6 px-4 pt-12 pb-0 text-center md:px-8 lg:pt-16 lg:pb-8">
        <GuideGreetings
          paused={searchFocused}
          bubbleWidthClass="sm:w-64 sm:whitespace-nowrap"
        />

        <h1 className="m-0 max-w-[720px] text-3xl font-semibold leading-tight text-brand-dark lg:text-5xl">
          City walking tours led by trusted local guides
        </h1>

        <div
          className="w-full max-w-[560px] text-left"
          onFocusCapture={() => setSearchFocused(true)}
          onBlurCapture={(event) => {
            if (
              !event.currentTarget.contains(event.relatedTarget as Node | null)
            ) {
              setSearchFocused(false);
            }
          }}
        >
          <NavSearchHeroField />
        </div>

        <ul className="m-0 flex list-none flex-col items-center gap-2 p-0 sm:flex-row sm:justify-center sm:gap-6">
          {VALUES.map((value) => (
            <IconText key={value} as="li" tone="dark" size="medium">
              {value}
            </IconText>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default HeroSection;
