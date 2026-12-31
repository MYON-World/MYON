import {setBankWorkPresence} from './game-bank-work.js'
import {setAdminWorkPresence} from './game-admin-work.js'
import {setPropertyWorkPresence} from './game-property-work.js'
import {selectBankStaff} from './game-npc.js'
import {propertyStaff} from './game-property-staff.js'
import {readCharacter} from './game-character.js'
import {LOCAL_WORLD_MOVE_MS,localWorldPlace,localWorldLocation} from './content/world/0/user-actions/rules.js'

async function readRow(db,sub,deviceId='legacy'){
 return await db.prepare('SELECT region_code AS regionCode,place_id AS placeId,target_id AS targetId,started_at_ms AS startedAtMs,arrives_at_ms AS arrivesAtMs,version FROM game_local_locations WHERE google_sub=? AND device_id=?').bind(sub,deviceId).first()
}
export async function readGameLocation(db,sub,json,nowMs,deviceId='legacy'){
 const character=await readCharacter(db,sub)
 if(!character?.startRegionCode)return json({error:'캐릭터를 먼저 등록해 주세요.',code:'CHARACTER_REQUIRED'},409)
 let row=await readRow(db,sub,deviceId)
 if(deviceId!=='legacy'&&!row){
  await db.prepare(`INSERT INTO game_local_locations(google_sub,device_id,region_code,place_id,target_id,started_at_ms,arrives_at_ms,version)
  SELECT google_sub,?,region_code,place_id,target_id,started_at_ms,arrives_at_ms,version FROM game_local_locations WHERE google_sub=? AND device_id='legacy' ON CONFLICT(google_sub,device_id) DO NOTHING`).bind(deviceId,sub).run()
  row=await readRow(db,sub,deviceId)
  const current=localWorldLocation(row,character.startRegionCode,nowMs)
  if(row&&!current.movement&&['bank','administration','property'].includes(current.placeId)){
   const bank=current.placeId==='bank',property=current.placeId==='property',table=bank?'game_bank_work_presence':property?'game_property_work_presence':'game_admin_work_presence'
   const existing=await db.prepare(`SELECT 1 FROM ${table} WHERE google_sub=? AND device_id='legacy' AND region_code=? AND is_present=1`).bind(sub,character.startRegionCode).first()
   if(existing)await (bank?setBankWorkPresence:property?setPropertyWorkPresence:setAdminWorkPresence)(db,sub,character.startRegionCode,true,nowMs,deviceId)
  }
 }
 return json({location:localWorldLocation(row,character.startRegionCode,nowMs)})
}
export async function startGameMovement(db,sub,body,json,nowMs,deviceId='legacy'){
 const character=await readCharacter(db,sub)
 if(!character?.startRegionCode)return json({error:'캐릭터를 먼저 등록해 주세요.',code:'CHARACTER_REQUIRED'},409)
 if(!localWorldPlace(body?.targetId))return json({error:'잘못된 이동 목적지입니다.',code:'INVALID_DESTINATION'},400)
 const regionCode=character.startRegionCode
 const row=await readRow(db,sub,deviceId)
 const current=localWorldLocation(row,regionCode,nowMs)
 if(current.movement)return json({location:current,error:'이미 이동 중입니다.',code:'MOVEMENT_IN_PROGRESS'},409)
 if(current.placeId===body.targetId)return json({location:current})
 // Compare the saved revision: simultaneous requests cannot begin two movements.
 const expected=row?.version??0
 await db.prepare(`INSERT INTO game_local_locations (google_sub,device_id,region_code,place_id,target_id,started_at_ms,arrives_at_ms,version)
 VALUES (?,?,?,?,?,?,?,1) ON CONFLICT(google_sub,device_id) DO UPDATE SET region_code=excluded.region_code,
 place_id=excluded.place_id,target_id=excluded.target_id,started_at_ms=excluded.started_at_ms,
 arrives_at_ms=excluded.arrives_at_ms,version=game_local_locations.version+1
 WHERE game_local_locations.version=?`).bind(sub,deviceId,regionCode,current.placeId,body.targetId,nowMs,nowMs+LOCAL_WORLD_MOVE_MS,expected).run()
 const latest=localWorldLocation(await readRow(db,sub,deviceId),regionCode,nowMs)
 if(latest.movement?.targetId!==body.targetId)return json({location:latest,error:'다른 기기의 위치 변경을 확인해 주세요.',code:'MOVEMENT_CONFLICT'},409)
 await setBankWorkPresence(db,sub,regionCode,false,nowMs,deviceId)
 await setAdminWorkPresence(db,sub,regionCode,false,nowMs,deviceId)
 await setPropertyWorkPresence(db,sub,regionCode,false,nowMs,deviceId)
 return json({location:latest})
}

// RION 0 regional activity opens a local facility directly; no map movement timer.
// Retain the old timed route for previously loaded clients and historical state.
export async function visitGameFacility(db,sub,body,json,nowMs,deviceId='legacy'){
 const character=await readCharacter(db,sub)
 if(!character?.startRegionCode)return json({error:'캐릭터를 먼저 등록해 주세요.',code:'CHARACTER_REQUIRED'},409)
 if(!localWorldPlace(body?.targetId))return json({error:'잘못된 지역 시설입니다.',code:'INVALID_DESTINATION'},400)
 const regionCode=character.startRegionCode
 const row=await readRow(db,sub,deviceId),expected=row?.version??0
 await db.prepare(`INSERT INTO game_local_locations (google_sub,device_id,region_code,place_id,target_id,started_at_ms,arrives_at_ms,version)
 VALUES (?,?,?,?,NULL,NULL,NULL,1) ON CONFLICT(google_sub,device_id) DO UPDATE SET
 region_code=excluded.region_code,place_id=excluded.place_id,target_id=NULL,started_at_ms=NULL,arrives_at_ms=NULL,
 version=game_local_locations.version+1 WHERE game_local_locations.version=?`).bind(sub,deviceId,regionCode,body.targetId,expected).run()
 const latest=localWorldLocation(await readRow(db,sub,deviceId),regionCode,nowMs)
 if(latest.movement||latest.placeId!==body.targetId)return json({location:latest,error:'다른 기기의 위치 변경을 확인해 주세요.',code:'MOVEMENT_CONFLICT'},409)
 await setBankWorkPresence(db,sub,regionCode,false,nowMs,deviceId)
 await setAdminWorkPresence(db,sub,regionCode,false,nowMs,deviceId)
 await setPropertyWorkPresence(db,sub,regionCode,false,nowMs,deviceId)
 if(body.targetId==='property'){
  const roster=await propertyStaff(db,regionCode)
  return json({location:latest,staff:roster[0],roster})
 }
 const npc=body.targetId==='bank'?await selectBankStaff(db,regionCode):null
 return json({location:latest,...(npc?{npc}:{})})
}
