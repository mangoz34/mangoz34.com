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

export const metadataKeys = ["year", "camera", "lens"] as const;
type MetadataKey = typeof metadataKeys[number];
export type PhotoFilters = Partial<Record<MetadataKey, string>>;

// Empty string is the selectable missing bucket. An absent key means all values.
function metadata(photo: PhotoItem, key: MetadataKey) {
  return key === "year" ? captureDate(photo).slice(0, 4) : photo.exif?.[key]?.trim() ?? "";
}

export function metadataOptions(photos: readonly PhotoItem[]) {
  return metadataKeys.map(key => {
    const counts = new Map<string, number>();
    for (const photo of photos) {
      const value = metadata(photo, key);
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    const options = [...counts].sort(([a], [b]) => {
      if (!a || !b) return Number(!a) - Number(!b);
      return key === "year" ? b.localeCompare(a) : a.localeCompare(b);
    });
    return { key, options };
  }).filter(field => field.options.length > 1);
}

export function matchingPhotos(photos: readonly PhotoItem[], filters: PhotoFilters) {
  return photos.filter(photo => metadataKeys.every(key =>
    filters[key] === undefined || metadata(photo, key) === filters[key]
  ));
}
