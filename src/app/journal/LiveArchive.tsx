"use client";

import { useMemo, useState } from "react";
import { albumHref } from "../../components/photography/galleryNavigation";
import Button from "../../components/ui/Button";
import { shows } from "../../data/shows";
import type { Show } from "../../data/shows";
import {
  browseShows,
  formatShowDate,
  formatShowLinkLabel,
  groupShows,
  isInternalShowHref,
} from "./showArchive";

interface LiveArchiveProps {
  entries?: readonly Show[];
}

export default function LiveArchive({ entries = shows }: LiveArchiveProps) {
  const [artist, setArtist] = useState("");
  const [yearFilter, setYear] = useState("");
  const [query, setQuery] = useState("");
  const groups = useMemo(() => groupShows(entries), [entries]);
  const { artists, years, activeArtist, activeYear, visible, count, total, hasActiveFilters } =
    browseShows(groups, artist, yearFilter, query);
  if (!groups.length) return null;

  function resetFilters() {
    setArtist("");
    setYear("");
    setQuery("");
  }

  return (
    <section className="live-archive" aria-label="Live archive">
      {(total > 1 || artists.length > 1 || years.length > 1 || hasActiveFilters || Boolean(query)) && (
        <div className="archive-filters">
          <input
            type="search"
            className="ui-field archive-search"
            aria-label="Search shows"
            placeholder="Search artist, venue, city, or title"
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
          {artists.length > 1 && (
            <select className="ui-field" aria-label="Filter shows by artist" value={activeArtist}
              onChange={event => setArtist(event.target.value)}>
              <option value="">All artists</option>
              {artists.map(name => <option key={name} value={name}>{name}</option>)}
            </select>
          )}
          {years.length > 1 && (
            <select className="ui-field" aria-label="Filter shows by year" value={activeYear}
              onChange={event => setYear(event.target.value)}>
              <option value="">All years</option>
              {years.map(year => <option key={year} value={year}>{year}</option>)}
            </select>
          )}
          <span role="status" className="date muted">
            {count ? `${count} show${count === 1 ? "" : "s"}` : "No matches"}
          </span>
          {hasActiveFilters && (
            <Button onClick={resetFilters}>Reset filters</Button>
          )}
        </div>
      )}
      {count === 0 && (
        <p className="muted live-archive-empty">
          No matching shows. Try another keyword or reset filters.
        </p>
      )}
      {visible.map(({ year, entries: yearEntries }) => (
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
