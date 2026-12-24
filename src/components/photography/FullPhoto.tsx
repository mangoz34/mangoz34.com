import Image from "next/image";
import { useState } from "react";
import type { PhotoItem } from "../../data/photos";

export default function FullPhoto({ photo }: { photo: PhotoItem }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="lightbox-error" style={{ aspectRatio: photo.width / photo.height }}>
        <span role="status">Couldn’t load this photo.</span>
        <button type="button" onClick={() => setFailed(false)}>Try again</button>
      </div>
    );
  }
  return (
    <Image
      src={photo.src}
      alt={photo.alt}
      width={photo.width}
      height={photo.height}
      sizes="(max-width: 1200px) 92vw, 1120px"
      priority
      className="lightbox-image"
      onError={() => setFailed(true)}
    />
  );
}
