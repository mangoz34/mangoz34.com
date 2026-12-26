CREATE TABLE IF NOT EXISTS trips (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS trip_items (
  trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 0),
  kind TEXT NOT NULL CHECK (kind IN ('flight', 'album')),
  flight_id TEXT REFERENCES flights(id) ON DELETE CASCADE,
  album_id TEXT REFERENCES albums(id) ON DELETE CASCADE,
  collection TEXT CHECK (collection IS NULL OR collection IN ('photography', 'oshikatsu')),
  PRIMARY KEY (trip_id, position),
  CHECK (
    (kind = 'flight' AND flight_id IS NOT NULL AND album_id IS NULL AND collection IS NULL) OR
    (kind = 'album' AND album_id IS NOT NULL AND collection IS NOT NULL AND flight_id IS NULL)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS trip_items_unique_flight
  ON trip_items(trip_id, flight_id) WHERE flight_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS trip_items_unique_album
  ON trip_items(trip_id, album_id, collection) WHERE album_id IS NOT NULL;
