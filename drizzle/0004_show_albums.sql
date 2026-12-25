-- NULL collection keeps pre-existing albums compatible with either gallery.
ALTER TABLE albums ADD COLUMN collection TEXT CHECK (collection IN ('photography','oshikatsu'));
--> statement-breakpoint
ALTER TABLE albums ADD COLUMN public_id TEXT;
--> statement-breakpoint
UPDATE albums SET public_id = lower(hex(randomblob(12)));
--> statement-breakpoint
CREATE UNIQUE INDEX albums_public_id ON albums(public_id);
--> statement-breakpoint
CREATE TABLE album_covers (
  album_id TEXT NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
  collection TEXT NOT NULL CHECK (collection IN ('photography','oshikatsu')),
  photo_id TEXT NOT NULL REFERENCES photographs(id) ON DELETE CASCADE,
  PRIMARY KEY (album_id, collection)
);
--> statement-breakpoint
CREATE TABLE live_shows (
  id TEXT PRIMARY KEY NOT NULL,
  show_date TEXT NOT NULL,
  artist TEXT NOT NULL,
  venue TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  instagram TEXT NOT NULL DEFAULT '',
  album_id TEXT REFERENCES albums(id) ON DELETE SET NULL,
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0,1))
);
--> statement-breakpoint
CREATE INDEX live_shows_date ON live_shows(published, show_date DESC);
