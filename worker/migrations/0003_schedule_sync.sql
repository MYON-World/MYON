CREATE TABLE IF NOT EXISTS schedule_sync (google_sub TEXT PRIMARY KEY, transfer_id TEXT NOT NULL, sender TEXT NOT NULL, payload TEXT NOT NULL, expires_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS schedule_sync_expiry ON schedule_sync(expires_at);
