import { shows } from "../../data/shows";

export default function LiveArchive() {
  if (!shows.length) return null;
  const sorted = [...shows].sort((a, b) => b.date.localeCompare(a.date));
  const years = [...new Set(sorted.map(show => show.date.slice(0, 4)))];
  return (
    <section className="live-archive" aria-label="Live archive">
      {years.map(year => (
        <div key={year}>
          <h3>{year}</h3>
          <ul>
            {sorted.filter(show => show.date.startsWith(year)).map(({ date, artist, venue, href }) => (
              <li key={[date, artist, venue].join("/")}>
                <time dateTime={date} className="date">{date.slice(5).replace("-", ".")}</time>
                <strong>{href ? <a href={href}>{artist} ↗</a> : artist}</strong>
                <span className="muted">{venue}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
