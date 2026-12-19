"use client";

import CountedLabel from "../ui/CountedLabel";
import Image from "next/image";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { FiCamera } from "react-icons/fi";
import {
  filterPhotosByAlbum,
  type PhotoAlbum,
  type PhotoItem,
} from "../../data/photos";
import { byCaptureDate, packPhotos } from "./galleryLayout";
import PhotoLightbox from "./PhotoLightbox";

export type GalleryLayout = "masonry" | "contact";

interface PhotoGalleryProps {
  layout: GalleryLayout;
  photos: readonly PhotoItem[];
  albums?: readonly PhotoAlbum[];
}

export default function PhotoGallery({
  layout,
  photos,
  albums = [],
}: PhotoGalleryProps) {
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);
  const triggerRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const lastOpenedPhotoId = useRef<string | null>(null);

  const visibleAlbums = useMemo(
    () =>
      albums.filter((album) =>
        photos.some((photo) => photo.albumId === album.id),
      ),
    [albums, photos],
  );

  const visiblePhotos = useMemo(
    () => byCaptureDate(filterPhotosByAlbum(photos, selectedAlbumId)),
    [photos, selectedAlbumId],
  );

  const grid = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState<{ width: number; columns: number; gap: number }>();
  const masonry = layout === "masonry" && visiblePhotos.length > 1;
  useLayoutEffect(() => {
    const node = grid.current;
    if (!masonry || !node) return;
    function measure() {
      if (!node) return;
      const width = node.getBoundingClientRect().width;
      const style = getComputedStyle(node);
      const columns = Number(style.getPropertyValue("--columns"));
      const gap = parseFloat(style.columnGap);
      setMetrics(old => old?.width === width && old.columns === columns && old.gap === gap
        ? old : { width, columns, gap });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [masonry]);

  // Keep DOM, keyboard and lightbox order intact while positioning the frames.
  const packed = useMemo(() => masonry && metrics && metrics.columns > 1 && metrics.width > 0
    ? packPhotos(visiblePhotos, metrics.width, metrics.columns, metrics.gap)
    : null, [masonry, metrics, visiblePhotos]);

  const selectedAlbum = useMemo(
    () => visibleAlbums.find((album) => album.id === selectedAlbumId) ?? null,
    [visibleAlbums, selectedAlbumId],
  );

  // A gallery retry can prepend uploads while a local photograph is open.
  const activeIndex = activePhotoId === null
    ? -1
    : visiblePhotos.findIndex(photo => photo.id === activePhotoId);

  const handleOpen = useCallback((photoId: string) => {
    lastOpenedPhotoId.current = photoId;
    setActivePhotoId(photoId);
  }, []);

  const handleClose = useCallback(() => {
    setActivePhotoId(null);
    const triggerId = lastOpenedPhotoId.current;
    if (triggerId) {
      requestAnimationFrame(() => {
        triggerRefs.current.get(triggerId)?.focus();
      });
    }
  }, []);

  if (photos.length === 0) {
    return (
      <div className="gallery-empty">
        <div className="gallery-empty-frame" aria-hidden="true">
          <FiCamera size={28} />
        </div>
        <p className="gallery-empty-title">Photographs coming soon.</p>
        <p className="muted">
          Original frames from places, walks, and quiet moments will live here.
        </p>
      </div>
    );
  }

  return (
    <div className="gallery-container">
      {visibleAlbums.length > 0 && (
        <div className="album-bar" role="group" aria-label="Filter photographs by album">
          <button
            type="button"
            className="album-tab"
            aria-pressed={selectedAlbumId === null}
            onClick={() => {
              setSelectedAlbumId(null);
              setActivePhotoId(null);
            }}
          >
            <CountedLabel variant="album" label="All" count={photos.length} />
          </button>
          {visibleAlbums.map((album) => {
            const count = photos.filter((p) => p.albumId === album.id).length;
            return (
              <button
                key={album.id}
                type="button"
                className="album-tab"
                aria-pressed={selectedAlbumId === album.id}
                onClick={() => {
                  setSelectedAlbumId(album.id);
                  setActivePhotoId(null);
                }}
              >
                <CountedLabel variant="album" label={album.title} count={count} />
              </button>
            );
          })}
        </div>
      )}

      {selectedAlbum?.description && (
        <p className="album-description muted">{selectedAlbum.description}</p>
      )}

      <div
        ref={grid}
        className="photo-grid"
        data-packed={packed ? "true" : undefined}
        style={packed ? { height: packed.height } : undefined}
        data-layout={layout}
        data-count={visiblePhotos.length === 1 ? "single" : "multiple"}
      >
        {visiblePhotos.map((photo, index) => {
          return (
            <figure key={photo.id} className="photo-item" style={packed?.positions[index]}>
              <button
                ref={(node) => {
                  if (node) triggerRefs.current.set(photo.id, node);
                  else triggerRefs.current.delete(photo.id);
                }}
                type="button"
                className="photo-trigger"
                aria-label={
                  photo.title
                    ? `View photograph: ${photo.title}`
                    : `View photograph: ${photo.alt}`
                }
                onClick={() => handleOpen(photo.id)}
              >
                <span className="photo-frame">
                  <Image
                    src={photo.thumbnailSrc ?? photo.src}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    sizes={
                      layout === "contact"
                        ? "(max-width: 650px) 33vw, (max-width: 1048px) 20vw, 188px"
                        : visiblePhotos.length === 1
                        ? "(max-width: 828px) 100vw, 780px"
                        : "(max-width: 420px) 100vw, (max-width: 800px) 50vw, (max-width: 1048px) 33vw, 318px"
                    }
                    className="photo-image"
                  />
                </span>
              </button>
              {layout === "contact" && (photo.title || photo.location || photo.takenAt) && (
                <figcaption className="photo-meta">
                  {photo.title && <span className="photo-title">{photo.title}</span>}
                  {photo.location && <span className="photo-place">{photo.location}</span>}
                  {photo.takenAt && <span className="photo-sub">{photo.takenAt}</span>}
                </figcaption>
              )}
            </figure>
          );
        })}
      </div>

      <PhotoLightbox
        photos={visiblePhotos}
        activeIndex={activeIndex < 0 ? null : activeIndex}
        onClose={handleClose}
        onChangeIndex={index => setActivePhotoId(visiblePhotos[index].id)}
      />
    </div>
  );
}
