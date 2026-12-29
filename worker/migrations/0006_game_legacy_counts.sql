-- Unverified legacy device totals are a one-time-compatible minimum, separate from receipts.
CREATE TABLE IF NOT EXISTS game_legacy_counts (
 google_sub TEXT NOT NULL,
 field_id TEXT NOT NULL,
 legacy_count INTEGER NOT NULL CHECK(legacy_count>=0),
 PRIMARY KEY(google_sub,field_id)
);
