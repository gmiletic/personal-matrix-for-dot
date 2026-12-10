CREATE TABLE IF NOT EXISTS matrix_children_item (
  id TEXT PRIMARY KEY,
  person TEXT NOT NULL CHECK(person IN ('Person A','Person B','Family')),
  title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 180),
  note TEXT NOT NULL DEFAULT '' CHECK(length(note) <= 1200),
  status TEXT NOT NULL CHECK(status IN ('OPEN','WAITING','DONE')),
  rev INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
