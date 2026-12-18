import type { Metadata } from "next";
import Link from "next/link";
import PhotographyGallery from "../../components/photography/PhotographyGallery";
import PageIntro from "../../components/ui/PageIntro";
import Reveal from "../../components/ui/Reveal";
import { albums, photos } from "../../data/photos";

export const metadata: Metadata = {
  title: "Photography",
  description: "The world through my lens — places, moments, and details worth remembering.",
};

export default function Photography() {
  return (
    <>
      <PageIntro
        eyebrow="01 / Exploring"
        title="Photography."
        lead="Finding beauty in the everyday."
        description="Places, moments, and quiet details worth remembering."
      />

      <Reveal immediate delay={220}>
        <section className="section" aria-label="Photograph gallery">
          <PhotographyGallery photos={photos} albums={albums} />
        </section>
      </Reveal>

      <Reveal immediate delay={420}>
        <section className="section personal-note">
          <Link href="/coding">Explore coding ↗</Link>
        </section>
      </Reveal>
    </>
  );
}
