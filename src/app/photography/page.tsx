import type { Metadata } from "next";
import Link from "next/link";
import PhotoGallery from "../../components/photography/PhotoGallery";
import Reveal from "../../components/ui/Reveal";
import { albums, photos, photoPlaces } from "../../data/photos";

export const metadata: Metadata = {
  title: "Photography",
  description: "The world through my lens — places, moments, and details worth remembering.",
};

export default async function Photography({ searchParams }: { searchParams: Promise<{ place?: string | string[] }> }) {
  const { place } = await searchParams;
  const initialPlaceId = typeof place === "string" && photoPlaces.some(p => p.id === place && photos.some(photo => photo.placeId === p.id)) ? place : undefined;
  return (
    <>
      <Reveal immediate>
        <section className="hero page-hero">
          <p className="eyebrow">02 / Exploring</p>
          <h1>Photography.</h1>
          <p className="lead">Finding beauty in the everyday.</p>
          <p className="muted prose">
            Places, moments, and quiet details worth remembering.
          </p>
        </section>
      </Reveal>

      <Reveal immediate delay={220}>
        <section className="section" aria-label="Photograph gallery">
          <div className="section-head">
            <h2>Gallery</h2>
            {photos.length > 0 && (
              <span className="date">
                {photos.length} {photos.length === 1 ? "frame" : "frames"}
              </span>
            )}
          </div>
          <PhotoGallery key={initialPlaceId ?? "all"} photos={photos} albums={albums} places={photoPlaces} initialPlaceId={initialPlaceId} />
        </section>
      </Reveal>

      <Reveal immediate delay={420}>
        <section className="section personal-note">
          <p className="muted">Looking for the engineering side?</p>
          <Link href="/coding">Explore coding ↗</Link>
        </section>
      </Reveal>
    </>
  );
}
