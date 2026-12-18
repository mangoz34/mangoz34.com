"use client";

import SectionHeading from "../../components/ui/SectionHeading";
import { useState } from "react";
import { FiColumns, FiGrid } from "react-icons/fi";
import PhotoGallery from "../../components/photography/PhotoGallery";
import ModeSwitch from "../../components/photography/ModeSwitch";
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
const samples = ["Empty", "Single", "Mixed"] as const;

export default function PreviewGallery() {
  const [sample, setSample] = useState<(typeof samples)[number]>("Mixed");
  const [contact, setContact] = useState(false);
  const photos = sample === "Empty" ? [] : sample === "Single" ? fixtures.slice(0, 1) : fixtures;

  return (
    <section className="section" aria-labelledby="mango-patterns">
      <p className="eyebrow">03 / Patterns</p>
      <SectionHeading id="mango-patterns" title="Photography" className="gallery-heading">
        <ModeSwitch
          label="Gallery layout"
          options={[{ icon: FiColumns, name: "Masonry" }, { icon: FiGrid, name: "Contact Sheet" }]}
          second={contact}
          onChange={setContact}
        />
      </SectionHeading>
      <p className="muted">These are local test illustrations, not portfolio photographs.</p>
      <SegmentedControl
        label="Fixture size"
        className={styles.fixtures}
        options={samples.map((label) => ({ value: label, label, content: label }))}
        value={sample}
        onChange={setSample}
      />
      <PhotoGallery key={sample} layout={contact ? "contact" : "masonry"} photos={photos} albums={albums} />
    </section>
  );
}
