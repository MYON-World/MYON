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
export async function createCharacter(db,sub,body,json){
 const name=typeof body?.name==='string'?body.name.normalize('NFC').trim():''
 const gender=body?.gender,startRegionCode=body?.startRegionCode
 if(!name||Array.from(name).length>ADMINISTRATION_STAGE_ZERO.nameMaxLength||/[\p{Cc}\p{Cf}]/u.test(name)||!ADMINISTRATION_STAGE_ZERO.genders.includes(gender)||!validStartRegionCodes.has(startRegionCode))
  return json({error:'캐릭터 이름, 성별과 시작 지역을 확인해 주세요.',code:'INVALID_CHARACTER'},400)
 // Insert complete characters atomically. Previously registered characters may
 // complete their missing start region, but never overwrite name or gender.
 await db.prepare('INSERT INTO game_characters (google_sub,name,gender,start_region_code) VALUES (?,?,?,?) ON CONFLICT(google_sub) DO UPDATE SET start_region_code=excluded.start_region_code WHERE game_characters.start_region_code IS NULL AND game_characters.name=excluded.name AND game_characters.gender=excluded.gender').bind(sub,name,gender,startRegionCode).run()
 const character=await readCharacter(db,sub)
 return character?.name===name&&character?.gender===gender&&character?.startRegionCode===startRegionCode
  ?json({character:{...character,residence:await ensureStarterResidence(db,sub,character.startRegionCode)}}):json({error:'이미 등록된 캐릭터가 있습니다.',code:'CHARACTER_EXISTS'},409)
}
