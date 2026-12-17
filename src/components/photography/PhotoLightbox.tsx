"use client";

import ModeSwitch from "./ModeSwitch";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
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
  const [photoOnly, setPhotoOnly] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const touchStartX = useRef<number | null>(null);

  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < photos.length;
  const currentPhoto = isOpen ? photos[activeIndex] : null;
  const hasMultiple = photos.length > 1;

  useEffect(() => {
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

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || !hasMultiple || activeIndex === null) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        onChangeIndex((activeIndex + 1) % photos.length);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, hasMultiple, activeIndex, photos.length, onChangeIndex]);

  function handlePrev() {
    if (!hasMultiple || activeIndex === null) return;
    onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
  }

  function handleNext() {
    if (!hasMultiple || activeIndex === null) return;
    onChangeIndex((activeIndex + 1) % photos.length);
  }

  function handleBackdropClick(event: React.MouseEvent<HTMLDialogElement>) {
    if (event.target instanceof Element && !event.target.closest("button, img, .mode-switch") && window.getSelection()?.isCollapsed !== false) {
      onClose();
    }
  }

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    if (!hasMultiple || event.touches.length !== 1) return;
    touchStartX.current = event.touches[0].clientX;
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    if (!hasMultiple || touchStartX.current === null || event.changedTouches.length !== 1) {
      touchStartX.current = null;
      return;
    }
    const deltaX = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) < 48) return;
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
            <span className="lightbox-counter">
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

            <figure key={currentPhoto.id}
              className="lightbox-figure"
              style={{ width: `calc(var(--photo-height) * ${currentPhoto.width / currentPhoto.height} + 2 * var(--mat))` }}
            >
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
