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
    let pending = false;
    async function refresh(background = false) {
      if (pending) return;
      pending = true;
      try {
        const response = await fetch("/api/shows", { signal: controller.signal });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!Array.isArray(data.shows)) throw new Error();
        if (controller.signal.aborted) return;
        setRecords(data.shows.map((row: Show & { instagram: string }) =>
          ({ ...row, id: "live-" + row.id, href: row.instagram || undefined })));
        succeed({ restoreFocus: !background });
      } catch {
        if (controller.signal.aborted) return;
        setRecords([]);
        fail("Couldn’t load shows.");
      } finally {
        pending = false;
      }
    }
    function resume() {
      if (!document.hidden) void refresh(true);
    }
    void refresh();
    document.addEventListener("visibilitychange", resume);
    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", resume);
    };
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
