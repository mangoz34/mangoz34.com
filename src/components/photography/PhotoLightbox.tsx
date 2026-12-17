"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { FiChevronLeft, FiChevronRight, FiX } from "react-icons/fi";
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
      if (!hasMultiple || activeIndex === null) return;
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
    if (event.target === dialogRef.current) {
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

  const metaParts = currentPhoto
    ? [currentPhoto.location, currentPhoto.takenAt].filter(Boolean)
    : [];

  const exif = currentPhoto?.exif;
  const captureDetails = exif
    ? [exif.camera, exif.lens, exif.focalLength, exif.aperture, exif.shutter, exif.iso && `ISO ${exif.iso}`]
      .filter(Boolean)
    : [];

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
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="lightbox-bar">
            <span className="lightbox-counter">
              {hasMultiple && activeIndex !== null
                ? `${String(activeIndex + 1).padStart(2, "0")} / ${String(photos.length).padStart(2, "0")}`
                : ""}
            </span>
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

          <div className="lightbox-stage">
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

            <figure className="lightbox-figure">
              <Image
                key={currentPhoto.id}
                src={currentPhoto.src}
                alt={currentPhoto.alt}
                width={currentPhoto.width}
                height={currentPhoto.height}
                sizes="(max-width: 1200px) 92vw, 1120px"
                priority
                className="lightbox-image"
              />
              {(currentPhoto.title || currentPhoto.caption || metaParts.length > 0 || captureDetails.length > 0) && (
                <figcaption className="lightbox-caption">
                  <div>
                    {currentPhoto.title && (
                      <p className="lightbox-title">{currentPhoto.title}</p>
                    )}
                    {currentPhoto.caption && (
                      <p className="muted">{currentPhoto.caption}</p>
                    )}
                    {captureDetails.length > 0 && (
                      <p className="muted">{captureDetails.join(" · ")}</p>
                    )}
                  </div>
                  {metaParts.length > 0 && (
                    <span className="lightbox-meta">{metaParts.join(" · ")}</span>
                  )}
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
