"use client";

import ModeSwitch from "./ModeSwitch";
import Image from "next/image";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight, FiImage, FiInfo, FiX } from "react-icons/fi";
import type { PhotoItem } from "../../data/photos";

interface PhotoLightboxProps {
  photos: readonly PhotoItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export default function PhotoLightbox({
  photos,
  activeIndex,
  onClose,
  onChangeIndex,
}: PhotoLightboxProps) {
  const positionId = useId();
  const [photoOnly, setPhotoOnly] = useState(false);
  const figureRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);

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

      return () => {
        swipe.current = null;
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
    // Replacing the keyed figure can remove a focused, scrollable caption.
    const dialog = dialogRef.current;
    if (dialog?.open && !dialog.contains(document.activeElement)) {
      closeButtonRef.current?.focus({ preventScroll: true });
    }
  }, [currentPhoto?.id, photoOnly]);

  useLayoutEffect(() => {
    swipe.current = null;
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
    // The display switch consumes its own arrows before they reach the dialog.
    if (event.defaultPrevented || !hasMultiple || event.nativeEvent.isComposing ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      handlePrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      handleNext();
    }
  }

  function handlePrev() {
    if (!hasMultiple || activeIndex === null) return;
    onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
  }

  function handleNext() {
    if (!hasMultiple || activeIndex === null) return;
    onChangeIndex((activeIndex + 1) % photos.length);
  }

  function handleBackdropClick(event: React.MouseEvent<HTMLDialogElement>) {
    if (event.target instanceof Element && !event.target.closest("button, .lightbox-figure, .mode-switch") && window.getSelection()?.isCollapsed !== false) {
      onClose();
    }
  }

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    swipe.current = null;
    if (!hasMultiple || event.touches.length !== 1 ||
        (event.target instanceof Element && event.target.closest("button, figcaption"))) return;
    const touch = event.touches[0];
    swipe.current = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    const start = swipe.current;
    swipe.current = null;
    if (!hasMultiple || !start || event.touches.length || event.changedTouches.length !== 1) return;
    const end = event.changedTouches[0];
    if (end.identifier !== start.id) return;
    const deltaX = end.clientX - start.x;
    const deltaY = end.clientY - start.y;
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
    if (deltaX > 0) handlePrev();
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
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
      onTouchStartCapture={(event) => {
        if (event.touches.length > 1) swipe.current = null;
      }}
    >
      {currentPhoto && (
        <div
          className="lightbox-shell"
          data-photo-only={photoOnly}
        >
          {hasMultiple && activeIndex !== null && (
            <span id={positionId} className="sr-only" role="status" aria-atomic="true">
              Photograph {activeIndex + 1} of {photos.length}
            </span>
          )}
          <div className="lightbox-bar">
            <span className="lightbox-counter" aria-hidden="true">
              {hasMultiple && activeIndex !== null
                ? `${String(activeIndex + 1).padStart(2, "0")} / ${String(photos.length).padStart(2, "0")}`
                : ""}
            </span>
            <ModeSwitch
              label="Photo display"
              variant="overlay"
              options={[
                { icon: FiInfo, name: "Details" },
                { icon: FiImage, name: "Photo" },
              ]}
              second={photoOnly}
              onChange={setPhotoOnly}
            />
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

          <div
            className="lightbox-stage"
            data-multiple={hasMultiple}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={() => { swipe.current = null; }}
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
                          {place && <p>{place}</p>}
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
