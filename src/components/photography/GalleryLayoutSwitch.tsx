"use client";

import { FiColumns, FiGrid } from "react-icons/fi";
import ModeSwitch from "./ModeSwitch";
import type { GalleryLayout } from "./PhotoGallery";

interface Props {
  value: GalleryLayout;
  onChange: (layout: GalleryLayout) => void;
}

export default function GalleryLayoutSwitch({ value, onChange }: Props) {
  return (
    <ModeSwitch
      label="Gallery layout"
      variant="surface"
      options={[
        { icon: FiColumns, name: "Masonry" },
        { icon: FiGrid, name: "Contact Sheet" },
      ]}
      second={value === "contact"}
      onChange={(second) => onChange(second ? "contact" : "masonry")}
    />
  );
}
