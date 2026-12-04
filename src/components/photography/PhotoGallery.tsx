"use client";

import Image from "next/image";
import { useCallback, useMemo, useRef, useState } from "react";
import { FiCamera, FiGrid, FiColumns } from "react-icons/fi";
import {
  filterPhotosByAlbum,
  type PhotoAlbum,
  type PhotoItem,
  type PhotoPlace,
} from "../../data/photos";
import PhotoLightbox from "./PhotoLightbox";

interface PhotoGalleryProps {
  photos: readonly PhotoItem[];
  albums?: readonly PhotoAlbum[];
  places?: readonly PhotoPlace[];
  initialPlaceId?: string;
}

export default function PhotoGallery({
  photos,
  albums = [],
  places = [],
  initialPlaceId,
}: PhotoGalleryProps) {
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [layout, setLayout] = useState<"masonry" | "contact">("masonry");
  const [selectedTag, setSelectedTag] = useState("");
  const [selectedPlace, setSelectedPlace] = useState(initialPlaceId ?? "");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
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
    () => filterPhotosByAlbum(photos, selectedAlbumId).filter(photo => (!selectedTag || photo.tags?.includes(selectedTag)) && (!selectedPlace || photo.placeId === selectedPlace)),
    [photos, selectedAlbumId, selectedTag, selectedPlace],
  );

  const selectedAlbum = useMemo(
    () => visibleAlbums.find((album) => album.id === selectedAlbumId) ?? null,
    [visibleAlbums, selectedAlbumId],
  );

  const handleOpen = useCallback((index: number, photoId: string) => {
    lastOpenedPhotoId.current = photoId;
    setActiveIndex(index);
  }, []);

  const handleClose = useCallback(() => {
    setActiveIndex(null);
    const triggerId = lastOpenedPhotoId.current;
    if (triggerId) {
      requestAnimationFrame(() => {
        triggerRefs.current.get(triggerId)?.focus();
      });
    }
  }, []);

  if (photos.length === 0) {
    return (
      <div className="gallery-container">
      <div className="gallery-toolbar">
        <div className="gallery-view-switch" role="group" aria-label="Gallery layout">
          <button type="button" aria-pressed={layout === "masonry"} onClick={() => setLayout("masonry")}><FiColumns aria-hidden="true" /> Masonry</button>
          <button type="button" aria-pressed={layout === "contact"} onClick={() => setLayout("contact")}><FiGrid aria-hidden="true" /> Contact sheet</button>
        </div>
        <div className="gallery-filters">
          {places.some(p => photos.some(photo => photo.placeId === p.id)) && <label>Place <select value={selectedPlace} onChange={e => {setSelectedPlace(e.target.value); setActiveIndex(null);}}><option value="">All places</option>{places.filter(p => photos.some(photo => photo.placeId === p.id)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
          {photos.some(photo => photo.tags?.length) && <label>Tag <select value={selectedTag} onChange={e => {setSelectedTag(e.target.value); setActiveIndex(null);}}><option value="">All tags</option>{Array.from(new Set(photos.flatMap(photo => photo.tags ?? []))).sort().map(tag => <option key={tag}>{tag}</option>)}</select></label>}
        </div>
      </div>
      <div className="gallery-empty">
        <div className="gallery-empty-frame" aria-hidden="true">
          <FiCamera size={28} />
        </div>
        <p className="gallery-empty-title">Photographs coming soon.</p>
        <p className="muted">
          Original frames from places, walks, and quiet moments will live here.
        </p>
      </div>
      </div>
    );
  }

  return (
    <div className="gallery-container">
      <div className="gallery-toolbar">
        <div className="gallery-view-switch" role="group" aria-label="Gallery layout">
          <button type="button" aria-pressed={layout === "masonry"} onClick={() => setLayout("masonry")}><FiColumns aria-hidden="true" /> Masonry</button>
          <button type="button" aria-pressed={layout === "contact"} onClick={() => setLayout("contact")}><FiGrid aria-hidden="true" /> Contact sheet</button>
        </div>
        <div className="gallery-filters">
          {places.some(p => photos.some(photo => photo.placeId === p.id)) && <label>Place <select value={selectedPlace} onChange={e => {setSelectedPlace(e.target.value); setActiveIndex(null);}}><option value="">All places</option>{places.filter(p => photos.some(photo => photo.placeId === p.id)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
          {photos.some(photo => photo.tags?.length) && <label>Tag <select value={selectedTag} onChange={e => {setSelectedTag(e.target.value); setActiveIndex(null);}}><option value="">All tags</option>{Array.from(new Set(photos.flatMap(photo => photo.tags ?? []))).sort().map(tag => <option key={tag}>{tag}</option>)}</select></label>}
        </div>
      </div>
      {visibleAlbums.length > 0 && (
        <div className="album-bar" role="group" aria-label="Filter photographs by album">
          <button
            type="button"
            className="album-tab"
            aria-pressed={selectedAlbumId === null}
            onClick={() => {
              setSelectedAlbumId(null);
              setActiveIndex(null);
            }}
          >
            All <span className="album-count">{photos.length}</span>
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
                  setActiveIndex(null);
                }}
              >
                {album.title} <span className="album-count">{count}</span>
              </button>
            );
          })}
        </div>
      )}

      {selectedAlbum?.description && (
        <p className="album-description muted">{selectedAlbum.description}</p>
      )}

      {visiblePhotos.length === 0 && <p className="muted" role="status">No photographs match these filters. <button type="button" onClick={() => {setSelectedAlbumId(null);setSelectedPlace("");setSelectedTag("");}}>Clear filters</button></p>}
      <div
        className="photo-grid"
        data-layout={layout}
        data-count={visiblePhotos.length === 1 ? "single" : "multiple"}
      >
        {visiblePhotos.map((photo, index) => {
          const meta = [photo.location, photo.takenAt].filter(Boolean).join(" · ");
          return (
            <figure key={photo.id} className="photo-item">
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
                onClick={() => handleOpen(index, photo.id)}
              >
                <span className="photo-frame">
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    sizes={
                      layout === "contact" ? "(max-width: 650px) 33vw, 20vw" : visiblePhotos.length === 1
                        ? "(max-width: 1000px) 100vw, 1000px"
                        : "(max-width: 650px) 100vw, 50vw"
                    }
                    className="photo-image"
                  />
                </span>
              </button>
              {(layout === "contact" || photo.title || meta) && (
                <figcaption className="photo-meta">
                  {layout === "contact" ? <span className="photo-sub">{String(index + 1).padStart(3, "0")}</span> : photo.title && <span className="photo-title">{photo.title}</span>}
                  {layout !== "contact" && meta && <span className="photo-sub">{meta}</span>}
                </figcaption>
              )}
            </figure>
          );
        })}
      </div>

      <PhotoLightbox
        photos={visiblePhotos}
        activeIndex={activeIndex}
        onClose={handleClose}
        onChangeIndex={setActiveIndex}
      />
    </div>
  );
}
