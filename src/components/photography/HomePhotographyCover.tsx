"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FiCamera, FiMaximize2 } from "react-icons/fi";
import { photoHref, type PhotoCollection } from "./galleryNavigation";

interface Cover { id: string; src: string; alt: string; collection?: PhotoCollection }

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
  if (!photo) {
    return (
      <div className="editorial-visual editorial-photo" aria-hidden="true">
        <div className="viewfinder"><FiCamera size={42} /></div>
        <span className="photo-caption">mangoz34 / 01</span>
      </div>
    );
  }
  return (
    <Link
      href={photoHref(photo.id, photo.collection)}
      aria-label={`View photograph: ${photo.alt}`}
      className="editorial-visual editorial-photo"
    >
      {/* The Worker already supplies the optimized image. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="home-photography-cover" src={photo.src} alt={photo.alt} onError={() => setPhoto(null)} />
      <span className="cover-expand" aria-hidden="true"><FiMaximize2 /></span>
    </Link>
  );
}
