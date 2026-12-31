// Recover a paused duty when an otherwise eligible device is still in its workspace.
export async function resumeSharedWork(db,sub,now,facility){
 const bank=facility==='bank',property=facility==='property',prefix=bank?'b':property?'p':'a',place=bank?'bank':property?'property':'administration',table=bank?'game_bank_work_presence':property?'game_property_work_presence':'game_admin_work_presence'
 const candidate=`SELECT p.device_id FROM ${table} p JOIN game_local_locations l ON l.google_sub=p.google_sub AND l.device_id=p.device_id AND l.region_code=p.region_code
 WHERE p.google_sub=w.google_sub AND p.region_code=w.region_code AND p.is_present=1 AND p.device_id<>'legacy'
 AND ((l.target_id IS NULL AND l.place_id='${place}') OR (l.target_id='${place}' AND l.arrives_at_ms<=?))
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims other WHERE other.google_sub=p.google_sub AND other.device_id=p.device_id AND other.mission_id<>w.mission_id AND other.mission_id LIKE '${prefix}'||other.region_code||':%' AND (other.paused_at_ms IS NOT NULL OR other.started_at+other.duration_ms+other.paused_total_ms>?))
 AND NOT EXISTS(SELECT 1 FROM game_mission_claims active WHERE active.google_sub=p.google_sub AND active.device_id=p.device_id AND active.mission_id<>w.mission_id AND (active.mission_id LIKE 'b'||COALESCE(active.region_code,'')||':%' OR active.mission_id LIKE 'a'||COALESCE(active.region_code,'')||':%' OR active.mission_id LIKE 'p'||COALESCE(active.region_code,'')||':%') AND active.paused_at_ms IS NULL AND active.started_at+active.duration_ms+active.paused_total_ms>?)
 AND (SELECT COUNT(DISTINCT c.device_id) FROM game_mission_claims c WHERE c.google_sub=w.google_sub AND (c.mission_id LIKE 'b'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'a'||COALESCE(c.region_code,'')||':%' OR c.mission_id LIKE 'p'||COALESCE(c.region_code,'')||':%') AND c.paused_at_ms IS NULL AND c.started_at+c.duration_ms+c.paused_total_ms>?) < 1+(SELECT COUNT(*) FROM game_device_upgrades u WHERE u.google_sub=w.google_sub AND u.started_at+u.duration_ms<=?)
 ORDER BY p.changed_at_ms,p.device_id LIMIT 1`
 const candidateArgs=[now,now,now,now,now]
 await db.prepare(`UPDATE game_mission_claims AS w SET device_id=(${candidate}),paused_total_ms=paused_total_ms+MAX(0,?-paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE w.google_sub=? AND w.mission_id LIKE '${prefix}'||w.region_code||':%' AND w.paused_at_ms IS NOT NULL AND EXISTS(${candidate})
`).bind(...candidateArgs,now,sub,...candidateArgs).run()
}
