CREATE TABLE IF NOT EXISTS matrix_task (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, owner TEXT NOT NULL DEFAULT '',
 kind TEXT NOT NULL CHECK(kind IN ('priority','aapm','standby')),
 status TEXT NOT NULL CHECK(status IN ('OPEN','DONE')),
 position INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0,
 CHECK(kind <> 'standby' OR status = 'OPEN')
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS matrix_snapshot (
 id INTEGER PRIMARY KEY CHECK(id=1), snapshot TEXT NOT NULL, imported_at TEXT NOT NULL
);
