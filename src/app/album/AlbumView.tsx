"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { PhotoItem } from "../../data/photos";
import PhotoGallery from "../../components/photography/PhotoGallery";
import GalleryLayoutSwitch from "../../components/photography/GalleryLayoutSwitch";
import { albumHref, type PhotoCollection } from "../../components/photography/galleryNavigation";
import SectionHead from "../../components/ui/SectionHead";
import { useRetry } from "../../components/ui/useRetry";
import CopyAction from "../../components/ui/CopyAction";

interface AlbumData { name: string; description?: string; photos: PhotoItem[] }

export default function AlbumView() {
  const query = useSearchParams();
  const id = query.get("id") ?? "";
  const collection = query.get("collection") === "oshikatsu" ? "oshikatsu" : "photography";
  return <Album key={albumHref(id, collection)} id={id} collection={collection} />;
}

function Album({ id, collection }: { id: string; collection: PhotoCollection }) {
  const href = albumHref(id, collection);
  const [album, setAlbum] = useState<AlbumData>();
  const { attempt, feedback, fail, succeed } = useRetry({ headingId: "album-title" });
  const [contact, setContact] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/albums?" + new URLSearchParams({ collection, id }), { signal: controller.signal })
      .then(async response => {
        if (!response.ok) {
          if (!controller.signal.aborted) fail(response.status === 404 ? "Album unavailable." : "Couldn’t load this album.");
          return;
        }
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (!Array.isArray(data.photos)) throw new Error("Invalid album");
        setAlbum(data);
        succeed();
      })
      .catch(() => { if (!controller.signal.aborted) fail("Couldn’t load this album."); });
    return () => controller.abort();
  }, [id, collection, attempt, fail, succeed]);

  useEffect(() => {
    if (!album) return;
    const previous = document.title;
    document.title = album.name + " · mangoz34";
    return () => { document.title = previous; };
  }, [album]);

  return (
    <>
      <section className="hero page-hero album-hero">
        <p className="eyebrow"><a href={`/${collection}/#albums`}>← {collection === "oshikatsu" ? "推し活" : "Photography"}</a></p>
        <h1 id="album-title" tabIndex={-1}>{album?.name ?? "Album"}</h1>
        {album?.description && <p className="album-description">{album.description}</p>}
        {album ? <div className="about-links">
          <CopyAction label="Copy album link" fieldLabel="Album link" target={href}
            getText={() => new URL(href, location.origin).href} />
        </div> : feedback ?? <p role="status">Loading album…</p>}
      </section>
      {album && <section className="section" aria-label="Album photos">
        <SectionHead id="gallery" title={album.photos.length === 1 ? "1 photo" : `${album.photos.length} photos`} tabIndex={-1} className="gallery-heading">
          <GalleryLayoutSwitch contact={contact} onChange={setContact} />
        </SectionHead>
        <PhotoGallery photos={album.photos} layout={contact ? "contact" : "masonry"} />
      </section>}
    </>
  );
}
