-- Facility resume relies only on working-device capacity, not ordinary mission quota.
DROP TRIGGER IF EXISTS bank_work_device_presence_insert;
CREATE TRIGGER bank_work_device_presence_insert AFTER INSERT ON game_bank_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'b'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'b'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND c.device_id=NEW.device_id AND (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%') AND c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms)
 AND (SELECT COUNT(DISTINCT c.device_id) FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%') AND c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms) < 1+(SELECT COUNT(*) FROM game_device_upgrades u WHERE u.google_sub=NEW.google_sub AND u.started_at+u.duration_ms<=NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='bank-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=NEW.google_sub AND b.device_id=NEW.device_id AND b.region_code=NEW.region_code AND b.mission_id LIKE 'b'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms>NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND paused_reason='bank-work' AND paused_at_ms IS NOT NULL;
END;
DROP TRIGGER IF EXISTS bank_work_device_presence_update;
CREATE TRIGGER bank_work_device_presence_update AFTER UPDATE ON game_bank_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'b'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'b'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND c.device_id=NEW.device_id AND (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%') AND c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms)
 AND (SELECT COUNT(DISTINCT c.device_id) FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%') AND c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms) < 1+(SELECT COUNT(*) FROM game_device_upgrades u WHERE u.google_sub=NEW.google_sub AND u.started_at+u.duration_ms<=NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='bank-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=NEW.google_sub AND b.device_id=NEW.device_id AND b.region_code=NEW.region_code AND b.mission_id LIKE 'b'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms>NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND paused_reason='bank-work' AND paused_at_ms IS NOT NULL;
END;
DROP TRIGGER IF EXISTS admin_work_device_presence_insert;
CREATE TRIGGER admin_work_device_presence_insert AFTER INSERT ON game_admin_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'a'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'a'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND c.device_id=NEW.device_id AND (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%') AND c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms)
 AND (SELECT COUNT(DISTINCT c.device_id) FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%') AND c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms) < 1+(SELECT COUNT(*) FROM game_device_upgrades u WHERE u.google_sub=NEW.google_sub AND u.started_at+u.duration_ms<=NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='admin-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=NEW.google_sub AND b.device_id=NEW.device_id AND b.region_code=NEW.region_code AND b.mission_id LIKE 'a'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms>NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND paused_reason='admin-work' AND paused_at_ms IS NOT NULL;
END;
DROP TRIGGER IF EXISTS admin_work_device_presence_update;
CREATE TRIGGER admin_work_device_presence_update AFTER UPDATE ON game_admin_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'a'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'a'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND c.device_id=NEW.device_id AND (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%') AND c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms)
 AND (SELECT COUNT(DISTINCT c.device_id) FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%') AND c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms) < 1+(SELECT COUNT(*) FROM game_device_upgrades u WHERE u.google_sub=NEW.google_sub AND u.started_at+u.duration_ms<=NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='admin-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=NEW.google_sub AND b.device_id=NEW.device_id AND b.region_code=NEW.region_code AND b.mission_id LIKE 'a'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms>NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND paused_reason='admin-work' AND paused_at_ms IS NOT NULL;
END;
DROP TRIGGER IF EXISTS property_work_device_presence_insert;
CREATE TRIGGER property_work_device_presence_insert AFTER INSERT ON game_property_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'p'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'p'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND c.device_id=NEW.device_id AND (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%') AND c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms)
 AND (SELECT COUNT(DISTINCT c.device_id) FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%') AND c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms) < 1+(SELECT COUNT(*) FROM game_device_upgrades u WHERE u.google_sub=NEW.google_sub AND u.started_at+u.duration_ms<=NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='property-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=NEW.google_sub AND b.device_id=NEW.device_id AND b.region_code=NEW.region_code AND b.mission_id LIKE 'a'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms>NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND paused_reason='property-work' AND paused_at_ms IS NOT NULL;
END;
DROP TRIGGER IF EXISTS property_work_device_presence_update;
CREATE TRIGGER property_work_device_presence_update AFTER UPDATE ON game_property_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'p'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'p'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND c.device_id=NEW.device_id AND (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%') AND c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms)
 AND (SELECT COUNT(DISTINCT c.device_id) FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%') AND c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms) < 1+(SELECT COUNT(*) FROM game_device_upgrades u WHERE u.google_sub=NEW.google_sub AND u.started_at+u.duration_ms<=NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='property-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=NEW.google_sub AND b.device_id=NEW.device_id AND b.region_code=NEW.region_code AND b.mission_id LIKE 'a'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms>NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND paused_reason='property-work' AND paused_at_ms IS NOT NULL;
END;
