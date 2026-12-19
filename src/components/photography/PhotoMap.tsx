"use client";

import CountedLabel from "../ui/CountedLabel";
import SectionHeading from "../ui/SectionHeading";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import { FiGlobe, FiMaximize, FiMapPin } from "react-icons/fi";
import { loadPlaces } from "../../../public/photo-places";
import type { PhotoItem } from "../../data/photos";

type Lookup = Awaited<ReturnType<typeof loadPlaces>>;
type Group = NonNullable<ReturnType<Lookup>> & { frames: PhotoItem[] };

export function usePhotoPlaces(items: readonly PhotoItem[]) {
  const [lookup, setLookup] = useState<Lookup>();
  const [failed, setFailed] = useState(false);
  const hasLocations = items.some(photo => photo.location?.trim());
  useEffect(() => {
    if (!hasLocations) return;
    let active = true;
    loadPlaces().then(resolve => {
      if (active) setLookup(() => resolve);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [hasLocations]);

  const groups = useMemo(() => {
    const byCity = new Map<string, Group>();
    if (lookup) for (const photo of items) {
      const city = photo.location && lookup(photo.location);
      if (!city) continue;
      const group = byCity.get(city.id) ?? { ...city, frames: [] };
      group.frames.push(photo);
      byCity.set(city.id, group);
    }
    return [...byCity.values()].sort((a, b) => b.frames.length - a.frames.length || a.name.localeCompare(b.name));
  }, [items, lookup]);
  return { groups, resolving: hasLocations && !lookup && !failed, failed };
}

interface Props {
  groups: Group[];
  selected?: string;
  onSelect: (id: string) => void;
  failed: boolean;
  resolving: boolean;
}

function fit(map: LeafletMap, groups: Group[]) {
  if (!groups.length) map.fitWorld();
  else map.fitBounds(groups.map(city => [city.lat, city.lon]), { padding: [54, 60], maxZoom: 11 });
}

export function PhotoMap({ groups, selected, onSelect, failed, resolving }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const select = useRef(onSelect);
  const [mapFailed, setMapFailed] = useState(false);
  const [tileError, setTileError] = useState(false);
  useEffect(() => { select.current = onSelect; }, [onSelect]);

  useEffect(() => {
    const element = container.current;
    if (!element || resolving) return;
    let disposed = false;
    let resize: ResizeObserver | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      import("leaflet").then(L => {
        if (disposed) return;
        const instance = L.map(element, {
          minZoom: 0, maxZoom: 18, zoomSnap: 0.25,
          maxBounds: [[-85.05, -180], [85.05, 180]], maxBoundsViscosity: 1,
          zoomAnimation: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        });
        map.current = instance;
        fit(instance, groups);
        resize = new ResizeObserver(() => instance.invalidateSize({ pan: false }));
        resize.observe(element);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          referrerPolicy: "strict-origin-when-cross-origin", keepBuffer: 1, noWrap: true,
        }).on("tileerror", () => setTileError(true)).on("tileload", () => setTileError(false)).addTo(instance);

        const markers = L.layerGroup().addTo(instance);
        function draw() {
          markers.clearLayers();
          const clusters: Group[][] = [];
          for (const group of groups) {
            const point = instance.project([group.lat, group.lon]);
            const nearby = clusters.find(([first]) =>
              point.distanceTo(instance.project([first.lat, first.lon])) < 48);
            if (nearby && instance.getZoom() < 18) nearby.push(group);
            else clusters.push([group]);
          }
          for (const cities of clusters) {
            const city = cities[0];
            const multiple = cities.length > 1;
            const count = cities.reduce((n, item) => n + item.frames.length, 0);
            const label = multiple ? `Zoom to ${cities.length} cities` : `${city.name}, ${count} ${count === 1 ? "photo" : "photos"}`;
            const marker = L.marker([city.lat, city.lon], {
              title: label,
              icon: L.divIcon({
                className: multiple ? "city-pin clustered" : "city-pin",
                iconSize: [40, 40], iconAnchor: [20, 20], html: `<span>${count}</span>`,
              }),
            }).addTo(markers);
            marker.getElement()?.setAttribute("aria-label", label);
            marker.on("click", () => {
              if (multiple) instance.fitBounds(cities.map(c => [c.lat, c.lon]), { padding: [50, 50], maxZoom: 18 });
              else select.current(city.id);
            });
            if (!multiple) {
              const name = document.createElement("span");
              name.textContent = city.name;
              marker.bindTooltip(name, { direction: "auto", offset: [16, 0], permanent: groups.length <= 5 && instance.getZoom() >= 7 });
            }
          }
        }
        draw();
        instance.on("zoomend", draw);
      }).catch(() => { if (!disposed) setMapFailed(true); });
    }, { rootMargin: "120px" });
    observer.observe(element);
    return () => {
      disposed = true;
      observer.disconnect();
      resize?.disconnect();
      map.current?.remove();
      map.current = null;
    };
  }, [groups, resolving]);

  return (
    <section id="photo-map" className="section world-map" aria-labelledby="map-title">
      <SectionHeading id="map-title" title="Photo Map">
        <div className="map-actions">
          <button type="button" title="World view" aria-label="World view" onClick={() => map.current?.fitWorld()}><FiGlobe /></button>
          <button type="button" title="Fit all photos" aria-label="Fit all photos" onClick={() => map.current && fit(map.current, groups)}><FiMaximize /></button>
        </div>
      </SectionHeading>
      <div ref={container} className="world-canvas" aria-label="Map of photographed cities" role="region" />
      {(mapFailed || tileError) && <p role="status">Map tiles unavailable. Choose a city below.</p>}
      {failed && <p role="status">City data unavailable. Please reload to try again.</p>}
      <div className="map-index">
        {groups.map(city => (
          <button key={city.id} type="button" aria-pressed={city.id === selected} onClick={() => onSelect(city.id)}>
            <FiMapPin aria-hidden="true" />
            <CountedLabel variant="city" label={`${city.name}, ${city.country}`} count={city.frames.length} />
          </button>
        ))}
      </div>
      <small className="muted">City centers · <a href="https://www.geonames.org/">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></small>
    </section>
  );
}
