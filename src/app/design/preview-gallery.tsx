"use client";

import SectionHeading from "../../components/ui/SectionHeading";
import { useState } from "react";
import PhotoGallery, { type GalleryLayout } from "../../components/photography/PhotoGallery";
import GalleryLayoutSwitch from "../../components/photography/GalleryLayoutSwitch";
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

export default function PreviewGallery() {
  const [sample, setSample] = useState<keyof typeof samples>("Mixed");
  const [layout, setLayout] = useState<GalleryLayout>("masonry");
  const photos = samples[sample];

  return (
    <section className="section" aria-labelledby="mango-patterns">
      <p className="eyebrow">03 / Patterns</p>
      <SectionHeading id="mango-patterns" title="Photography" className="gallery-heading">
        <GalleryLayoutSwitch value={layout} onChange={setLayout} />
      </SectionHeading>
      <p className="muted">These are local test illustrations, not portfolio photographs.</p>
      <SegmentedControl
        label="Gallery fixture"
        className={styles.fixtures}
        options={(Object.keys(samples) as (keyof typeof samples)[]).map((label) => ({ value: label, label, content: label }))}
        value={sample}
        onChange={setSample}
      />
      <PhotoGallery key={sample} layout={layout} photos={photos} albums={sample === "Long metadata" ? longAlbums : albums} />
    </section>
  );
}
