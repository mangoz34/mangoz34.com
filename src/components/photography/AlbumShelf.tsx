"use client";

import { useEffect, useState } from "react";
import { albumHref, type PhotoCollection } from "./galleryNavigation";
import SectionHead from "../ui/SectionHead";
import Button from "../ui/Button";

interface Album {
  id: string;
  name: string;
  count: number;
  cover: string;
}

export default function AlbumShelf({ collection }: { collection: PhotoCollection }) {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/albums?collection=" + collection, { signal: controller.signal })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(data => {
        if (!Array.isArray(data.albums)) throw new Error();
        if (!controller.signal.aborted) setAlbums(data.albums);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [collection, attempt]);

  if (failed) return <p role="status">Albums unavailable. <Button onClick={() => {
    setFailed(false);
    setAttempt(value => value + 1);
  }}>Retry albums</Button></p>;
  if (!albums.length) return null;
  return (
    <section className="section" aria-labelledby="albums">
      <SectionHead title="Albums" id="albums"><span className="date">{albums.length}</span></SectionHead>
      <div className="album-shelf">
        {albums.map(album => (
          <a href={albumHref(album.id, collection)} key={album.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/photo-media/${album.cover}/thumb`} width="480" height="360" loading="lazy" alt="" />
            <span>{album.name}</span>
            <small className="date">{album.count} {album.count === 1 ? "photo" : "photos"} ↗</small>
          </a>
        ))}
      </div>
    </section>
  );
}
