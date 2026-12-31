import {readCharacter} from './game-character.js'
import {reconcileBankExclusiveWork} from './game-bank-work.js'
import {reconcileAdminExclusiveWork} from './game-admin-work.js'
import {reconcilePropertyExclusiveWork} from './game-property-work.js'
import {BANK_STAGE_ZERO} from './content/economy/0/user-actions/rules.js'
export async function readBankAccount(db,sub){
 return await db.prepare('SELECT balance_m AS balanceM,opened_at_ms AS openedAtMs FROM game_bank_accounts WHERE google_sub=?').bind(sub).first()||null
}
// Only completed, valid server receipts at or after account opening qualify.
// The unique payout row and SQLite trigger make repeated/concurrent synchronization safe.
export async function settleBankRewards(db,sub,nowMs){
 await reconcileBankExclusiveWork(db,sub,nowMs)
 await reconcileAdminExclusiveWork(db,sub,nowMs)
 await reconcilePropertyExclusiveWork(db,sub,nowMs)
 await db.prepare(`INSERT INTO game_bank_reward_payouts (mission_id,google_sub,amount_m,completed_at_ms,credited_at_ms)
 SELECT c.mission_id,c.google_sub,c.reward_amount,c.started_at+c.duration_ms+c.paused_total_ms,?
 FROM game_mission_claims c JOIN game_bank_accounts a ON a.google_sub=c.google_sub
 WHERE c.google_sub=? AND c.paused_at_ms IS NULL AND typeof(c.reward_amount)='integer' AND c.reward_amount>0
 AND c.started_at+c.duration_ms+c.paused_total_ms>=a.opened_at_ms AND c.started_at+c.duration_ms+c.paused_total_ms<=?
 AND NOT EXISTS (SELECT 1 FROM game_bank_reward_payouts p WHERE p.mission_id=c.mission_id)
 ON CONFLICT(mission_id) DO NOTHING`).bind(nowMs,sub,nowMs).run()
}
export async function getGameBank(db,sub,json,nowMs=Date.now()){
 await settleBankRewards(db,sub,nowMs)
 return json({bankAccount:await readBankAccount(db,sub)})
}
export async function openGameBank(db,sub,json,nowMs,deviceId='legacy'){
 const character=await readCharacter(db,sub)
 if(!character?.startRegionCode)return json({error:'캐릭터를 먼저 등록해 주세요.',code:'CHARACTER_REQUIRED'},409)
 // A single atomic conditional insert: the account is created only at the arrival location.
 await db.prepare(`INSERT INTO game_bank_accounts (google_sub,balance_m,opened_at_ms)
 SELECT ?,?,? WHERE EXISTS (
 SELECT 1 FROM game_local_locations WHERE google_sub=? AND device_id=? AND region_code=? AND
 ((target_id IS NULL AND place_id=?) OR (target_id=? AND arrives_at_ms<=?))
 ) ON CONFLICT(google_sub) DO NOTHING`).bind(sub,BANK_STAGE_ZERO.openingBalance,nowMs,sub,deviceId,character.startRegionCode,BANK_STAGE_ZERO.facilityId,BANK_STAGE_ZERO.facilityId,nowMs).run()
 await settleBankRewards(db,sub,nowMs)
 const bankAccount=await readBankAccount(db,sub)
 if(!bankAccount)return json({error:'은행에 도착한 뒤 계좌를 개설해 주세요.',code:'BANK_ARRIVAL_REQUIRED'},409)
 return json({bankAccount})
}
