"use client";

import { useEffect, useState } from "react";
import { albumHref, type PhotoCollection } from "../../components/photography/galleryNavigation";
import SectionHead from "../../components/ui/SectionHead";

interface TripAirport {
  id: string;
  city: string;
}

type TripItem =
  | { kind: "flight"; from: TripAirport; to: TripAirport | null }
  | { kind: "album"; album: string; collection: PhotoCollection; name: string; count: number };

interface Trip {
  id: string;
  title: string;
  items: TripItem[];
}

export default function TripTimeline() {
  const [trips, setTrips] = useState<Trip[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/trips", { signal: controller.signal })
      .then(response => (response.ok ? response.json() : Promise.reject()))
      .then(data => {
        if (!Array.isArray(data?.trips) || controller.signal.aborted) return;
        setTrips(data.trips.filter((trip: Trip) => Array.isArray(trip.items) && trip.items.length > 0));
      })
      .catch(() => {
        // Degrade quietly so FlightLog and LiveArchive remain unaffected.
      });
    return () => controller.abort();
  }, []);

  if (!trips.length) return null;

  return (
    <section id="trips" className="section trip-timeline" aria-labelledby="trips-title">
      <SectionHead title="Trips" id="trips-title" tabIndex={-1}>
        <span className="date">{trips.length}</span>
      </SectionHead>
      <div className="trip-list">
        {trips.map(trip => (
          <article key={trip.id} className="trip-card">
            <h3>{trip.title}</h3>
            <ol className="trip-items" aria-label={trip.title}>
              {trip.items.map((item, index) => (
                <li key={`${trip.id}-${index}`}>
                  {item.kind === "flight" ? (
                    <span className="trip-flight">
                      <strong>
                        {item.from.id}
                        {item.to ? ` → ${item.to.id}` : ""}
                      </strong>
                      <small className="muted">
                        {item.from.city}
                        {item.to ? ` → ${item.to.city}` : ""}
                      </small>
                    </span>
                  ) : (
                    <span className="trip-album">
                      <a href={albumHref(item.album, item.collection)}>{item.name} →</a>
                      <small className="date">
                        {item.count} {item.count === 1 ? "photo" : "photos"}
                      </small>
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </article>
        ))}
      </div>
    </section>
  );
}
