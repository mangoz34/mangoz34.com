"use client";

import { useState } from "react";
import { albumHref } from "../../../components/photography/galleryNavigation";
import Button from "../../../components/ui/Button";
import styles from "../preview.module.css";

type Sample = { id: string; name: string; description?: string };
const initial: Sample[] = [
  { id: "b".repeat(24), name: "Sample A" },
  { id: "c".repeat(24), name: "Sample B", description: "A short description." },
];

export default function AlbumOrder() {
  const [albums, setAlbums] = useState(initial);
  return (
    <section className={styles.actionLab} aria-labelledby="album-order">
      <h2 id="album-order">Album order</h2>
      <p className="muted">Sample albums only. Reset restores the original order and descriptions.</p>
      <ol className={styles.timeline} aria-label="Sample albums">
        {albums.map((album, index) => (
          <li key={album.id}>
            <div className={styles.actionRow}>
              <a href={albumHref(album.id, "photography")}>{album.name}</a>
              <Button disabled={!index} aria-label={"Move up " + album.name}
                onClick={() => {
                  const next = albums.slice();
                  next.splice(index, 1);
                  next.splice(index - 1, 0, album);
                  setAlbums(next);
                }}>Move up</Button>
              <input className="ui-field" aria-label={"Description for " + album.name}
                placeholder="Optional description" maxLength={180} value={album.description ?? ""}
                onChange={event => setAlbums(albums.map(item => item === album
                  ? { ...album, description: event.target.value } : item))} />
            </div>
            {album.description && <p className="muted">{album.description}</p>}
          </li>
        ))}
      </ol>
      <Button onClick={() => setAlbums(initial)}>Reset sample albums</Button>
    </section>
  );
}
