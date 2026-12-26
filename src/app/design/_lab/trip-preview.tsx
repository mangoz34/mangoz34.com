"use client";

import { useState } from "react";
import Button from "../../../components/ui/Button";
import { cityByAirport } from "../../../components/globe/flightData";
import { albumHref } from "../../../components/photography/galleryNavigation";
import styles from "../preview.module.css";

// Sample references identify individual legs. A route or a list position cannot do that.
type Item =
  | { id: string; kind: "leg"; from: string; to: string }
  | { id: string; kind: "album"; name: string };

const examples: Item[] = [
  { id: "outbound", kind: "leg", from: "SEA", to: "HND" },
  { id: "aaaaaaaaaaaaaaaaaaaaaaaa", kind: "album", name: "Evening walks" },
  { id: "return", kind: "leg", from: "HND", to: "SEA" },
];

function label(item: Item) {
  return item.kind === "leg" ? item.from + " → " + item.to : item.name;
}

export default function TripPreview() {
  const [order, setOrder] = useState<string[]>([]);
  const [withdrawn, setWithdrawn] = useState<string[]>([]);
  const available = examples.filter(item => !withdrawn.includes(item.id));
  const timeline = order.flatMap(id => available.filter(item => item.id === id));

  function remove(id: string) {
    setOrder(previous => previous.filter(key => key !== id));
  }

  return (
    <section className="section" aria-labelledby="trip-preview">
      <p className="eyebrow">04 / Journal prototype</p>
      <h2 id="trip-preview">Travel timeline</h2>
      <p className="muted">
        Choose sample legs and an album in travel order. Withdraw an item to preview unpublishing.
        City links stay independent. This example saves nothing.
      </p>
      <div className={styles.actionLab}>
        {examples.map(item => {
          const hidden = withdrawn.includes(item.id);
          const added = order.includes(item.id);
          return (
            <div key={item.id} className={styles.actionRow}>
              <Button disabled={hidden} onClick={() => added ? remove(item.id) :
                setOrder(previous => [...previous, item.id])}>
                {added ? "Remove" : "Add"} {label(item)}
              </Button>
              <Button onClick={() => {
                remove(item.id);
                setWithdrawn(previous => hidden ? previous.filter(id => id !== item.id) : [...previous, item.id]);
              }}>
                {hidden ? "Restore" : "Withdraw"} {label(item)}
              </Button>
            </div>
          );
        })}
        <h3>Visitor preview</h3>
        <div aria-live="polite">
          {timeline.length > 0 && (
            <ol className={styles.timeline} aria-label="Sample trip">
              {timeline.map(item => (
                <li key={item.id}>
                  {item.kind === "leg" ? label(item) :
                    <a href={albumHref(item.id, "photography")}>{item.name} →</a>}
                </li>
              ))}
            </ol>
          )}
        </div>
        <a href={`/photography/?place=${cityByAirport.HND}#gallery`}>Photos in Tokyo →</a>
      </div>
    </section>
  );
}
