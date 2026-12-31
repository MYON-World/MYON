-- Working-device capacity is independent of the account's mission quota.
CREATE TABLE game_device_upgrades(
 google_sub TEXT NOT NULL,
 target_limit INTEGER NOT NULL CHECK(target_limit BETWEEN 2 AND 4),
 started_at INTEGER NOT NULL,
 duration_ms INTEGER NOT NULL CHECK(duration_ms=(target_limit-1)*86400000),
 PRIMARY KEY(google_sub,target_limit)
);
CREATE INDEX game_device_upgrades_end ON game_device_upgrades(google_sub,started_at+duration_ms);
