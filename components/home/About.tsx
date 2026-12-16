import React from "react";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { TextLink } from "@/components/shared/TextLink";

const About = () => {
  return (
    <div className="bg-white px-4 pt-16 pb-0 md:px-8 lg:pb-16">
      <div className="text-center">
        <SectionHeading
          size="large"
          align="center"
          titleId="about-title"
          title="About LocalCityWalks"
          lead="LocalCityWalks connects travellers with trusted local guides for private walking tours across Europe."
          leadTone="dark"
        />
        <TextLink href="/about" className="mt-8">
          Read our story
        </TextLink>
      </div>
    </div>
  );
};

export default About;
