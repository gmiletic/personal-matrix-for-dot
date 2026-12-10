ALTER TABLE matrix_task ADD COLUMN completed_day TEXT;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS matrix_task_completion_idx ON matrix_task(status,completed_day);
