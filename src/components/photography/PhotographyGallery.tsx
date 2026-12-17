"use client";

import { useEffect, useState } from "react";
import type { PhotoAlbum, PhotoItem } from "../../data/photos";
import { FiColumns, FiGrid } from "react-icons/fi";
import ModeSwitch from "./ModeSwitch";
import PhotoGallery from "./PhotoGallery";

interface Props {
  photos: readonly PhotoItem[];
  albums: readonly PhotoAlbum[];
}

export default function PhotographyGallery({ photos, albums }: Props) {
  const [contact, setContact] = useState(false);
  const [uploaded, setUploaded] = useState<PhotoItem[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;

    async function get<T>(url: string): Promise<T> {
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error("Could not load the gallery.");
      return response.json();
    }

    get<{ photos: PhotoItem[] }>("/api/gallery")
      .then((result) => setUploaded(result.photos))
      .catch(() => {
        if (!signal.aborted) setLoadFailed(true);
      });
    get<{ canManage: boolean }>("/api/photo-admin/session")
      .then((result) => setCanManage(result.canManage))
      .catch(() => {});

    return () => controller.abort();
  }, []);

  const items = [...uploaded, ...photos];
  const catalog = new Map(albums.map((album) => [album.id, album]));
  for (const { albumId } of uploaded) {
    if (albumId && !catalog.has(albumId)) catalog.set(albumId, { id: albumId, title: albumId });
  }

  return (
    <>
      <div className="section-head gallery-heading">
        <h2>Gallery</h2>
        {items.length > 0 && (
          <ModeSwitch
            label="Gallery layout"
            options={[
              { icon: FiColumns, name: "Masonry" },
              { icon: FiGrid, name: "Contact Sheet" },
            ]}
            second={contact}
            onChange={setContact}
          />
        )}
        <div className="gallery-heading-actions">
          {items.length > 0 && (
            <span className="date">{items.length} {items.length === 1 ? "frame" : "frames"}</span>
          )}
          {canManage && <a href="/photo-admin/">管理照片</a>}
        </div>
      </div>
      {loadFailed && <p className="muted" role="status">The gallery could not load all photographs. Please refresh to try again.</p>}
      <PhotoGallery layout={contact ? "contact" : "masonry"} photos={items} albums={[...catalog.values()]} />
    </>
  );
}
