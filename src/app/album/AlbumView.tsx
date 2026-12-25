"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { FiColumns, FiGrid } from "react-icons/fi";
import type { PhotoItem } from "../../data/photos";
import PhotoGallery from "../../components/photography/PhotoGallery";
import ModeSwitch from "../../components/photography/ModeSwitch";
import { albumHref } from "../../components/photography/galleryNavigation";
import SectionHead from "../../components/ui/SectionHead";

interface AlbumData { name: string; photos: PhotoItem[] }

export default function AlbumView() {
  const query = useSearchParams();
  const id = query.get("id") ?? "";
  const collection = query.get("collection") === "oshikatsu" ? "oshikatsu" : "photography";
  const href = albumHref(id, collection);
  const [album, setAlbum] = useState<AlbumData>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [contact, setContact] = useState(false);
  const [copy, setCopy] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setAlbum(undefined);
    setCopy("");
    fetch("/api/albums?" + new URLSearchParams({ collection, id }), { signal: controller.signal })
      .then(async response => {
        if (!response.ok) {
          if (!controller.signal.aborted) setError(response.status === 404 ? "Album unavailable." : "Couldn’t load this album.");
          return;
        }
        const data = await response.json();
        if (!controller.signal.aborted) setAlbum(data);
      })
      .catch(() => { if (!controller.signal.aborted) setError("Couldn’t load this album."); });
    return () => controller.abort();
  }, [id, collection, attempt]);

  useEffect(() => {
    if (!album) return;
    const previous = document.title;
    document.title = album.name + " · mangoz34";
    return () => { document.title = previous; };
  }, [album]);

  useEffect(() => {
    if (copy !== "Copied") return;
    const timer = setTimeout(() => setCopy(""), 2000);
    return () => clearTimeout(timer);
  }, [copy]);

  async function share() {
    const url = new URL(href, location.origin).href;
    try { await navigator.clipboard.writeText(url); setCopy("Copied"); }
    catch { setCopy(url); }
  }

  return (
    <>
      <section className="hero page-hero album-hero">
        <p className="eyebrow"><a href={`/${collection}/#albums`}>← {collection === "oshikatsu" ? "推し活" : "Photography"}</a></p>
        <h1>{album?.name ?? "Album"}</h1>
        {album ? <div className="about-links">
          <button className="gallery-retry" onClick={share}>Copy album link</button>
          <span role="status">{copy === "Copied" ? copy : ""}</span>
          {copy && copy !== "Copied" && <input aria-label="Album link" readOnly value={copy} onFocus={e => e.target.select()} />}
        </div> : <p role="status">{error || "Loading album…"} {error && <button className="gallery-retry" onClick={() => setAttempt(n => n + 1)}>Retry</button>}</p>}
      </section>
      {album && <section className="section" aria-label="Album photos">
        <SectionHead id="gallery" title={album.photos.length === 1 ? "1 photo" : `${album.photos.length} photos`} tabIndex={-1} className="gallery-heading">
          <ModeSwitch label="Gallery layout" second={contact} onChange={setContact}
            options={[{ icon: FiColumns, name: "Masonry" }, { icon: FiGrid, name: "Contact Sheet" }]} />
        </SectionHead>
        <PhotoGallery photos={album.photos} layout={contact ? "contact" : "masonry"} />
      </section>}
    </>
  );
}
