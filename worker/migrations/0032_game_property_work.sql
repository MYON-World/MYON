-- The six property employee duties use the same device-aware workplace clocks.
CREATE TABLE game_property_work_presence(google_sub TEXT NOT NULL,device_id TEXT NOT NULL DEFAULT 'legacy',region_code TEXT NOT NULL,is_present INTEGER NOT NULL CHECK(is_present IN(0,1)),changed_at_ms INTEGER NOT NULL,PRIMARY KEY(google_sub,device_id));
DROP TRIGGER IF EXISTS bank_work_device_presence_insert;
DROP TRIGGER IF EXISTS bank_work_device_presence_update;
DROP TRIGGER IF EXISTS bank_work_device_claim;
DROP TRIGGER IF EXISTS admin_work_device_presence_insert;
DROP TRIGGER IF EXISTS admin_work_device_presence_update;
DROP TRIGGER IF EXISTS admin_work_device_claim;
DROP TRIGGER IF EXISTS bank_work_device_handoff_insert;
DROP TRIGGER IF EXISTS bank_work_device_handoff_update;
DROP TRIGGER IF EXISTS admin_work_device_handoff_insert;
DROP TRIGGER IF EXISTS admin_work_device_handoff_update;
CREATE TRIGGER bank_work_device_presence_insert AFTER INSERT ON game_bank_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'b'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'b'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL
 AND (SELECT COUNT(*) FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND ((c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms) OR (c.paused_at_ms IS NOT NULL AND NOT (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%')))) < 1+(SELECT COUNT(*) FROM game_capacity_upgrades u WHERE u.google_sub=NEW.google_sub AND u.started_at+u.duration_ms<=NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='bank-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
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
 AND (SELECT COUNT(*) FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND ((c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms) OR (c.paused_at_ms IS NOT NULL AND NOT (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%')))) < 1+(SELECT COUNT(*) FROM game_capacity_upgrades u WHERE u.google_sub=NEW.google_sub AND u.started_at+u.duration_ms<=NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='bank-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=NEW.google_sub AND b.device_id=NEW.device_id AND b.region_code=NEW.region_code AND b.mission_id LIKE 'b'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms>NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND paused_reason='bank-work' AND paused_at_ms IS NOT NULL;
END;
CREATE TRIGGER bank_work_device_claim AFTER INSERT ON game_mission_claims WHEN NEW.mission_id LIKE 'b'||NEW.region_code||':%' BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.started_at,paused_reason='bank-work' WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%')
 AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.started_at;
END;
CREATE TRIGGER admin_work_device_presence_insert AFTER INSERT ON game_admin_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'a'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'a'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL
 AND (SELECT COUNT(*) FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND ((c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms) OR (c.paused_at_ms IS NOT NULL AND NOT (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%')))) < 1+(SELECT COUNT(*) FROM game_capacity_upgrades u WHERE u.google_sub=NEW.google_sub AND u.started_at+u.duration_ms<=NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='admin-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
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
 AND (SELECT COUNT(*) FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND ((c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms) OR (c.paused_at_ms IS NOT NULL AND NOT (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%')))) < 1+(SELECT COUNT(*) FROM game_capacity_upgrades u WHERE u.google_sub=NEW.google_sub AND u.started_at+u.duration_ms<=NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='admin-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=NEW.google_sub AND b.device_id=NEW.device_id AND b.region_code=NEW.region_code AND b.mission_id LIKE 'a'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms>NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND paused_reason='admin-work' AND paused_at_ms IS NOT NULL;
END;
CREATE TRIGGER admin_work_device_claim AFTER INSERT ON game_mission_claims WHEN NEW.mission_id LIKE 'a'||NEW.region_code||':%' BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.started_at,paused_reason='admin-work' WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%')
 AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.started_at;
END;
CREATE TRIGGER bank_work_device_handoff_insert BEFORE INSERT ON game_bank_work_presence WHEN NEW.is_present=0 AND NOT EXISTS(SELECT 1 FROM game_bank_work_presence current WHERE current.google_sub=NEW.google_sub AND current.device_id=NEW.device_id AND current.changed_at_ms>NEW.changed_at_ms) BEGIN
 UPDATE game_mission_claims SET device_id=(SELECT p.device_id FROM game_bank_work_presence p JOIN game_local_locations l ON l.google_sub=p.google_sub AND l.device_id=p.device_id AND l.region_code=p.region_code
 WHERE p.google_sub=NEW.google_sub AND p.region_code=game_mission_claims.region_code AND p.is_present=1 AND p.device_id<>NEW.device_id AND p.device_id<>'legacy'
 AND ((l.target_id IS NULL AND l.place_id='bank') OR (l.target_id='bank' AND l.arrives_at_ms<=NEW.changed_at_ms))
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims other WHERE other.google_sub=p.google_sub AND other.device_id=p.device_id AND other.mission_id LIKE 'b'||other.region_code||':%' AND (other.paused_at_ms IS NOT NULL OR other.started_at+other.duration_ms+other.paused_total_ms>NEW.changed_at_ms))
 ORDER BY p.changed_at_ms,p.device_id LIMIT 1)
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'b'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms AND EXISTS(SELECT p.device_id FROM game_bank_work_presence p JOIN game_local_locations l ON l.google_sub=p.google_sub AND l.device_id=p.device_id AND l.region_code=p.region_code
 WHERE p.google_sub=NEW.google_sub AND p.region_code=game_mission_claims.region_code AND p.is_present=1 AND p.device_id<>NEW.device_id AND p.device_id<>'legacy'
 AND ((l.target_id IS NULL AND l.place_id='bank') OR (l.target_id='bank' AND l.arrives_at_ms<=NEW.changed_at_ms))
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims other WHERE other.google_sub=p.google_sub AND other.device_id=p.device_id AND other.mission_id LIKE 'b'||other.region_code||':%' AND (other.paused_at_ms IS NOT NULL OR other.started_at+other.duration_ms+other.paused_total_ms>NEW.changed_at_ms))
 ORDER BY p.changed_at_ms,p.device_id LIMIT 1);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='bank-work'
 WHERE game_mission_claims.google_sub=NEW.google_sub AND game_mission_claims.device_id<>NEW.device_id AND NOT (game_mission_claims.mission_id LIKE 'b'||COALESCE(game_mission_claims.region_code,'')||':%' OR game_mission_claims.mission_id LIKE 'a'||COALESCE(game_mission_claims.region_code,'')||':%' OR game_mission_claims.mission_id LIKE 'p'||COALESCE(game_mission_claims.region_code,'')||':%') AND game_mission_claims.paused_at_ms IS NULL AND game_mission_claims.started_at+game_mission_claims.duration_ms+game_mission_claims.paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims w WHERE w.google_sub=game_mission_claims.google_sub AND w.device_id=game_mission_claims.device_id AND w.mission_id LIKE 'b'||w.region_code||':%' AND w.paused_at_ms IS NULL AND w.started_at+w.duration_ms+w.paused_total_ms>NEW.changed_at_ms);
END;
CREATE TRIGGER bank_work_device_handoff_update BEFORE UPDATE ON game_bank_work_presence WHEN NEW.is_present=0 BEGIN
 UPDATE game_mission_claims SET device_id=(SELECT p.device_id FROM game_bank_work_presence p JOIN game_local_locations l ON l.google_sub=p.google_sub AND l.device_id=p.device_id AND l.region_code=p.region_code
 WHERE p.google_sub=NEW.google_sub AND p.region_code=game_mission_claims.region_code AND p.is_present=1 AND p.device_id<>NEW.device_id AND p.device_id<>'legacy'
 AND ((l.target_id IS NULL AND l.place_id='bank') OR (l.target_id='bank' AND l.arrives_at_ms<=NEW.changed_at_ms))
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims other WHERE other.google_sub=p.google_sub AND other.device_id=p.device_id AND other.mission_id LIKE 'b'||other.region_code||':%' AND (other.paused_at_ms IS NOT NULL OR other.started_at+other.duration_ms+other.paused_total_ms>NEW.changed_at_ms))
 ORDER BY p.changed_at_ms,p.device_id LIMIT 1)
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'b'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms AND EXISTS(SELECT p.device_id FROM game_bank_work_presence p JOIN game_local_locations l ON l.google_sub=p.google_sub AND l.device_id=p.device_id AND l.region_code=p.region_code
 WHERE p.google_sub=NEW.google_sub AND p.region_code=game_mission_claims.region_code AND p.is_present=1 AND p.device_id<>NEW.device_id AND p.device_id<>'legacy'
 AND ((l.target_id IS NULL AND l.place_id='bank') OR (l.target_id='bank' AND l.arrives_at_ms<=NEW.changed_at_ms))
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims other WHERE other.google_sub=p.google_sub AND other.device_id=p.device_id AND other.mission_id LIKE 'b'||other.region_code||':%' AND (other.paused_at_ms IS NOT NULL OR other.started_at+other.duration_ms+other.paused_total_ms>NEW.changed_at_ms))
 ORDER BY p.changed_at_ms,p.device_id LIMIT 1);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='bank-work'
 WHERE game_mission_claims.google_sub=NEW.google_sub AND game_mission_claims.device_id<>NEW.device_id AND NOT (game_mission_claims.mission_id LIKE 'b'||COALESCE(game_mission_claims.region_code,'')||':%' OR game_mission_claims.mission_id LIKE 'a'||COALESCE(game_mission_claims.region_code,'')||':%' OR game_mission_claims.mission_id LIKE 'p'||COALESCE(game_mission_claims.region_code,'')||':%') AND game_mission_claims.paused_at_ms IS NULL AND game_mission_claims.started_at+game_mission_claims.duration_ms+game_mission_claims.paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims w WHERE w.google_sub=game_mission_claims.google_sub AND w.device_id=game_mission_claims.device_id AND w.mission_id LIKE 'b'||w.region_code||':%' AND w.paused_at_ms IS NULL AND w.started_at+w.duration_ms+w.paused_total_ms>NEW.changed_at_ms);
END;
CREATE TRIGGER admin_work_device_handoff_insert BEFORE INSERT ON game_admin_work_presence WHEN NEW.is_present=0 AND NOT EXISTS(SELECT 1 FROM game_admin_work_presence current WHERE current.google_sub=NEW.google_sub AND current.device_id=NEW.device_id AND current.changed_at_ms>NEW.changed_at_ms) BEGIN
 UPDATE game_mission_claims SET device_id=(SELECT p.device_id FROM game_admin_work_presence p JOIN game_local_locations l ON l.google_sub=p.google_sub AND l.device_id=p.device_id AND l.region_code=p.region_code
 WHERE p.google_sub=NEW.google_sub AND p.region_code=game_mission_claims.region_code AND p.is_present=1 AND p.device_id<>NEW.device_id AND p.device_id<>'legacy'
 AND ((l.target_id IS NULL AND l.place_id='administration') OR (l.target_id='administration' AND l.arrives_at_ms<=NEW.changed_at_ms))
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims other WHERE other.google_sub=p.google_sub AND other.device_id=p.device_id AND other.mission_id LIKE 'a'||other.region_code||':%' AND (other.paused_at_ms IS NOT NULL OR other.started_at+other.duration_ms+other.paused_total_ms>NEW.changed_at_ms))
 ORDER BY p.changed_at_ms,p.device_id LIMIT 1)
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'a'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms AND EXISTS(SELECT p.device_id FROM game_admin_work_presence p JOIN game_local_locations l ON l.google_sub=p.google_sub AND l.device_id=p.device_id AND l.region_code=p.region_code
 WHERE p.google_sub=NEW.google_sub AND p.region_code=game_mission_claims.region_code AND p.is_present=1 AND p.device_id<>NEW.device_id AND p.device_id<>'legacy'
 AND ((l.target_id IS NULL AND l.place_id='administration') OR (l.target_id='administration' AND l.arrives_at_ms<=NEW.changed_at_ms))
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims other WHERE other.google_sub=p.google_sub AND other.device_id=p.device_id AND other.mission_id LIKE 'a'||other.region_code||':%' AND (other.paused_at_ms IS NOT NULL OR other.started_at+other.duration_ms+other.paused_total_ms>NEW.changed_at_ms))
 ORDER BY p.changed_at_ms,p.device_id LIMIT 1);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='admin-work'
 WHERE game_mission_claims.google_sub=NEW.google_sub AND game_mission_claims.device_id<>NEW.device_id AND NOT (game_mission_claims.mission_id LIKE 'b'||COALESCE(game_mission_claims.region_code,'')||':%' OR game_mission_claims.mission_id LIKE 'a'||COALESCE(game_mission_claims.region_code,'')||':%' OR game_mission_claims.mission_id LIKE 'p'||COALESCE(game_mission_claims.region_code,'')||':%') AND game_mission_claims.paused_at_ms IS NULL AND game_mission_claims.started_at+game_mission_claims.duration_ms+game_mission_claims.paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims w WHERE w.google_sub=game_mission_claims.google_sub AND w.device_id=game_mission_claims.device_id AND w.mission_id LIKE 'a'||w.region_code||':%' AND w.paused_at_ms IS NULL AND w.started_at+w.duration_ms+w.paused_total_ms>NEW.changed_at_ms);
END;
CREATE TRIGGER admin_work_device_handoff_update BEFORE UPDATE ON game_admin_work_presence WHEN NEW.is_present=0 BEGIN
 UPDATE game_mission_claims SET device_id=(SELECT p.device_id FROM game_admin_work_presence p JOIN game_local_locations l ON l.google_sub=p.google_sub AND l.device_id=p.device_id AND l.region_code=p.region_code
 WHERE p.google_sub=NEW.google_sub AND p.region_code=game_mission_claims.region_code AND p.is_present=1 AND p.device_id<>NEW.device_id AND p.device_id<>'legacy'
 AND ((l.target_id IS NULL AND l.place_id='administration') OR (l.target_id='administration' AND l.arrives_at_ms<=NEW.changed_at_ms))
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims other WHERE other.google_sub=p.google_sub AND other.device_id=p.device_id AND other.mission_id LIKE 'a'||other.region_code||':%' AND (other.paused_at_ms IS NOT NULL OR other.started_at+other.duration_ms+other.paused_total_ms>NEW.changed_at_ms))
 ORDER BY p.changed_at_ms,p.device_id LIMIT 1)
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'a'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms AND EXISTS(SELECT p.device_id FROM game_admin_work_presence p JOIN game_local_locations l ON l.google_sub=p.google_sub AND l.device_id=p.device_id AND l.region_code=p.region_code
 WHERE p.google_sub=NEW.google_sub AND p.region_code=game_mission_claims.region_code AND p.is_present=1 AND p.device_id<>NEW.device_id AND p.device_id<>'legacy'
 AND ((l.target_id IS NULL AND l.place_id='administration') OR (l.target_id='administration' AND l.arrives_at_ms<=NEW.changed_at_ms))
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims other WHERE other.google_sub=p.google_sub AND other.device_id=p.device_id AND other.mission_id LIKE 'a'||other.region_code||':%' AND (other.paused_at_ms IS NOT NULL OR other.started_at+other.duration_ms+other.paused_total_ms>NEW.changed_at_ms))
 ORDER BY p.changed_at_ms,p.device_id LIMIT 1);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='admin-work'
 WHERE game_mission_claims.google_sub=NEW.google_sub AND game_mission_claims.device_id<>NEW.device_id AND NOT (game_mission_claims.mission_id LIKE 'b'||COALESCE(game_mission_claims.region_code,'')||':%' OR game_mission_claims.mission_id LIKE 'a'||COALESCE(game_mission_claims.region_code,'')||':%' OR game_mission_claims.mission_id LIKE 'p'||COALESCE(game_mission_claims.region_code,'')||':%') AND game_mission_claims.paused_at_ms IS NULL AND game_mission_claims.started_at+game_mission_claims.duration_ms+game_mission_claims.paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims w WHERE w.google_sub=game_mission_claims.google_sub AND w.device_id=game_mission_claims.device_id AND w.mission_id LIKE 'a'||w.region_code||':%' AND w.paused_at_ms IS NULL AND w.started_at+w.duration_ms+w.paused_total_ms>NEW.changed_at_ms);
END;
CREATE TRIGGER property_work_device_presence_insert AFTER INSERT ON game_property_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'p'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'p'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL
 AND (SELECT COUNT(*) FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND ((c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms) OR (c.paused_at_ms IS NOT NULL AND NOT (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%')))) < 1+(SELECT COUNT(*) FROM game_capacity_upgrades u WHERE u.google_sub=NEW.google_sub AND u.started_at+u.duration_ms<=NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='property-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=NEW.google_sub AND b.device_id=NEW.device_id AND b.region_code=NEW.region_code AND b.mission_id LIKE 'a'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms>NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND paused_reason='property-work' AND paused_at_ms IS NOT NULL;
END;
CREATE TRIGGER property_work_device_presence_update AFTER UPDATE ON game_property_work_presence BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'p'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND (NEW.is_present=0 OR region_code<>NEW.region_code);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'p'||region_code||':%' AND region_code=NEW.region_code AND NEW.is_present=1 AND paused_at_ms IS NOT NULL
 AND (SELECT COUNT(*) FROM game_mission_claims c WHERE c.google_sub=NEW.google_sub AND ((c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>NEW.changed_at_ms) OR (c.paused_at_ms IS NOT NULL AND NOT (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%')))) < 1+(SELECT COUNT(*) FROM game_capacity_upgrades u WHERE u.google_sub=NEW.google_sub AND u.started_at+u.duration_ms<=NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='property-work'
 WHERE NEW.is_present=1 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%') AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=NEW.google_sub AND b.device_id=NEW.device_id AND b.region_code=NEW.region_code AND b.mission_id LIKE 'a'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms>NEW.changed_at_ms);
 UPDATE game_mission_claims SET paused_total_ms=paused_total_ms+MAX(0,NEW.changed_at_ms-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE NEW.is_present=0 AND google_sub=NEW.google_sub AND device_id=NEW.device_id AND paused_reason='property-work' AND paused_at_ms IS NOT NULL;
END;
CREATE TRIGGER property_work_device_claim AFTER INSERT ON game_mission_claims WHEN NEW.mission_id LIKE 'p'||NEW.region_code||':%' BEGIN
 UPDATE game_mission_claims SET paused_at_ms=NEW.started_at,paused_reason='property-work' WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%')
 AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.started_at;
END;
CREATE TRIGGER property_work_device_handoff_insert BEFORE INSERT ON game_property_work_presence WHEN NEW.is_present=0 AND NOT EXISTS(SELECT 1 FROM game_property_work_presence current WHERE current.google_sub=NEW.google_sub AND current.device_id=NEW.device_id AND current.changed_at_ms>NEW.changed_at_ms) BEGIN
 UPDATE game_mission_claims SET device_id=(SELECT p.device_id FROM game_property_work_presence p JOIN game_local_locations l ON l.google_sub=p.google_sub AND l.device_id=p.device_id AND l.region_code=p.region_code
 WHERE p.google_sub=NEW.google_sub AND p.region_code=game_mission_claims.region_code AND p.is_present=1 AND p.device_id<>NEW.device_id AND p.device_id<>'legacy'
 AND ((l.target_id IS NULL AND l.place_id='property') OR (l.target_id='property' AND l.arrives_at_ms<=NEW.changed_at_ms))
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims other WHERE other.google_sub=p.google_sub AND other.device_id=p.device_id AND other.mission_id LIKE 'p'||other.region_code||':%' AND (other.paused_at_ms IS NOT NULL OR other.started_at+other.duration_ms+other.paused_total_ms>NEW.changed_at_ms))
 ORDER BY p.changed_at_ms,p.device_id LIMIT 1)
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'p'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms AND EXISTS(SELECT p.device_id FROM game_property_work_presence p JOIN game_local_locations l ON l.google_sub=p.google_sub AND l.device_id=p.device_id AND l.region_code=p.region_code
 WHERE p.google_sub=NEW.google_sub AND p.region_code=game_mission_claims.region_code AND p.is_present=1 AND p.device_id<>NEW.device_id AND p.device_id<>'legacy'
 AND ((l.target_id IS NULL AND l.place_id='property') OR (l.target_id='property' AND l.arrives_at_ms<=NEW.changed_at_ms))
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims other WHERE other.google_sub=p.google_sub AND other.device_id=p.device_id AND other.mission_id LIKE 'p'||other.region_code||':%' AND (other.paused_at_ms IS NOT NULL OR other.started_at+other.duration_ms+other.paused_total_ms>NEW.changed_at_ms))
 ORDER BY p.changed_at_ms,p.device_id LIMIT 1);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='property-work'
 WHERE game_mission_claims.google_sub=NEW.google_sub AND game_mission_claims.device_id<>NEW.device_id AND NOT (game_mission_claims.mission_id LIKE 'b'||COALESCE(game_mission_claims.region_code,'')||':%' OR game_mission_claims.mission_id LIKE 'a'||COALESCE(game_mission_claims.region_code,'')||':%' OR game_mission_claims.mission_id LIKE 'p'||COALESCE(game_mission_claims.region_code,'')||':%') AND game_mission_claims.paused_at_ms IS NULL AND game_mission_claims.started_at+game_mission_claims.duration_ms+game_mission_claims.paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims w WHERE w.google_sub=game_mission_claims.google_sub AND w.device_id=game_mission_claims.device_id AND w.mission_id LIKE 'p'||w.region_code||':%' AND w.paused_at_ms IS NULL AND w.started_at+w.duration_ms+w.paused_total_ms>NEW.changed_at_ms);
END;
CREATE TRIGGER property_work_device_handoff_update BEFORE UPDATE ON game_property_work_presence WHEN NEW.is_present=0 BEGIN
 UPDATE game_mission_claims SET device_id=(SELECT p.device_id FROM game_property_work_presence p JOIN game_local_locations l ON l.google_sub=p.google_sub AND l.device_id=p.device_id AND l.region_code=p.region_code
 WHERE p.google_sub=NEW.google_sub AND p.region_code=game_mission_claims.region_code AND p.is_present=1 AND p.device_id<>NEW.device_id AND p.device_id<>'legacy'
 AND ((l.target_id IS NULL AND l.place_id='property') OR (l.target_id='property' AND l.arrives_at_ms<=NEW.changed_at_ms))
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims other WHERE other.google_sub=p.google_sub AND other.device_id=p.device_id AND other.mission_id LIKE 'p'||other.region_code||':%' AND (other.paused_at_ms IS NOT NULL OR other.started_at+other.duration_ms+other.paused_total_ms>NEW.changed_at_ms))
 ORDER BY p.changed_at_ms,p.device_id LIMIT 1)
 WHERE google_sub=NEW.google_sub AND device_id=NEW.device_id AND mission_id LIKE 'p'||region_code||':%' AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>NEW.changed_at_ms AND EXISTS(SELECT p.device_id FROM game_property_work_presence p JOIN game_local_locations l ON l.google_sub=p.google_sub AND l.device_id=p.device_id AND l.region_code=p.region_code
 WHERE p.google_sub=NEW.google_sub AND p.region_code=game_mission_claims.region_code AND p.is_present=1 AND p.device_id<>NEW.device_id AND p.device_id<>'legacy'
 AND ((l.target_id IS NULL AND l.place_id='property') OR (l.target_id='property' AND l.arrives_at_ms<=NEW.changed_at_ms))
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims other WHERE other.google_sub=p.google_sub AND other.device_id=p.device_id AND other.mission_id LIKE 'p'||other.region_code||':%' AND (other.paused_at_ms IS NOT NULL OR other.started_at+other.duration_ms+other.paused_total_ms>NEW.changed_at_ms))
 ORDER BY p.changed_at_ms,p.device_id LIMIT 1);
 UPDATE game_mission_claims SET paused_at_ms=NEW.changed_at_ms,paused_reason='property-work'
 WHERE game_mission_claims.google_sub=NEW.google_sub AND game_mission_claims.device_id<>NEW.device_id AND NOT (game_mission_claims.mission_id LIKE 'b'||COALESCE(game_mission_claims.region_code,'')||':%' OR game_mission_claims.mission_id LIKE 'a'||COALESCE(game_mission_claims.region_code,'')||':%' OR game_mission_claims.mission_id LIKE 'p'||COALESCE(game_mission_claims.region_code,'')||':%') AND game_mission_claims.paused_at_ms IS NULL AND game_mission_claims.started_at+game_mission_claims.duration_ms+game_mission_claims.paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims w WHERE w.google_sub=game_mission_claims.google_sub AND w.device_id=game_mission_claims.device_id AND w.mission_id LIKE 'p'||w.region_code||':%' AND w.paused_at_ms IS NULL AND w.started_at+w.duration_ms+w.paused_total_ms>NEW.changed_at_ms);
END;
