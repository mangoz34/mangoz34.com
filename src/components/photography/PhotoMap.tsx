"use client";

import { useEffect, useMemo,  useState } from "react";
import Globe from "../globe/Globe";
import styles from "../globe/globe.module.css";
import { FiMapPin } from "react-icons/fi";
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

export function PhotoMap({ groups, selected, onSelect, failed, resolving }: Props) {
  const pins = useMemo(() => groups.map(city => ({
    id:city.id, label:city.name, lat:city.lat, lon:city.lon,
  })), [groups]);
  const focus = pins.find(pin => pin.id === selected) ?? pins[0];
  return (
    <section id="photo-map" className="section world-map" aria-labelledby="map-title">
      <div className={styles.layout}>
        <Globe label="Photographed cities. Drag or use arrow keys to rotate." pins={pins} labels="offset" focus={focus} onSelect={onSelect}/>
        <div className={styles.panel}>
          <h2 id="map-title">Photo Map</h2>
          <p className="muted" role="status">
            {failed ? "City data unavailable. Please reload to try again." :
              resolving ? "Finding cities…" : groups.length ? "Pick a city to see the photos I took there." : "No photos with city locations yet."}
          </p>
          <div className="map-index">
            {groups.map(city => (
              <button key={city.id} type="button" aria-pressed={city.id === selected} onClick={() => onSelect(city.id)}>
                <FiMapPin aria-hidden="true" /> {city.name}, {city.country} <span>{city.frames.length}</span>
              </button>
            ))}
          </div>
          <small>City centers · <a href="https://www.geonames.org/">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · <a href="https://www.naturalearthdata.com/">Natural Earth</a></small>
        </div>
      </div>
    </section>
  );
}
