import {readCharacter} from './game-character.js'
import {BANK_STAGE_ZERO} from './content/economy/0/user-actions/rules.js'
export async function readBankAccount(db,sub){
 return await db.prepare('SELECT balance_m AS balanceM,opened_at_ms AS openedAtMs FROM game_bank_accounts WHERE google_sub=?').bind(sub).first()||null
}
export async function getGameBank(db,sub,json){
 return json({bankAccount:await readBankAccount(db,sub)})
}
export async function openGameBank(db,sub,json,nowMs){
 const character=await readCharacter(db,sub)
 if(!character?.startRegionCode)return json({error:'캐릭터를 먼저 등록해 주세요.',code:'CHARACTER_REQUIRED'},409)
 // A single atomic conditional insert: the account is created only at the arrival location.
 await db.prepare(`INSERT INTO game_bank_accounts (google_sub,balance_m,opened_at_ms)
 SELECT ?,?,? WHERE EXISTS (
 SELECT 1 FROM game_local_locations WHERE google_sub=? AND region_code=? AND
 ((target_id IS NULL AND place_id=?) OR (target_id=? AND arrives_at_ms<=?))
 ) ON CONFLICT(google_sub) DO NOTHING`).bind(sub,BANK_STAGE_ZERO.openingBalance,nowMs,sub,character.startRegionCode,BANK_STAGE_ZERO.facilityId,BANK_STAGE_ZERO.facilityId,nowMs).run()
 const bankAccount=await readBankAccount(db,sub)
 if(!bankAccount)return json({error:'은행에 도착한 뒤 계좌를 개설해 주세요.',code:'BANK_ARRIVAL_REQUIRED'},409)
 return json({bankAccount})
}
