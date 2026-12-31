export const MAX_WORK_DEVICES=4
export const deviceUpgradeDuration=target=>24*60*60*1000*(target-1)
const receipt=row=>({targetLimit:row.target_limit,startedAtMs:row.started_at,durationMs:row.duration_ms,endsAtMs:row.started_at+row.duration_ms})
export async function deviceUpgradeProgress(db,sub,now){
 const row=await db.prepare(`SELECT (SELECT COUNT(*) FROM game_device_upgrades WHERE google_sub=? AND started_at+duration_ms<=?) AS completed,
 (SELECT json_object('target_limit',target_limit,'started_at',started_at,'duration_ms',duration_ms) FROM game_device_upgrades WHERE google_sub=? AND started_at+duration_ms>? ORDER BY target_limit LIMIT 1) AS active,
 (SELECT json_group_array(json_object('id','device-upgrade:'||target_limit,'kind','device-upgrade','title','','completedAtMs',started_at+duration_ms,'targetLimit',target_limit)) FROM (SELECT * FROM game_device_upgrades WHERE google_sub=? AND started_at+duration_ms<=? ORDER BY started_at+duration_ms DESC,target_limit DESC LIMIT 5)) AS notices`).bind(sub,now,sub,now,sub,now).first()
 const deviceLimit=1+row.completed
 return {deviceLimit,activeDeviceUpgrade:row.active?receipt(JSON.parse(row.active)):null,nextDeviceUpgrade:deviceLimit<MAX_WORK_DEVICES?{targetLimit:deviceLimit+1,durationMs:deviceUpgradeDuration(deviceLimit+1)}:null,deviceNotices:JSON.parse(row.notices||'[]')}
}
export async function startDeviceUpgrade(db,sub,body,json,now=Date.now()){
 const target=body?.targetLimit
 if(!Number.isInteger(target)||target<2||target>MAX_WORK_DEVICES)return json({error:'잘못된 기기 한도 단계입니다.'},400)
 await db.prepare(`INSERT INTO game_device_upgrades(google_sub,target_limit,started_at,duration_ms)
 SELECT ?,?,?,? WHERE ?=2+(SELECT COUNT(*) FROM game_device_upgrades WHERE google_sub=? AND started_at+duration_ms<=?)
 AND NOT EXISTS (SELECT 1 FROM game_device_upgrades WHERE google_sub=? AND started_at+duration_ms>?) ON CONFLICT DO NOTHING`).bind(sub,target,now,deviceUpgradeDuration(target),target,sub,now,sub,now).run()
 const row=await db.prepare('SELECT * FROM game_device_upgrades WHERE google_sub=? AND target_limit=?').bind(sub,target).first()
 return row?json({upgrade:receipt(row)}):json({error:'현재 진행 중인 업그레이드를 확인해 주세요.',code:'UPGRADE_UNAVAILABLE'},409)
}
// A device already holding work can use more general mission slots; another working device requires its own slot.
export const reservedWorkSql=`((paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>?) OR (paused_at_ms IS NOT NULL AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%')))`
export const deviceCapacitySql=`(EXISTS(SELECT 1 FROM game_mission_claims WHERE google_sub=? AND device_id=? AND ${reservedWorkSql}) OR (SELECT COUNT(DISTINCT device_id) FROM game_mission_claims WHERE google_sub=? AND ${reservedWorkSql}) < 1+(SELECT COUNT(*) FROM game_device_upgrades WHERE google_sub=? AND started_at+duration_ms<=?))`
export const deviceCapacityArgs=(sub,deviceId,now)=>[sub,deviceId,now,sub,now,sub,now]
export async function canAcceptOnDevice(db,sub,deviceId,now){
 const row=await db.prepare('SELECT '+deviceCapacitySql+' AS allowed').bind(...deviceCapacityArgs(sub,deviceId,now)).first()
 return !!row?.allowed
}
