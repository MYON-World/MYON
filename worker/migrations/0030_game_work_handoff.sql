-- Keep a running duty alive while another device stays in the same workplace.
-- This runs before the existing presence trigger pauses duties owned by the leaving device.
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
 WHERE game_mission_claims.google_sub=NEW.google_sub AND game_mission_claims.device_id<>NEW.device_id AND NOT (game_mission_claims.mission_id LIKE 'b'||COALESCE(game_mission_claims.region_code,'')||':%' OR game_mission_claims.mission_id LIKE 'a'||COALESCE(game_mission_claims.region_code,'')||':%') AND game_mission_claims.paused_at_ms IS NULL AND game_mission_claims.started_at+game_mission_claims.duration_ms+game_mission_claims.paused_total_ms>NEW.changed_at_ms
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
 WHERE game_mission_claims.google_sub=NEW.google_sub AND game_mission_claims.device_id<>NEW.device_id AND NOT (game_mission_claims.mission_id LIKE 'b'||COALESCE(game_mission_claims.region_code,'')||':%' OR game_mission_claims.mission_id LIKE 'a'||COALESCE(game_mission_claims.region_code,'')||':%') AND game_mission_claims.paused_at_ms IS NULL AND game_mission_claims.started_at+game_mission_claims.duration_ms+game_mission_claims.paused_total_ms>NEW.changed_at_ms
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
 WHERE game_mission_claims.google_sub=NEW.google_sub AND game_mission_claims.device_id<>NEW.device_id AND NOT (game_mission_claims.mission_id LIKE 'b'||COALESCE(game_mission_claims.region_code,'')||':%' OR game_mission_claims.mission_id LIKE 'a'||COALESCE(game_mission_claims.region_code,'')||':%') AND game_mission_claims.paused_at_ms IS NULL AND game_mission_claims.started_at+game_mission_claims.duration_ms+game_mission_claims.paused_total_ms>NEW.changed_at_ms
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
 WHERE game_mission_claims.google_sub=NEW.google_sub AND game_mission_claims.device_id<>NEW.device_id AND NOT (game_mission_claims.mission_id LIKE 'b'||COALESCE(game_mission_claims.region_code,'')||':%' OR game_mission_claims.mission_id LIKE 'a'||COALESCE(game_mission_claims.region_code,'')||':%') AND game_mission_claims.paused_at_ms IS NULL AND game_mission_claims.started_at+game_mission_claims.duration_ms+game_mission_claims.paused_total_ms>NEW.changed_at_ms
 AND EXISTS(SELECT 1 FROM game_mission_claims w WHERE w.google_sub=game_mission_claims.google_sub AND w.device_id=game_mission_claims.device_id AND w.mission_id LIKE 'a'||w.region_code||':%' AND w.paused_at_ms IS NULL AND w.started_at+w.duration_ms+w.paused_total_ms>NEW.changed_at_ms);
END;
