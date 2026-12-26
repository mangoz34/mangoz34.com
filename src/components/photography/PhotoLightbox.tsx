"use client";

import FullPhoto from "./FullPhoto";
import CopyLink from "./CopyLink";
import ModeSwitch from "./ModeSwitch";
import IconButton from "../ui/IconButton";
import Image from "next/image";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight, FiImage, FiInfo, FiShuffle, FiX } from "react-icons/fi";
import type { PhotoItem } from "../../data/photos";

interface PhotoLightboxProps {
  photos: readonly PhotoItem[];
  activeIndex: number | null;
  onClose: () => void;
  onStep: (direction: 1 | -1) => void;
  shuffled: boolean;
  city?: { id: string; name: string };
  onLocate?: (cityId: string) => void;
}

export default function PhotoLightbox({
  photos,
  activeIndex,
  onClose,
  onStep,
  shuffled,
  city,
  onLocate,
}: PhotoLightboxProps) {
  const positionId = useId();
  const [photoOnly, setPhotoOnly] = useState(false);
  const figureRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const swipe = useRef(0);
  const touchStart = useRef<{ id: number; x: number; y: number } | null>(null);

  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < photos.length;
  const currentPhoto = isOpen ? photos[activeIndex] : null;
  const hasMultiple = photos.length > 1;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      closeButtonRef.current?.focus();
      // Fragment traversal can move focus after a history navigation finishes.
      const frame = requestAnimationFrame(() => {
        if (!dialog.contains(document.activeElement)) closeButtonRef.current?.focus();
      });

      return () => {
        cancelAnimationFrame(frame);
        document.body.style.overflow = previousOverflow;
        if (dialog.open) {
          dialog.close();
        }
      };
    }

    if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Do not compete with the current image or predict a new shuffle round.
  useLayoutEffect(() => {
    const figure = figureRef.current;
    if (!figure || activeIndex === null || photos.length < 2) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;
    const adjacent = new Set<string>();
    for (const index of [activeIndex + 1, activeIndex - 1]) {
      if (shuffled && !photos[index]) continue;
      const src = photos[(index + photos.length) % photos.length].src;
      if (src !== currentPhoto?.src && src.startsWith("/")) adjacent.add(src);
    }
    const pending: HTMLImageElement[] = [];
    function warm() {
      if (pending.length || connection?.saveData) return;
      for (const url of adjacent) {
        const image = new window.Image();
        image.fetchPriority = "low";
        image.src = url;
        pending.push(image);
      }
    }
    function loaded(event: Event) {
      if (event.target instanceof HTMLImageElement && event.target.matches(".lightbox-image")) warm();
    }
    figure.addEventListener("load", loaded, true);
    const image = figure.querySelector<HTMLImageElement>(".lightbox-image");
    if (image?.complete && image.naturalWidth) warm();
    return () => {
      figure.removeEventListener("load", loaded, true);
      for (const image of pending) if (!image.complete) image.removeAttribute("src");
    };
  }, [activeIndex, photos, shuffled, currentPhoto]);

  useLayoutEffect(() => {
    touchStart.current = null;
    const direction = swipe.current;
    swipe.current = 0;
    if (direction && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      figureRef.current?.animate([{ transform: `translateX(${direction * 12}px)` }, { transform: "none" }],
        { duration: 140, easing: "ease-out" });
    }
    // A new print can replace the focused caption or its map link.
    const dialog = dialogRef.current;
    if (dialog?.open && !dialog.contains(document.activeElement)) {
      closeButtonRef.current?.focus({ preventScroll: true });
    }
  }, [currentPhoto?.id, photoOnly]);

  useLayoutEffect(() => {
    const figure = figureRef.current;
    const slot = figure?.parentElement;
    if (!figure || !slot || !currentPhoto) return;
    const ratio = currentPhoto.width / currentPhoto.height;
    const caption = figure.querySelector("figcaption");

    function fit() {
      if (!figure || !slot) return;
      const inset = 2 * parseFloat(getComputedStyle(figure).paddingTop);
      const available = slot.clientHeight - inset;
      const minWidth = caption ? 220 : 0;
      let width = Math.min(slot.clientWidth - inset, Math.max(minWidth, available * ratio));
      // A narrower print can wrap its caption. Only shrink within a pass.
      for (let pass = 0; pass < 5; pass++) {
        figure.style.width = Math.floor(width + inset) + "px";
        const room = available - (caption?.offsetHeight ?? 0);
        const next = Math.max(minWidth, room * ratio);
        if (next >= width - 0.5) break;
        width = next;
      }
    }

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(slot);
    if (caption) observer.observe(caption);
    return () => observer.disconnect();
  }, [currentPhoto, photoOnly]);

  function handleKeyDown(event: React.KeyboardEvent<HTMLDialogElement>) {
    // The display switch consumes its own arrows. Leave the fallback link selectable.
    if (event.defaultPrevented || !hasMultiple || event.nativeEvent.isComposing ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        event.target instanceof HTMLInputElement) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      onStep(event.key === "ArrowLeft" ? -1 : 1);
    }
  }

  function handlePrev() {
    if (!hasMultiple || activeIndex === null) return;
    onStep(-1);
  }

  function handleNext() {
    if (!hasMultiple || activeIndex === null) return;
    onStep(1);
  }

  function handleBackdropClick(event: React.MouseEvent<HTMLDialogElement>) {
    if (event.target instanceof Element && !event.target.closest("button, figure, .mode-switch, .photo-share") && window.getSelection()?.isCollapsed !== false) {
      onClose();
    }
  }

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    touchStart.current = null;
    if (!hasMultiple || event.touches.length !== 1 || (window.visualViewport?.scale ?? 1) > 1 ||
        (event.target instanceof Element && event.target.closest("button, figcaption"))) return;
    const { identifier, clientX, clientY } = event.touches[0];
    touchStart.current = { id: identifier, x: clientX, y: clientY };
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || !hasMultiple || event.touches.length || event.changedTouches.length !== 1 ||
        event.changedTouches[0].identifier !== start.id || (window.visualViewport?.scale ?? 1) > 1) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < 48 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    swipe.current = dx > 0 ? -1 : 1;
    if (dx > 0) handlePrev();
    else handleNext();
  }

  const exif = currentPhoto?.exif;
  const camera = exif?.camera?.trim() ?? "";
  const brand = camera.match(/^(Sony|Canon|Nikon|Fujifilm|Leica|Panasonic|Olympus|Pentax|Ricoh|Apple|Samsung)\s+/i)?.[1];
  const model = brand ? camera.slice(brand.length).trim() : camera;
  const settings = [exif?.focalLength, exif?.aperture, exif?.shutter, exif?.iso && `ISO ${exif.iso}`]
    .filter(Boolean).join("  ·  ");
  const place = [currentPhoto?.title, currentPhoto?.location].filter(Boolean).join(" · ");

  return (
    <dialog
      ref={dialogRef}
      className="lightbox"
      aria-label={currentPhoto?.title || currentPhoto?.alt || "Photograph viewer"}
      aria-describedby={hasMultiple && currentPhoto ? positionId : undefined}
      onKeyDown={handleKeyDown}
      onTouchStartCapture={(event) => {
        if (event.touches.length > 1) touchStart.current = null;
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={handleBackdropClick}
    >
      {currentPhoto && (
        <div
          className="lightbox-shell"
          data-photo-only={photoOnly}
        >
          <div className="lightbox-bar">
            {hasMultiple && activeIndex !== null && (
              <span className="sr-only" id={positionId} role="status" aria-atomic="true">
                {shuffled && "Shuffle. "}Photograph {activeIndex + 1} of {photos.length}
              </span>
            )}
            <span className="lightbox-counter" aria-hidden="true">
              {shuffled && <FiShuffle />}
              {hasMultiple && activeIndex !== null
                ? `${String(activeIndex + 1).padStart(2, "0")} / ${String(photos.length).padStart(2, "0")}`
                : ""}
            </span>
            <ModeSwitch
              variant="overlay"
              label="Photo display"
              options={[
                { icon: FiInfo, name: "Details" },
                { icon: FiImage, name: "Photo" },
              ]}
              second={photoOnly}
              onChange={setPhotoOnly}
            />
            <div className="viewer-actions">
              <CopyLink id={currentPhoto.id} />
              <IconButton
                ref={closeButtonRef}
                label="Close photograph viewer"
                onClick={onClose}
              >
                <FiX size={20} aria-hidden="true" />
              </IconButton>
            </div>
          </div>

          <div
            className="lightbox-stage"
            data-multiple={hasMultiple}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={() => { touchStart.current = null; }}
          >
            {hasMultiple && (
              <IconButton
                className="lightbox-nav lightbox-prev"
                label="Previous photograph"
                onClick={handlePrev}
              >
                <FiChevronLeft size={22} aria-hidden="true" />
              </IconButton>
            )}

            <div className="lightbox-slot">
              <figure key={currentPhoto.id} ref={figureRef} className="lightbox-figure">
                <FullPhoto
                  photo={currentPhoto}
                  onRetrySuccess={() => {
                    if (dialogRef.current?.open) {
                      closeButtonRef.current?.focus({ preventScroll: true });
                    }
                  }}
                />
                {!photoOnly && (place || currentPhoto.takenAt || currentPhoto.caption || camera || exif?.lens || settings) && (
                  <figcaption className="lightbox-caption">
                    <div className="lightbox-details">
                      {(place || currentPhoto.takenAt) && (
                        <div>
                          {currentPhoto.takenAt && <strong>{currentPhoto.takenAt}</strong>}
                          {place && (
                            <p>
                              {currentPhoto.title}
                              {currentPhoto.title && currentPhoto.location && " · "}
                              {city && onLocate && currentPhoto.location ? (
                                <button
                                  type="button"
                                  aria-label={`Show ${currentPhoto.location} on the photo map`}
                                  title={`Show ${city.name} on the map`}
                                  onClick={() => onLocate(city.id)}
                                >
                                  {currentPhoto.location} ↗
                                </button>
                              ) : currentPhoto.location}
                            </p>
                          )}
                        </div>
                      )}
                      {(camera || exif?.lens) && (
                        <div className="lightbox-gear">
                          {brand && (
                            <span className="lightbox-brand">
                              {brand.toUpperCase() === "SONY" ? (
                                <Image src="/images/sony.webp" width={980} height={980} alt="Sony" className="lightbox-sony" />
                              ) : brand}
                            </span>
                          )}
                          <div>
                            {model && <strong>{model}</strong>}
                            {exif?.lens && <p>{exif.lens}</p>}
                          </div>
                        </div>
                      )}
                    </div>
                    {settings && <p className="lightbox-settings">{settings}</p>}
                    {currentPhoto.caption && <p className="lightbox-note">{currentPhoto.caption}</p>}
                  </figcaption>
                )}
              </figure>
            </div>

            {hasMultiple && (
              <IconButton
                className="lightbox-nav lightbox-next"
                label="Next photograph"
                onClick={handleNext}
              >
                <FiChevronRight size={22} aria-hidden="true" />
              </IconButton>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
