CREATE TABLE IF NOT EXISTS matrix_priority_gate (
 id INTEGER PRIMARY KEY CHECK(id=1),
 day TEXT NOT NULL,
 entries_json TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 rev INTEGER NOT NULL
);
