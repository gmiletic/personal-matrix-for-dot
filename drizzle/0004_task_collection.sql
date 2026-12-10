ALTER TABLE matrix_task ADD COLUMN collection TEXT NOT NULL DEFAULT 'workbench' CHECK(collection IN ('workbench','shopping'));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS matrix_task_collection_order_idx ON matrix_task(collection,kind,position,id);
