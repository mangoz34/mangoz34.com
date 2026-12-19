CREATE TABLE flights (
  id TEXT PRIMARY KEY NOT NULL,
  departure TEXT NOT NULL CHECK (departure GLOB '[A-Z][A-Z][A-Z]'),
  arrival TEXT CHECK (arrival GLOB '[A-Z][A-Z][A-Z]' AND arrival <> departure),
  flown_on TEXT,
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX flights_public_routes ON flights (published, departure, arrival);
