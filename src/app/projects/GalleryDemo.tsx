"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { FiArrowLeft, FiArrowRight, FiRotateCcw } from "react-icons/fi";
import { photos } from "../../data/photos";
import { usePublicPhotos } from "../../components/photography/usePublicPhotos";
import { byCaptureDate, packPhotos } from "../../components/photography/galleryLayout";
import GalleryCode from "../../components/photography/GalleryCode";
import styles from "./GalleryDemo.module.css";

const columns = 3;
const width = 480;
const gap = 10;

export default function GalleryDemo() {
  const { items } = usePublicPhotos(photos);
  const frames = useMemo(() => byCaptureDate(items).slice(0, 9), [items]);
  const [step, setStep] = useState(columns);
  const ready = frames.length > columns;
  useEffect(() => {
    if (ready && location.hash === "#gallery-layout") {
      document.getElementById("gallery-layout")?.scrollIntoView();
    }
  }, [ready]);
  if (!ready) return null;

  // Use the finished layout for every step, so the controls never shift as photos appear.
  const { positions, height } = packPhotos(frames, width, columns, gap);
  const count = Math.min(step, frames.length);
  const next = positions[count];
  const column = next && Math.round(next.left / (next.width + gap)) + 1;
  return (
    <section className={`section ${styles.demo}`} id="gallery-layout" aria-labelledby="layout-title">
      <div className={styles.copy}>
        <h2 id="layout-title">Where the next photo goes</h2>
        <p className="muted">
          My gallery starts with the newest photo. Each photo goes in the shortest
          column, starting from the left when there’s a tie.
        </p>
        <GalleryCode />
        <div className={styles.controls}>
          <button
            type="button"
            disabled={count === 0}
            aria-label="Remove last photo"
            onClick={() => setStep(count - 1)}
          >
            <FiArrowLeft aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setStep(next ? count + 1 : 0)}>
            {next ? <>Place photo <FiArrowRight /></> : <>Start over <FiRotateCcw /></>}
          </button>
          <span className="date" role="status">
            {count} / {frames.length}{next && ` · Next in column ${column}`}
          </span>
        </div>
      </div>
      <div className={styles.stage} aria-hidden="true">
        <div className={styles.sheet} style={{ aspectRatio: width / height, maxWidth: 420 * width / height }}>
          {frames.map((frame, index) => {
            const box = positions[index];
            return (
              <div
                key={frame.id}
                className={styles.frame}
                data-frame={index === count ? "next" : index < count ? "placed" : "empty"}
                style={{
                  left: box.left / width * 100 + "%",
                  top: box.top / height * 100 + "%",
                  width: box.width / width * 100 + "%",
                  height: box.height / height * 100 + "%",
                }}
              >
                <Image
                  src={frame.thumbnailSrc || frame.src}
                  alt=""
                  width={frame.width}
                  height={frame.height}
                  sizes="160px"
                />
                {index === count && <span>{String(index + 1).padStart(2, "0")}</span>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
