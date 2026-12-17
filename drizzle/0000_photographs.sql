CREATE TABLE photographs (
  id TEXT PRIMARY KEY NOT NULL,
  details TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  published INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX photographs_gallery ON photographs (published, created_at DESC, id);
