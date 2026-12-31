import {validStartRegionCodes} from './game-region-codes.js'
import {ADMINISTRATION_STAGE_ZERO} from './content/administration/0/user-actions/rules.js'
import {ensureStarterResidence} from './game-properties.js'
// A game character is separate from the real Google account identity.
export async function readCharacter(db,sub){
 return await db.prepare('SELECT name,gender,start_region_code AS startRegionCode FROM game_characters WHERE google_sub=?').bind(sub).first()||null
}
export async function readCharacterWithResidence(db,sub){
 const character=await readCharacter(db,sub)
 if(!character?.startRegionCode)return character
 return {...character,residence:await ensureStarterResidence(db,sub,character.startRegionCode)}
}
export const NAME_CHANGE_COOLDOWN_MS=24*60*60*1000
export async function createCharacter(db,sub,body,json,now=Date.now()){
 const name=typeof body?.name==='string'?body.name.normalize('NFC').trim():''
 const gender=body?.gender,startRegionCode=body?.startRegionCode
 if(!name||Array.from(name).length>ADMINISTRATION_STAGE_ZERO.nameMaxLength||/[\p{Cc}\p{Cf}]/u.test(name)||!ADMINISTRATION_STAGE_ZERO.genders.includes(gender)||!validStartRegionCodes.has(startRegionCode))
  return json({error:'캐릭터 이름, 성별과 시작 지역을 확인해 주세요.',code:'INVALID_CHARACTER'},400)
 // Insert complete characters atomically. Previously registered characters may
 // complete their missing start region, but never overwrite name or gender.
 await db.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code,name_changed_at_ms) VALUES (?,?,?,?,?) ON CONFLICT(google_sub) DO UPDATE SET start_region_code=excluded.start_region_code WHERE game_characters.start_region_code IS NULL AND game_characters.name=excluded.name AND game_characters.gender=excluded.gender').bind(sub,name,gender,startRegionCode,now).run()
 const character=await readCharacter(db,sub)
 return character?.name===name&&character?.gender===gender&&character?.startRegionCode===startRegionCode
  ?json({character:{...character,residence:await ensureStarterResidence(db,sub,character.startRegionCode)}}):json({error:'이미 등록된 캐릭터가 있습니다.',code:'CHARACTER_EXISTS'},409)
}

// Name changes are a dedicated civic service, not character registration or a job.
async function nameStatus(db,sub){
 const row=await db.prepare('SELECT name,start_region_code AS regionCode,name_changed_at_ms AS changedAtMs FROM game_characters WHERE google_sub=?').bind(sub).first()
 return row?.regionCode?{name:row.name,regionCode:row.regionCode,availableAtMs:row.changedAtMs+NAME_CHANGE_COOLDOWN_MS}:null
}
async function arrivedAtAdmin(db,sub,regionCode,now,deviceId){
 return !!await db.prepare("SELECT 1 FROM game_local_locations WHERE google_sub=? AND device_id=? AND region_code=? AND ((target_id IS NULL AND place_id='administration') OR (target_id='administration' AND arrives_at_ms<=?))").bind(sub,deviceId,regionCode,now).first()
}
export async function readNameChange(db,sub,json,now,deviceId='legacy'){
 const status=await nameStatus(db,sub)
 if(!status)return json({error:'캐릭터를 먼저 등록해 주세요.',code:'CHARACTER_REQUIRED'},409)
 if(!await arrivedAtAdmin(db,sub,status.regionCode,now,deviceId))return json({error:'행정센터 민원 창구에서 이용해 주세요.',code:'ADMIN_ARRIVAL_REQUIRED'},409)
 return json({name:status.name,availableAtMs:status.availableAtMs,serverTime:now})
}
export async function changeCharacterName(db,sub,body,json,now,deviceId='legacy'){
 const name=typeof body?.name==='string'?body.name.normalize('NFC').trim():''
 if(!name||Array.from(name).length>ADMINISTRATION_STAGE_ZERO.nameMaxLength||/[\p{Cc}\p{Cf}]/u.test(name))return json({error:'새 이름을 확인해 주세요.',code:'INVALID_NAME'},400)
 const before=await nameStatus(db,sub)
 if(!before)return json({error:'캐릭터를 먼저 등록해 주세요.',code:'CHARACTER_REQUIRED'},409)
 if(!await arrivedAtAdmin(db,sub,before.regionCode,now,deviceId))return json({error:'행정센터 민원 창구에서 이용해 주세요.',code:'ADMIN_ARRIVAL_REQUIRED'},409)
 const advisor=await db.prepare("SELECT 1 FROM game_npcs WHERE npc_id=? AND region_code=? AND facility_id='administration' AND slot=1").bind(body?.npcId||'',before.regionCode).first()
 if(!advisor)return json({error:'민원 행정 담당자를 확인해 주세요.',code:'ADMIN_STAFF_REQUIRED'},409)
 if(before.name===name)return json({error:'현재 이름과 같습니다.',code:'NAME_UNCHANGED'},409)
 if(before.availableAtMs>now)return json({error:'24시간 후 다시 변경할 수 있습니다.',code:'NAME_COOLDOWN',availableAtMs:before.availableAtMs},409)
 await db.prepare(`UPDATE game_characters SET name=?,name_changed_at_ms=? WHERE google_sub=? AND name<>? AND name_changed_at_ms<=? AND EXISTS(SELECT 1 FROM game_local_locations WHERE google_sub=? AND device_id=? AND region_code=? AND ((target_id IS NULL AND place_id='administration') OR (target_id='administration' AND arrives_at_ms<=?)))`).bind(name,now,sub,name,now-NAME_CHANGE_COOLDOWN_MS,sub,deviceId,before.regionCode,now).run()
 const after=await nameStatus(db,sub)
 if(after?.name!==name||after.availableAtMs!==now+NAME_CHANGE_COOLDOWN_MS)return json({error:'이름 변경 상태를 다시 확인해 주세요.',code:'NAME_COOLDOWN',availableAtMs:after?.availableAtMs},409)
 return json({name:after.name,availableAtMs:after.availableAtMs,serverTime:now})
}
