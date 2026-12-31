import {readCharacter} from './game-character.js'
// Resume blocked general work at the exact time the last running bank duty ended, even if the account was offline.
export async function reconcileBankExclusiveWork(db,sub,nowMs){
 await db.prepare(`UPDATE game_mission_claims AS g SET paused_total_ms=g.paused_total_ms+MAX(0,COALESCE((SELECT MAX(b.started_at+b.duration_ms+b.paused_total_ms) FROM game_mission_claims b WHERE b.google_sub=g.google_sub AND b.mission_id LIKE 'b'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms BETWEEN g.paused_at_ms AND ?),?)-g.paused_at_ms),paused_at_ms=NULL,paused_reason=NULL
 WHERE g.google_sub=? AND g.paused_reason='bank-work' AND g.paused_at_ms IS NOT NULL AND NOT EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=g.google_sub AND b.mission_id LIKE 'b'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms>?)`).bind(nowMs,nowMs,sub,nowMs).run()
 // If a bank job was already running when this rule was introduced, prevent overlap from this check forward.
 await db.prepare(`UPDATE game_mission_claims AS g SET paused_at_ms=?,paused_reason='bank-work' WHERE g.google_sub=? AND NOT (g.mission_id LIKE 'b'||COALESCE(g.region_code,'')||':%') AND g.paused_at_ms IS NULL AND g.started_at+g.duration_ms+g.paused_total_ms>? AND EXISTS(SELECT 1 FROM game_mission_claims b WHERE b.google_sub=g.google_sub AND b.mission_id LIKE 'b'||b.region_code||':%' AND b.paused_at_ms IS NULL AND b.started_at+b.duration_ms+b.paused_total_ms>?)`).bind(nowMs,sub,nowMs,nowMs).run()
}

export async function setBankWorkPresence(db,sub,regionCode,present,nowMs){
 await reconcileBankExclusiveWork(db,sub,nowMs)
 const flag=present?1:0
 await db.prepare(`INSERT INTO game_bank_work_presence(google_sub,region_code,is_present,changed_at_ms)
 SELECT ?,?,?,? WHERE ?=0 OR EXISTS(SELECT 1 FROM game_local_locations WHERE google_sub=? AND region_code=? AND ((target_id IS NULL AND place_id='bank') OR (target_id='bank' AND arrives_at_ms<=?)))
 ON CONFLICT(google_sub) DO UPDATE SET region_code=excluded.region_code,is_present=excluded.is_present,changed_at_ms=excluded.changed_at_ms
 WHERE game_bank_work_presence.changed_at_ms<=excluded.changed_at_ms`).bind(sub,regionCode,flag,nowMs,flag,sub,regionCode,nowMs).run()
 const row=await db.prepare('SELECT region_code AS regionCode,is_present AS isPresent FROM game_bank_work_presence WHERE google_sub=?').bind(sub).first()
 return !!row&&row.regionCode===regionCode&&row.isPresent===flag
}
export async function changeGameBankWork(db,sub,body,json,nowMs){
 const c=await readCharacter(db,sub)
 if(!c?.startRegionCode)return json({error:'캐릭터를 먼저 등록해 주세요.',code:'CHARACTER_REQUIRED'},409)
 if(!['enter','leave'].includes(body?.action))return json({error:'잘못된 업무 공간 요청입니다.'},400)
 const present=body.action==='enter'
 if(!await setBankWorkPresence(db,sub,c.startRegionCode,present,nowMs))return json({error:'은행 업무 공간의 위치를 확인해 주세요.',code:'BANK_WORKSPACE_REQUIRED'},409)
 return json({present})
}
