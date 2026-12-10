CREATE TABLE IF NOT EXISTS matrix_finance_entry (
 id TEXT PRIMARY KEY NOT NULL,
 month TEXT NOT NULL CHECK(length(month)=7),
 label TEXT NOT NULL CHECK(length(label) BETWEEN 1 AND 120),
 direction TEXT NOT NULL CHECK(direction IN ('income','expense')),
 category TEXT NOT NULL CHECK(category IN ('salary','utilities','subscriptions','transport','food','housing','other')),
 frequency TEXT NOT NULL CHECK(frequency IN ('regular','one-off')),
 cents INTEGER NOT NULL CHECK(cents BETWEEN 1 AND 100000000),
 rev INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS matrix_finance_month_idx ON matrix_finance_entry(month,id);
