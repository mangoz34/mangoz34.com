import { albumHref } from "../../components/photography/galleryNavigation";
import { shows } from "../../data/shows";
import type { Show } from "../../data/shows";
import {
  formatShowDate,
  formatShowLinkLabel,
  groupShows,
  isInternalShowHref,
} from "./showArchive";

interface LiveArchiveProps {
  entries?: readonly Show[];
}

export default function LiveArchive({ entries = shows }: LiveArchiveProps) {
  const groups = groupShows(entries);
  if (!groups.length) return null;

  return (
    <section className="live-archive" aria-label="Live archive">
      {groups.map(({ year, entries: yearEntries }) => (
        <div key={year} className="live-archive-year">
          <h3>{year}</h3>
          <ul>
            {yearEntries.map((show) => (
              <li key={show.id}>
                <time dateTime={show.date} className="date live-archive-date">
                  {formatShowDate(show.date)}
                </time>
                <div className="live-archive-act">
                  {show.album ? (
                    <a className="show-album" href={albumHref(show.album, "oshikatsu")}>
                      <strong>{show.artist}</strong>
                      <span>{show.count} {show.count === 1 ? "photo" : "photos"} →</span>
                    </a>
                  ) : !show.href && <strong>{show.artist}</strong>}
                  {show.href && (
                    // Native navigation reopens same-page photos without stale album filters.
                    <a href={show.href}
                      target={isInternalShowHref(show.href) ? undefined : "_blank"}
                      rel={isInternalShowHref(show.href) ? undefined : "noopener noreferrer"}
                      aria-label={show.album ? undefined : formatShowLinkLabel(show)}>
                      {show.album ? (isInternalShowHref(show.href) ? "Photo" : "Instagram") : <strong>{show.artist}</strong>}
                      <span className="live-archive-arrow" aria-hidden="true">{isInternalShowHref(show.href) ? " →" : " ↗"}</span>
                    </a>
                  )}
                  {show.title ? (
                    <span className="live-archive-detail muted">{show.title}</span>
                  ) : null}
                </div>
                <div className="live-archive-place">
                  <span className="live-archive-venue muted">{show.venue}</span>
                  {show.city ? (
                    <span className="live-archive-city muted">{show.city}</span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
