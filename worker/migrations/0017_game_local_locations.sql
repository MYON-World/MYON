-- Independent, account-scoped stage-0 local movement; registered address remains unchanged.
CREATE TABLE IF NOT EXISTS game_local_locations (
 google_sub TEXT PRIMARY KEY REFERENCES game_characters(google_sub),
 region_code TEXT NOT NULL CHECK(length(region_code)=10),
 place_id TEXT NOT NULL CHECK(place_id IN ('home','administration','bank')),
 target_id TEXT CHECK(target_id IN ('home','administration','bank')),
 started_at_ms INTEGER,
 arrives_at_ms INTEGER,
 version INTEGER NOT NULL CHECK(version>0),
 CHECK((target_id IS NULL AND started_at_ms IS NULL AND arrives_at_ms IS NULL) OR (target_id IS NOT NULL AND started_at_ms IS NOT NULL AND arrives_at_ms>started_at_ms))
);
