import AlbumShelf from "../../components/photography/AlbumShelf";
import type { Metadata } from "next";
import Link from "next/link";
import PhotographyGallery from "../../components/photography/PhotographyGallery";
import PageIntro from "../../components/ui/PageIntro";
import Reveal from "../../components/ui/Reveal";
import { albums, photos } from "../../data/photos";

export const metadata: Metadata = {
  title: "Photography",
  description: "Jerry Chung’s photo gallery and map.",
};

export default function Photography() {
  return (
    <>
      <PageIntro
        eyebrow="01"
        title="Photography."
      />

      <AlbumShelf collection="photography" />
      <Reveal immediate delay={220}>
        <section className="section" aria-label="Photograph gallery">
          <PhotographyGallery photos={photos} albums={albums} />
        </section>
      </Reveal>

      <Reveal immediate delay={420}>
        <section className="section personal-note">
          <Link href="/journal/">Journal ↗</Link>
        </section>
      </Reveal>
    </>
  );
}
