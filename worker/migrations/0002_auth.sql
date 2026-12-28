CREATE TABLE IF NOT EXISTS myon_users (google_sub TEXT PRIMARY KEY, email TEXT NOT NULL, name TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS myon_sessions (token_hash TEXT PRIMARY KEY, google_sub TEXT NOT NULL REFERENCES myon_users(google_sub), expires_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS myon_sessions_expiry ON myon_sessions(expires_at);
