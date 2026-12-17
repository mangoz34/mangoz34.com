CREATE TABLE albums (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
ALTER TABLE photographs ADD COLUMN album_id TEXT REFERENCES albums(id);
--> statement-breakpoint
CREATE INDEX photographs_album ON photographs (album_id, created_at DESC);
--> statement-breakpoint
CREATE TABLE photo_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  cover_photo_id TEXT REFERENCES photographs(id) ON DELETE SET NULL
);
