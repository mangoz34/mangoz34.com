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
  width: number;
  height: number;
  alt: string;
  title?: string;
  caption?: string;
  location?: string;
  takenAt?: string;
  albumId?: string;
  exif?: PhotoExif;
  tags?: string[];
  placeId?: string;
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

/** Public, city-level coordinates only. Do not publish private GPS metadata. */
export interface PhotoPlace {
  id: string;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
}

export const photoPlaces: PhotoPlace[] = [];

export function getPhotoPlaceGroups(items: readonly PhotoItem[], places: readonly PhotoPlace[]) {
  return places.map(place => ({
    ...place,
    count: items.filter(photo => photo.placeId === place.id).length,
  })).filter(place => place.count > 0);
}
