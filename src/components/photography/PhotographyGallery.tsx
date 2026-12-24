"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PhotoAlbum, PhotoItem } from "../../data/photos";
import { FiColumns, FiGrid, FiX } from "react-icons/fi";
import { PhotoMap, usePhotoPlaces } from "./PhotoMap";
import ModeSwitch from "./ModeSwitch";
import PhotoGallery from "./PhotoGallery";

function usePublicPhotos(local: readonly PhotoItem[], onReady: () => void) {
  const [uploaded, setUploaded] = useState<PhotoItem[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const retryPending = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/gallery", { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Gallery unavailable");
        return response.json();
      })
      .then(data => {
        if (!Array.isArray(data.photos)) throw new Error("Invalid gallery");
        if (controller.signal.aborted) return;
        onReady();
        setUploaded(data.photos);
        setStatus("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setStatus("error"); })
      .finally(() => { if (!controller.signal.aborted) retryPending.current = false; });
    return () => controller.abort();
  }, [attempt, onReady]);
  function retry() {
    if (status !== "error" || retryPending.current) return;
    retryPending.current = true;
    setStatus("loading");
    setAttempt(value => value + 1);
  }
  const items = useMemo(() => [...uploaded, ...local], [uploaded, local]);
  return { items, status, retry, hasRetried: attempt > 0 };
}

interface Props {
  photos: readonly PhotoItem[];
  albums: readonly PhotoAlbum[];
}

export default function PhotographyGallery({ photos, albums }: Props) {
  const [contact, setContact] = useState(false);
  const galleryHeading = useRef<HTMLHeadingElement>(null);
  const retryButton = useRef<HTMLButtonElement>(null);
  const onGalleryReady = useCallback(() => {
    if (retryButton.current && document.activeElement === retryButton.current) {
      galleryHeading.current?.focus({ preventScroll: true });
    }
  }, []);
  const { items, status, retry, hasRetried } = usePublicPhotos(photos, onGalleryReady);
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
    if (status === "loading" || resolving || hasRetried) return;
    const anchor = window.location.hash;
    if (anchor === "#gallery" || anchor === "#photo-map") {
      document.getElementById(anchor.slice(1))?.scrollIntoView();
    }
  }, [status, resolving, hasRetried]);

  function selectPlace(id: string) {
    const url = new URL(window.location.href);
    url.searchParams.delete("photo");
    if (id) url.searchParams.set("place", id);
    else url.searchParams.delete("place");
    url.hash = "gallery";
    if (url.href !== window.location.href) window.history.pushState(null, "", url);
    setPlaceId(id);

    requestAnimationFrame(() => {
      const heading = galleryHeading.current;
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: "start" });
    });
  }

  const place = groups.find(item => item.id === placeId || item.name.toLowerCase() === placeId);
  const visible = place ? place.frames : items;
  const waitingForPlace = Boolean(placeId) && resolving;
  const loadingGallery = status === "loading";
  const retrying = loadingGallery && hasRetried;
  const showGallery = !waitingForPlace && (visible.length > 0 || status === "ready");
  const showRetry = status === "error" || retrying;
  const message = retrying
    ? "Retrying photo gallery…"
    : status === "error"
      ? visible.length
        ? "Couldn’t load more photographs. The available photos are still shown below."
        : "Couldn’t load the photo gallery."
      : waitingForPlace
        ? "Finding photographs for this location…"
        : loadingGallery && !visible.length
          ? "Loading photographs…"
          : "";
  const catalog = new Map(albums.map((album) => [album.id, album]));
  for (const { albumId } of visible) {
    if (albumId && !catalog.has(albumId)) catalog.set(albumId, { id: albumId, title: albumId });
  }

  return (
    <>
      <div className="section-head gallery-heading">
        <h2 id="gallery" tabIndex={-1} ref={galleryHeading}>Gallery</h2>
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
      {placeId && !waitingForPlace && (!loadingGallery || hasRetried) && (
        <div className="place-tools">
          <button type="button" className="place-clear" onClick={() => selectPlace("")} aria-label="Clear location filter">
            {place?.name ?? "Location unavailable · showing all"} <FiX aria-hidden="true" />
          </button>
        </div>
      )}
      <div className="gallery-feedback">
        <span role="status" className="muted">{message}</span>
        {showRetry && (
          <button
            type="button"
            ref={retryButton}
            className="gallery-retry"
            aria-disabled={retrying || undefined}
            onClick={retry}
          >
            Retry gallery
          </button>
        )}
      </div>
      {showGallery && (
        <PhotoGallery ready={status === "ready"} key={placeId} layout={contact ? "contact" : "masonry"} photos={visible} albums={[...catalog.values()]} />
      )}
      {(!loadingGallery || hasRetried || items.length > 0) && (
        <PhotoMap groups={groups} selected={place?.id} onSelect={selectPlace} failed={failed} resolving={resolving} />
      )}
    </>
  );
}
