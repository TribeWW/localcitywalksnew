import { JamesWavingIllustration } from "@/components/about/JamesWavingIllustration";

/*
  About page: a letter from the team, with James waving beside it. FINAL layout (Dec 2026).

  - Desktop (lg+): text column fixed at 576px on the left. James on the curved orange line, centred
    vertically against the text and horizontally in the remaining space, up to 432px wide.
  - Mobile and tablet (below lg): James centred below the sign-off, up to 320px wide, 48px above him.
  - Gap to the footer's grey card: page uses pb-0 / lg:pb-16 (Footer chrome from marketing layout).
  - White background on purpose: it reads as a letter, and James's collar and shirt lines are white.
*/

const PARAGRAPHS = [
  "That's why we created LocalCityWalks. We are travellers, explorers and naturally curious people. To us, the best way to discover a city is on foot, through the eyes and stories of its locals. And who better to tell them than those who know it best? We value cultural heritage, care about our planet and advocate a more conscious way of travelling.",
  "Our reach is global, but our connections are personal. Behind LocalCityWalks is a close-knit community of passionate local guides. We speak with them, know them by name and share their enthusiasm for discovery and cultural exchange. Because no matter how far our reach extends, travel will always be about the places you see and the people you meet.",
  "Let's explore together.",
];

export function AboutLetter() {
  return (
    <div className="flex flex-col items-start gap-12 lg:flex-row lg:items-center lg:gap-8 xl:gap-16">
      <article className="w-full lg:w-[576px] lg:shrink-0">
        <h1
          className="m-0 mb-8 text-balance text-3xl font-semibold leading-tight tracking-[-0.01em] text-nightsky lg:text-5xl"
        >
          We believe every city has a story worth telling.
        </h1>
        <div className="flex max-w-[576px] flex-col gap-6 text-lg leading-relaxed text-nightsky">
          {PARAGRAPHS.map((p) => (
            <p key={p} className="m-0">
              {p}
            </p>
          ))}
          <p className="m-0">
            Yours truly,
            <br />
            <span className="font-semibold text-nightsky">
              The LocalCityWalks Team
            </span>
          </p>
        </div>
      </article>

      <div className="flex w-full min-w-0 justify-center lg:flex-1">
        <JamesWavingIllustration className="w-full max-w-[320px] lg:max-w-[432px]" />
      </div>
    </div>
  );
}
