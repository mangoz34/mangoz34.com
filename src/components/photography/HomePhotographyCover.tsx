"use client";

import { useEffect, useState } from "react";
import { FiCamera } from "react-icons/fi";

interface Cover { id: string; src: string; alt: string }

export default function HomePhotographyCover() {
  const [photo, setPhoto] = useState<Cover | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/home-cover", { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (data?.photo && !controller.signal.aborted) setPhoto(data.photo); })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return (
    <div className="editorial-visual editorial-photo">
      {photo ? (
        // The Worker serves user-uploaded, already optimized image variants.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="home-photography-cover" src={photo.src} alt={photo.alt} onError={() => setPhoto(null)} />
      ) : (
        <>
          <div className="viewfinder" aria-hidden="true"><FiCamera size={42}/></div>
          <span className="photo-caption" aria-hidden="true">A different perspective.</span>
        </>
      )}
    </div>
  );
}
