"use client";

import Image from "next/image";
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { beginShuffle, galleryContext, stepShuffle, type Shuffle } from "./galleryNavigation";
import { FiCamera, FiShuffle } from "react-icons/fi";
import {
  filterPhotosByAlbum,
  getAlbumFilters,
  type PhotoAlbum,
  type PhotoItem,
} from "../../data/photos";
import { byCaptureDate, packPhotos, yearBreaks, metadataOptions, matchingPhotos, type PhotoFilters } from "./galleryLayout";
import PhotoLightbox from "./PhotoLightbox";
import CountedLabel from "../ui/CountedLabel";
import EmptyState from "../ui/EmptyState";

interface PhotoGalleryProps {
  filterable?: boolean;
  ready?: boolean;
  layout: "masonry" | "contact";
  photos: readonly PhotoItem[];
  albums?: readonly PhotoAlbum[];
  cityByPhoto?: ReadonlyMap<string, { id: string; name: string }>;
  onLocate?: (id: string) => void;
}

export default function PhotoGallery({
  filterable = false,
  ready = true,
  layout,
  photos,
  albums = [],
  cityByPhoto,
  onLocate,
}: PhotoGalleryProps) {
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);
  const trigger = useRef<string | null>(null);
  const container = useRef<HTMLDivElement>(null);
  const [shuffle, setShuffle] = useState<Shuffle | null>(null);
  const deck = shuffle?.order;

  useEffect(() => {
    function sync() {
      const id = new URLSearchParams(location.search).get("photo");
      const context = galleryContext(history.state);
      if (id) trigger.current = context.origin ?? null;
      if (id && context.origin !== "shuffle") setShuffle(null);
      setSelectedAlbumId(context.album ?? null);
      setActivePhotoId(id);
    }
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  // A modal makes the rest of the document inert until its layout cleanup runs.
  useEffect(() => {
    if (activePhotoId !== null || !trigger.current) return;
    const frame = requestAnimationFrame(() => {
      const source = trigger.current;
      trigger.current = null;
      if (!source) return;
      const button = container.current?.querySelector<HTMLButtonElement>(`[data-origin="${CSS.escape(source)}"]`);
      button?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [activePhotoId]);

  const visibleAlbums = useMemo(() => getAlbumFilters(photos, albums), [photos, albums]);
  // A renamed or retired album must not strand a valid public photo.
  const selectedAlbum = visibleAlbums.find(album => album.id === selectedAlbumId);
  const albumId = selectedAlbum?.id ?? null;
  const [filters, setFilters] = useState<PhotoFilters>({});
  const fields = useMemo(() => filterable ? metadataOptions(photos) : [], [filterable, photos]);
  const visiblePhotos = useMemo(
    () => byCaptureDate(matchingPhotos(filterPhotosByAlbum(photos, albumId), filters)),
    [photos, albumId, filters],
  );
  function changeFilters(next: PhotoFilters) {
    chooseAlbum(albumId);
    setFilters(next);
  }

  const years = useMemo(() => layout === "contact" ? yearBreaks(visiblePhotos) : null,
    [layout, visiblePhotos]);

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

  const ordered = useMemo(() => {
    if (!deck?.length) return visiblePhotos;
    const byId = new Map(visiblePhotos.map(photo => [photo.id, photo]));
    if (byId.size !== deck.length || deck.some(id => !byId.has(id))) return visiblePhotos;
    return deck.map(id => byId.get(id)!);
  }, [deck, visiblePhotos]);
  const activeIndex = ordered.findIndex(photo => photo.id === activePhotoId);
  // Forward navigation can revisit a viewer opened before the filters changed.
  const outsideFilters = activeIndex < 0 && activePhotoId !== null && Object.keys(filters).length > 0
    && photos.some(photo => photo.id === activePhotoId && (!albumId || albumId === photo.albumId));
  useEffect(() => {
    if (outsideFilters) {
      setFilters({});
      setShuffle(null);
    }
  }, [outsideFilters]);
  const unavailable = ready && !outsideFilters && activePhotoId !== null && activeIndex < 0;
  const notice = unavailable && <p role="status">Photo unavailable.</p>;

  function show(id: string, origin?: string) {
    const url = new URL(location.href);
    url.searchParams.set("photo", id);
    if (origin) {
      trigger.current = origin;
      history.pushState({ viewer: true, origin, album: albumId, contact: layout === "contact" }, "", url);
    } else {
      history.replaceState(galleryContext(history.state), "", url);
    }
    setActivePhotoId(id);
  }

  function chooseAlbum(albumId: string | null) {
    const url = new URL(location.href);
    url.searchParams.delete("photo");
    history.replaceState({ album: albumId, contact: layout === "contact" }, "", url);
    setShuffle(null);
    setSelectedAlbumId(albumId);
    setActivePhotoId(null);
  }

  const shuffled = ordered !== visiblePhotos;

  function startShuffle() {
    const next = shuffled && shuffle
      ? stepShuffle(shuffle, 1)
      : beginShuffle(visiblePhotos.map(photo => photo.id));
    setShuffle(next);
    show(next.order[next.index], "shuffle");
  }

  function step(direction: 1 | -1) {
    if (shuffled && shuffle) {
      const next = stepShuffle({ ...shuffle, index: activeIndex }, direction);
      setShuffle(next);
      show(next.order[next.index]);
      return;
    }
    show(ordered[(activeIndex + direction + ordered.length) % ordered.length].id);
  }

  function handleClose() {
    if (history.state?.viewer) {
      history.back();
      return;
    }
    const url = new URL(location.href);
    url.searchParams.delete("photo");
    url.hash = "gallery";
    history.replaceState({ contact: layout === "contact" }, "", url);
    setActivePhotoId(null);
    requestAnimationFrame(() => document.getElementById("gallery")?.focus());
  }

  if (photos.length === 0) {
    return (
      <EmptyState
        icon={<FiCamera size={28} />}
        title={unavailable ? undefined : "No photos yet."}
      >
        {notice || undefined}
      </EmptyState>
    );
  }

  return (
    <div className="gallery-container" ref={container}>
      {notice}
      {(visibleAlbums.length > 0 || visiblePhotos.length > 1) && (
        <div className="album-bar" role="group" aria-label="Browse photographs">
          {visibleAlbums.length === 0 && !fields.length && <span className="date">{photos.length} frames</span>}
          {visibleAlbums.length > 0 && [
            { id: null, title: "All", count: photos.length }, ...visibleAlbums,
          ].map(album => (
            <button
              key={album.id === null ? "all" : `album:${album.id}`}
              type="button"
              className="album-tab"
              aria-pressed={albumId === album.id}
              onClick={() => chooseAlbum(album.id)}
            >
              <CountedLabel variant="album" label={album.title} count={album.count} />
            </button>
          ))}
          {visiblePhotos.length > 1 && (
            <button className="album-tab shuffle" type="button" data-origin="shuffle" onClick={startShuffle}>
              <FiShuffle aria-hidden="true" /> Shuffle
            </button>
          )}
        </div>
      )}

      {fields.length > 0 && (
        <div className="photo-filters" role="group" aria-label="Filter photographs">
          {fields.map(({ key, options }) => (
            <label key={key}>
              {{ year: "Year", camera: "Camera", lens: "Lens" }[key]}
              <select className="ui-field" value={filters[key] === undefined ? "" : "=" + filters[key]}
                onChange={event => {
                  const next = { ...filters };
                  if (event.target.value) next[key] = event.target.value.slice(1);
                  else delete next[key];
                  changeFilters(next);
                }}>
                <option value="">All</option>
                {options.map(([value, count]) => (
                  <option key={value} value={"=" + value}>{value || "Unknown"} ({count})</option>
                ))}
              </select>
            </label>
          ))}
          <span role="status" className="date">{visiblePhotos.length === 0 ? "No matches" :
            visiblePhotos.length === 1 ? "1 frame" : visiblePhotos.length + " frames"}</span>
          <button type="button" className="album-tab" disabled={!Object.keys(filters).length}
            onClick={() => changeFilters({})}>Clear filters</button>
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
          const section = years?.get(index);
          return (
            <Fragment key={photo.id}>
              {section && section.year !== "Undated" && (
                <h3 className="sheet-year">
                  {section.year}
                  <span className="date">{section.count} {section.count === 1 ? "frame" : "frames"}</span>
                </h3>
              )}
              {section?.year === "Undated" && years && years.size > 1 && (
                <h3 className="sheet-year">Undated</h3>
              )}
              <figure className="photo-item" style={packed?.positions[index]}>
                <button
                  type="button"
                  className="photo-trigger"
                  aria-label={
                    photo.title
                      ? `View photograph: ${photo.title}`
                      : `View photograph: ${photo.alt}`
                  }
                  data-origin={photo.id}
                  onClick={() => { setShuffle(null); show(photo.id, photo.id); }}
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
            </Fragment>
          );
        })}
      </div>

      <PhotoLightbox
        photos={ordered}
        shuffled={shuffled}
        activeIndex={activeIndex < 0 ? null : activeIndex}
        city={activePhotoId ? cityByPhoto?.get(activePhotoId) : undefined}
        onLocate={onLocate && (id => {
          trigger.current = null;
          setActivePhotoId(null);
          setSelectedAlbumId(null);
          setShuffle(null);
          onLocate(id);
        })}
        onClose={handleClose}
        onStep={step}
      />
    </div>
  );
}
