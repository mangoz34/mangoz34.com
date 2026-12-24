"use client";

import CopyLink from "./CopyLink";
import ModeSwitch from "./ModeSwitch";
import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
  const [photoOnly, setPhotoOnly] = useState(false);
  const figureRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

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

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || !hasMultiple || activeIndex === null ||
          event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
          event.target instanceof HTMLInputElement) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onStep(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        onStep(1);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, hasMultiple, activeIndex, onStep]);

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
    if (!hasMultiple || event.touches.length !== 1 || (window.visualViewport?.scale ?? 1) > 1) return;
    const { clientX, clientY } = event.touches[0];
    touchStart.current = { x: clientX, y: clientY };
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || event.touches.length || event.changedTouches.length !== 1) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < 48 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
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
            <span className="lightbox-counter" aria-live="polite" aria-atomic="true">
              {shuffled && <FiShuffle aria-label="Shuffle" style={{ display: "inline", marginRight: 5 }} />}
              {hasMultiple && activeIndex !== null
                ? `${String(activeIndex + 1).padStart(2, "0")} / ${String(photos.length).padStart(2, "0")}`
                : ""}
            </span>
            <ModeSwitch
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
              <button
                ref={closeButtonRef}
                type="button"
                className="lightbox-btn"
                aria-label="Close photograph viewer"
                onClick={onClose}
              >
                <FiX size={20} aria-hidden="true" />
              </button>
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
              <button
                type="button"
                className="lightbox-btn lightbox-nav lightbox-prev"
                aria-label="Previous photograph"
                onClick={handlePrev}
              >
                <FiChevronLeft size={22} aria-hidden="true" />
              </button>
            )}

            <div className="lightbox-slot">
              <figure key={currentPhoto.id} ref={figureRef} className="lightbox-figure">
                <Image
                  src={currentPhoto.src}
                  alt={currentPhoto.alt}
                  width={currentPhoto.width}
                  height={currentPhoto.height}
                  sizes="(max-width: 1200px) 92vw, 1120px"
                  priority
                  className="lightbox-image"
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
              <button
                type="button"
                className="lightbox-btn lightbox-nav lightbox-next"
                aria-label="Next photograph"
                onClick={handleNext}
              >
                <FiChevronRight size={22} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
