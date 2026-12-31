-- Per-device ownership of workplace clocks; balances, rewards, mission IDs and capacity remain account-scoped.
ALTER TABLE game_mission_claims ADD COLUMN device_id TEXT NOT NULL DEFAULT 'legacy';
CREATE INDEX IF NOT EXISTS game_claims_device ON game_mission_claims(google_sub,device_id);
UPDATE game_mission_claims SET paused_reason=NULL WHERE paused_at_ms IS NOT NULL AND (mission_id LIKE 'b'||region_code||':%' OR mission_id LIKE 'a'||region_code||':%');
DROP TRIGGER IF EXISTS bank_work_presence_insert;
DROP TRIGGER IF EXISTS bank_work_presence_update;
DROP TRIGGER IF EXISTS bank_work_exclusive_claim;
DROP TRIGGER IF EXISTS bank_work_exclusive_presence_insert;
DROP TRIGGER IF EXISTS bank_work_exclusive_presence_update;
DROP TRIGGER IF EXISTS admin_work_presence_insert;
DROP TRIGGER IF EXISTS admin_work_presence_update;
DROP TRIGGER IF EXISTS admin_work_exclusive_claim;
CREATE TABLE game_bank_work_presence_v2(google_sub TEXT NOT NULL, device_id TEXT NOT NULL DEFAULT 'legacy', region_code TEXT NOT NULL, is_present INTEGER NOT NULL CHECK(is_present IN(0,1)), changed_at_ms INTEGER NOT NULL, PRIMARY KEY(google_sub,device_id));
INSERT INTO game_bank_work_presence_v2(google_sub,region_code,is_present,changed_at_ms) SELECT google_sub,region_code,is_present,changed_at_ms FROM game_bank_work_presence;
DROP TABLE game_bank_work_presence;
ALTER TABLE game_bank_work_presence_v2 RENAME TO game_bank_work_presence;
CREATE TRIGGER bank_work_device_presence_insert AFTER INSERT ON game_bank_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'b'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'b'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL
 AND (SELECT COUNT(*) FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND ((c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms) OR (c.paused_at_ms IS NOT NULL AND NOT (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%')))) < 1+(SELECT COUNT(*) FROM game_capacity_upgrades u WHERE u.google_sub=NEW.google_sub AND u.started_at+u.duration_ms<=NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='bank-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=NEW.google_sub AND b.device_id=NEW.device_id AND b.region_code=NEW.region_code AND b.mission_id LIKE 'b'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms>NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND paused_reason='bank-work' AND paused_at_ms IS NOT NULL;
END;
CREATE TRIGGER bank_work_device_presence_update AFTER UPDATE ON game_bank_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'b'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'b'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL
 AND (SELECT COUNT(*) FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND ((c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms) OR (c.paused_at_ms IS NOT NULL AND NOT (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%')))) < 1+(SELECT COUNT(*) FROM game_capacity_upgrades u WHERE u.google_sub=NEW.google_sub AND u.started_at+u.duration_ms<=NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='bank-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=NEW.google_sub AND b.device_id=NEW.device_id AND b.region_code=NEW.region_code AND b.mission_id LIKE 'b'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms>NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND paused_reason='bank-work' AND paused_at_ms IS NOT NULL;
END;
CREATE TRIGGER bank_work_device_claim AFTER INSERT ON game_mission_claims WHEN NEW.mission_id LIKE 'b'||NEW.region_code||':%' BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.started_at,paused_reason='bank-work' WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%')
 AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.started_at;
END;
CREATE TABLE game_admin_work_presence_v2(google_sub TEXT NOT NULL, device_id TEXT NOT NULL DEFAULT 'legacy', region_code TEXT NOT NULL, is_present INTEGER NOT NULL CHECK(is_present IN(0,1)), changed_at_ms INTEGER NOT NULL, PRIMARY KEY(google_sub,device_id));
INSERT INTO game_admin_work_presence_v2(google_sub,region_code,is_present,changed_at_ms) SELECT google_sub,region_code,is_present,changed_at_ms FROM game_admin_work_presence;
DROP TABLE game_admin_work_presence;
ALTER TABLE game_admin_work_presence_v2 RENAME TO game_admin_work_presence;
CREATE TRIGGER admin_work_device_presence_insert AFTER INSERT ON game_admin_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'a'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'a'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL
 AND (SELECT COUNT(*) FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND ((c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms) OR (c.paused_at_ms IS NOT NULL AND NOT (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%')))) < 1+(SELECT COUNT(*) FROM game_capacity_upgrades u WHERE u.google_sub=NEW.google_sub AND u.started_at+u.duration_ms<=NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='admin-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=NEW.google_sub AND b.device_id=NEW.device_id AND b.region_code=NEW.region_code AND b.mission_id LIKE 'a'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms>NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND paused_reason='admin-work' AND paused_at_ms IS NOT NULL;
END;
CREATE TRIGGER admin_work_device_presence_update AFTER UPDATE ON game_admin_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'a'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'a'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL
 AND (SELECT COUNT(*) FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND ((c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms) OR (c.paused_at_ms IS NOT NULL AND NOT (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%')))) < 1+(SELECT COUNT(*) FROM game_capacity_upgrades u WHERE u.google_sub=NEW.google_sub AND u.started_at+u.duration_ms<=NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='admin-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=NEW.google_sub AND b.device_id=NEW.device_id AND b.region_code=NEW.region_code AND b.mission_id LIKE 'a'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms>NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND paused_reason='admin-work' AND paused_at_ms IS NOT NULL;
END;
CREATE TRIGGER admin_work_device_claim AFTER INSERT ON game_mission_claims WHEN NEW.mission_id LIKE 'a'||NEW.region_code||':%' BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.started_at,paused_reason='admin-work' WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%')
 AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.started_at;
END;
