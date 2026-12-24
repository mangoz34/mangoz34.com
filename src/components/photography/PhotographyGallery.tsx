"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PhotoAlbum, PhotoItem } from "../../data/photos";
import { FiColumns, FiGrid, FiMapPin, FiX } from "react-icons/fi";
import { PhotoMap, usePhotoPlaces } from "./PhotoMap";
import ModeSwitch from "./ModeSwitch";
import PhotoGallery from "./PhotoGallery";
import SectionHead from "../ui/SectionHead";
import { galleryContext, placeLink } from "./galleryNavigation";
import { usePublicPhotos } from "./usePublicPhotos";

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
  const [mapVisit, setMapVisit] = useState(0);
  const cityByPhoto = useMemo(() => {
    const cities = new Map<string, { id: string; name: string }>();
    for (const { id, name, frames } of groups) {
      for (const frame of frames) cities.set(frame.id, { id, name });
    }
    return cities;
  }, [groups]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/photo-admin/session", { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => setCanManage(Boolean(data?.canManage)))
      .catch(() => {});
    const sync = () => {
      setPlaceId(new URLSearchParams(window.location.search).get("place") ?? "");
      setContact(Boolean(galleryContext(history.state).contact));
    };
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

  function selectPlace(id: string, target: "photo-map" | "gallery" = "gallery") {
    const url = placeLink(location.href, id, target);
    if (url.href !== location.href) history.pushState({ contact }, "", url);
    setPlaceId(id);
    // An explicit location jump should centre the city even after a visitor has
    // rotated away from it. Simply scrolling back to the map keeps their view.
    if (target === "photo-map") setMapVisit(visit => visit + 1);
    requestAnimationFrame(() => {
      const section = document.getElementById(target);
      section?.focus({ preventScroll: true });
      section?.scrollIntoView({ block: "start" });
    });
  }

  function changeLayout(next: boolean) {
    history.replaceState({ ...galleryContext(history.state), contact: next }, "", location.href);
    setContact(next);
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
          {groups.length > 0 && (
            <button className="gallery-map-link" type="button" onClick={() => {
              const map = document.getElementById("photo-map");
              map?.focus({ preventScroll: true });
              map?.scrollIntoView();
            }}>
              <FiMapPin aria-hidden="true" /> Photo map
            </button>
          )}
          {canManage && <a href="/photo-admin/">管理照片</a>}
        </div>
      </SectionHead>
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
        <PhotoGallery
          key={placeId}
          ready={status === "ready"}
          layout={contact ? "contact" : "masonry"}
          photos={visible}
          albums={[...catalog.values()]}
          cityByPhoto={cityByPhoto}
          onLocate={id => selectPlace(id, "photo-map")}
        />
      )}
      {(!loadingGallery || hasRetried || items.length > 0) && (
        <PhotoMap
          groups={groups}
          selected={place?.id}
          visit={mapVisit}
          onSelect={selectPlace}
          failed={failed}
          resolving={resolving}
        />
      )}
    </>
  );
}
