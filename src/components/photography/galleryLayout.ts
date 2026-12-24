import type { PhotoItem } from "../../data/photos";

function captureDate(photo: PhotoItem) {
  const day = photo.takenAt?.slice(0, 10);
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return "";
  const time = Date.parse(day);
  return Number.isFinite(time) && new Date(time).toISOString().startsWith(day) ? day : "";
}

// The feed already orders uploads newest first. Stable ties preserve that order.
export function byCaptureDate(photos: readonly PhotoItem[]) {
  return photos.map(photo => ({ photo, day: captureDate(photo) }))
    .sort((a, b) => b.day.localeCompare(a.day))
    .map(entry => entry.photo);
}

export function packPhotos(photos: readonly PhotoItem[], width: number, columns: number, gap: number) {
  const columnWidth = (width - gap * (columns - 1)) / columns;
  const heights = Array<number>(columns).fill(0);
  const positions = photos.map(photo => {
    const top = Math.min(...heights);
    const column = heights.indexOf(top);
    const height = columnWidth * photo.height / photo.width;
    heights[column] = top + height + gap;
    return { top, left: column * (columnWidth + gap), width: columnWidth, height };
  });
  return { positions, height: Math.max(0, ...heights.map(h => h - gap)) };
}

// Input already follows the lightbox order. Only mark the start of each row group.
export function yearBreaks(photos: readonly PhotoItem[]) {
  const breaks = new Map<number, { year: string; count: number }>();
  let group: { year: string; count: number } | undefined;
  photos.forEach((photo, index) => {
    const year = captureDate(photo).slice(0, 4) || "Undated";
    if (!group || year !== group.year) {
      group = { year, count: 0 };
      breaks.set(index, group);
    }
    group.count++;
  });
  return breaks;
}
