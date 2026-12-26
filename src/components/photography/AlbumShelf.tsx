"use client";

import { useEffect, useState } from "react";
import { albumHref, type PhotoCollection } from "./galleryNavigation";
import SectionHead from "../ui/SectionHead";
import { useRetry } from "../ui/useRetry";

interface Album {
  id: string;
  name: string;
  count: number;
  cover: string;
  description?: string;
}

export default function AlbumShelf({ collection }: { collection: PhotoCollection }) {
  const [albums, setAlbums] = useState<Album[]>([]);
  const { attempt, feedback, fail, succeed } = useRetry({
    headingId: "albums", fallbackId: "gallery", label: "Retry albums",
  });

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/albums?collection=" + collection, { signal: controller.signal })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(data => {
        if (!Array.isArray(data.albums)) throw new Error();
        if (controller.signal.aborted) return;
        setAlbums(data.albums);
        succeed();
      })
      .catch(() => { if (!controller.signal.aborted) fail("Albums unavailable."); });
    return () => controller.abort();
  }, [collection, attempt, fail, succeed]);

  if (feedback) return feedback;
  if (!albums.length) return null;
  return (
    <section className="section" aria-labelledby="albums">
      <SectionHead title="Albums" id="albums" tabIndex={-1}><span className="date">{albums.length}</span></SectionHead>
      <div className="album-shelf">
        {albums.map(album => (
          <a href={albumHref(album.id, collection)} key={album.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/photo-media/${album.cover}/thumb`} width="480" height="360" loading="lazy" alt="" />
            <span>{album.name}</span>
            {album.description && <p className="album-shelf-desc">{album.description}</p>}
            <small className="date">{album.count} {album.count === 1 ? "photo" : "photos"} ↗</small>
          </a>
        ))}
      </div>
    </section>
  );
}
