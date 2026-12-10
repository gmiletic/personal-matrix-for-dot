CREATE TABLE IF NOT EXISTS matrix_architecture_map_note (
 id TEXT PRIMARY KEY NOT NULL,
 map TEXT NOT NULL CHECK(map='architecture'),
 x REAL NOT NULL CHECK(x >= 0 AND x <= 1),
 y REAL NOT NULL CHECK(y >= 0 AND y <= 1),
 note TEXT NOT NULL CHECK(length(note) BETWEEN 1 AND 2000),
 rev INTEGER NOT NULL DEFAULT 0,
 updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS matrix_architecture_map_note_map_idx ON matrix_architecture_map_note(map,updated_at,id);
