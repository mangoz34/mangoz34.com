CREATE TABLE IF NOT EXISTS album_presentation (
  album_id TEXT NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
  collection TEXT NOT NULL CHECK (collection IN ('photography', 'oshikatsu')),
  position INTEGER CHECK (position IS NULL OR position >= 0),
  description TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (album_id, collection)
);
