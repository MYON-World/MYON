// Six independent shared slots. Virtual NPC arrivals are deterministic from server time,
// so idle time advances the market without per-NPC rows, cron jobs or client-side randomness.
import { gameFields } from './game-fields.js'
import {LEVEL_ZERO_FIELD_GOAL} from './game-progression.js'
import {stageZeroReward} from './game-rewards.js'
import {BANK_FIELD_ID} from './content/economy/0/user-actions/rules.js'
import {BANK_DUTIES,bankDutyForTitle} from './content/economy/0/server-missions/catalog.js'
import {bankMissionStaff} from './game-npc.js'
import {reconcileBankExclusiveWork} from './game-bank-work.js'
import {reconcileAdminExclusiveWork} from './game-admin-work.js'
import {resumeSharedWork} from './game-work-handoff.js'
import {deviceUpgradeProgress,deviceCapacitySql,deviceCapacityArgs,canAcceptOnDevice} from './game-device-upgrades.js'
import {ADMIN_DUTIES,adminDutyForTitle} from './content/administration/0/server-missions/catalog.js'
import {administrationStaff} from './game-admin-staff.js'
import {propertyStaff} from './game-property-staff.js'
import {PROPERTY_WORK_ROLES,propertyDutyFor} from './content/property/0/user-actions/staff-roles.js'
import {reconcilePropertyExclusiveWork} from './game-property-work.js'
export const BOARD_INTERVAL_MS = 5*60*1000
export const BOARD_SIZE=6
export const REGIONAL_BOARD_SIZE=5
export const capacityUpgradeDuration=target=>30*60000*(target-1)
export const missionEpoch=now=>Math.floor(now/BOARD_INTERVAL_MS)
function score(value){let h=2166136261;for(let i=0;i<value.length;i++){h^=value.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;return h>>>0}
const facilityOnlyFields=new Set([BANK_FIELD_ID,...gameFields.filter(f=>f.categoryId==='administration'||f.categoryId==='property').map(f=>f.id)])
const templates=gameFields.flatMap(f=>f.missions.map((m,i)=>({key:f.id+':'+i,fieldId:f.id,title:m.title,durationMs:m.durationMs})))
// A slot receives one NPC pickup at a separately randomized point in each five-minute window.
// A pickup replaces only that slot, not the entire board; previous offers cannot reappear.
export function npcPickupAt(slot,epoch,regionCode=''){
 return epoch*BOARD_INTERVAL_MS+15000+score((regionCode?regionCode+':':'')+'npc:'+slot+':'+epoch)%(BOARD_INTERVAL_MS-30000)
}
function slotGeneration(slot,now,regionCode=''){
 const epoch=missionEpoch(now)
 return now>=npcPickupAt(slot,epoch,regionCode)?epoch:epoch-1
}
export function availableMissions(now,claimed=[],regionCode='',facility=''){
 // Old and new offer IDs reserve the same stable slot sequence. A catalog edit must
 // never change an already claimed slot or silently accept a stale title/duration.
 const taken=new Set(claimed.map(id=>id.split(':').slice(0,4).join(':')))
 const bank=facility==='bank',admin=facility==='administration',property=facility==='property',size=bank?BANK_DUTIES.length:admin?ADMIN_DUTIES.length:property?PROPERTY_WORK_ROLES.length:regionCode?REGIONAL_BOARD_SIZE:BOARD_SIZE
 const locationSeed=bank?'bank:'+regionCode:admin?'administration:'+regionCode:property?'property:'+regionCode:regionCode
 const seed=locationSeed?locationSeed+':':''
 const source=bank?[...templates.filter(m=>m.fieldId===BANK_FIELD_ID),...BANK_DUTIES.slice(2).map(duty=>({key:BANK_FIELD_ID+':'+duty.slot,fieldId:BANK_FIELD_ID,title:duty.title,durationMs:duty.minutes*60000}))]:admin?ADMIN_DUTIES.map(duty=>({key:duty.fieldId+':admin:'+duty.slot,fieldId:duty.fieldId,title:duty.title,durationMs:duty.minutes*60000})):property?PROPERTY_WORK_ROLES.map(role=>({key:role.duty.fieldId+':property:'+role.slot,fieldId:role.duty.fieldId,title:role.duty.title,durationMs:role.duty.minutes*60000})):templates.filter(m=>m.fieldId!=='industrial-property')
 return Array.from({length:size},(_,slot)=>{
  const generation=slotGeneration(slot,now,locationSeed)
  const pool=source.filter((mission,i)=>i%size===slot&&(bank||admin||property||(!facilityOnlyFields.has(mission.fieldId)&&!propertyDutyFor(mission)))).sort((a,b)=>score(seed+slot+':'+generation+':'+a.key)-score(seed+slot+':'+generation+':'+b.key)||a.key.localeCompare(b.key))
  if(!pool.length)return null
  let i=0,sequence
  do{sequence=(bank?'b'+regionCode:admin?'a'+regionCode:property?'p'+regionCode:regionCode?'r'+regionCode:'npc')+':'+slot+':'+generation+':'+i;i++}while(taken.has(sequence))
  const m=pool[(i-1)%pool.length]
  const rewardAmount=stageZeroReward(m.fieldId,m.durationMs)
  const id=sequence+':'+m.key+':'+score(m.key+':'+m.title+':'+m.durationMs+':'+rewardAmount)
  return {id,fieldId:m.fieldId,title:m.title,durationMs:m.durationMs,rewardAmount,...(regionCode?{regionCode}:{})}
 }).filter(Boolean)
}
async function board(db,now,regionCode='',facility=''){
 const bank=facility==='bank',admin=facility==='administration',property=facility==='property',locationSeed=bank?'bank:'+regionCode:admin?'administration:'+regionCode:property?'property:'+regionCode:regionCode
 const epoch=missionEpoch(now),size=bank?BANK_DUTIES.length:admin?ADMIN_DUTIES.length:property?PROPERTY_WORK_ROLES.length:regionCode?REGIONAL_BOARD_SIZE:BOARD_SIZE
 const rows=await db.prepare('SELECT mission_id FROM game_mission_claims WHERE region_code IS ? AND epoch BETWEEN ? AND ?').bind(regionCode||null,epoch-1,epoch).all()
 const next=Math.min(...Array.from({length:size},(_,slot)=>npcPickupAt(slot,slotGeneration(slot,now,locationSeed)+1,locationSeed)))
 return {missions:availableMissions(now,rows.results.map(r=>r.mission_id),regionCode,facility),regionCode:regionCode||null,refreshAtMs:Math.min(next,now+30000)}
}
const receipt=row=>({id:row.mission_id,requestId:row.request_id,fieldId:row.field_id,title:row.title,durationMs:row.duration_ms,startedAtMs:row.started_at,endsAtMs:row.started_at+row.duration_ms+(row.paused_total_ms||0),...(row.paused_at_ms!=null||row.paused_total_ms>0?{pausedAtMs:row.paused_at_ms??null,pausedTotalMs:row.paused_total_ms||0}:{}),rewardAmount:row.reward_amount??null,regionCode:row.region_code??null,...(row.device_id&&row.device_id!=='legacy'?{deviceId:row.device_id}:{}),...(row.assigned_npc_id?{npcId:row.assigned_npc_id,npcName:row.assigned_npc_name,npcImageKey:row.assigned_npc_image_key}:{})})
// One read snapshot derives progress directly from durable server receipts.
export async function accountGameProgress(db,sub,json,now=Date.now(),deviceId='legacy'){
 if(deviceId!=='legacy'){await resumeSharedWork(db,sub,now,'bank');await resumeSharedWork(db,sub,now,'admin');await resumeSharedWork(db,sub,now,'property')}
 await reconcileBankExclusiveWork(db,sub,now)
 await reconcileAdminExclusiveWork(db,sub,now)
 await reconcilePropertyExclusiveWork(db,sub,now)
 const row=await db.prepare(`SELECT
  (SELECT json_group_object(field_id,n) FROM (
    SELECT field_id,SUM(n) AS n FROM (SELECT field_id,COUNT(*) AS n FROM game_mission_claims WHERE google_sub=? AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms<=? GROUP BY field_id UNION ALL SELECT field_id,legacy_count AS n FROM game_legacy_counts WHERE google_sub=? AND legacy_count>0) GROUP BY field_id
  )) AS counts,
  (SELECT COALESCE(SUM(duration_ms),0) FROM game_mission_claims WHERE google_sub=? AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms<=?) AS total_duration,
  (SELECT json_group_array(json_object('mission_id',mission_id,'request_id',request_id,'field_id',field_id,'title',title,'duration_ms',duration_ms,'started_at',started_at,'reward_amount',reward_amount,'region_code',region_code,'assigned_npc_id',assigned_npc_id,'assigned_npc_name',assigned_npc_name,'assigned_npc_image_key',assigned_npc_image_key,'device_id',device_id,'paused_at_ms',paused_at_ms,'paused_total_ms',paused_total_ms))
    FROM (SELECT * FROM game_mission_claims WHERE google_sub=? AND (paused_at_ms IS NOT NULL OR started_at+duration_ms+paused_total_ms>?) ORDER BY started_at,mission_id)) AS active,
  (SELECT json_object('mission_id',mission_id,'request_id',request_id,'field_id',field_id,'title',title,'duration_ms',duration_ms,'started_at',started_at,'reward_amount',reward_amount,'region_code',region_code,'assigned_npc_id',assigned_npc_id,'assigned_npc_name',assigned_npc_name,'assigned_npc_image_key',assigned_npc_image_key,'device_id',device_id,'paused_at_ms',paused_at_ms,'paused_total_ms',paused_total_ms)
    FROM game_mission_claims WHERE google_sub=? AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms<=? ORDER BY started_at+duration_ms+paused_total_ms DESC,mission_id DESC LIMIT 1) AS last_completed,
  (SELECT COUNT(*) FROM game_capacity_upgrades WHERE google_sub=? AND started_at+duration_ms<=?) AS completed_upgrades,
  (SELECT json_object('target_limit',target_limit,'started_at',started_at,'duration_ms',duration_ms) FROM game_capacity_upgrades WHERE google_sub=? AND started_at+duration_ms>? ORDER BY target_limit LIMIT 1) AS active_upgrade,
  (SELECT json_group_array(json_object('id',id,'kind',kind,'title',title,'completedAtMs',completed_at,'targetLimit',target_limit,'npcId',npc_id,'npcName',npc_name,'npcImageKey',npc_image_key))
    FROM (
      SELECT * FROM (SELECT 'mission:'||mission_id AS id,'mission' AS kind,title,started_at+duration_ms+paused_total_ms AS completed_at,NULL AS target_limit,assigned_npc_id AS npc_id,assigned_npc_name AS npc_name,assigned_npc_image_key AS npc_image_key
        FROM game_mission_claims WHERE google_sub=? AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms<=? ORDER BY started_at+duration_ms+paused_total_ms DESC,mission_id DESC LIMIT 5)
      UNION ALL
      SELECT * FROM (SELECT 'upgrade:'||target_limit AS id,'upgrade' AS kind,'' AS title,started_at+duration_ms AS completed_at,target_limit,NULL AS npc_id,NULL AS npc_name,NULL AS npc_image_key
        FROM game_capacity_upgrades WHERE google_sub=? AND started_at+duration_ms<=? ORDER BY started_at+duration_ms DESC,target_limit DESC LIMIT 5)
      ORDER BY completed_at DESC,id DESC LIMIT 5
    )) AS recent_notifications`
 ).bind(sub,now,sub,sub,now,sub,now,sub,now,sub,now,sub,now,sub,now,sub,now).first()
 const {deviceNotices,...deviceProgress}=await deviceUpgradeProgress(db,sub,now)
 const fieldCounts=JSON.parse(row.counts||'{}'),activeMissions=JSON.parse(row.active||'[]').map(receipt)
 const missionLimit=1+row.completed_upgrades
 const activeUpgrade=row.active_upgrade?upgradeReceipt(JSON.parse(row.active_upgrade)):null
 const nextTarget=missionLimit+1
 const nextDuration=capacityUpgradeDuration(nextTarget)
 const nextUpgrade=Number.isSafeInteger(now+nextDuration)?{targetLimit:nextTarget,durationMs:nextDuration}:null
 return json({state:{missionLimit,activeUpgrade,nextUpgrade,...deviceProgress,fieldCounts,completedCount:Object.values(fieldCounts).reduce((a,b)=>a+b,0),totalDurationMs:row.total_duration,activeMissions,notifications:[...JSON.parse(row.recent_notifications||'[]').map(({npcId,npcName,npcImageKey,...notice})=>npcId?{...notice,npcId,npcName,npcImageKey}:notice),...deviceNotices].sort((a,b)=>b.completedAtMs-a.completedAtMs||(a.id<b.id?1:a.id>b.id?-1:0)).slice(0,5),lastCompleted:row.last_completed?receipt(JSON.parse(row.last_completed)):null},serverTime:now})
}
// Legacy clients retained only aggregate counts, not full IDs. Restore only the
// deficit above known server receipts: repeated or concurrent imports cannot add twice.
// Legacy statistics remain separate from verified receipts and cannot grant rewards.
export async function importLegacyGameCounts(db,sub,body,json,now=Date.now()){
 const raw=body?.fieldCounts
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length>gameFields.length)return json({error:'Invalid legacy counts'},400)
 const known=new Set(gameFields.map(f=>f.id)),counts=Object.create(null)
 for(const [id,n] of Object.entries(raw)){
  if(!known.has(id)||!Number.isSafeInteger(n)||n<0||n>1000000)return json({error:'Invalid legacy counts'},400)
  if(n)counts[id]=n
 }
 await db.prepare(`INSERT INTO game_legacy_counts(google_sub,field_id,legacy_count)
 SELECT ?,j.key,MAX(0,j.value-(SELECT COUNT(*) FROM game_mission_claims WHERE google_sub=? AND field_id=j.key AND paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms<=?))
 FROM json_each(?) j WHERE j.value>0
 ON CONFLICT(google_sub,field_id) DO UPDATE SET legacy_count=MAX(game_legacy_counts.legacy_count,excluded.legacy_count)`)
 .bind(sub,sub,now,JSON.stringify(counts)).run()
 return await accountGameProgress(db,sub,json,now)
}
const upgradeReceipt=row=>({targetLimit:row.target_limit,startedAtMs:row.started_at,durationMs:row.duration_ms,endsAtMs:row.started_at+row.duration_ms})
// Starting the same target is idempotent, and future levels cannot be skipped.
// Upgrade timing is independent of the shared mission quota.
export async function startCapacityUpgrade(db,sub,body,json,now=Date.now()){
 const target=body?.targetLimit
 if(!Number.isSafeInteger(target)||target<2||!Number.isSafeInteger(now+capacityUpgradeDuration(target)))return json({error:'잘못된 업그레이드 단계입니다.'},400)
 await db.prepare(`INSERT INTO game_capacity_upgrades(google_sub,target_limit,started_at,duration_ms)
 SELECT ?,?,?,? WHERE ?=2+(SELECT COUNT(*) FROM game_capacity_upgrades WHERE google_sub=? AND started_at+duration_ms<=?)
 AND NOT EXISTS (SELECT 1 FROM game_capacity_upgrades WHERE google_sub=? AND started_at+duration_ms>?)
 ON CONFLICT DO NOTHING`).bind(sub,target,now,capacityUpgradeDuration(target),target,sub,now,sub,now).run()
 const row=await db.prepare('SELECT * FROM game_capacity_upgrades WHERE google_sub=? AND target_limit=?').bind(sub,target).first()
 return row?json({upgrade:upgradeReceipt(row)}):json({error:'현재 진행 중인 업그레이드를 확인해 주세요.',code:'UPGRADE_UNAVAILABLE'},409)
}
export async function publicGameMissions(db,json,now=Date.now(),regionCode=''){return json(await board(db,now,regionCode))}
export async function publicBankMissions(db,json,now,regionCode){const data=await board(db,now,regionCode,'bank');return json({...data,missions:await Promise.all(data.missions.map(async mission=>({...mission,intro:bankDutyForTitle(mission.title)?.intro||'',npc:await bankMissionStaff(db,regionCode,mission)})))})}
export async function publicAdminMissions(db,json,now,regionCode){const data=await board(db,now,regionCode,'administration'),staff=await administrationStaff(db,regionCode);return json({...data,missions:data.missions.map(mission=>{const duty=adminDutyForTitle(mission.title);return {...mission,intro:duty?.intro||'',npc:staff.find(n=>n.slot===duty?.slot)||null}})})}
export async function publicPropertyMissions(db,json,now,regionCode){const data=await board(db,now,regionCode,'property'),staff=await propertyStaff(db,regionCode);return json({...data,missions:data.missions.map(mission=>{const role=propertyDutyFor(mission);return {...mission,intro:role?.intro||'',npc:staff.find(n=>n.slot===role?.slot)||null}})})}
export async function acceptGameMission(db,sub,body,json,now=Date.now(),regionCode='',deviceId='legacy'){
 const requestId=body?.requestId,missionId=body?.missionId
 if(typeof requestId!=='string'||!/^[a-f0-9-]{36}$/.test(requestId)||typeof missionId!=='string'||missionId.length>120)return json({error:'잘못된 임무 요청입니다.'},400)
 await reconcileBankExclusiveWork(db,sub,now)
 await reconcileAdminExclusiveWork(db,sub,now)
 await reconcilePropertyExclusiveWork(db,sub,now)
 const existing=()=>db.prepare('SELECT * FROM game_mission_claims WHERE google_sub=? AND request_id=?').bind(sub,requestId).first()
 let row=await existing()
 if(row)return row.mission_id===missionId?json({mission:receipt(row)}):json({error:'잘못된 임무 요청입니다.'},400)
 const bank=missionId.startsWith('b'+regionCode+':'),admin=missionId.startsWith('a'+regionCode+':'),property=missionId.startsWith('p'+regionCode+':'),directWork=bank||admin||property
 const conflicts=await db.prepare(`SELECT 1 FROM game_mission_claims WHERE google_sub=? AND device_id=? AND mission_id LIKE 'b'||region_code||':%' AND ((?=1 AND region_code=? AND paused_at_ms IS NOT NULL) OR (paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>?))`).bind(sub,deviceId,bank?1:0,regionCode,now).first()
 if(directWork&&conflicts)return json({error:'진행 중인 은행 업무를 먼저 완료하거나 중단해 주세요.',code:'BANK_WORK_ACTIVE'},409)
 if(bank&&!await db.prepare('SELECT 1 FROM game_bank_work_presence WHERE google_sub=? AND device_id=? AND region_code=? AND is_present=1').bind(sub,deviceId,regionCode).first())return json({error:'은행 직원 업무 공간에 들어가 주세요.',code:'BANK_WORKSPACE_REQUIRED'},409)
 const adminConflict=await db.prepare(`SELECT 1 FROM game_mission_claims WHERE google_sub=? AND device_id=? AND mission_id LIKE 'a'||region_code||':%' AND ((?=1 AND region_code=? AND paused_at_ms IS NOT NULL) OR (paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>?))`).bind(sub,deviceId,admin?1:0,regionCode,now).first()
 if(directWork&&adminConflict)return json({error:'진행 중인 행정 업무를 먼저 완료하거나 중단해 주세요.',code:'ADMIN_WORK_ACTIVE'},409)
 if(admin&&!await db.prepare('SELECT 1 FROM game_admin_work_presence WHERE google_sub=? AND device_id=? AND region_code=? AND is_present=1').bind(sub,deviceId,regionCode).first())return json({error:'행정센터 직원 업무 공간에 들어가 주세요.',code:'ADMIN_WORKSPACE_REQUIRED'},409)
 const propertyConflict=await db.prepare(`SELECT 1 FROM game_mission_claims WHERE google_sub=? AND device_id=? AND mission_id LIKE 'p'||region_code||':%' AND ((?=1 AND region_code=? AND paused_at_ms IS NOT NULL) OR (paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>?))`).bind(sub,deviceId,property?1:0,regionCode,now).first()
 if(directWork&&propertyConflict)return json({error:'진행 중인 부동산 업무를 먼저 완료하거나 중단해 주세요.',code:'PROPERTY_WORK_ACTIVE'},409)
 if(property&&!await db.prepare('SELECT 1 FROM game_property_work_presence WHERE google_sub=? AND device_id=? AND region_code=? AND is_present=1').bind(sub,deviceId,regionCode).first())return json({error:'부동산 직원 업무 공간에 들어가 주세요.',code:'PROPERTY_WORKSPACE_REQUIRED'},409)
 const current=await board(db,now,regionCode,bank?'bank':admin?'administration':property?'property':'')
 const mission=current.missions.find(m=>m.id===missionId)
 if(!mission)return json({error:'이미 수락되었거나 갱신된 임무입니다.'},409)
 const generation=Number(mission.id.split(':')[2])
 const assigned=bank?await bankMissionStaff(db,regionCode,mission):admin?(await administrationStaff(db,regionCode)).find(n=>n.slot===adminDutyForTitle(mission.title)?.slot):property?(await propertyStaff(db,regionCode)).find(n=>n.slot===propertyDutyFor(mission)?.slot):null
 if(property&&!assigned)return json({error:'담당 직원을 확인할 수 없습니다.',code:'PROPERTY_STAFF_UNAVAILABLE'},409)
 if(admin&&!assigned)return json({error:'담당 직원을 확인할 수 없습니다.',code:'ADMIN_STAFF_UNAVAILABLE'},409)
 if(bank&&!assigned)return json({error:'담당 직원을 확인할 수 없습니다.',code:'BANK_STAFF_UNAVAILABLE'},409)
 await db.prepare(`INSERT INTO game_mission_claims (mission_id,epoch,google_sub,request_id,field_id,title,duration_ms,started_at,reward_amount,region_code,assigned_npc_id,assigned_npc_name,assigned_npc_image_key,device_id)
 SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM game_mission_claims WHERE google_sub=? AND ((paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>?) OR (paused_at_ms IS NOT NULL AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%')))) < 1+(SELECT COUNT(*) FROM game_capacity_upgrades WHERE google_sub=? AND started_at+duration_ms<=?)
 AND (?=0 OR ${deviceCapacitySql})
 AND (SELECT COUNT(*) FROM game_mission_claims WHERE google_sub=? AND field_id=?) + COALESCE((SELECT legacy_count FROM game_legacy_counts WHERE google_sub=? AND field_id=?),0) < ?
 AND (?=0 OR NOT EXISTS(SELECT 1 FROM game_mission_claims WHERE google_sub=? AND device_id=? AND mission_id LIKE 'b'||region_code||':%' AND ((?=1 AND region_code=? AND paused_at_ms IS NOT NULL) OR (paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>?))))
 AND (?=0 OR NOT EXISTS(SELECT 1 FROM game_mission_claims WHERE google_sub=? AND device_id=? AND mission_id LIKE 'a'||region_code||':%' AND ((?=1 AND region_code=? AND paused_at_ms IS NOT NULL) OR (paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>?))))
 AND (?=0 OR NOT EXISTS(SELECT 1 FROM game_mission_claims WHERE google_sub=? AND device_id=? AND mission_id LIKE 'p'||region_code||':%' AND ((?=1 AND region_code=? AND paused_at_ms IS NOT NULL) OR (paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>?))))
 ${bank?"AND EXISTS (SELECT 1 FROM game_local_locations WHERE google_sub=? AND device_id=? AND region_code=? AND ((target_id IS NULL AND place_id='bank') OR (target_id='bank' AND arrives_at_ms<=?))) AND EXISTS (SELECT 1 FROM game_bank_work_presence WHERE google_sub=? AND device_id=? AND region_code=? AND is_present=1)":admin?"AND EXISTS (SELECT 1 FROM game_local_locations WHERE google_sub=? AND device_id=? AND region_code=? AND ((target_id IS NULL AND place_id='administration') OR (target_id='administration' AND arrives_at_ms<=?))) AND EXISTS (SELECT 1 FROM game_admin_work_presence WHERE google_sub=? AND device_id=? AND region_code=? AND is_present=1)":property?"AND EXISTS (SELECT 1 FROM game_local_locations WHERE google_sub=? AND device_id=? AND region_code=? AND ((target_id IS NULL AND place_id='property') OR (target_id='property' AND arrives_at_ms<=?))) AND EXISTS (SELECT 1 FROM game_property_work_presence WHERE google_sub=? AND device_id=? AND region_code=? AND is_present=1)":""}
 ON CONFLICT DO NOTHING`).bind(mission.id,generation,sub,requestId,mission.fieldId,mission.title,mission.durationMs,now,mission.rewardAmount,regionCode||null,assigned?.npcId||null,assigned?.name||null,assigned?.imageKey||null,deviceId,sub,now,sub,now,directWork?1:0,...deviceCapacityArgs(sub,deviceId,now),sub,mission.fieldId,sub,mission.fieldId,LEVEL_ZERO_FIELD_GOAL,directWork?1:0,sub,deviceId,bank?1:0,regionCode,now,directWork?1:0,sub,deviceId,admin?1:0,regionCode,now,directWork?1:0,sub,deviceId,property?1:0,regionCode,now,...(bank||admin||property?[sub,deviceId,regionCode,now,sub,deviceId,regionCode]:[])).run()
 row=await existing()
 if(!row||row.mission_id!==missionId){
  const field=await db.prepare(`SELECT COUNT(*) AS reserved,COALESCE(SUM(CASE WHEN paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms<=? THEN 1 ELSE 0 END),0) AS completed,
   COALESCE((SELECT legacy_count FROM game_legacy_counts WHERE google_sub=? AND field_id=?),0) AS legacy
   FROM game_mission_claims WHERE google_sub=? AND field_id=?`).bind(now,sub,mission.fieldId,sub,mission.fieldId).first()
  if(field.completed+field.legacy>=LEVEL_ZERO_FIELD_GOAL)return json({error:'다음 단계 미개발',code:'FIELD_STAGE_UNAVAILABLE'},409)
  if(field.reserved+field.legacy>=LEVEL_ZERO_FIELD_GOAL)return json({error:'해당 분야 100건 완료 대기 중',code:'FIELD_GOAL_RESERVED'},409)
  const full=await db.prepare(`SELECT (SELECT COUNT(*) FROM game_mission_claims WHERE google_sub=? AND ((paused_at_ms IS NULL AND started_at+duration_ms+paused_total_ms>?) OR (paused_at_ms IS NOT NULL AND NOT (mission_id LIKE 'b'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'a'||COALESCE(region_code,'')||':%' OR mission_id LIKE 'p'||COALESCE(region_code,'')||':%')))) >= 1+(SELECT COUNT(*) FROM game_capacity_upgrades WHERE google_sub=? AND started_at+duration_ms<=?) AS full`).bind(sub,now,sub,now).first()
  if(full?.full)return json({error:'동시 임무 수락 한도에 도달했습니다.',code:'ACTIVE_MISSION'},409)
  if(directWork&&!await canAcceptOnDevice(db,sub,deviceId,now))return json({error:'동시 업무 기기 한도에 도달했습니다.',code:'DEVICE_LIMIT'},409)
  return json({error:'이미 수락된 임무입니다.'},409)
 }
 if(!directWork){await reconcileBankExclusiveWork(db,sub,now);await reconcileAdminExclusiveWork(db,sub,now);await reconcilePropertyExclusiveWork(db,sub,now);row=await existing()}
 return json({mission:receipt(row)})
}
