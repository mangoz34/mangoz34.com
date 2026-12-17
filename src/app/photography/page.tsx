import type { Metadata } from "next";
import Link from "next/link";
import PhotographyGallery from "../../components/photography/PhotographyGallery";
import Reveal from "../../components/ui/Reveal";
import { albums, photos } from "../../data/photos";

export const metadata: Metadata = {
  title: "Photography",
  description: "The world through my lens — places, moments, and details worth remembering.",
};

export default function Photography() {
  return (
    <>
      <Reveal immediate>
        <section className="hero page-hero">
          <p className="eyebrow">01 / Exploring</p>
          <h1>Photography.</h1>
          <p className="lead">Finding beauty in the everyday.</p>
          <p className="muted prose">
            Places, moments, and quiet details worth remembering.
          </p>
        </section>
      </Reveal>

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
