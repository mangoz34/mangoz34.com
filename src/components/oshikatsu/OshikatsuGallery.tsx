"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FiColumns, FiGrid } from "react-icons/fi";
import type { PhotoAlbum, PhotoItem } from "../../data/photos";
import ModeSwitch from "../photography/ModeSwitch";
import PhotoGallery from "../photography/PhotoGallery";
import SectionHead from "../ui/SectionHead";
import { galleryContext } from "../photography/galleryNavigation";
import { usePublicPhotos } from "../photography/usePublicPhotos";

interface Props {
  photos?: readonly PhotoItem[];
  albums?: readonly PhotoAlbum[];
}

export default function OshikatsuGallery({ photos = [], albums = [] }: Props) {
  const [contact, setContact] = useState(false);
  const galleryHeading = useRef<HTMLHeadingElement>(null);
  const retryButton = useRef<HTMLButtonElement>(null);
  const onGalleryReady = useCallback(() => {
    if (retryButton.current && document.activeElement === retryButton.current) {
      galleryHeading.current?.focus({ preventScroll: true });
    }
  }, []);

  const { items, status, retry, hasRetried } = usePublicPhotos(
    photos,
    onGalleryReady,
    "/api/gallery?collection=oshikatsu",
  );
  const [canManage, setCanManage] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/photo-admin/session", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => setCanManage(Boolean(data?.canManage)))
      .catch(() => {});
    const sync = () => {
      setContact(Boolean(galleryContext(history.state).contact));
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      controller.abort();
    };
  }, []);

  function changeLayout(next: boolean) {
    history.replaceState(
      { ...galleryContext(history.state), contact: next },
      "",
      location.href,
    );
    setContact(next);
  }

  const loadingGallery = status === "loading";
  const retrying = loadingGallery && hasRetried;
  const showGallery = items.length > 0 || status === "ready";
  const showRetry = status === "error" || retrying;
  const message = retrying
    ? "Retrying concert photos…"
    : status === "error"
      ? items.length
        ? "Couldn’t load more concert photos. The available photos are still shown below."
        : "Couldn’t load concert photos."
      : loadingGallery && !items.length
        ? "Loading concert photos…"
        : "";

  const catalog = new Map(albums.map((album) => [album.id, album]));
  for (const { albumId } of items) {
    if (albumId && !catalog.has(albumId)) {
      catalog.set(albumId, { id: albumId, title: albumId });
    }
  }

  return (
    <>
      <SectionHead
        title="Gallery"
        id="gallery"
        tabIndex={-1}
        headingRef={galleryHeading}
        className="gallery-heading"
      >
        {items.length > 0 && (
          <ModeSwitch
            label="Gallery layout"
            options={[
              { icon: FiColumns, name: "Masonry" },
              { icon: FiGrid, name: "Contact Sheet" },
            ]}
            second={contact}
            onChange={changeLayout}
          />
        )}
        <div className="gallery-heading-actions">
          {canManage && <>
            <a href="/photo-admin/shows.html">管理場次</a>
            <a href="/photo-admin/">照片與相簿</a>
          </>}
        </div>
      </SectionHead>

      <div className="gallery-feedback">
        <span role="status" className="muted">
          {message}
        </span>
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
        <PhotoGallery
          ready={status === "ready"}
          layout={contact ? "contact" : "masonry"}
          photos={items}
          albums={[...catalog.values()]}
        />
      )}
    </>
  );
}
