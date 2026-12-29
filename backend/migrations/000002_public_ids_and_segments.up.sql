ALTER TABLE jobs ADD COLUMN IF NOT EXISTS public_id VARCHAR(32);
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS title TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_public_id ON jobs(public_id);

ALTER TABLE transcripts ADD COLUMN IF NOT EXISTS segments JSONB;
ALTER TABLE transcripts ADD COLUMN IF NOT EXISTS source TEXT;

-- Daily limits are now counted in Redis. The old usage_limits table is left as it is.
