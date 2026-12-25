"use client";

import { useEffect, useState } from "react";
import LiveArchive from "./LiveArchive";
import { shows, type Show } from "../../data/shows";
import { useRetry } from "../../components/ui/useRetry";

export default function ShowList({ standalone = false }: { standalone?: boolean }) {
  const [records, setRecords] = useState<Show[]>([]);
  const { attempt, feedback, fail, succeed } = useRetry({
    headingId: standalone ? "shows" : "oshi-title", fallbackId: "gallery",
  });
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/shows", { signal: controller.signal })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(data => {
        if (!Array.isArray(data.shows)) throw new Error();
        if (controller.signal.aborted) return;
        setRecords(data.shows.map((row: Show & { instagram: string }) =>
          ({ ...row, id: "live-" + row.id, href: row.instagram || undefined })));
        succeed();
      })
      .catch(() => { if (!controller.signal.aborted) fail("Couldn’t load shows."); });
    return () => controller.abort();
  }, [attempt, fail, succeed]);

  const entries = [...shows, ...records];
  if (!entries.length && !feedback) return null;
  const content = <>
    <LiveArchive entries={entries} />
    {feedback}
  </>;
  return standalone ? (
    <section className="section about-row oshikatsu" aria-label="Shows">
      <h2 id="shows" tabIndex={-1}>Shows</h2>
      <div className="oshi-preview">{content}</div>
    </section>
  ) : content;
}
