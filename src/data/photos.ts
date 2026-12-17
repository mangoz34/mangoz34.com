export interface PhotoExif {
  camera?: string;
  lens?: string;
  focalLength?: string;
  aperture?: string;
  shutter?: string;
  iso?: string;
}

export interface PhotoItem {
  id: string;
  src: string;
  thumbnailSrc?: string;
  width: number;
  height: number;
  alt: string;
  title?: string;
  caption?: string;
  location?: string;
  takenAt?: string;
  albumId?: string;
  exif?: PhotoExif;
}

export interface PhotoAlbum {
  id: string;
  title: string;
  description?: string;
  location?: string;
  year?: string;
}

/**
 * Add albums here once photographs are grouped by place, trip, or theme.
 * Filter controls remain hidden while this list is empty.
 */
export const albums: PhotoAlbum[] = [];

/**
 * Add original photographs placed under public/images/photography/.
 * Keep dimensions accurate to preserve natural aspect ratios without layout shift.
 */
export const photos: PhotoItem[] = [];

export function filterPhotosByAlbum(
  items: readonly PhotoItem[],
  albumId: string | null,
): PhotoItem[] {
  if (!albumId) return [...items];
  return items.filter((photo) => photo.albumId === albumId);
}
