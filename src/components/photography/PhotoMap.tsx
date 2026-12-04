import Link from "next/link";
import { getPhotoPlaceGroups, photoPlaces, photos } from "../../data/photos";

// Simplified continental outlines for an editorial overview, not navigation.
const land = [
 "M35 61 L64 39 105 32 131 43 153 38 172 56 156 71 139 75 134 95 110 100 100 115 84 106 76 88 53 83 Z",
 "M119 113 L140 115 160 130 166 151 151 173 143 199 129 185 124 160 111 139 Z",
 "M183 39 L204 27 224 31 214 51 195 57 Z",
 "M246 62 L265 48 281 53 296 39 337 36 365 45 399 38 443 54 473 64 461 83 429 88 418 105 389 102 378 120 359 105 341 89 319 92 307 78 282 82 270 73 Z",
 "M253 88 L280 85 306 101 311 128 294 151 281 169 265 149 256 124 239 110 Z",
 "M398 145 L420 131 449 139 460 160 441 173 411 168 Z",
 "M474 171 L482 161 487 176 478 188 Z"
];
export default function PhotoMap() {
  const groups = getPhotoPlaceGroups(photos, photoPlaces);
  return <section className="section home-photo-map" aria-labelledby="photo-map-heading">
    <div className="section-head"><div><p className="eyebrow">Through my lens / Geography</p><h2 id="photo-map-heading">Places in frames.</h2></div><Link href="/photography">Explore gallery ↗</Link></div>
    <p className="muted prose">A growing collection of places, told through photographs.</p>
    <div className="photo-map-canvas">
      <svg viewBox="0 0 500 250" role="img" aria-label="Stylized world map showing photographed locations">
        {[50,100,150,200].map(y => <path key={y} d={`M0 ${y} H500`} className="map-gridline"/>)}
        {[50,100,150,200,250,300,350,400,450].map(x => <path key={x} d={`M${x} 0 V250`} className="map-gridline"/>)}
        {land.map(d => <path key={d} d={d} className="map-land"/>)}
        {groups.map(place => {
          const x = (place.longitude + 180) / 360 * 500;
          const y = (90 - place.latitude) / 180 * 250;
          return <Link key={place.id} href={`/photography?place=${encodeURIComponent(place.id)}`} aria-label={`${place.name}: ${place.count} photographs`}><g className="map-pin"><title>{place.name} · {place.count} frames</title><circle cx={x} cy={y} r="10" className="map-pin-halo"/><circle cx={x} cy={y} r="4" className="map-pin-dot"/></g></Link>;
        })}
      </svg>
    </div>
    {groups.length ? <ul className="map-places">{groups.map(place => <li key={place.id}><Link href={`/photography?place=${encodeURIComponent(place.id)}`}>{place.name}, {place.country} <span className="date">{place.count} frames ↗</span></Link></li>)}</ul> : <p className="date">The map will grow as photographs are added.</p>}
  </section>;
}
