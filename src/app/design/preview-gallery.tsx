"use client";

import { useEffect, useRef, useState } from "react";
import PhotoGallery from "../../components/photography/PhotoGallery";
import GalleryLayoutSwitch from "../../components/photography/GalleryLayoutSwitch";
import GalleryFeedback, {
  PHOTOGRAPHY_FEEDBACK_MESSAGES,
} from "../../components/photography/GalleryFeedback";
import SectionHead from "../../components/ui/SectionHead";
import SegmentedControl from "../../components/ui/SegmentedControl";
import type { PhotoItem } from "../../data/photos";
import styles from "./preview.module.css";

const sizes = [
  [900, 600, "#9e6142"], [640, 860, "#346469"], [860, 600, "#655678"],
] as const;

const fixtures: PhotoItem[] = sizes.map(([width, height, color], index) => ({
  id: `sample-${index}`,
  alt: `Abstract shape ${index + 1} used for layout testing`,
  title: ["Horizontal study", "Vertical study", "Wide study"][index],
  src: "data:image/svg+xml," + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="${color}"/><circle cx="${width * .62}" cy="${height * .39}" r="${Math.min(width, height) * .21}" fill="#fbe7c6"/><path d="M0 ${height * .79} Q${width * .44} ${height * .15} ${width} ${height * .87}V${height}H0Z" fill="#24242c" opacity=".70"/></svg>`,
  ),
  width, height,
  albumId: index === 1 ? "vertical" : "horizontal",
}));

const albums = [{ id: "horizontal", title: "Horizontal" }, { id: "vertical", title: "Vertical" }];
const longAlbums = [
  { id: "horizontal", title: "Studies of overlapping planes in the last light of a long afternoon" },
  { id: "vertical", title: "VerticalStudyWithAnUninterruptedAlbumNameForNarrowScreens" },
];
const detailed: PhotoItem[] = fixtures.map(photo => ({
  ...photo,
  title: "A study of light and shadow across overlapping planes",
  takenAt: "2026-12-17",
  caption: "Synthetic print for checking how the caption wraps in a narrow viewer.",
  exif: {
    camera: "Studio reference camera",
    lens: "Extended-range demonstration zoom lens 24–105 mm F4",
    focalLength: "105 mm", aperture: "f/4", shutter: "1/1250 s", iso: "1600",
  },
}));

const samples = {
  Empty: [],
  Single: fixtures.slice(0, 1),
  Mixed: fixtures,
  "Long metadata": detailed,
};

const feedStates = ["Loading", "Empty", "Error", "Retrying", "Recovered"] as const;
type FeedState = (typeof feedStates)[number];

export default function PreviewGallery() {
  const [sample, setSample] = useState<keyof typeof samples>("Mixed");
  const [feedState, setFeedState] = useState<FeedState>("Recovered");
  const [contact, setContact] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  function selectFeedState(next: FeedState) {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setFeedState(next);
  }

  function handleRetry() {
    selectFeedState("Retrying");
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      if (retryRef.current && document.activeElement === retryRef.current) {
        headingRef.current?.focus({ preventScroll: true });
      }
      setFeedState("Recovered");
    }, 350);
  }

  const photos =
    feedState === "Empty" || feedState === "Loading"
      ? []
      : samples[sample];
  const status: "loading" | "ready" | "error" =
    feedState === "Loading" || feedState === "Retrying"
      ? "loading"
      : feedState === "Error"
        ? "error"
        : "ready";
  const hasRetried = feedState === "Retrying";
  const showGallery = photos.length > 0 || status === "ready";

  return (
    <section className="section" aria-labelledby="mango-patterns">
      <p className="eyebrow">03 / Patterns</p>
      <SectionHead
        title="Photography"
        id="mango-patterns"
        tabIndex={-1}
        headingRef={headingRef}
        className="gallery-heading"
      >
        <GalleryLayoutSwitch contact={contact} onChange={setContact} />
      </SectionHead>
      <p className="muted">Mixed omits camera and date fields. Long metadata tests wrapping. Switch from Error to Recovered to keep the same album and layout.</p>
      <SegmentedControl
        label="Fixture size"
        className={styles.fixtures}
        options={(Object.keys(samples) as (keyof typeof samples)[]).map((label) => ({ value: label, label, content: label }))}
        value={sample}
        onChange={setSample}
      />
      <SegmentedControl
        label="Gallery feedback state"
        className={styles.fixtures}
        options={feedStates.map((label) => ({ value: label, label, content: label }))}
        value={feedState}
        onChange={selectFeedState}
      />
      <GalleryFeedback
        status={status}
        hasRetried={hasRetried}
        hasVisiblePhotos={photos.length > 0}
        messages={PHOTOGRAPHY_FEEDBACK_MESSAGES}
        onRetry={handleRetry}
        retryRef={retryRef}
      />
      {showGallery && (
        <PhotoGallery
          key={sample}
          ready={status === "ready"}
          layout={contact ? "contact" : "masonry"}
          photos={photos}
          albums={sample === "Long metadata" ? longAlbums : albums}
        />
      )}
    </section>
  );
}
