CREATE TABLE IF NOT EXISTS game_admin_work_presence (
 google_sub TEXT PRIMARY KEY,region_code TEXT NOT NULL,is_present INTEGER NOT NULL CHECK(is_present IN (0,1)),changed_at_ms INTEGER NOT NULL
);
CREATE TRIGGER IF NOT EXISTS admin_work_presence_insert AFTER INSERT ON game_admin_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms
 WHERE google_sub=NEW.google_sub AND mission_id LIKE 'a'||region_code||':%' AND paused_at_ms IS NULL
 AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL
 WHERE google_sub=NEW.google_sub AND mission_id LIKE 'a'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL;
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='admin-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%')
 AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims a WHERE a.google_sub=NEW.google_sub AND a.region_code=NEW.region_code AND a.mission_id LIKE 'a'||a.region_code||':%' AND a.paused_at_ms IS NULL AND a.started_at+a.duration_ms+a.paused_total_ms>NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND paused_reason='admin-work' AND paused_at_ms IS NOT NULL;
END;
CREATE TRIGGER IF NOT EXISTS admin_work_presence_update AFTER UPDATE ON game_admin_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms
 WHERE google_sub=NEW.google_sub AND mission_id LIKE 'a'||region_code||':%' AND paused_at_ms IS NULL
 AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL
 WHERE google_sub=NEW.google_sub AND mission_id LIKE 'a'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL;
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='admin-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%')
 AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims a WHERE a.google_sub=NEW.google_sub AND a.region_code=NEW.region_code AND a.mission_id LIKE 'a'||a.region_code||':%' AND a.paused_at_ms IS NULL AND a.started_at+a.duration_ms+a.paused_total_ms>NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND paused_reason='admin-work' AND paused_at_ms IS NOT NULL;
END;
CREATE TRIGGER IF NOT EXISTS admin_work_exclusive_claim AFTER INSERT ON game_mission_claims
WHEN NEW.mission_id LIKE 'a'||NEW.region_code||':%'
BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.started_at,paused_reason='admin-work'
 WHERE google_sub=NEW.google_sub AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.started_at;
END;
