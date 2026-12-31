-- Extend the allowed local facility IDs without changing any saved location or movement.
CREATE TABLE game_local_locations_v2 (
 google_sub TEXT PRIMARY KEY REFERENCES game_characters(google_sub),
 region_code TEXT NOT NULL CHECK(length(region_code)=10),
 place_id TEXT NOT NULL CHECK(place_id IN ('home','administration','bank','property')),
 target_id TEXT CHECK(target_id IN ('home','administration','bank','property')),
 started_at_ms INTEGER,
 arrives_at_ms INTEGER,
 version INTEGER NOT NULL CHECK(version>0),
 CHECK((target_id IS NULL AND started_at_ms IS NULL AND arrives_at_ms IS NULL) OR (target_id IS NOT NULL AND started_at_ms IS NOT NULL AND arrives_at_ms>started_at_ms))
);
INSERT INTO game_local_locations_v2 (google_sub,region_code,place_id,target_id,started_at_ms,arrives_at_ms,version)
SELECT google_sub,region_code,place_id,target_id,started_at_ms,arrives_at_ms,version FROM game_local_locations;
DROP TABLE game_local_locations;
ALTER TABLE game_local_locations_v2 RENAME TO game_local_locations;
