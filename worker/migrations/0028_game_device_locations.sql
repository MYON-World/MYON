-- Preserve saved locations, with a separate location row per browser installation.
CREATE TABLE game_local_locations_v3 (
 google_sub TEXT NOT NULL REFERENCES game_characters(google_sub),
 device_id TEXT NOT NULL DEFAULT 'legacy',
 region_code TEXT NOT NULL CHECK(length(region_code)=10),
 place_id TEXT NOT NULL CHECK(place_id IN ('home','administration','bank','property')),
 target_id TEXT CHECK(target_id IN ('home','administration','bank','property')),
 started_at_ms INTEGER, arrives_at_ms INTEGER, version INTEGER NOT NULL CHECK(version>0),
 PRIMARY KEY(google_sub,device_id),
 CHECK((target_id IS NULL AND started_at_ms IS NULL AND arrives_at_ms IS NULL) OR (target_id IS NOT NULL AND started_at_ms IS NOT NULL AND arrives_at_ms>started_at_ms))
);
INSERT INTO game_local_locations_v3(google_sub,region_code,place_id,target_id,started_at_ms,arrives_at_ms,version)
SELECT google_sub,region_code,place_id,target_id,started_at_ms,arrives_at_ms,version FROM game_local_locations;
DROP TABLE game_local_locations;
ALTER TABLE game_local_locations_v3 RENAME TO game_local_locations;
