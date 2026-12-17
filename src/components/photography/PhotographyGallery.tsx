"use client";

import { useEffect, useMemo, useState } from "react";
import type { PhotoAlbum, PhotoItem } from "../../data/photos";
import { FiColumns, FiGrid, FiX } from "react-icons/fi";
import { PhotoMap, usePhotoPlaces } from "./PhotoMap";
import ModeSwitch from "./ModeSwitch";
import PhotoGallery from "./PhotoGallery";

function usePublicPhotos(local: readonly PhotoItem[]) {
  const [uploaded, setUploaded] = useState<PhotoItem[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/gallery", { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Gallery unavailable");
        return response.json();
      })
      .then(data => {
        if (!Array.isArray(data.photos)) throw new Error("Invalid gallery");
        setUploaded(data.photos);
        setStatus("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, []);
  const items = useMemo(() => [...uploaded, ...local], [uploaded, local]);
  return { items, status };
}

interface Props {
  photos: readonly PhotoItem[];
  albums: readonly PhotoAlbum[];
}

export default function PhotographyGallery({ photos, albums }: Props) {
  const [contact, setContact] = useState(false);
  const { items, status } = usePublicPhotos(photos);
  const [canManage, setCanManage] = useState(false);
  const { groups, resolving, failed } = usePhotoPlaces(items);
  const [placeId, setPlaceId] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/photo-admin/session", { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => setCanManage(Boolean(data?.canManage)))
      .catch(() => {});
    const sync = () => setPlaceId(new URLSearchParams(window.location.search).get("place") ?? "");
    sync();
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (status === "loading" || resolving) return;
    const anchor = window.location.hash;
    if (anchor === "#gallery" || anchor === "#photo-map") {
      document.getElementById(anchor.slice(1))?.scrollIntoView();
    }
  }, [status, resolving]);

  function selectPlace(id: string) {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("place", id);
    else url.searchParams.delete("place");
    url.hash = "gallery";
    if (url.href !== window.location.href) window.history.pushState(null, "", url);
    setPlaceId(id);

    requestAnimationFrame(() => {
      const heading = document.getElementById("gallery");
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: "start" });
    });
  }

  const place = groups.find(item => item.id === placeId || item.name.toLowerCase() === placeId);
  const visible = place ? place.frames : items;
  const waiting = status === "loading" || (Boolean(placeId) && resolving);
  const catalog = new Map(albums.map((album) => [album.id, album]));
  for (const { albumId } of visible) {
    if (albumId && !catalog.has(albumId)) catalog.set(albumId, { id: albumId, title: albumId });
  }

  return (
    <>
      <div className="section-head gallery-heading">
        <h2 id="gallery" tabIndex={-1}>Gallery</h2>
        {items.length > 0 && (
          <ModeSwitch
            label="Gallery layout"
            options={[
              { icon: FiColumns, name: "Masonry" },
              { icon: FiGrid, name: "Contact Sheet" },
            ]}
            second={contact}
            onChange={setContact}
          />
        )}
        <div className="gallery-heading-actions">
          {items.length > 0 && (
            <span className="date">{visible.length} {visible.length === 1 ? "frame" : "frames"}</span>
          )}
          {canManage && <a href="/photo-admin/">管理照片</a>}
        </div>
      </div>
      {placeId && !waiting && (
        <div className="place-tools">
          <button type="button" className="place-clear" onClick={() => selectPlace("")} aria-label="Clear location filter">
            {place?.name ?? "Location unavailable · showing all"} <FiX aria-hidden="true" />
          </button>
        </div>
      )}
      {status === "error" && <p className="muted" role="status">The gallery could not load all photographs. Please refresh to try again.</p>}
      {waiting && (!visible.length || placeId) ? (
        <p role="status" className="muted">Loading photographs…</p>
      ) : (
        <PhotoGallery key={placeId} layout={contact ? "contact" : "masonry"} photos={visible} albums={[...catalog.values()]} />
      )}
      {status !== "loading" && (
        <PhotoMap groups={groups} selected={place?.id} onSelect={selectPlace} failed={failed} resolving={resolving} />
      )}
    </>
  );
}
