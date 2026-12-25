export interface PlaceGroup<T = unknown> {
  id: string;
  name: string;
  country: string;
  region: string;
  lat: number;
  lon: number;
  frames: readonly T[];
}

export type MapZoomTier = "overview" | "regional" | "city";

export interface MapCluster<T = unknown> {
  id: string;
  label: string;
  lat: number;
  lon: number;
  cities: readonly PlaceGroup<T>[];
  frames: readonly T[];
  /** Target zoom when clicking this cluster, or null when clicking selects the single city directly. */
  nextZoom: number | null;
}

export const REGIONAL_ZOOM = 2.2;
export const CITY_ZOOM = 4.5;
export const REGIONAL_TARGET_ZOOM = 3.5;
export const CITY_TARGET_ZOOM = 5.5;
export const OVERVIEW_CLUSTER_KM = 200;

const EARTH_RADIUS_KM = 6371;
const RAD = Math.PI / 180;

// Countries whose GeoNames admin1 level (e.g. Japanese prefectures) sits between
// the overview cluster and individual municipalities at intermediate zoom.
const REGIONAL_TIER_COUNTRIES = new Set(["JP"]);

export function zoomTier(zoom: number): MapZoomTier {
  if (zoom >= CITY_ZOOM) return "city";
  if (zoom >= REGIONAL_ZOOM) return "regional";
  return "overview";
}

export function createTierTracker(
  onChange: (tier: MapZoomTier, zoom: number) => void,
  initialZoom = 1,
) {
  let current = zoomTier(initialZoom);
  return {
    get tier(): MapZoomTier {
      return current;
    },
    update(zoom: number): boolean {
      const next = zoomTier(zoom);
      if (next === current) return false;
      current = next;
      onChange(next, zoom);
      return true;
    },
  };
}

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = (lat2 - lat1) * RAD;
  const dLon = (lon2 - lon1) * RAD;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

function toLeaf<T>(city: PlaceGroup<T>): MapCluster<T> {
  return {
    id: city.id,
    label: city.name,
    lat: city.lat,
    lon: city.lon,
    cities: [city],
    frames: city.frames,
    nextZoom: null,
  };
}

interface RegionBucket<T> {
  key: string;
  country: string;
  label: string;
  lat: number;
  lon: number;
  cities: PlaceGroup<T>[];
  frames: T[];
}

function groupByRegion<T>(groups: readonly PlaceGroup<T>[]): RegionBucket<T>[] {
  const byRegion = new Map<string, RegionBucket<T>>();
  const ordered = [...groups].sort(
    (a, b) => b.frames.length - a.frames.length || a.name.localeCompare(b.name),
  );
  for (const city of ordered) {
    const regionLabel = city.region.trim();
    const key = regionLabel ? `${city.country}:${regionLabel}` : `city:${city.id}`;
    const existing = byRegion.get(key);
    if (existing) {
      existing.cities.push(city);
      existing.frames.push(...city.frames);
    } else {
      byRegion.set(key, {
        key,
        country: city.country,
        label: regionLabel || city.name,
        lat: city.lat,
        lon: city.lon,
        cities: [city],
        frames: [...city.frames],
      });
    }
  }
  return [...byRegion.values()].sort(
    (a, b) => b.frames.length - a.frames.length || a.label.localeCompare(b.label),
  );
}

function bucketToCluster<T>(
  bucket: RegionBucket<T>,
  tier: "overview" | "regional",
  targetZoom: number,
): MapCluster<T> {
  if (bucket.cities.length === 1 && bucket.cities[0].name === bucket.label) {
    return toLeaf(bucket.cities[0]);
  }
  return {
    id: `cluster:${tier}:${bucket.key}`,
    label: bucket.label,
    lat: bucket.lat,
    lon: bucket.lon,
    cities: bucket.cities,
    frames: bucket.frames,
    nextZoom: targetZoom,
  };
}

export function clusterPlaces<T>(
  groups: readonly PlaceGroup<T>[],
  zoomOrTier: number | MapZoomTier,
): MapCluster<T>[] {
  const tier = typeof zoomOrTier === "number" ? zoomTier(zoomOrTier) : zoomOrTier;
  if (tier === "city") {
    return groups.map(toLeaf);
  }

  if (tier === "regional") {
    const regionalCities: PlaceGroup<T>[] = [];
    const directCities: PlaceGroup<T>[] = [];
    for (const city of groups) {
      if (REGIONAL_TIER_COUNTRIES.has(city.country) && city.region.trim()) {
        regionalCities.push(city);
      } else {
        directCities.push(city);
      }
    }
    const regionalClusters = groupByRegion(regionalCities).map((bucket) =>
      bucketToCluster(bucket, "regional", CITY_TARGET_ZOOM),
    );
    return [...regionalClusters, ...directCities.map(toLeaf)].sort(
      (a, b) => b.frames.length - a.frames.length || a.label.localeCompare(b.label),
    );
  }

  // Overview tier: group by admin1 region first, then merge nearby regions
  // within the same country using great-circle distance.
  const buckets = groupByRegion(groups);
  const merged: RegionBucket<T>[] = [];
  for (const bucket of buckets) {
    const host = merged.find(
      (anchor) =>
        anchor.country === bucket.country &&
        distanceKm(anchor.lat, anchor.lon, bucket.lat, bucket.lon) <= OVERVIEW_CLUSTER_KM,
    );
    if (host) {
      host.cities.push(...bucket.cities);
      host.frames.push(...bucket.frames);
    } else {
      merged.push({
        ...bucket,
        cities: [...bucket.cities],
        frames: [...bucket.frames],
      });
    }
  }

  return merged
    .sort((a, b) => b.frames.length - a.frames.length || a.label.localeCompare(b.label))
    .map((bucket) => bucketToCluster(bucket, "overview", REGIONAL_TARGET_ZOOM));
}
