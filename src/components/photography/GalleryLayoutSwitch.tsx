"use client";

import { FiColumns, FiGrid } from "react-icons/fi";
import ModeSwitch, { type ModeOption } from "./ModeSwitch";

export const GALLERY_LAYOUT_LABEL = "Gallery layout";
export const GALLERY_LAYOUT_OPTIONS: [ModeOption, ModeOption] = [
  { icon: FiColumns, name: "Masonry" },
  { icon: FiGrid, name: "Contact Sheet" },
];

export interface GalleryLayoutSwitchProps {
  contact: boolean;
  onChange: (contact: boolean) => void;
}

export default function GalleryLayoutSwitch({ contact, onChange }: GalleryLayoutSwitchProps) {
  return (
    <ModeSwitch
      variant="surface"
      label={GALLERY_LAYOUT_LABEL}
      options={GALLERY_LAYOUT_OPTIONS}
      second={contact}
      onChange={onChange}
    />
  );
}
