"use client";

import { useEffect, useState } from "react";
import LiveArchive from "./LiveArchive";
import { shows, type Show } from "../../data/shows";
import Button from "../../components/ui/Button";

export default function ShowList({ standalone = false }: { standalone?: boolean }) {
  const [records, setRecords] = useState<Show[]>([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/shows", { signal: controller.signal })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(data => {
        if (!Array.isArray(data.shows)) throw new Error();
        if (!controller.signal.aborted) setRecords(data.shows.map((row: Show & { instagram: string }) =>
          ({ ...row, id: "live-" + row.id, href: row.instagram || undefined })));
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);

  const entries = [...shows, ...records];
  if (!entries.length && !failed) return null;
  const content = <>
    <LiveArchive entries={entries} />
    {failed && <p role="status">Couldn’t load shows. <Button onClick={() => {
      setFailed(false);
      setAttempt(n => n + 1);
    }}>Retry</Button></p>}
  </>;
  return standalone ? (
    <section className="section about-row oshikatsu" aria-label="Shows">
      <h2>Shows</h2>
      <div className="oshi-preview">{content}</div>
    </section>
  ) : content;
}
