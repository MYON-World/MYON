-- A player cannot run general work concurrently with direct bank work.
ALTER TABLE game_mission_claims ADD COLUMN paused_reason TEXT;
-- When starting a bank claim, stop existing general work at the same timestamp.
CREATE TRIGGER IF NOT EXISTS bank_work_exclusive_claim AFTER INSERT ON game_mission_claims
WHEN NEW.mission_id LIKE 'b'||NEW.region_code||':%'
BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.started_at,paused_reason='bank-work'
 WHERE google_sub=NEW.google_sub AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%')
 AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.started_at;
END;
CREATE TRIGGER IF NOT EXISTS bank_work_exclusive_presence_insert AFTER INSERT ON game_bank_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='bank-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%')
 AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=NEW.google_sub AND b.region_code=NEW.region_code AND b.mission_id LIKE 'b'||b.region_code||':%' AND (b.paused_at_ms IS NOT NULL OR b.started_at+b.duration_ms+b.paused_total_ms>NEW.changed_at_ms));
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND paused_reason='bank-work' AND paused_at_ms IS NOT NULL;
END;
CREATE TRIGGER IF NOT EXISTS bank_work_exclusive_presence_update AFTER UPDATE ON game_bank_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='bank-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%')
 AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=NEW.google_sub AND b.region_code=NEW.region_code AND b.mission_id LIKE 'b'||b.region_code||':%' AND (b.paused_at_ms IS NOT NULL OR b.started_at+b.duration_ms+b.paused_total_ms>NEW.changed_at_ms));
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND paused_reason='bank-work' AND paused_at_ms IS NOT NULL;
END;
