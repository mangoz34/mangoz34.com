"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Button from "../ui/Button";
import type { PhotoItem } from "../../data/photos";

interface FullPhotoProps {
  photo: PhotoItem;
  onRetrySuccess?: () => void;
}

export default function FullPhoto({ photo, onRetrySuccess }: FullPhotoProps) {
  const [status, setStatus] = useState<"ready" | "error" | "retrying">("ready");
  const [attempt, setAttempt] = useState(0);
  const retryRef = useRef<HTMLButtonElement>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  function handleRetry() {
    if (status !== "error") return;
    setAttempt((value) => value + 1);
    setStatus("retrying");
  }

  function handleLoad(eventAttempt: number) {
    if (!mountedRef.current || eventAttempt !== attempt) return;
    if (status === "retrying") {
      const keepFocusInside = document.activeElement === retryRef.current;
      setStatus("ready");
      if (keepFocusInside) onRetrySuccess?.();
    }
  }

  function handleError(eventAttempt: number) {
    if (!mountedRef.current || eventAttempt !== attempt) return;
    setStatus("error");
  }

  const retrying = status === "retrying";

  return (
    <>
      {status !== "error" && (
        <Image
          key={attempt}
          src={photo.src}
          alt={photo.alt}
          width={photo.width}
          height={photo.height}
          sizes="(max-width: 1200px) 92vw, 1120px"
          priority
          hidden={retrying}
          className="lightbox-image"
          onLoad={() => handleLoad(attempt)}
          onError={() => handleError(attempt)}
        />
      )}
      {status !== "ready" && (
        <div
          key="error"
          className="lightbox-error"
          style={{ aspectRatio: photo.width / photo.height }}
        >
          <span role="status">
            {retrying ? "Loading this photo…" : "Couldn’t load this photo."}
          </span>
          <Button ref={retryRef} busy={retrying} onClick={handleRetry}>
            Try again
          </Button>
        </div>
      )}
    </>
  );
}
