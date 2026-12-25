"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import previewStyles from "./PhotoMap.module.css";
import CountedLabel from "../ui/CountedLabel";
import CityFlights from "./CityFlights";
import Globe, { type GlobeTarget } from "../globe/Globe";
import styles from "../globe/globe.module.css";
import { FiMapPin } from "react-icons/fi";
import { loadPlaces } from "../../../public/photo-places";
import type { PhotoItem } from "../../data/photos";
import { clusterPlaces, createTierTracker, type MapZoomTier } from "./mapClusters";

type Lookup = Awaited<ReturnType<typeof loadPlaces>>;
type Group = NonNullable<ReturnType<Lookup>> & { frames: PhotoItem[] };

export function usePhotoPlaces(items: readonly PhotoItem[]) {
  const [lookup, setLookup] = useState<Lookup>();
  const [failed, setFailed] = useState(false);
  const hasLocations = items.some((photo) => photo.location?.trim());
  useEffect(() => {
    if (!hasLocations) return;
    let active = true;
    loadPlaces()
      .then((resolve) => {
        if (active) setLookup(() => resolve);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [hasLocations]);

  const groups = useMemo(() => {
    const byCity = new Map<string, Group>();
    if (lookup)
      for (const photo of items) {
        const city = photo.location && lookup(photo.location);
        if (!city) continue;
        const group = byCity.get(city.id) ?? { ...city, frames: [] };
        group.frames.push(photo);
        byCity.set(city.id, group);
      }
    return [...byCity.values()].sort(
      (a, b) => b.frames.length - a.frames.length || a.name.localeCompare(b.name),
    );
  }, [items, lookup]);
  return { groups, resolving: hasLocations && !lookup && !failed, failed };
}

interface Props {
  groups: Group[];
  selected?: string;
  visit: number;
  onSelect: (id: string) => void;
  failed: boolean;
  resolving: boolean;
}

interface PreviewTarget {
  id: string;
  label: string;
  frames: readonly PhotoItem[];
}

function CityPreview({ city, below }: { city: PreviewTarget; below: boolean }) {
  const [index, setIndex] = useState(0);
  const count = city.frames.length;

  useEffect(() => {
    if (count < 2) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    function schedule() {
      window.clearInterval(timer);
      if (!reduced.matches && !document.hidden) {
        timer = window.setInterval(() => setIndex((i) => (i + 1) % count), 3000);
      }
    }
    schedule();
    reduced.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearInterval(timer);
      reduced.removeEventListener("change", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [count]);

  const current = index % count;
  const photo = city.frames[current];
  return (
    <figure className={previewStyles.preview} data-below={below} aria-hidden="true">
      <Image key={photo.id} src={photo.thumbnailSrc ?? photo.src} alt="" fill sizes="180px" />
      <figcaption>
        <span>{city.label}</span>
        {count > 1 && (
          <span>
            {current + 1} / {count}
          </span>
        )}
      </figcaption>
    </figure>
  );
}

export function PhotoMap({ groups, selected, visit, onSelect, failed, resolving }: Props) {
  const [preview, setPreview] = useState<{ id: string; below: boolean } | null>(null);
  const [tier, setTier] = useState<MapZoomTier>("overview");
  const [target, setTarget] = useState<GlobeTarget | null>(null);
  const targetSeq = useRef(0);
  const tierTracker = useRef<ReturnType<typeof createTierTracker> | null>(null);
  const handleZoomChange = useCallback((nextZoom: number) => {
    if (!tierTracker.current) {
      tierTracker.current = createTierTracker((nextTier) => setTier(nextTier), 1);
    }
    tierTracker.current.update(nextZoom);
  }, []);
  const clusters = useMemo(() => clusterPlaces(groups, tier), [groups, tier]);
  const hovered: PreviewTarget | undefined = useMemo(() => {
    if (!preview) return undefined;
    const cluster = clusters.find((item) => item.id === preview.id);
    if (cluster) return cluster;
    const city = groups.find((item) => item.id === preview.id);
    return city ? { id: city.id, label: city.name, frames: city.frames } : undefined;
  }, [clusters, groups, preview]);
  function showPreview(id: string | null, below = false) {
    setPreview(id ? { id, below } : null);
  }
  function toggleCity(id: string) {
    setPreview(null);
    onSelect(selected === id ? "" : id);
  }
  function selectPin(id: string) {
    setPreview(null);
    const cluster = clusters.find((item) => item.id === id);
    if (cluster && cluster.nextZoom !== null) {
      targetSeq.current += 1;
      setTarget({
        lat: cluster.lat,
        lon: cluster.lon,
        zoom: cluster.nextZoom,
        seq: targetSeq.current,
      });
      return;
    }
    toggleCity(id);
  }
  const pins = useMemo(
    () =>
      clusters.map((cluster) => ({
        id: cluster.id,
        label: cluster.label,
        lat: cluster.lat,
        lon: cluster.lon,
      })),
    [clusters],
  );
  // Keep focus anchored on the stable city groups so zooming between tiers
  // never changes origin and snaps the globe back to 1×.
  const focus = useMemo(() => {
    const city = groups.find((item) => item.id === selected) ?? groups[0];
    return city ? { id: city.id, label: city.name, lat: city.lat, lon: city.lon } : undefined;
  }, [groups, selected]);
  const selectedPinId = useMemo(
    () => (selected ? clusters.find((c) => c.cities.some((city) => city.id === selected))?.id : undefined),
    [clusters, selected],
  );
  const active = groups.find((city) => city.id === selected);
  return (
    <section id="photo-map" tabIndex={-1} className="section world-map" aria-labelledby="map-title">
      <div className={styles.layout}>
        <div className={previewStyles.map}>
          <Globe
            key={visit}
            label="Photographed cities. Drag or use arrow keys to rotate."
            pins={pins}
            labels="offset"
            focus={focus}
            target={target}
            selectedId={selectedPinId}
            onSelect={selectPin}
            onHover={showPreview}
            onZoomChange={handleZoomChange}
          />
          {hovered && preview && (
            <CityPreview key={hovered.id} city={hovered} below={preview.below} />
          )}
        </div>
        <div className={styles.panel}>
          <h2 id="map-title">Photo Map</h2>
          <p className="muted" role="status">
            {failed
              ? "City data unavailable. Please reload to try again."
              : resolving
                ? "Finding cities…"
                : groups.length
                  ? "Pick a city to see the photos I took there."
                  : "No photos with city locations yet."}
          </p>
          {active && (
            <button type="button" onClick={() => onSelect(active.id)} className={previewStyles.selected}>
              <Image src={active.frames[0].thumbnailSrc ?? active.frames[0].src} width={64} height={48} alt="" />
              <span>View photos in {active.name} ↑</span>
            </button>
          )}
          {active && <CityFlights city={active.id} />}
          <div className="map-index">
            {groups.map((city) => (
              <button
                key={city.id}
                type="button"
                aria-pressed={city.id === selected}
                onClick={() => toggleCity(city.id)}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") showPreview(city.id);
                }}
                onPointerLeave={() => setPreview(null)}
                onFocus={(e) => {
                  if (e.currentTarget.matches(":focus-visible")) showPreview(city.id);
                }}
                onBlur={() => setPreview(null)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setPreview(null);
                }}
              >
                <FiMapPin aria-hidden="true" />
                <CountedLabel variant="city" label={`${city.name}, ${city.country}`} count={city.frames.length} />
              </button>
            ))}
          </div>
          <small>
            City centers · <a href="https://www.geonames.org/">GeoNames</a> ·{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> ·{" "}
            <a href="https://www.naturalearthdata.com/">Natural Earth</a>
          </small>
        </div>
      </div>
    </section>
  );
}
