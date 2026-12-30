-- Remove the gameplay cap on capacity upgrades without altering any existing receipts.
CREATE TABLE game_capacity_upgrades_unbounded (
 google_sub TEXT NOT NULL,
 target_limit INTEGER NOT NULL CHECK(target_limit>=2),
 started_at INTEGER NOT NULL,
 duration_ms INTEGER NOT NULL CHECK(duration_ms>0),
 PRIMARY KEY(google_sub,target_limit)
);
INSERT INTO game_capacity_upgrades_unbounded(google_sub,target_limit,started_at,duration_ms)
 SELECT google_sub,target_limit,started_at,duration_ms FROM game_capacity_upgrades;
DROP TABLE game_capacity_upgrades;
ALTER TABLE game_capacity_upgrades_unbounded RENAME TO game_capacity_upgrades;
CREATE INDEX game_capacity_upgrades_end ON game_capacity_upgrades(google_sub,started_at+duration_ms);
