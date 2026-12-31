-- Location-bound bank work remains an accepted mission while paused.
ALTER TABLE game_mission_claims ADD COLUMN paused_at_ms INTEGER;
ALTER TABLE game_mission_claims ADD COLUMN paused_total_ms INTEGER NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS game_bank_work_presence(
 google_sub TEXT PRIMARY KEY,
 region_code TEXT NOT NULL,
 is_present INTEGER NOT NULL CHECK(is_present IN (0,1)),
 changed_at_ms INTEGER NOT NULL
);
-- Entering/leaving and the affected receipt clocks change in one SQLite statement.
CREATE TRIGGER IF NOT EXISTS bank_work_presence_insert AFTER INSERT ON game_bank_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms
 WHERE google_sub=NEW.google_sub AND mission_id LIKE 'b'||region_code||':%' AND paused_at_ms IS NULL
 AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL
 WHERE google_sub=NEW.google_sub AND mission_id LIKE 'b'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL;
END;
CREATE TRIGGER IF NOT EXISTS bank_work_presence_update AFTER UPDATE ON game_bank_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms
 WHERE google_sub=NEW.google_sub AND mission_id LIKE 'b'||region_code||':%' AND paused_at_ms IS NULL
 AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL
 WHERE google_sub=NEW.google_sub AND mission_id LIKE 'b'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL;
END;
