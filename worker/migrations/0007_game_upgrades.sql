-- Personal capacity upgrades are separate from the shared mission board.
CREATE TABLE IF NOT EXISTS game_capacity_upgrades (
 google_sub TEXT NOT NULL,
 target_limit INTEGER NOT NULL CHECK(target_limit BETWEEN 2 AND 10),
 started_at INTEGER NOT NULL,
 duration_ms INTEGER NOT NULL CHECK(duration_ms>0),
 PRIMARY KEY(google_sub,target_limit)
);
CREATE INDEX IF NOT EXISTS game_capacity_upgrades_end ON game_capacity_upgrades(google_sub,started_at+duration_ms);
